import type { EditorState } from '@codemirror/state';
import type { TooltipView } from '@codemirror/view';

import { pressCardText } from '../../components/hover-card';
import type { FunctionEntry } from '../../types';

/** What a function's card shows: the function, the form it opens on, the argument being typed. */
export interface FunctionCardSpec {
  entry: FunctionEntry;
  /** The form's index in `entry.signatures`. */
  form: number;
  /** The argument the caret is in, while a call is typed. */
  activeArg?: number;
  /** Whether that argument has something in it already, so the comma after it is what comes next. */
  argFilled?: boolean;
  /** Whether the comma after that argument is written already. */
  commaTyped?: boolean;
  /** Whether the call's `)` is written already. */
  closed?: boolean;
}

/**
 * Where the editor renders the function cards CodeMirror places. CodeMirror owns each card's box —
 * where it sits, when it goes — and the editor fills it with the React card, so the list, a name in
 * the formula and the call being typed all show the one card.
 */
export interface FunctionCardHost {
  /** Shows `spec` in `dom`, or shows it again after a change. */
  show: (dom: HTMLElement, spec: FunctionCardSpec) => void;
  /** `dom` is gone. */
  hide: (dom: HTMLElement) => void;
}

/**
 * How a card in the formula treats a press on its text (see `pressCardText`), which takes the focus
 * off the formula. While the pointer stays on the card after it and the focus is not back in the
 * formula, Escape is the card's: it would reach the dialog otherwise, and go a level up.
 */
export interface CardHold {
  /** A press on the card's text, before the formula loses the focus to it. */
  press?: () => void;
  /** The pointer left the card after the press, or Escape (`true`) was pressed. */
  release: (escape: boolean) => void;
}

/**
 * Waits for the user to be done with a card's text: the pointer leaving the card, or Escape.
 *
 * @param card - The card's box.
 * @param release - Called once: the pointer left the card, or Escape (`true`) was pressed.
 * @returns Stops waiting.
 */
function untilDone(card: HTMLElement, release: (escape: boolean) => void): () => void {
  const doc = card.ownerDocument;
  function stop() {
    card.removeEventListener('mouseleave', onLeave);
    doc.removeEventListener('keydown', onKey, true);
  }
  function onLeave() {
    stop();
    release(false);
  }
  function onKey(event: KeyboardEvent) {
    if (event.key !== 'Escape' || event.isComposing || event.defaultPrevented) return;
    // The focus back in the formula: its own keymap closes the cards, the typing card's included.
    if (doc.activeElement?.classList.contains('cm-content')) return;
    event.preventDefault();
    event.stopPropagation();
    stop();
    release(true);
  }
  card.addEventListener('mouseleave', onLeave);
  doc.addEventListener('keydown', onKey, true);
  return stop;
}

/**
 * A tooltip box for a function's card. Never cut to the room CodeMirror finds for it: a card the
 * editor's frame cannot hold runs past it, on the side CodeMirror picks.
 *
 * @param host - Fills the box.
 * @param spec - What the card shows; `null` leaves the box empty until an update fills it.
 * @param next - Read on every editor update while the box is up: a new spec shows the card again.
 * @param hold - What the card does while the user selects its text and the pointer stays on it.
 * @returns The tooltip view.
 */
export function functionCardView(
  host: FunctionCardHost,
  spec: FunctionCardSpec | null,
  next?: (state: EditorState) => FunctionCardSpec | null,
  hold?: CardHold,
): TooltipView {
  const dom = document.createElement('div');
  let shown = spec;
  if (shown) host.show(dom, shown);
  let stopWaiting = () => {};
  if (hold) {
    dom.addEventListener('pointerdown', (event) => {
      if (!pressCardText(dom, event)) return;
      hold.press?.();
      stopWaiting();
      stopWaiting = untilDone(dom, hold.release);
    });
  }
  return {
    dom,
    resize: false,
    update: next
      ? (update) => {
          const latest = next(update.state);
          if (latest && latest !== shown) {
            shown = latest;
            host.show(dom, latest);
          }
        }
      : undefined,
    destroy: () => {
      stopWaiting();
      host.hide(dom);
    },
  };
}
