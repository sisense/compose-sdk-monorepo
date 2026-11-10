import { EditorView } from '@codemirror/view';

import { tokens as T } from '../../tokens';
import { FIELD_BRACKET_STYLE } from './jaql-language';

/**
 * CodeMirror 6 theme mapped to the formula-editor design tokens (Sisense DS 2.0.0), matching the
 * "Formula Editor States" handoff: a light-gray line-number gutter, purple field-chip pills, blue
 * function names, and a brand-tinted autocomplete dropdown.
 */
export const jaqlEditorTheme = EditorView.theme(
  {
    '&': {
      fontSize: '13px',
      color: T.textPrimary,
      backgroundColor: T.bgPrimary,
      height: '100%',
    },
    '&.cm-focused': { outline: 'none' },
    '.cm-scroller': {
      fontFamily: T.fontCode,
      lineHeight: '22px',
      overflow: 'auto',
      maxHeight: 'none',
      minHeight: '120px',
    },
    '.cm-scroller::-webkit-scrollbar': { width: '8px', height: '8px' },
    '.cm-scroller::-webkit-scrollbar-thumb': { background: 'transparent', borderRadius: '8px' },
    '.cm-scroller:hover::-webkit-scrollbar-thumb': { background: 'rgba(120,130,150,0.4)' },
    '.cm-content': { fontFamily: T.fontCode, padding: '10px 16px', caretColor: T.textPrimary },
    '.cm-line': { padding: '0' },

    // Line-number gutter — light gray fill, right-aligned mono numbers.
    '.cm-gutters': {
      backgroundColor: T.bgSubtle,
      border: 'none',
      borderRight: `1px solid ${T.borderSubtle}`,
      color: T.textDisabled,
      fontFamily: T.fontCode,
    },
    '.cm-lineNumbers .cm-gutterElement': { padding: '0 10px 0 12px', minWidth: '28px' },
    '.cm-activeLine': { backgroundColor: 'transparent' },
    '.cm-activeLineGutter': { backgroundColor: 'transparent' },
    '.cm-cursor': { borderLeftColor: T.textPrimary },
    '.cm-selectionBackground, &.cm-focused .cm-selectionBackground': { background: T.brand50 },

    // Token chips, brackets included. Every column reads the same purple; only a shared formula is
    // set apart, in teal with an `fx`.
    '.cm-field-chip': {
      display: 'inline-flex',
      alignItems: 'center',
      gap: '5px',
      borderRadius: '4px',
      padding: '1px 7px',
      margin: '0 1px',
      cursor: 'pointer',
      whiteSpace: 'nowrap',
    },
    '.cm-field-chip-glyph': {
      fontSize: '0.85em',
      lineHeight: 1,
      fontWeight: '700',
      fontStyle: 'italic',
    },
    '.cm-field-chip-filter': { width: '12px', height: '12px', marginLeft: '1px' },
    // The token's brackets, a shade lighter than its name: the syntax shows, and stays quiet.
    '.cm-field-chip-bracket': { opacity: FIELD_BRACKET_STYLE.opacity },

    '.cm-field-chip-column': {
      backgroundColor: T.syntaxFieldBg,
      color: T.syntaxField,
      border: `1px solid ${T.syntaxFieldBorder}`,
    },
    '.cm-field-chip-column:hover': {
      backgroundColor: T.syntaxFieldBgHover,
      borderColor: T.syntaxFieldGlyph,
    },

    '.cm-field-chip-shared': {
      backgroundColor: T.brand50,
      color: T.brand800,
      border: `1px solid ${T.brand}`,
    },
    '.cm-field-chip-shared:hover': { backgroundColor: T.brand100, borderColor: T.brandHover },

    // Autocomplete dropdown — the prototype's list: each suggestion's mark and name, and under the
    // active one its description; nothing opens beside the list.
    '.cm-tooltip': {
      border: `1px solid ${T.borderDefault}`,
      borderRadius: T.radiusModal,
      boxShadow: T.shadowMd,
      backgroundColor: T.bgPrimary,
      fontFamily: T.fontUi,
    },
    '.cm-tooltip.cm-tooltip-autocomplete > ul': {
      fontFamily: T.fontCode,
      maxHeight: '15em',
      minWidth: '260px',
    },
    '.cm-tooltip.cm-tooltip-autocomplete > ul > li': { padding: '7px 12px' },
    '.cm-tooltip-autocomplete ul li[aria-selected]': {
      backgroundColor: T.brand25,
      color: T.textPrimary,
    },
    '.cm-completionLabel': { color: T.textStrong, fontWeight: '600' },
    '.cm-completionMatchedText': {
      textDecoration: 'none',
      fontWeight: '600',
      background: T.brand200,
    },
    // The marks the right panel uses: `fx` for a function (teal for a shared formula), a type glyph
    // on a small tile for a column.
    '.cm-suggestion-fx, .cm-suggestion-type': {
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      width: '16px',
      height: '16px',
      marginRight: '10px',
      verticalAlign: 'middle',
    },
    '.cm-suggestion-fx': {
      fontFamily: T.fontUi,
      fontWeight: '700',
      fontStyle: 'italic',
      fontSize: '12px',
      color: T.textTertiary,
    },
    '.cm-suggestion-shared': { color: T.brand800 },
    '.cm-suggestion-type': {
      borderRadius: '3px',
      background: T.bgSunken,
      color: '#6D737D',
      fontSize: '10px',
    },
    // Under the active suggestion only. `width: 0` with a full `min-width` lets it wrap to the
    // list's width instead of widening the list to its own.
    '.cm-suggestion-description': {
      display: 'none',
      width: 0,
      minWidth: '100%',
      boxSizing: 'border-box',
      paddingLeft: '26px',
      marginTop: '2px',
      fontFamily: T.fontUi,
      fontSize: '11px',
      lineHeight: '15px',
      color: T.textTertiary,
      whiteSpace: 'normal',
    },
    '.cm-tooltip-autocomplete ul li[aria-selected] .cm-suggestion-description': {
      display: 'block',
    },
    '.cm-completionIcon': { display: 'none' },
    '.cm-sig-tooltip': { padding: '8px 10px', maxWidth: '360px' },
  },
  { dark: false },
);
