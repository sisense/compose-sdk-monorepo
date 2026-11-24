import type { EditorState } from '@codemirror/state';
import type { TooltipView } from '@codemirror/view';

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
 * A tooltip box for a function's card. Never cut to the room CodeMirror finds for it: a card the
 * editor's frame cannot hold runs past it, on the side CodeMirror picks.
 *
 * @param host - Fills the box.
 * @param spec - What the card shows; `null` leaves the box empty until an update fills it.
 * @param next - Read on every editor update while the box is up: a new spec shows the card again.
 * @returns The tooltip view.
 */
export function functionCardView(
  host: FunctionCardHost,
  spec: FunctionCardSpec | null,
  next?: (state: EditorState) => FunctionCardSpec | null,
): TooltipView {
  const dom = document.createElement('div');
  let shown = spec;
  if (shown) host.show(dom, shown);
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
    destroy: () => host.hide(dom),
  };
}
