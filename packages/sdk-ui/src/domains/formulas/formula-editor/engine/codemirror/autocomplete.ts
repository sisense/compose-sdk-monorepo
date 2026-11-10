import {
  autocompletion,
  type Completion,
  type CompletionContext,
  type CompletionResult,
} from '@codemirror/autocomplete';
import { type Extension } from '@codemirror/state';
import { type EditorView } from '@codemirror/view';

import { columnGlyph } from '../../core/column-browser';
import type { FormulaColumn, FunctionEntry } from '../../types';

/** A function's description, read out under the suggestion while it is the active one. */
const descriptions = new WeakMap<Completion, string>();

/**
 * Context-aware autocomplete for the JAQL formula language.
 * - Inside a `[ ... ]` token: columns only.
 * - Elsewhere: functions + columns (substring match).
 *
 * Each suggestion leads with the mark the right panel gives it — `fx` for a function, the type glyph
 * for a column, a teal `fx` for a shared formula — so one mixed list still reads by kind; the active
 * one shows its description underneath, in place of a second tooltip beside the list.
 *
 * Getters are used so the source always reads the latest catalog/columns without reconfiguring
 * the editor.
 *
 * @param getCatalog - Returns the functions to offer; they are listed only outside a bracket token.
 * @param getColumns - Returns the columns to offer, both inside a bracket token and elsewhere.
 * @returns The autocompletion extension.
 */
export function jaqlAutocomplete(
  getCatalog: () => FunctionEntry[],
  getColumns: () => FormulaColumn[],
): Extension {
  const source = (context: CompletionContext): CompletionResult | null => {
    const columns = getColumns();
    const catalog = getCatalog();

    // Inside a bracket token?
    const bracket = context.matchBefore(/\[[^\]\n]*/);
    if (bracket) {
      const typed = bracket.text.slice(1).toLowerCase();
      const options: Completion[] = columns
        .filter((c) => c.name.toLowerCase().includes(typed))
        .map((c) => ({
          label: c.name,
          type: columnCompletionType(c),
          apply: (view: EditorView, _completion: Completion, _from: number, to: number) => {
            const nextChar = view.state.doc.sliceString(to, to + 1);
            const end = nextChar === ']' ? to + 1 : to;
            view.dispatch({
              changes: { from: bracket.from, to: end, insert: `[${c.name}]` },
              selection: { anchor: bracket.from + c.name.length + 2 },
            });
          },
        }));
      return { from: bracket.from, options, filter: false };
    }

    // A bare word -> functions + columns
    const word = context.matchBefore(/[A-Za-z_][A-Za-z0-9_]*/);
    if (!word || (word.from === word.to && !context.explicit)) return null;
    const typed = word.text.toLowerCase();

    const fnOptions: Completion[] = catalog
      .filter((f) => f.name.toLowerCase().includes(typed))
      .map((f) => {
        const option: Completion = {
          label: f.name,
          type: 'function',
          apply: (view: EditorView, _completion: Completion, from: number, to: number) => {
            view.dispatch({
              changes: { from, to, insert: `${f.name}()` },
              selection: { anchor: from + f.name.length + 1 },
            });
          },
        };
        if (f.description) descriptions.set(option, f.description);
        return option;
      });

    const columnOptions: Completion[] = columns
      .filter((c) => c.name.toLowerCase().includes(typed))
      .map((c) => ({
        label: c.name,
        type: columnCompletionType(c),
        apply: `[${c.name}]`,
      }));

    return { from: word.from, options: [...fnOptions, ...columnOptions], filter: false };
  };

  return autocompletion({
    override: [source],
    activateOnTyping: true,
    icons: false,
    addToOptions: [
      { render: renderMark, position: 20 },
      { render: renderDescription, position: 100 },
    ],
  });
}

/**
 * A column suggestion's `type`: `shared` for a shared formula's token, `measure` for an aggregated
 * one — it answers with a number, whatever it reads — and otherwise its column type.
 *
 * @param column - The column suggested.
 * @returns The suggestion's type.
 */
function columnCompletionType(column: FormulaColumn): string {
  if (column.sharedFormula) return 'shared';
  return column.aggregation?.fn ? 'measure' : column.type;
}

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * The right panel's calendar, for a date column.
 *
 * @returns The calendar as an SVG element.
 */
function calendarMark(): SVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  const attributes = {
    width: '10',
    height: '10',
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': '1.7',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
  };
  Object.entries(attributes).forEach(([name, value]) => svg.setAttribute(name, value));
  const rect = document.createElementNS(SVG_NS, 'rect');
  Object.entries({ x: '4', y: '5', width: '16', height: '15', rx: '2' }).forEach(([name, value]) =>
    rect.setAttribute(name, value),
  );
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', 'M4 10h16M8 3v4M16 3v4');
  svg.append(rect, path);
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
  const type = completion.type ?? 'function';
  if (type === 'function' || type === 'shared') {
    mark.className = `cm-suggestion-fx${type === 'shared' ? ' cm-suggestion-shared' : ''}`;
    mark.textContent = 'fx';
    return mark;
  }
  mark.className = 'cm-suggestion-type';
  if (type === 'datetime') mark.append(calendarMark());
  else mark.textContent = columnGlyph(type === 'text' || type === 'measure' ? type : 'numeric');
  return mark;
}

/**
 * The suggestion's description, shown by the theme under the active suggestion only.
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
