import { type Extension } from '@codemirror/state';
import { hoverTooltip, type Tooltip } from '@codemirror/view';

import { fieldParts, tokenizeFormula } from '../../core/formula-highlight';
import { formatSignature, parseParams } from '../../core/function-catalog';
import { tokens as T } from '../../tokens';
import type { FunctionEntry } from '../../types';
import { FIELD_BRACKET_STYLE, FIELD_CHIP_STYLE, SYNTAX_STYLE } from './jaql-language';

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
 * `NAME( <param>, [optional] )` — the first form, as the catalogue writes it.
 *
 * @param entry - The catalogue entry.
 * @returns The keyword followed by its first signature's parameters, or by `()` when it has none.
 */
export function signatureText(entry: FunctionEntry): string {
  return formatSignature(entry);
}

/**
 * The catalogue's own example, or one synthesised from the notation when it carries none.
 *
 * @param entry - The catalogue entry.
 * @returns The entry's example, or a call with sample arguments chosen from its parameter names.
 */
export function exampleText(entry: FunctionEntry): string {
  if (entry.example) return entry.example;
  const args = parseParams(entry.signatures[0]?.params ?? '').map((p) => {
    if (/measure|field|value|column|expression|aggregation/i.test(p.name)) return '[Total Revenue]';
    if (/^k$|percent|quantile/i.test(p.name)) return '0.9';
    if (/^n$|digits|length|power|divisor/i.test(p.name)) return '3';
    return p.name;
  });
  return `${entry.name}(${args.join(', ')})`;
}

/**
 * A field's bracket, a shade lighter than its name, as in the editor's chip.
 *
 * @param text - `[`, `]`, or empty for a bracket the token lacks.
 * @returns The bracket as a span; an empty span when there is none.
 */
function dimBracket(text: string): HTMLElement {
  const el = document.createElement('span');
  el.textContent = text;
  Object.assign(el.style, FIELD_BRACKET_STYLE);
  return el;
}

/**
 * Fills `el` with a formula coloured as the editor colours it (see `FormulaText`, its React twin).
 *
 * @param el - The element to fill.
 * @param text - The formula.
 * @param notation - Reads the catalogue's notation instead of a formula.
 * @returns `el`.
 */
function appendFormula(el: HTMLElement, text: string, notation = false): HTMLElement {
  for (const { kind, text: run } of tokenizeFormula(text, notation)) {
    if (!kind) {
      el.appendChild(document.createTextNode(run));
      continue;
    }
    const span = document.createElement('span');
    if (kind === 'field') {
      const { open, name, close } = fieldParts(run);
      span.append(dimBracket(open), name, dimBracket(close));
    } else {
      span.textContent = run;
    }
    Object.assign(span.style, kind === 'field' ? FIELD_CHIP_STYLE : SYNTAX_STYLE[kind]);
    el.appendChild(span);
  }
  return el;
}

const overline = (label: string): HTMLElement => {
  const el = document.createElement('div');
  el.textContent = label;
  el.style.cssText = `font-family:${T.fontUi};font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:${T.textTertiary}`;
  return el;
};

/**
 * Builds the function signature card DOM (shared shape with the list hover card).
 *
 * @param entry - The function to describe.
 * @returns The card: signature and description, the arguments when there are any, and an example.
 */
export function buildFunctionCardDom(entry: FunctionEntry): HTMLElement {
  const root = document.createElement('div');
  root.style.cssText = 'width:340px';

  const head = document.createElement('div');
  head.style.cssText = `padding:12px 14px;border-bottom:1px solid ${T.borderSubtle}`;
  const sig = document.createElement('div');
  sig.style.cssText = `font-family:${T.fontCode};font-size:13px;color:${T.textPrimary}`;
  appendFormula(sig, signatureText(entry), true);
  const desc = document.createElement('div');
  desc.style.cssText = `margin-top:6px;font-family:${T.fontUi};font-size:12px;line-height:18px;color:${T.textSecondary}`;
  desc.textContent = entry.description;
  head.append(sig, desc);
  root.appendChild(head);

  const params = parseParams(entry.signatures[0]?.params ?? '');
  if (params.length > 0) {
    const args = document.createElement('div');
    args.style.cssText = `padding:10px 14px;border-bottom:1px solid ${T.borderSubtle}`;
    args.appendChild(overline('Arguments'));
    for (const p of params) {
      const row = document.createElement('div');
      row.style.cssText = `margin-top:6px;font-family:${T.fontCode};font-size:12px;color:${T.textPrimary}`;
      row.textContent = p.optional ? `${p.name} (optional)` : p.name;
      args.appendChild(row);
    }
    root.appendChild(args);
  }

  const ex = document.createElement('div');
  ex.style.cssText = `padding:10px 14px;background:${T.bgSubtle}`;
  ex.appendChild(overline('Example'));
  const code = document.createElement('div');
  code.style.cssText = `margin-top:8px;font-family:${T.fontCode};font-size:12px;color:${T.textPrimary}`;
  appendFormula(code, exampleText(entry));
  ex.appendChild(code);
  root.appendChild(ex);

  return root;
}

/**
 * CodeMirror 6 hover tooltip: hovering a known function name shows its signature, description,
 * arguments, and a worked example — the same card the Functions list shows on row hover.
 *
 * @param getCatalog - Returns the current function catalogue; read on every hover, so it never goes
 *   stale.
 * @returns The hover-tooltip extension.
 */
export function functionHover(getCatalog: () => FunctionEntry[]): Extension {
  return hoverTooltip(
    (view, pos): Tooltip | null => {
      const text = view.state.doc.toString();
      const w = wordAt(text, pos);
      if (!w) return null;
      const entry = getCatalog().find((e) => e.name.toLowerCase() === w.word.toLowerCase());
      if (!entry) return null;
      return {
        pos: w.from,
        end: w.to,
        above: true,
        create: () => ({ dom: buildFunctionCardDom(entry) }),
      };
    },
    { hoverTime: 200 },
  );
}
