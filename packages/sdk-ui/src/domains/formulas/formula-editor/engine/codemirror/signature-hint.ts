import { completionStatus } from '@codemirror/autocomplete';
import {
  type EditorState,
  type Extension,
  Facet,
  Prec,
  StateEffect,
  StateField,
} from '@codemirror/state';
import {
  closeHoverTooltips,
  EditorView,
  hasHoverTooltips,
  keymap,
  showTooltip,
  type Tooltip,
  type TooltipView,
} from '@codemirror/view';

import { readFormulaToken } from '../../core/formula-highlight';
import { callArguments, callForm, callSpan, splitParams } from '../../core/function-catalog';
import type { FormulaColumn, FunctionEntry } from '../../types';
import {
  type FunctionCardHost,
  type FunctionCardSpec,
  functionCardView,
} from './function-card-host';

/** The editor gained (`true`) or lost (`false`) the focus. */
const setFocused = StateEffect.define<boolean>();

/**
 * A card of the host's own opened over the formula — a token's — (`true`), or closed (`false`): the
 * typing card steps aside while it is up.
 */
export const setOtherCard = StateEffect.define<boolean>();

/** Escape closed the typing card: it stays closed until the text changes or the caret leaves the call. */
export const dismissCard = StateEffect.define<null>();

/**
 * The user pressed on the typing card's text (`true`), which takes the formula's focus, or the
 * pointer left the card after it (`false`): the card stays up in between.
 */
const holdCard = StateEffect.define<boolean>();

/**
 * Finds the function call that encloses the cursor by reading the text before it as the editor
 * colours it: a parenthesis inside a string or a `[…]` token opens and closes nothing —
 * `RDOUBLE("nchar('(')", …` and `[Cost (USD)]` included.
 *
 * @param before - The document text from its start up to the cursor.
 * @returns The name of the innermost unclosed call, the offset its name starts at and the offset of
 *   its `(`, or `null` when the cursor is not inside a named call.
 */
export function findEnclosingCall(
  before: string,
): { name: string; from: number; open: number } | null {
  const open: { name: string; from: number; open: number }[] = [];
  // A function's name: the next `(` is its call's, as the tokenizer reads a name only before one.
  let named: { name: string; from: number } | null = null;
  for (let pos = 0; pos < before.length; ) {
    const { kind, end } = readFormulaToken(before, pos);
    if (kind === 'fn') named = { name: before.slice(pos, end), from: pos };
    else if (kind === 'paren' && before[pos] === '(') {
      open.push({ name: named?.name ?? '', from: named?.from ?? pos, open: pos });
      named = null;
    } else if (kind === 'paren' && before[pos] === ')') open.pop();
    pos = end;
  }
  const call = open[open.length - 1];
  return call?.name ? call : null;
}

/** What the hint reads its functions and columns from, and renders its card with. */
interface HintConfig {
  getCatalog: () => FunctionEntry[];
  getColumns: () => FormulaColumn[];
  host: FunctionCardHost;
}

const hintConfig = Facet.define<HintConfig, HintConfig | null>({
  combine: (values) => values[0] ?? null,
});

/** The hint's state: the focus, and the card it shows, at the name of the call it describes. */
interface HintState {
  focused: boolean;
  /** The user is at the card's text, the pointer on it: it stays up without the focus. */
  held: boolean;
  /** The host shows a card of its own over the formula. */
  otherCard: boolean;
  card: { pos: number; spec: FunctionCardSpec } | null;
  tooltip: Tooltip | null;
  /** The call whose card Escape closed, by the offset of its name. */
  dismissedAt: number | null;
}

const listOpen = (state: EditorState) => completionStatus(state) === 'active';

/**
 * The card for the known call the caret is in, if any.
 *
 * @param state - The editor's state.
 * @param config - Where the functions and the columns come from.
 * @returns The card at the call's name, or `null`.
 */
function cardAt(state: EditorState, config: HintConfig): HintState['card'] {
  const before = state.doc.sliceString(0, state.selection.main.head);
  const call = findEnclosingCall(before);
  if (!call) return null;
  const entry = config.getCatalog().find((e) => e.name.toLowerCase() === call.name.toLowerCase());
  if (!entry || entry.signatures.every((s) => splitParams(s.params).length === 0)) return null;
  const typed = callArguments(before, call.open);
  const whole = callSpan(state.doc.toString(), call.open);
  return {
    pos: call.from,
    spec: {
      entry,
      // The whole call counts for its form — an edit in its first argument keeps the form of
      // three; only the text up to the caret says which argument it is in.
      form: callForm(entry, whole.args, config.getColumns()),
      activeArg: typed.length - 1,
      argFilled: typed[typed.length - 1].trim() !== '',
      // What is written past the caret already: a comma after this argument, the call's `)`.
      commaTyped: whole.args.length > typed.length,
      closed: whole.closed,
    },
  };
}

/**
 * Whether a card the user asked for is up over the formula, which the typing card makes way for:
 * the suggestions, while something is typed; a function's, opened on its name by the pointer; or
 * one the host opened.
 *
 * @param state - The editor's state.
 * @param otherCard - Whether the host shows a card of its own.
 * @returns `true` while one of them is up.
 */
const otherCardUp = (state: EditorState, otherCard: boolean) =>
  otherCard || listOpen(state) || hasHoverTooltips(state);

const hint = StateField.define<HintState>({
  create: () => ({
    focused: false,
    held: false,
    otherCard: false,
    card: null,
    tooltip: null,
    dismissedAt: null,
  }),
  update(value, tr) {
    let { focused, held, otherCard } = value;
    let dismissed = false;
    for (const effect of tr.effects) {
      if (effect.is(setFocused)) focused = effect.value;
      if (effect.is(setOtherCard)) otherCard = effect.value;
      if (effect.is(dismissCard)) dismissed = true;
      if (effect.is(holdCard)) held = effect.value;
    }
    // The focus back in the formula ends the hold: a press that selected nothing gives it back.
    if (focused && !value.focused) held = false;
    if (
      !dismissed &&
      focused === value.focused &&
      held === value.held &&
      !tr.docChanged &&
      !tr.selection &&
      otherCardUp(tr.state, otherCard) === otherCardUp(tr.startState, value.otherCard)
    ) {
      return otherCard === value.otherCard ? value : { ...value, otherCard };
    }
    const config = tr.state.facet(hintConfig);
    // Read with or without the focus, so a card Escape closed stays closed across a blur.
    const call = config ? cardAt(tr.state, config) : null;
    // One card at a time: the typing card is back once the other one has gone.
    const found = (focused || held) && !otherCardUp(tr.state, otherCard) ? call : null;
    // Escape closes the card of the call the caret is in, even one hidden under the pointer's card. It
    // stays closed while the caret moves inside that call and nothing is typed, another card opening
    // and closing over it included.
    const dismissedAt =
      call && (dismissed || (!tr.docChanged && call.pos === value.dismissedAt)) ? call.pos : null;
    const card = dismissedAt === null ? found : null;
    // One `create` for every card, so CodeMirror keeps the box and the card in it as you type.
    return {
      focused,
      // A card gone takes its selection with it: no hold is left to bring it back without the focus.
      held: held && card !== null,
      otherCard,
      card,
      tooltip: card ? { pos: card.pos, create: createCard } : null,
      dismissedAt,
    };
  },
  provide: (f) => showTooltip.from(f, (value) => value.tooltip),
});

/** A rectangle above the editor's top: CodeMirror hides a tooltip anchored there. */
const NOWHERE = { left: 0, right: 0, top: -1e9, bottom: -1e9 };

/**
 * The box for the typing card, filled by the host. It opens under the line the caret is on, at the
 * left of the function's name: a call written over several lines never hides the one being typed.
 *
 * @param view - The editor.
 * @returns The tooltip view.
 */
function createCard(view: EditorView): TooltipView {
  const specOf = (state: EditorState) => state.field(hint).card?.spec ?? null;
  // The field shows a card only with a config, so the host is there.
  const { host } = view.state.facet(hintConfig) as HintConfig;
  return {
    ...functionCardView(host, specOf(view.state), specOf, {
      press: () => view.dispatch({ effects: holdCard.of(true) }),
      release: (escape) =>
        view.dispatch({
          effects: escape ? [holdCard.of(false), dismissCard.of(null)] : holdCard.of(false),
        }),
    }),
    getCoords: (pos) => {
      const caret = view.coordsAtPos(view.state.selection.main.head);
      if (!caret) return NOWHERE;
      const name = view.coordsAtPos(pos) ?? caret;
      return { left: name.left, right: name.right, top: caret.top, bottom: caret.bottom };
    },
  };
}

/**
 * Where the typing card opens: the offset of the name of the call it describes.
 *
 * @param state - The editor's state.
 * @returns The offset, or `null` while no typing card is up.
 */
export function typedCallAt(state: EditorState): number | null {
  return state.field(hint, false)?.card?.pos ?? null;
}

/**
 * Tells the hint whether the editor has the focus, read off the DOM once the event is over.
 * CodeMirror's own focus transaction is dropped when another one lands first — a selection or a
 * typed key — and is not sent again, which left the card hidden for good.
 *
 * @param view - The editor.
 */
function syncFocus(view: EditorView) {
  queueMicrotask(() => {
    const focused = view.root.activeElement === view.contentDOM;
    if (view.state.field(hint).focused !== focused) {
      view.dispatch({ effects: setFocused.of(focused) });
    }
  });
}

/**
 * While the cursor is inside a known function call and the editor has the focus, the function's
 * card opens under the line the caret is on, its left edge on the function's name: on the form that
 * fits the call so far, the argument the caret is in lit. One card shows at a time: it goes while
 * the suggestions are open — they come first while something is typed — or a card the pointer
 * opened is up, a function's or the host's (see {@link setOtherCard}), and is back once they close.
 * A press on its text takes the focus off the formula, but the card stays while the pointer is on
 * it, so its text can be selected and copied; like a hover card, it goes once the pointer leaves.
 *
 * @param getCatalog - Returns the current function catalogue; read whenever the hint is rebuilt, so
 *   it never goes stale.
 * @param getColumns - Returns the formula's columns: a call's first argument that is a date column
 *   picks a date form.
 * @param host - Renders the card into the box CodeMirror places.
 * @returns The hint's state field, updated as the text, the cursor, the focus or the autocomplete
 *   change, with the focus listeners it needs.
 */
export function signatureHint(
  getCatalog: () => FunctionEntry[],
  getColumns: () => FormulaColumn[],
  host: FunctionCardHost,
): Extension {
  return [
    hintConfig.of({ getCatalog, getColumns, host }),
    hint,
    // Escape closes a function's card — the typing card, or one the pointer opened on a name — and
    // nothing more: handled here, it never reaches the dialog. With no card up it passes on.
    Prec.high(
      keymap.of([
        {
          key: 'Escape',
          run: (view) => {
            const pointerCard = hasHoverTooltips(view.state);
            if (!pointerCard && !view.state.field(hint).card) return false;
            const dismiss = dismissCard.of(null);
            view.dispatch({ effects: pointerCard ? [closeHoverTooltips, dismiss] : dismiss });
            return true;
          },
        },
      ]),
    ),
    EditorView.domEventHandlers({
      focus: (_event, view) => syncFocus(view),
      blur: (_event, view) => syncFocus(view),
    }),
  ];
}
