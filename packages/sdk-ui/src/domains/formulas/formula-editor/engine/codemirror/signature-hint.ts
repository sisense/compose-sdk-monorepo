import { type Extension, StateField } from '@codemirror/state';
import { showTooltip, type Tooltip } from '@codemirror/view';

import { parseParams } from '../../core/function-catalog';
import { tokens as T } from '../../tokens';
import type { FunctionEntry } from '../../types';

/**
 * Finds the function call that encloses the cursor by walking the text before it, and the
 * index of the argument the cursor is currently in (by comma count at the enclosing depth).
 *
 * @param before - The document text from its start up to the cursor.
 * @returns The name of the innermost unclosed call and the zero-based index of the argument the
 *   cursor is in, or `null` when the cursor is not inside a named call.
 */
function findEnclosingCall(before: string): { name: string; argIndex: number } | null {
  let depth = 0;
  let argIndex = 0;
  let i = before.length - 1;
  for (; i >= 0; i--) {
    const ch = before[i];
    // A `[…]` token is a name, whatever it holds: `[Cost (USD)]` opens and closes no call.
    if (ch === ']' && before.lastIndexOf('[', i) >= 0) i = before.lastIndexOf('[', i);
    else if (ch === ')') depth++;
    else if (ch === '(') {
      if (depth === 0) break;
      depth--;
    } else if (ch === ',' && depth === 0) {
      argIndex++;
    }
  }
  if (i < 0) return null;
  // read the identifier immediately before the "("
  let j = i - 1;
  while (j >= 0 && /\s/.test(before[j])) j--;
  const end = j + 1;
  while (j >= 0 && /[A-Za-z0-9_]/.test(before[j])) j--;
  const name = before.slice(j + 1, end);
  return name ? { name, argIndex } : null;
}

/**
 * A CodeMirror 6 extension that shows a signature/parameter hint while the cursor is inside a
 * known function call, highlighting the active argument.
 *
 * @param getCatalog - Returns the current function catalogue; read whenever the hint is rebuilt, so
 *   it never goes stale.
 * @returns A state field that provides the hint tooltip, updated as the text or the cursor changes.
 */
export function signatureHint(getCatalog: () => FunctionEntry[]): Extension {
  const build = (before: string): Tooltip | null => {
    const call = findEnclosingCall(before);
    if (!call) return null;
    const entry = getCatalog().find((e) => e.name.toLowerCase() === call.name.toLowerCase());
    const params = parseParams(entry?.signatures[0]?.params ?? '');
    if (!entry || params.length === 0) return null;

    return {
      pos: before.length,
      above: true,
      create: () => {
        const dom = document.createElement('div');
        dom.className = 'cm-sig-tooltip';

        const sig = document.createElement('div');
        sig.style.fontFamily = T.fontCode;
        sig.style.fontWeight = '600';
        sig.style.color = T.textStrong;
        sig.appendChild(document.createTextNode(`${entry.name}(`));
        params.forEach((param, index) => {
          if (index > 0) sig.appendChild(document.createTextNode(', '));
          const span = document.createElement('span');
          span.textContent = param.optional ? `${param.name}?` : param.name;
          if (index === call.argIndex) {
            span.style.color = T.syntaxField;
            span.style.fontWeight = '700';
          }
          sig.appendChild(span);
        });
        sig.appendChild(document.createTextNode(')'));

        const desc = document.createElement('div');
        desc.style.color = T.textSecondary;
        desc.style.fontSize = '11px';
        desc.style.marginTop = '4px';
        desc.textContent = entry.description;

        dom.appendChild(sig);
        dom.appendChild(desc);
        return { dom };
      },
    };
  };

  return StateField.define<Tooltip | null>({
    create: (state) => build(state.doc.sliceString(0, state.selection.main.head)),
    update(value, tr) {
      if (!tr.docChanged && !tr.selection) return value;
      const pos = tr.state.selection.main.head;
      return build(tr.state.doc.sliceString(0, pos));
    },
    provide: (f) => showTooltip.from(f),
  });
}
