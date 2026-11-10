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
  { color: string; fontWeight?: string }
> = {
  fn: { color: T.syntaxFunction, fontWeight: '600' },
  number: { color: T.syntaxNumber },
  string: { color: T.syntaxString },
  operator: { color: T.syntaxOperator },
  paren: { color: T.syntaxFunction },
};

/**
 * A field in a formula shown outside the editor: the editor's column chip, at text size. String
 * values only, so it can be assigned to a DOM element's style as it is.
 */
export const FIELD_CHIP_STYLE = {
  display: 'inline-flex',
  alignItems: 'center',
  padding: '0 5px',
  borderRadius: '3px',
  background: T.syntaxFieldBg,
  border: `1px solid ${T.syntaxFieldBorder}`,
  color: T.syntaxField,
  fontSize: '11px',
} as const;

/**
 * A field's brackets, inside its chip: a shade lighter than the name, in the editor and outside it.
 */
export const FIELD_BRACKET_STYLE = { opacity: '0.55' } as const;

/**
 * Custom highlight tags for the JAQL formula language.
 */
const jaqlTag = {
  fn: Tag.define(),
  field: Tag.define(),
  number: Tag.define(),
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
  { tag: jaqlTag.field, color: T.syntaxField },
  { tag: jaqlTag.number, ...SYNTAX_STYLE.number },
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
