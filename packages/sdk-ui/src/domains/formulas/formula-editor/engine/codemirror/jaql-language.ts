import {
  HighlightStyle,
  LanguageSupport,
  StreamLanguage,
  syntaxHighlighting,
} from '@codemirror/language';
import { type Extension } from '@codemirror/state';
import { Tag } from '@lezer/highlight';

import { type FormulaTokenKind, readFormulaToken } from '../../core/formula-highlight';
import { tokens as T } from '../../tokens';

/**
 * How each kind of formula token is coloured — the one source for the editor and for every formula
 * shown outside it (hover cards, tooltips, previews). Fields are chips instead, styled by the theme.
 */
export const SYNTAX_STYLE: Record<
  Exclude<FormulaTokenKind, 'field'>,
  { color: string; fontWeight?: string; textTransform?: 'uppercase' }
> = {
  // Function names read in capitals however they were typed (`sum`, `Avg`): what is stored is left
  // as written.
  fn: { color: T.syntaxFunction, fontWeight: '400', textTransform: 'uppercase' },
  // CASE's words and the logical operators read in dark cyan, as TRUE and FALSE do, apart from the
  // functions they join.
  keyword: { color: T.syntaxBoolean, fontWeight: '400', textTransform: 'uppercase' },
  number: { color: T.syntaxNumber },
  boolean: { color: T.syntaxBoolean },
  string: { color: T.syntaxString },
  // Operators read in the primary text colour, like the rest of the formula's plain text.
  operator: { color: T.textPrimary },
  paren: { color: T.syntaxFunction },
};

/**
 * A field in a formula shown outside the editor: the editor's column chip, at text size. String
 * values only, so it can be assigned to a DOM element's style as it is. The chip's sides are drawn
 * as brackets by two edge elements ({@link FIELD_CHIP_EDGE_STYLE}) rather than by its own border.
 */
export const FIELD_CHIP_STYLE = {
  position: 'relative',
  display: 'inline-flex',
  alignItems: 'center',
  gap: '4px',
  margin: '0 3px',
  padding: '2px 10px',
  borderRadius: '1.5px',
  background: T.chipBg,
  color: T.syntaxField,
  fontSize: '12px',
  lineHeight: '16px',
  whiteSpace: 'nowrap',
} as const;

/**
 * One of a chip's two bracket edges: a thin line down the side with short serifs at the top and
 * bottom. Placed `left` or `right` by {@link FIELD_CHIP_EDGE_LEFT} / {@link FIELD_CHIP_EDGE_RIGHT}.
 */
export const FIELD_CHIP_EDGE_STYLE = {
  position: 'absolute',
  top: '0',
  bottom: '0',
  // Wide enough for a bracket's arms, so each edge reads as `[` or `]`.
  width: '5px',
  boxSizing: 'border-box',
  border: `1px solid ${T.chipBorderActive}`,
  pointerEvents: 'none',
} as const;

/** The left bracket edge's placement. */
export const FIELD_CHIP_EDGE_LEFT = {
  left: '0',
  borderRight: 'none',
  // The chip's rounded corners, followed by the bracket's outer ones.
  borderRadius: '1.5px 0 0 1.5px',
} as const;

/** The right bracket edge's placement. */
export const FIELD_CHIP_EDGE_RIGHT = {
  right: '0',
  borderLeft: 'none',
  borderRadius: '0 1.5px 1.5px 0',
} as const;

/**
 * A field's brackets as text, inside its chip: not shown, because the chip's bracket edges stand for
 * them, but kept in the text — a copied formula keeps its brackets, as `display: none` would not.
 */
export const FIELD_BRACKET_STYLE = {
  position: 'absolute',
  width: '1px',
  height: '1px',
  margin: '-1px',
  padding: 0,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
  border: 0,
} as const;

/**
 * Custom highlight tags for the JAQL formula language.
 */
const jaqlTag = {
  fn: Tag.define(),
  keyword: Tag.define(),
  field: Tag.define(),
  number: Tag.define(),
  boolean: Tag.define(),
  string: Tag.define(),
  operator: Tag.define(),
  paren: Tag.define(),
};

const jaqlStreamLanguage = StreamLanguage.define<Record<string, never>>({
  name: 'jaql',
  startState: () => ({}),
  token(stream) {
    const { kind, end } = readFormulaToken(stream.string, stream.pos);
    stream.pos = end;
    return kind;
  },
  tokenTable: jaqlTag,
});

const jaqlHighlightStyle = HighlightStyle.define([
  { tag: jaqlTag.fn, ...SYNTAX_STYLE.fn },
  { tag: jaqlTag.keyword, ...SYNTAX_STYLE.keyword },
  { tag: jaqlTag.field, color: T.syntaxField },
  { tag: jaqlTag.number, ...SYNTAX_STYLE.number },
  { tag: jaqlTag.boolean, ...SYNTAX_STYLE.boolean },
  { tag: jaqlTag.string, ...SYNTAX_STYLE.string },
  { tag: jaqlTag.operator, ...SYNTAX_STYLE.operator },
  { tag: jaqlTag.paren, ...SYNTAX_STYLE.paren },
]);

/**
 * The JAQL language + highlighting extensions for CodeMirror 6.
 */
export const jaqlLanguage: Extension = [
  new LanguageSupport(jaqlStreamLanguage),
  syntaxHighlighting(jaqlHighlightStyle),
];
