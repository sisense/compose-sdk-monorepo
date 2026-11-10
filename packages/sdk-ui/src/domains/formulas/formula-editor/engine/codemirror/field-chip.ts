import { type Extension, RangeSetBuilder } from '@codemirror/state';
import {
  Decoration,
  type DecorationSet,
  EditorView,
  type PluginValue,
  ViewPlugin,
  type ViewUpdate,
  WidgetType,
} from '@codemirror/view';

/**
 * How one token should read: which family it belongs to, and whether it carries a filter.
 */
export interface ChipLook {
  /** `column` reads the same aggregated or not; `shared` is a formula defined elsewhere. */
  kind: 'column' | 'shared';
  hasFilter: boolean;
}

/**
 * Context the chip widget reads from (via a getter, so it never goes stale).
 */
export interface ChipContext {
  /** How the token named `name` reads, or `null` when no column has that name: it then stays text. */
  describe: (name: string) => ChipLook | null;
  onChipClick: (name: string, element: HTMLElement, from: number) => void;
  /** Pointer entered a chip — opens the field card (hover intent). */
  onChipHover?: (name: string, element: HTMLElement, from: number) => void;
  /** Pointer left a chip — schedules the field card to close. */
  onChipHoverEnd?: () => void;
}

/**
 * The funnel drawn on a token that carries a filter — the only place a filter shows in the line.
 *
 * @returns A new funnel icon element, drawn in the chip's text colour.
 */
function filterMark(): SVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.classList.add('cm-field-chip-filter');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', 'M4 5h16l-6 7v6l-4 2v-8L4 5z');
  svg.appendChild(path);
  return svg;
}

/**
 * Renders a `[Field Name]` token as an atomic chip that keeps its brackets, a shade lighter than the
 * name: the formula's syntax stays visible and matches what is copied, stored and written by the AI.
 * Every column reads the same — purple, no leading mark — so the line stays quiet; whether it is
 * aggregated is carried by the name itself. A shared formula is teal and carries `fx`, the one
 * distinction that earns its ink. Clicking opens the token's card.
 */
class FieldChipWidget extends WidgetType {
  constructor(
    readonly name: string,
    readonly look: ChipLook,
    readonly from: number,
    readonly ctx: ChipContext,
  ) {
    super();
  }

  eq(other: FieldChipWidget): boolean {
    return (
      other.name === this.name &&
      other.from === this.from &&
      other.look.kind === this.look.kind &&
      other.look.hasFilter === this.look.hasFilter
    );
  }

  toDOM(): HTMLElement {
    const chip = document.createElement('span');
    chip.className = `cm-field-chip cm-field-chip-${this.look.kind}`;
    chip.setAttribute('data-chip', this.name);
    if (this.look.kind === 'shared') {
      const glyph = document.createElement('span');
      glyph.className = 'cm-field-chip-glyph';
      glyph.textContent = 'fx';
      chip.appendChild(glyph);
    }
    const label = document.createElement('span');
    label.append(bracket('['), this.name, bracket(']'));
    chip.appendChild(label);
    if (this.look.hasFilter) chip.appendChild(filterMark());
    chip.addEventListener('mousedown', (event) => {
      event.preventDefault();
      event.stopPropagation();
      this.ctx.onChipClick(this.name, chip, this.from);
    });
    chip.addEventListener('mouseenter', () => this.ctx.onChipHover?.(this.name, chip, this.from));
    chip.addEventListener('mouseleave', () => this.ctx.onChipHoverEnd?.());
    return chip;
  }

  ignoreEvent(): boolean {
    return true;
  }
}

/**
 * A token's bracket, drawn a shade lighter than the name inside it.
 *
 * @param text - `[` or `]`.
 * @returns The bracket as a span.
 */
function bracket(text: string): HTMLElement {
  const el = document.createElement('span');
  el.className = 'cm-field-chip-bracket';
  el.textContent = text;
  return el;
}

/**
 * A chip for every token that names a column, but the one the caret is in. That one stays text —
 * coloured as a field by the language — so a name being typed never looks finished and the caret can
 * move inside it; it becomes a chip once the caret leaves, as when a suggestion is picked. A name no
 * column has, such as the typo `[Revena]`, stays text wherever the caret is, until it names a
 * column. A chip is atomic, so the caret cannot enter one afterwards.
 *
 * @param view - The editor.
 * @param ctx - How each token reads, and its handlers.
 * @returns The chips, which are also the editor's atomic ranges.
 */
function buildChipDecorations(view: EditorView, ctx: ChipContext): DecorationSet {
  const builder = new RangeSetBuilder<Decoration>();
  const caret = view.state.selection.main.head;
  const re = /\[([^\]\n]+)\]/g;
  for (const { from, to } of view.visibleRanges) {
    const text = view.state.doc.sliceString(from, to);
    let match: RegExpExecArray | null;
    while ((match = re.exec(text)) !== null) {
      const start = from + match.index;
      const end = start + match[0].length;
      if (start < caret && caret < end) continue;
      const name = match[1];
      const look = ctx.describe(name);
      if (!look) continue;
      builder.add(
        start,
        end,
        Decoration.replace({ widget: new FieldChipWidget(name, look, start, ctx) }),
      );
    }
  }
  return builder.finish();
}

/**
 * CodeMirror extension that turns `[Field]` tokens that name a column into interactive chips — all
 * but the one the caret is in, which stays text while it is typed.
 *
 * @param getCtx - Returns the current chip context; read on every redraw, so it never goes stale.
 * @returns A view plugin that draws the chips and makes each one an atomic range.
 */
export function fieldChips(getCtx: () => ChipContext): Extension {
  return ViewPlugin.fromClass(
    class implements PluginValue {
      decorations: DecorationSet;

      constructor(view: EditorView) {
        this.decorations = buildChipDecorations(view, getCtx());
      }

      update(update: ViewUpdate): void {
        this.decorations = buildChipDecorations(update.view, getCtx());
      }
    },
    {
      decorations: (value) => value.decorations,
      provide: (plug) =>
        EditorView.atomicRanges.of((view) => view.plugin(plug)?.decorations ?? Decoration.none),
    },
  );
}
