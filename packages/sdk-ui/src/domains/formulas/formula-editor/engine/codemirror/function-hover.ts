import { type Extension } from '@codemirror/state';
import { closeHoverTooltips, type EditorView, hoverTooltip, type Tooltip } from '@codemirror/view';

import { callArguments, callForm } from '../../core/function-catalog';
import type { FormulaColumn, FunctionEntry } from '../../types';
import { type CardHold, type FunctionCardHost, functionCardView } from './function-card-host';
import { dismissCard, typedCallAt } from './signature-hint';

/**
 * Identifier boundaries around `pos`.
 *
 * @param text - The whole document.
 * @param pos - Document offset to look around.
 * @returns The identifier touching `pos` with its start and end offsets, or `null` when there is
 *   none.
 */
function wordAt(text: string, pos: number): { from: number; to: number; word: string } | null {
  const isId = (c: string) => /[A-Za-z0-9_]/.test(c);
  let a = pos;
  let b = pos;
  while (a > 0 && isId(text[a - 1])) a--;
  while (b < text.length && isId(text[b])) b++;
  return a === b ? null : { from: a, to: b, word: text.slice(a, b) };
}

/**
 * What hovering a position shows: on a known function name, its card — the card the Functions list
 * shows on row hover — on the form the call there is written in. The name of the call being typed
 * shows none: the typing card is already up.
 *
 * @param getCatalog - Returns the current function catalogue; read on every hover, so it never goes
 *   stale.
 * @param getColumns - Returns the formula's columns: a call's first argument that is a date column
 *   is in a date form.
 * @param host - Renders the card into the box CodeMirror places.
 * @param hold - What a card does while the user selects its text, for the editor it shows in.
 * @returns The hover source: the card's tooltip at a position, or `null`.
 */
export function functionHoverSource(
  getCatalog: () => FunctionEntry[],
  getColumns: () => FormulaColumn[],
  host: FunctionCardHost,
  hold?: (view: EditorView) => CardHold,
): (view: EditorView, pos: number) => Tooltip | null {
  return (view, pos) => {
    const text = view.state.doc.toString();
    const w = wordAt(text, pos);
    if (!w) return null;
    const entry = getCatalog().find((e) => e.name.toLowerCase() === w.word.toLowerCase());
    if (!entry || typedCallAt(view.state) === w.from) return null;
    const open = /^\s*\(/.test(text.slice(w.to)) ? text.indexOf('(', w.to) : -1;
    const form = open < 0 ? 0 : callForm(entry, callArguments(text, open), getColumns());
    return {
      pos: w.from,
      end: w.to,
      create: () => functionCardView(host, { entry, form }, undefined, hold?.(view)),
    };
  };
}

/**
 * CodeMirror 6 hover tooltip for function names: {@link functionHoverSource} after a short rest. An
 * edit or a move of the caret closes it, for the card of the call being typed. After a press on its
 * text the card closes once the pointer leaves it, even back onto its name, and Escape closes it with
 * the typing card under it.
 *
 * @param getCatalog - Returns the current function catalogue.
 * @param getColumns - Returns the formula's columns.
 * @param host - Renders the card into the box CodeMirror places.
 * @returns The hover-tooltip extension.
 */
export function functionHover(
  getCatalog: () => FunctionEntry[],
  getColumns: () => FormulaColumn[],
  host: FunctionCardHost,
): Extension {
  return hoverTooltip(
    functionHoverSource(getCatalog, getColumns, host, (view) => ({
      // Escape keeps the typing card under it closed too, as the formula's own Escape does.
      release: (escape) =>
        view.dispatch({
          effects: escape ? [closeHoverTooltips, dismissCard.of(null)] : closeHoverTooltips,
        }),
    })),
    { hoverTime: 100, hideOnChange: true },
  );
}
