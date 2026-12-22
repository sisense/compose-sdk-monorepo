import { type Extension, type Line, Prec, RangeSetBuilder, type Text } from '@codemirror/state';
import {
  Decoration,
  type DecorationSet,
  EditorView,
  keymap,
  type PluginValue,
  ViewPlugin,
  type ViewUpdate,
  WidgetType,
} from '@codemirror/view';

import { fieldTokens } from '../../core/formula-highlight';

/**
 * How one token should read: which family it belongs to, and whether it carries a filter.
 */
export interface ChipLook {
  /** `column` reads the same aggregated or not; `shared` is a formula defined elsewhere. */
  kind: 'column' | 'shared';
  hasFilter: boolean;
  /** The filter in words, for the funnel's tooltip. */
  filterText?: string;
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

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * The funnel drawn on a token that carries a filter — the only place a filter shows in the line.
 *
 * @param text - The filter in words, its tooltip; none when it cannot be said in a few words.
 * @returns A new funnel icon element, drawn in the chip's text colour.
 */
function filterMark(text?: string): SVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.classList.add('cm-field-chip-filter');
  if (text) {
    const title = document.createElementNS(SVG_NS, 'title');
    title.textContent = text;
    svg.appendChild(title);
  }
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', 'M4 5h16l-6 7v6l-4 2v-8L4 5z');
  svg.appendChild(path);
  return svg;
}

/**
 * Renders a `[Field Name]` token as an atomic chip whose sides are drawn as brackets (see the editor
 * theme): the formula's syntax stays visible and matches what is copied, stored and written by the
 * AI. Every token reads the same — a chip with no leading mark — so the line stays quiet; whether a
 * column is aggregated, or a token is a shared formula, is carried by the name itself. Clicking
 * opens the token's card.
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
      other.look.hasFilter === this.look.hasFilter &&
      other.look.filterText === this.look.filterText
    );
  }

  toDOM(): HTMLElement {
    const chip = document.createElement('span');
    chip.className = `cm-field-chip cm-field-chip-${this.look.kind}`;
    chip.setAttribute('data-testid', 'csdk-formula-editor-token');
    chip.setAttribute('data-chip', this.name);
    const label = document.createElement('span');
    label.append(bracket('['), this.name, bracket(']'));
    chip.appendChild(label);
    if (this.look.hasFilter) chip.appendChild(filterMark(this.look.filterText));
    chip.addEventListener('mousedown', (event) => {
      event.preventDefault();
      event.stopPropagation();
      this.ctx.onChipClick(this.name, chip, this.from);
    });
    chip.addEventListener('mouseenter', () => this.ctx.onChipHover?.(this.name, chip, this.from));
    chip.addEventListener('mouseleave', () => this.ctx.onChipHoverEnd?.());
    return chip;
  }

  /**
   * Where the caret is drawn beside the chip: as tall as the chip's text line, so it centres on the
   * chip like it does on plain text, and past the chip's side margin, so it never rests on the
   * bracket edge.
   *
   * @param dom - The chip's element.
   * @param pos - 0 for the caret before the chip, the token's length for the caret after it.
   * @returns The caret's box.
   */
  coordsAt(dom: HTMLElement, pos: number) {
    const chip = dom.getBoundingClientRect();
    const label = (dom.firstElementChild ?? dom).getBoundingClientRect();
    const margin = parseFloat(getComputedStyle(dom).marginLeft) || 0;
    const x = pos === 0 ? chip.left - margin : chip.right + margin;
    return { left: x, right: x, top: label.top, bottom: label.bottom };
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

/** The chips, which are the editor's atomic ranges, and everything drawn: chips and the token in progress. */
interface ChipDecorations {
  chips: DecorationSet;
  all: DecorationSet;
}

/**
 * A chip for every token that names a column, but the one the caret is in. That one stays text, so
 * a name being typed never looks finished and the caret can move inside it — but it is drawn as a
 * chip, its brackets unseen, so what is being typed already reads as a token; it becomes a real
 * chip once the caret leaves, as when a suggestion is picked. A name no column has, such as the typo
 * `[Revena]`, stays plain text once the caret is out of it, until it names a column. A chip is
 * atomic, so the caret cannot enter one afterwards.
 *
 * @param view - The editor.
 * @param ctx - How each token reads, and its handlers.
 * @returns The chips — also the editor's atomic ranges — and all that is drawn.
 */
function buildChipDecorations(view: EditorView, ctx: ChipContext): ChipDecorations {
  const chips = new RangeSetBuilder<Decoration>();
  const all = new RangeSetBuilder<Decoration>();
  const caret = view.state.selection.main.head;
  // Read as the editor colours each line: brackets inside a text value are the text's own, so they
  // make no chip and hide no token after them.
  for (const line of visibleLines(view.state.doc, view.visibleRanges)) {
    for (const { name, closed, from, to } of fieldTokens(line.text)) {
      if (!closed) continue;
      const start = line.from + from;
      const end = line.from + to;
      // The caret inside a token, or a token with no name yet — an empty `[]` is a chip waiting for
      // its name, whether or not the caret has stepped past its `]`.
      if ((start < caret && caret < end) || name === '') {
        // A chip, brackets unseen: the token stays text so the caret moves in it, drawn as the chip
        // it will become, with its two bracket characters taking no room.
        all.add(start, end, Decoration.mark({ class: 'cm-field-chip-editing' }));
        all.add(start, start + 1, Decoration.mark({ class: 'cm-field-chip-editing-bracket' }));
        all.add(end - 1, end, Decoration.mark({ class: 'cm-field-chip-editing-bracket' }));
        continue;
      }
      const look = ctx.describe(name);
      if (!look) continue;
      const chip = Decoration.replace({ widget: new FieldChipWidget(name, look, start, ctx) });
      chips.add(start, end, chip);
      all.add(start, end, chip);
    }
  }
  return { chips: chips.finish(), all: all.finish() };
}

/**
 * The lines in view, each once and in order: two visible ranges can share a line, as around a fold.
 *
 * @param doc - The document.
 * @param ranges - The visible ranges, in order (`EditorView.visibleRanges`).
 * @returns The lines the ranges cover.
 */
export function visibleLines(doc: Text, ranges: readonly { from: number; to: number }[]): Line[] {
  const lines: Line[] = [];
  let next = 1;
  for (const { from, to } of ranges) {
    const last = doc.lineAt(to).number;
    for (let n = Math.max(doc.lineAt(from).number, next); n <= last; n += 1) {
      lines.push(doc.line(n));
    }
    next = last + 1;
  }
  return lines;
}

/**
 * Whether the `[` at `pos` opens a token, read as the editor colours its line: one inside a text
 * value opens none.
 *
 * @param view - The editor.
 * @param pos - The offset of a `[` in the document.
 * @returns `true` when a token starts there.
 */
function opensToken(view: EditorView, pos: number): boolean {
  const line = view.state.doc.lineAt(pos);
  return fieldTokens(line.text).some(({ from }) => line.from + from === pos);
}

/**
 * Whether text ends inside a token being named, read as the editor colours it: a `[` inside a text
 * value opens none, and a quote inside a token ends none.
 *
 * @param text - The line up to the caret.
 * @returns `true` when the caret is inside an open `[`.
 */
function endsInToken(text: string): boolean {
  const tokens = fieldTokens(text);
  const last = tokens[tokens.length - 1];
  return !!last && !last.closed && last.to === text.length;
}

/**
 * A `[` typed inside a token being named is not another token: it is dropped, so `[[Revenue]]` is
 * never made by typing `[` into the chip waiting for its name.
 */
const tokenInput = EditorView.inputHandler.of((view, from, to, text) => {
  if (text !== '[' || from !== to) return false;
  const line = view.state.doc.lineAt(from);
  return endsInToken(line.text.slice(0, from - line.from));
});

/**
 * Backspace in a token with no name yet takes the whole `[]` away — from between its brackets or
 * from just after them — rather than one bracket at a time. A `[]` in a text value is not a token.
 */
const tokenBackspace = keymap.of([
  {
    key: 'Backspace',
    run: (view) => {
      const { main } = view.state.selection;
      if (!main.empty) return false;
      const head = main.head;
      const read = (from: number, to: number) =>
        view.state.doc.sliceString(Math.max(0, from), Math.min(view.state.doc.length, to));
      const between = read(head - 1, head + 1) === '[]';
      const after = read(head - 2, head) === '[]';
      if (!between && !after) return false;
      const from = between ? head - 1 : head - 2;
      if (!opensToken(view, from)) return false;
      view.dispatch({
        changes: { from, to: from + 2 },
        selection: { anchor: from },
        userEvent: 'delete.backward',
      });
      return true;
    },
  },
]);

/**
 * CodeMirror extension that turns `[Field]` tokens that name a column into interactive chips — all
 * but the one the caret is in, which stays text while it is typed, drawn with a chip's fill.
 *
 * @param getCtx - Returns the current chip context; read on every redraw, so it never goes stale.
 * @returns A view plugin that draws the chips and makes each one an atomic range.
 */
export function fieldChips(getCtx: () => ChipContext): Extension {
  const chipPlugin = ViewPlugin.fromClass(
    class implements PluginValue {
      decorations: ChipDecorations;

      constructor(view: EditorView) {
        this.decorations = buildChipDecorations(view, getCtx());
      }

      update(update: ViewUpdate): void {
        this.decorations = buildChipDecorations(update.view, getCtx());
      }
    },
    {
      decorations: (value) => value.decorations.all,
      provide: (plug) =>
        EditorView.atomicRanges.of(
          (view) => view.plugin(plug)?.decorations.chips ?? Decoration.none,
        ),
    },
  );
  return [chipPlugin, Prec.high([tokenInput, tokenBackspace])];
}
