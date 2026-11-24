import { EditorView } from '@codemirror/view';

import { tokens as T } from '../../tokens';
import { COMPLETION_ROOM } from './autocomplete';

/** The token being typed, drawn as a chip. */
const EDITING_CHIP = '.cm-field-chip-editing';
/** A chip's corner radius, and its bracket edges' outer corners. */
const CHIP_RADIUS = '1.5px';
/** How far a chip rises from `vertical-align: middle` to the middle of its line. */
const CHIP_LIFT = '-1.5px';
const BORDER_BOX = 'border-box';
const INLINE_FLEX = 'inline-flex';

/**
 * CodeMirror 6 theme mapped to the formula-editor design tokens (Sisense DS 2.0.0): a light-grey
 * line-number gutter, violet column chips and blue-teal shared formula chips whose brackets are
 * their edges, blue function names, and an autocomplete list with each function's description.
 */
export const jaqlEditorTheme = EditorView.theme(
  {
    '&': { fontSize: '13px', color: T.textPrimary },
    // The editor only: its tooltip container in the popup layer carries the same theme classes, and
    // a full-height white container there would cover the whole screen.
    '&.cm-editor': { backgroundColor: T.bgPrimary, height: '100%' },
    '&.cm-focused': { outline: 'none' },
    '.cm-scroller': {
      fontFamily: T.fontCode,
      // A 20px chip plus 6px of air, so chips on neighbouring lines never touch.
      lineHeight: '26px',
      overflow: 'auto',
      maxHeight: 'none',
      minHeight: '120px',
    },
    '.cm-scroller::-webkit-scrollbar': { width: '8px', height: '8px' },
    '.cm-scroller::-webkit-scrollbar-thumb': { background: 'transparent', borderRadius: '8px' },
    '.cm-scroller:hover::-webkit-scrollbar-thumb': { background: T.scrollHover },
    '.cm-content': { fontFamily: T.fontCode, padding: '10px 16px', caretColor: T.textPrimary },
    '.cm-line': { padding: '0' },

    // Line-number gutter — light gray fill, right-aligned mono numbers.
    '.cm-gutters': {
      backgroundColor: T.bgSubtle,
      border: 'none',
      borderRight: `1px solid ${T.borderSubtle}`,
      color: T.textDisabled,
      // Line numbers in the regular UI face with even-width figures: the code face's digits read
      // heavy next to the text.
      fontFamily: T.fontUi,
      fontWeight: '400',
      fontVariantNumeric: 'tabular-nums',
    },
    '.cm-lineNumbers .cm-gutterElement': { padding: '0 10px 0 12px', minWidth: '28px' },
    '.cm-activeLine': { backgroundColor: 'transparent' },
    '.cm-activeLineGutter': { backgroundColor: 'transparent' },
    // The caret as tall as the text, centred in the 26px line, not the whole line box (CodeMirror
    // sizes it inline, hence `!important`).
    '.cm-cursor': {
      borderLeftColor: T.textPrimary,
      // 14px of the text's 18px line box, centred in it: on the line's middle, where the chips and
      // the bracket highlight are centred too.
      height: '14px !important',
      marginTop: '2px',
    },
    '.cm-selectionBackground, &.cm-focused .cm-selectionBackground': { background: T.brand50 },
    // The bracket that matches the one at the caret: a fill taken from the ink, with no outline, so it
    // shows on a light surface and on a dark one — CodeMirror's own teal wash vanishes on black.
    '&.cm-focused .cm-matchingBracket': {
      backgroundColor: T.bgPressed,
      borderRadius: '2px',
    },
    '&.cm-focused .cm-nonmatchingBracket': {
      backgroundColor: T.negativeBg,
      borderRadius: '2px',
    },

    // Token chips: a fill whose sides are drawn as brackets — the `[` and `]` of the token, as the
    // chip's own border — so the syntax shows without the characters taking room inside the chip.
    // Columns are violet, shared formulas blue-teal (below).
    '.cm-field-chip': {
      position: 'relative',
      display: INLINE_FLEX,
      // Level with the in-progress chip: both are boxes of one height, aligned by their middles.
      verticalAlign: 'middle',
      // `middle` is the text's x-height, which sits below the line's own middle; lifted to it, the
      // chip's name shares the baseline of the text beside it, and the chip is level with the caret
      // and the bracket highlight.
      top: CHIP_LIFT,
      alignItems: 'center',
      gap: '4px',
      borderRadius: CHIP_RADIUS,
      // 2px above and below around a 16px line: a 20px chip, centred on its text, which shares the
      // line's baseline. The sides leave room for the bracket borders.
      padding: '2px 10px',
      // Room either side, so a chip never crowds the parenthesis or operator next to it.
      margin: '0 3px',
      fontSize: '13px',
      lineHeight: '16px',
      cursor: 'pointer',
      whiteSpace: 'nowrap',
    },
    // The token being typed: still text, so the caret moves in it, but drawn as a chip — its fill, and
    // its bracket characters taking no room (an empty `[]` shows as a small empty chip).
    [EDITING_CHIP]: {
      position: 'relative',
      // As the finished chip — 20px tall, the same room either side, the same baseline as its text.
      // (An inline box, not a flex one: an empty flex box has no text baseline and would sit higher.)
      // An empty `[]` keeps a body between its bracket edges, and the caret sits inside it.
      display: 'inline-block',
      boxSizing: BORDER_BOX,
      height: '20px',
      minWidth: '20px',
      // The two bracket characters stay at full size — one column each, so the caret has a real
      // line to sit on — and the padding gives their room back: the chip is as wide as a finished one.
      padding: '2px calc(10px - 1ch)',
      margin: '0 3px',
      lineHeight: '16px',
      verticalAlign: 'middle',
      top: CHIP_LIFT,
      backgroundColor: T.chipBg,
      color: T.syntaxField,
      borderRadius: CHIP_RADIUS,
    },

    // The characters are unseen — the chip's bracket edges stand for them — whatever colour the
    // syntax gives them.
    [`${EDITING_CHIP}-bracket, ${EDITING_CHIP}-bracket *`]: { color: 'transparent' },
    [`${EDITING_CHIP} .cm-matchingBracket, ${EDITING_CHIP} .cm-nonmatchingBracket`]: {
      backgroundColor: 'transparent',
    },
    '.cm-field-chip-filter': { width: '12px', height: '12px', marginLeft: '1px' },
    // The characters stay in the DOM — the token's text — but the bracket borders stand for them.
    '.cm-field-chip-bracket': { display: 'none' },

    '.cm-field-chip-column': {
      backgroundColor: T.chipBg,
      color: T.syntaxField,
    },
    // A shared formula is the same chip in blue-teal, apart from the violet columns and the blue
    // function names.
    '.cm-field-chip-shared': {
      backgroundColor: T.sharedChipBg,
      color: T.sharedChipText,
    },
    [`.cm-field-chip::before, .cm-field-chip::after, ${EDITING_CHIP}::before, ${EDITING_CHIP}::after`]:
      {
        content: '""',
        position: 'absolute',
        top: 0,
        bottom: 0,
        width: '5px',
        boxSizing: BORDER_BOX,
        // A lighter shade of the chip's colour, still plain against its fill.
        border: `1px solid ${T.chipBorderActive}`,
        pointerEvents: 'none',
      },
    [`.cm-field-chip::before, ${EDITING_CHIP}::before`]: {
      left: 0,
      borderRight: 'none',
      borderRadius: `${CHIP_RADIUS} 0 0 ${CHIP_RADIUS}`,
    },
    [`.cm-field-chip::after, ${EDITING_CHIP}::after`]: {
      right: 0,
      borderLeft: 'none',
      borderRadius: `0 ${CHIP_RADIUS} ${CHIP_RADIUS} 0`,
    },
    '.cm-field-chip-shared::before, .cm-field-chip-shared::after': {
      borderColor: T.sharedChipEdge,
    },

    // Autocomplete dropdown — the prototype's list: each suggestion's mark and name, and under
    // every function its description; nothing opens beside the list.
    '.cm-tooltip': {
      border: `1px solid ${T.borderDefault}`,
      borderRadius: T.radiusModal,
      boxShadow: T.shadowMd,
      backgroundColor: T.bgPrimary,
      fontFamily: T.fontUi,
    },
    '.cm-tooltip.cm-tooltip-autocomplete > ul': {
      fontFamily: T.fontCode,
      // Every function carries its description: room for six or so, and never more than the frame
      // has on the roomier side of the caret. Below that the list is as tall as its rows, so it
      // shrinks as typing narrows it.
      maxHeight: `min(340px, var(${COMPLETION_ROOM}, 340px))`,
      // Wide enough for a description in two lines, and a column's table beside its name.
      minWidth: '400px',
    },
    // A row of mark, name and table, the table at the far end; the description, under the active
    // suggestion, wraps onto a line of its own.
    '.cm-tooltip.cm-tooltip-autocomplete > ul > li': {
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      padding: '7px 12px',
    },
    // The suggestion under the pointer or the arrow keys: the lists' own grey hover fill.
    '.cm-tooltip-autocomplete ul li:hover, .cm-tooltip-autocomplete ul li[aria-selected]': {
      backgroundColor: T.hover,
      color: T.textPrimary,
    },
    // Regular, and semibold on the suggestion under the arrow keys.
    '.cm-completionLabel': {
      minWidth: 0,
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      color: T.textStrong,
      fontWeight: '400',
    },
    '.cm-tooltip-autocomplete ul li[aria-selected] .cm-completionLabel': { fontWeight: '600' },
    // The table of a column whose name another table's column has too.
    '.cm-completionDetail': {
      marginLeft: 'auto',
      paddingLeft: '12px',
      fontFamily: T.fontUi,
      fontStyle: 'normal',
      fontSize: '11px',
      color: T.textTertiary,
    },
    '.cm-completionMatchedText': {
      textDecoration: 'none',
      fontWeight: 'inherit',
      background: T.brand200,
    },
    // The marks the right panel uses: the fx icon for a function or a shared formula, a type
    // glyph on a small tile for a column.
    '.cm-suggestion-fx, .cm-suggestion-type': {
      display: INLINE_FLEX,
      alignItems: 'center',
      justifyContent: 'center',
      width: '16px',
      height: '16px',
      marginRight: '10px',
      verticalAlign: 'middle',
    },
    // The right panel's fx icon, in its colour.
    '.cm-suggestion-fx': { color: T.textPrimary },
    // The design system's data-type icon, as the right panel draws it.
    '.cm-suggestion-type': { color: T.textPrimary },
    // Under every function. `width: 0` with a full `min-width` lets it wrap to the list's width
    // instead of widening the list to its own.
    '.cm-suggestion-description': {
      // Two lines at most, cut with an ellipsis.
      display: '-webkit-box',
      WebkitLineClamp: 2,
      WebkitBoxOrient: 'vertical',
      overflow: 'hidden',
      width: 0,
      minWidth: '100%',
      boxSizing: BORDER_BOX,
      paddingLeft: '26px',
      marginTop: '2px',
      fontFamily: T.fontUi,
      fontSize: '11px',
      lineHeight: '15px',
      color: T.textTertiary,
      whiteSpace: 'normal',
    },
    '.cm-completionIcon': { display: 'none' },
  },
  { dark: false },
);
