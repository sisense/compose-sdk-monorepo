import {
  autocompletion,
  type Completion,
  type CompletionContext,
  type CompletionResult,
  completionStatus,
  currentCompletions,
  selectedCompletionIndex,
  setSelectedCompletion,
} from '@codemirror/autocomplete';
import { type Extension } from '@codemirror/state';
import {
  type EditorView,
  getTooltip,
  type Rect,
  repositionTooltips,
  showTooltip,
  ViewPlugin,
  type ViewUpdate,
} from '@codemirror/view';

import { FX_ICON_STROKE_WIDTH, FX_ICON_STROKES, FX_ICON_VIEW_BOX } from '../../components/icons';
import { FORMULA_KEYWORDS } from '../../core/client-validation';
import { COLUMN_TYPE_ICON_SHAPES, columnTypeIconKey } from '../../core/column-type-icons';
import { fieldTokens, readFormulaToken } from '../../core/formula-highlight';
import { callArguments, takesBoolean } from '../../core/function-catalog';
import type { FormulaColumn, FunctionEntry, SharedFormula } from '../../types';
import { findEnclosingCall } from './signature-hint';

/**
 * What the suggestions offer besides the functions, as the right panel lists them, and the token a
 * pick goes in as.
 */
export interface FormulaSuggestions {
  /** The data model's columns. */
  columns: FormulaColumn[];
  /** The shared formulas the Formulas tab lists. */
  sharedFormulas: SharedFormula[];
  /** The token for a picked column: its name, or one of its own when another column holds it. */
  tokenForColumn: (column: FormulaColumn) => string;
  /** The token for a picked shared formula, registered as the Formulas tab's insert registers it. */
  tokenForSharedFormula: (formula: SharedFormula) => string;
}

/** A function's description, shown under its suggestion. */
const descriptions = new WeakMap<Completion, string>();

/** The class every suggestion's leading mark carries, whatever its kind. */
const MARK_CLASS = 'cm-suggestion-mark';

/**
 * The suggestion each leading mark was drawn for. A row under the pointer is told by its mark, and
 * its place in the list by `currentCompletions`, both public: the list's element ids are
 * CodeMirror's own business.
 */
const markedCompletions = new WeakMap<Element, Completion>();

/**
 * Moving the pointer onto a suggestion makes it the active one, as the arrow keys do. Only a real
 * move counts: a row the list scrolls or redraws under a still pointer is not a choice.
 */
const activeOnHover = ViewPlugin.define((view) => {
  let last = { x: NaN, y: NaN };
  const onMove = (event: MouseEvent) => {
    if (event.clientX === last.x && event.clientY === last.y) return;
    last = { x: event.clientX, y: event.clientY };
    const mark =
      event.target instanceof Element
        ? event.target.closest('[role="option"]')?.querySelector(`.${MARK_CLASS}`)
        : null;
    const completion = mark ? markedCompletions.get(mark) : undefined;
    if (!completion) return;
    // Only this editor's suggestions: a row of another editor's list is not among them.
    const index = currentCompletions(view.state).indexOf(completion);
    if (index >= 0 && index !== selectedCompletionIndex(view.state)) {
      view.dispatch({ effects: setSelectedCompletion(index) });
    }
  };
  const doc = view.dom.ownerDocument;
  doc.addEventListener('mousemove', onMove);
  return { destroy: () => doc.removeEventListener('mousemove', onMove) };
});

/** The custom property that caps the suggestions list: the room `fitList` measures for it. */
export const COMPLETION_ROOM = '--csdk-fe-completion-room';

/** What the list leaves of that room: the box's two border pixels and a little air. */
const ROOM_MARGIN = 4;

/**
 * Where tooltips stay when the host names no frame.
 *
 * @returns The whole window.
 */
const windowSpace = (): Rect => ({
  top: 0,
  left: 0,
  right: window.innerWidth,
  bottom: window.innerHeight,
});

/**
 * Lets the suggestions box fit its rows. CodeMirror pins a tooltip that does not fit to the free
 * height, and keeps that height for as long as the tooltip is open, so a list that narrowed as the
 * user typed kept a box sized for many more rows. Here the box is never pinned: the list is capped at
 * the room on the roomier side of the caret instead, and below that cap it is as tall as its rows,
 * scrolling past it. The room is measured again on every update, and on a scroll or a resize of the
 * window, which move the caret or the frame without an update.
 *
 * @param getSpace - The rectangle tooltips stay inside.
 * @returns The plugin.
 */
const fitList = (getSpace: () => Rect) => {
  const measure = (view: EditorView) => {
    if (completionStatus(view.state) !== 'active') return;
    view.requestMeasure({
      key: COMPLETION_ROOM,
      read: () => {
        for (const tooltip of view.state.facet(showTooltip)) {
          const box = tooltip && getTooltip(view, tooltip);
          if (!tooltip || !box?.dom.classList.contains('cm-tooltip-autocomplete')) continue;
          box.resize = false;
          const caret = view.coordsAtPos(tooltip.pos);
          if (!caret) return null;
          const space = getSpace();
          const room = Math.max(space.bottom - caret.bottom, caret.top - space.top) - ROOM_MARGIN;
          // In the box's own pixels, as CodeMirror sizes a tooltip under a scaling transform.
          return { dom: box.dom, room: `${Math.max(0, Math.floor(room / view.scaleY))}px` };
        }
        return null;
      },
      write: (fit) => {
        if (!fit || fit.dom.style.getPropertyValue(COMPLETION_ROOM) === fit.room) return;
        fit.dom.style.setProperty(COMPLETION_ROOM, fit.room);
        // The box's height changed: CodeMirror places it again for that height.
        repositionTooltips(view);
      },
    });
  };
  return ViewPlugin.define(
    (view) => {
      // A resized window moves the frame, and with it the room, without an update either.
      const win = view.dom.ownerDocument.defaultView;
      const onResize = () => measure(view);
      win?.addEventListener('resize', onResize);
      return {
        update: (update: ViewUpdate) => measure(update.view),
        destroy: () => win?.removeEventListener('resize', onResize),
      };
    },
    { eventObservers: { scroll: (_event, view) => measure(view) } },
  );
};

/**
 * Whether a position sits inside a text value, the line read as the editor reads it.
 *
 * @param text - The line.
 * @param at - The position within it.
 * @returns Whether a text value opened before the position is still open at it.
 */
function inTextValue(text: string, at: number): boolean {
  // One character past the position: a text value still open there runs on through it.
  const upTo = `${text.slice(0, at)} `;
  for (let pos = 0; pos < at; ) {
    const { kind, end } = readFormulaToken(upTo, pos);
    if (kind === 'string' && end > at) return true;
    pos = end;
  }
  return false;
}

/**
 * Context-aware autocomplete for the JAQL formula language, offering what the prototype offers.
 * - Inside a text value: nothing.
 * - Inside a `[ ... ]` token: columns and shared formulas.
 * - In an argument that takes `TRUE` or `FALSE`: those of the two that start with what was typed,
 *   or, when neither does, the list below.
 * - Elsewhere: functions, columns and shared formulas (substring match; a word of the language,
 *   such as `END`, matches only a function of that very name).
 *
 * Among the columns and shared formulas, those that hold what was typed in its own case come first,
 * the whole name before a part of one: names may differ only in case, as in Fusion's own editor,
 * and Enter must put in the one typed, not a look-alike listed before it.
 *
 * Each suggestion leads with the mark the right panel gives it — `fx` for a function or a shared
 * formula, the type glyph for a column — so one mixed list still reads by kind; every function
 * shows its description underneath, in place of a second tooltip beside the list. Moving the
 * pointer onto a suggestion makes it the active one, as the arrow keys do.
 *
 * Getters are used so the source always reads the latest catalog and suggestions without
 * reconfiguring the editor.
 *
 * @param getCatalog - Returns the functions to offer; they are listed only outside a bracket token.
 * @param getSuggestions - Returns the columns and shared formulas to offer, and the token a pick goes
 *   in as; without them, only the functions are offered.
 * @param getSpace - Returns the rectangle the list stays inside, as the editor's `tooltipSpace` does;
 *   the window when omitted.
 * @returns The autocompletion extension.
 */
export function jaqlAutocomplete(
  getCatalog: () => FunctionEntry[],
  getSuggestions: () => FormulaSuggestions | undefined,
  getSpace: () => Rect = windowSpace,
): Extension {
  const source = (context: CompletionContext): CompletionResult | null => {
    const suggestions = getSuggestions();
    const catalog = getCatalog();

    // A text value holds no names: `LEN('[Sa` offers none.
    const line = context.state.doc.lineAt(context.pos);
    const at = context.pos - line.from;
    if (inTextValue(line.text, at)) return null;

    // Inside a bracket token, read as the editor reads it: `[Sales [EU] R` is still one token.
    const bracket = fieldTokens(line.text).find(
      ({ from, to, closed }) => from < at && (closed ? at < to : at <= to),
    );
    if (bracket) {
      const typedInBracket = line.text.slice(bracket.from + 1, at);
      const lower = typedInBracket.toLowerCase();
      const options = tokenOptions(
        suggestions,
        (name) => name.toLowerCase().includes(lower),
        typedInBracket,
        true,
      );
      // A pick replaces the whole token, its part past the caret too: up to its `]`, which the pick
      // takes in.
      const to = bracket.closed ? line.from + bracket.to - 1 : context.pos;
      return { from: line.from + bracket.from, to, options, filter: false };
    }

    // A bare word -> functions, columns and shared formulas
    const word = context.matchBefore(/[A-Za-z_][A-Za-z0-9_]*/);
    const typed = word?.text.toLowerCase() ?? '';
    // A word of the language is complete as typed: only a function of that very name is offered (CASE
    // is also a function), never a column or shared formula, or Enter after `END` would put in
    // `EndsWith()`, `[Gender]`, or `[End]` from a column of that name. `TRUE` typed is one too.
    const keyword = FORMULA_KEYWORDS.has(typed);
    if ((word || context.explicit) && !keyword) {
      const from = word?.from ?? context.pos;
      // The word runs on past the caret: `TR|UE` holds TRUE already, and a pick replaces all of it.
      const to = context.pos + (/^\w*/.exec(context.state.sliceDoc(context.pos))?.[0].length ?? 0);
      const booleans = booleanOptions(catalog, context.state.doc.toString(), from, to);
      if (booleans) return { from, to, options: booleans, filter: false };
    }
    if (!word || (word.from === word.to && !context.explicit)) return null;
    const matches = keyword
      ? (name: string) => name.toLowerCase() === typed
      : (name: string) => name.toLowerCase().includes(typed);

    const fnOptions: Completion[] = catalog
      .filter((f) => matches(f.name))
      .map((f) => {
        const option: Completion = {
          label: f.name,
          type: 'function',
          apply: (view: EditorView, _completion: Completion, from: number, to: number) => {
            const insert = f.insertAsIs ? `${f.name} ` : `${f.name}()`;
            view.dispatch({
              changes: { from, to, insert },
              // After a keyword's space, or between a call's parentheses.
              selection: { anchor: from + insert.length - (f.insertAsIs ? 0 : 1) },
            });
          },
        };
        if (f.description) descriptions.set(option, f.description);
        return option;
      });

    const tokens = keyword ? [] : tokenOptions(suggestions, matches, word.text, false);
    return { from: word.from, options: [...fnOptions, ...tokens], filter: false };
  };

  return [
    autocompletion({
      override: [source],
      activateOnTyping: true,
      icons: false,
      addToOptions: [
        { render: renderMark, position: 20 },
        { render: renderDescription, position: 100 },
      ],
    }),
    activeOnHover,
    fitList(getSpace),
  ];
}

/**
 * `TRUE` and `FALSE`, those that start with the word under the caret, when that word is the whole of
 * an argument that takes one of them.
 *
 * @param catalog - The functions the formula can call.
 * @param doc - The formula.
 * @param from - Where the word under the caret starts.
 * @param to - Where it ends, past the caret; `from` when there is none.
 * @returns The suggestions, each put in as written; none when the argument holds a value already;
 *   `null` elsewhere, and when the word starts neither.
 */
function booleanOptions(
  catalog: FunctionEntry[],
  doc: string,
  from: number,
  to: number,
): Completion[] | null {
  const before = doc.slice(0, from);
  const call = findEnclosingCall(before);
  const entry = call && catalog.find((f) => f.name.toLowerCase() === call.name.toLowerCase());
  if (!call || !entry) return null;
  const index = callArguments(before, call.open).length - 1;
  const word = doc.slice(from, to).toLowerCase();
  // Only as the whole argument, as the whole call reads it: not inside a string or an expression.
  const argument = callArguments(doc, call.open)[index] ?? '';
  if (argument.trim().toLowerCase() !== word || !takesBoolean(entry, index)) return null;
  if (FORMULA_KEYWORDS.has(word)) return [];
  const values = ['TRUE', 'FALSE'].filter((value) => value.toLowerCase().startsWith(word));
  return values.length > 0 ? values.map((label) => ({ label, type: 'constant' })) : null;
}

/**
 * How close a name is to what was typed, closest first: the case first, then how much of the name
 * it is — the name as typed, a name that holds it as typed, the name in another case, then a name
 * that holds it in another case. Names may differ only in case, and the one typed as it is spelt
 * must not lose to a look-alike listed before it.
 *
 * @param name - The suggestion's name.
 * @param typed - What was typed, as typed.
 * @returns 0 to 3.
 */
const closeness = (name: string, typed: string): number =>
  (name.includes(typed) ? 0 : 2) + (name.toLowerCase() === typed.toLowerCase() ? 0 : 1);

/**
 * The suggestions that go in as a `[token]`: the columns, then the shared formulas, whose name
 * matches what was typed — ordered by {@link closeness}, so a name in the case typed comes first. A
 * column name more than one table has reads with its table.
 *
 * @param suggestions - What to offer, and the token a pick goes in as; none offers nothing.
 * @param matches - Whether a name matches what was typed.
 * @param typed - What was typed, as typed.
 * @param inBracket - Whether the caret is inside a `[` token, whose `]` the pick takes in.
 * @returns The suggestions.
 */
function tokenOptions(
  suggestions: FormulaSuggestions | undefined,
  matches: (name: string) => boolean,
  typed: string,
  inBracket: boolean,
): Completion[] {
  if (!suggestions) return [];
  const { columns, sharedFormulas, tokenForColumn, tokenForSharedFormula } = suggestions;
  const counts = new Map<string, number>();
  columns.forEach((c) => counts.set(c.name, (counts.get(c.name) ?? 0) + 1));
  // The token is named once picked, for the entry picked: names repeat across tables, and
  // `[Country ID]` alone binds whichever table's was listed last.
  const putIn =
    (token: () => string) =>
    (view: EditorView, _completion: Completion, from: number, to: number) => {
      const end = inBracket && view.state.doc.sliceString(to, to + 1) === ']' ? to + 1 : to;
      const text = `[${token()}]`;
      view.dispatch({
        changes: { from, to: end, insert: text },
        selection: { anchor: from + text.length },
      });
    };
  return [
    ...columns
      .filter((c) => matches(c.name))
      .map((c) => ({
        label: c.name,
        detail: (counts.get(c.name) ?? 0) > 1 && c.table ? c.table : undefined,
        type: c.type,
        apply: putIn(() => tokenForColumn(c)),
      })),
    ...sharedFormulas
      .filter((f) => matches(f.name))
      .map((f) => ({
        label: f.name,
        type: 'shared',
        apply: putIn(() => tokenForSharedFormula(f)),
      })),
    // A stable sort: the same closeness keeps the columns-then-formulas order.
  ].sort((a, b) => closeness(a.label, typed) - closeness(b.label, typed));
}

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * The right panel's data-type icon for a column — Text, Numerical or Date — as plain SVG.
 *
 * @param type - The column's type.
 * @returns The icon as an SVG element.
 */
function typeMark(type: FormulaColumn['type']): SVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  const attributes = { width: '16', height: '16', viewBox: '0 0 16 16', fill: 'none' };
  Object.entries(attributes).forEach(([name, value]) => svg.setAttribute(name, value));
  COLUMN_TYPE_ICON_SHAPES[columnTypeIconKey(type)].forEach(({ d, evenOdd }) => {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', d);
    path.setAttribute('fill', 'currentColor');
    if (evenOdd) {
      path.setAttribute('fill-rule', 'evenodd');
      path.setAttribute('clip-rule', 'evenodd');
    }
    svg.append(path);
  });
  return svg;
}

/**
 * The right panel's fx icon for a function or a shared formula, as plain SVG.
 *
 * @returns The icon as an SVG element.
 */
function fxMark(): SVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  const attributes = {
    width: '16',
    height: '16',
    viewBox: FX_ICON_VIEW_BOX,
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': String(FX_ICON_STROKE_WIDTH),
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
  };
  Object.entries(attributes).forEach(([name, value]) => svg.setAttribute(name, value));
  FX_ICON_STROKES.forEach((d) => {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', d);
    svg.append(path);
  });
  return svg;
}

/**
 * The suggestion's leading mark — the same one the right panel shows for that kind of item.
 *
 * @param completion - The suggestion.
 * @returns The mark.
 */
function renderMark(completion: Completion): Node {
  const mark = document.createElement('span');
  markedCompletions.set(mark, completion);
  const type = completion.type ?? 'function';
  if (type === 'constant') {
    // A value has no mark in the right panel: the empty box keeps its name in line with the rest.
    mark.className = `${MARK_CLASS} cm-suggestion-type`;
    return mark;
  }
  if (type === 'function' || type === 'shared') {
    mark.className = `${MARK_CLASS} cm-suggestion-fx${
      type === 'shared' ? ' cm-suggestion-shared' : ''
    }`;
    mark.append(fxMark());
    return mark;
  }
  mark.className = `${MARK_CLASS} cm-suggestion-type`;
  mark.append(
    typeMark(type === 'text' || type === 'datetime' || type === 'measure' ? type : 'numeric'),
  );
  return mark;
}

/**
 * The suggestion's description, which the theme shows under it.
 *
 * @param completion - The suggestion.
 * @returns The description, or `null` when the suggestion has none.
 */
function renderDescription(completion: Completion): Node | null {
  const text = descriptions.get(completion);
  if (!text) return null;
  const description = document.createElement('div');
  description.className = 'cm-suggestion-description';
  description.textContent = text;
  return description;
}
