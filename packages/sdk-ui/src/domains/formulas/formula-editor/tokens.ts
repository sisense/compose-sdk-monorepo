/**
 * A token that reads a theme custom property and falls back to its design value.
 *
 * @param name - The custom property's name, without the `--csdk-fe-` prefix.
 * @param fallback - The value used when the property is not set.
 * @returns The token as a CSS `var()` expression.
 */
const themed = (name: string, fallback: string) => `var(--csdk-fe-${name}, ${fallback})`;

/** The host's font, with Open Sans first. */
const OPEN_SANS = "'Open Sans','Segoe UI',system-ui,sans-serif";

/**
 * Design tokens for the formula editor — Sisense Design System 2.0 as Fusion draws it: Open Sans
 * throughout, the DS greys and borders, 4 px corners, the DS panel shadow.
 *
 * The brand colours, the secondary button, text, link and surface colours, borders, icon colour, the
 * code and chip colours and the UI fonts are themed: each reads a custom property that
 * `useFormulaEditorThemeVars` sets from the app's look and feel (see `theme-vars.ts`), and falls back
 * to the design value below when none is set. The status fills and inks keep their design values on a
 * light surface and are tinted into a dark one; the shadows are fixed.
 */
export const tokens = {
  // ---- Brand (teal / cyan) ----
  brand: themed('brand', '#94F5F0'), // primary fill — the look and feel's primary button
  brandHover: themed('brand-hover', '#1ACDD3'), // the primary button's hover
  brandText: themed('on-brand', '#2C2E32'), // text on the primary fill
  brand25: themed('brand-25', '#F3FDFE'),
  brand50: themed('brand-50', '#E9FDFD'),
  brand100: themed('brand-100', '#D2FAFB'),
  brand200: themed('brand-200', '#A5F4F7'),
  brand800: themed('brand-800', '#11898D'), // deep shade — labels / icons on brand tint

  // ---- Text ----
  textPrimary: themed('text', '#2C2E32'),
  textStrong: themed('text-strong', '#161719'),
  textSecondary: themed('text-secondary', '#6D737D'),
  textTertiary: themed('text-tertiary', '#6D737D'),
  textDisabled: themed('text-disabled', '#C5C7CB'),
  textLink: themed('link', '#0C66E4'),
  textLinkHover: themed('link-hover', '#0055CC'),
  textPositive: '#0E9255',
  textDestructive: '#D12D04',

  // ---- Surfaces ----
  bgPrimary: themed('bg', '#FFFFFF'),
  bgRaised: themed('surface', '#FFFFFF'), // the dialog and its panels — lifted a little on a dark theme
  bgSecondary: themed('bg-secondary', '#F9F9FB'), // workspace fill behind the cards
  bgSubtle: themed('bg-subtle', '#F9F9FB'), // gutter, group headers, footers
  bgSunken: themed('bg-sunken', '#F4F4F8'), // the hover surface
  bgPressed: themed('bg-pressed', '#EDEDF1'), // a pressed or open control
  scrim: 'rgba(48,48,48,0.2)', // the DS overlay: behind the editor by default, and behind Delete's modal

  // ---- Borders ----
  borderDefault: themed('border', '#DFE0E2'),
  borderSubtle: themed('border-subtle', '#F4F4F8'), // dividers
  borderStrong: themed('border-strong', '#A8ABB1'), // outlined controls
  borderHover: themed('border-hover', '#6D737D'), // a field under the pointer
  borderFocus: themed('border-focus', '#2C2E32'), // a field with the focus, as Fusion's forms: no ring
  borderSecondary: themed('border', '#DFE0E2'), // (legacy key) — flat look, maps to default
  hover: themed('hover', 'rgba(44,46,50,0.04)'), // row / button hover tint
  hoverStrong: themed('hover-strong', 'rgba(44,46,50,0.10)'), // a pressed or open button
  scroll: themed('scroll', 'rgba(44,46,50,0.22)'), // scrollbar thumb
  scrollHover: themed('scroll-hover', 'rgba(44,46,50,0.38)'),

  // ---- Status ----
  positive: '#12B76A', // status dot
  positiveText: themed('positive-text', '#0E9255'),
  negative: themed('negative', '#D12D04'),
  negativeBg: themed('negative-bg', '#FDF4F2'),
  negativeBorder: themed('negative-border', '#F5CCCC'),
  warning: '#F79009', // icon — a caution, not a failure
  warningText: '#B54708',
  warningBg: themed('warning-bg', '#FFFAEB'), // a caution's box, such as Delete's note on a formula in use
  warningBorder: themed('warning-border', '#FEDF89'),
  successBg: '#D0F1E1',
  successStrong: '#0B6E40', // mark on a green identity badge
  infoBg: '#E0E7FF', // indigo-100 — the date identity badge
  infoStrong: '#3538CD', // indigo-700
  iconPrimary: themed('icon', '#2C2E32'),

  // ---- Syntax (code) ----
  syntaxFunction: themed('syn-fn', '#2563EB'), // blue-600
  syntaxField: themed('chip-text', '#5B2DE8'), // purple-700
  // Field chip in the editor line — Sisense DS 2.0.0 "Chip", purple.
  chipBg: themed('chip-bg', 'rgba(122, 92, 245, 0.16)'), // a translucent tint of the chip's hue
  chipBorderActive: themed('chip-edge', 'rgba(91, 45, 232, 0.32)'), // the chip's bracket edges
  // A shared formula's chip: blue-teal, as before the restyle, beside the violet column chips.
  sharedChipBg: themed('shared-bg', 'rgba(29, 228, 235, 0.18)'),
  sharedChipText: themed('shared-text', '#0B6E72'),
  sharedChipEdge: themed('shared-edge', 'rgba(11, 110, 114, 0.32)'),
  syntaxFieldUnderline: '#A48AFB', // purple-300 — dotted, marking a token the user renamed
  syntaxNumber: themed('syn-value', '#0E9255'),
  syntaxString: themed('syn-string', '#B42318'),
  syntaxBoolean: themed('syn-boolean', '#0E7490'),

  // ---- Type ----
  fontDisplay: themed('font', OPEN_SANS),
  fontUi: themed('font', OPEN_SANS),
  // Open Sans throughout — the formula, function names and chips included — as the host's own font.
  fontCode: themed('font', OPEN_SANS),

  // ---- Radius ----
  radiusS: '4px', // buttons, inputs, chips
  radiusM: '4px', // the work column's zones — formula, results preview, AI prompt bar, banners
  // The editor dialog and everything that floats over it — menus, popovers, hover and token cards,
  // the autocomplete: the DS radius.
  radiusModal: '4px',

  // ---- Shadow ----
  shadowCard: '0 0 4px rgba(0,0,0,0.05), 0 0 16px rgba(0,0,0,0.05)', // the DS panel shadow
  shadowMd: '0 0 4px rgba(0,0,0,0.05), 0 0 16px rgba(0,0,0,0.05)',
  shadowLg: '0 8px 24px rgba(19,29,36,0.10), 0 2px 6px rgba(19,29,36,0.05)',
  shadowXl: '0 16px 40px rgba(19,29,36,0.14), 0 4px 12px rgba(19,29,36,0.06)',
  /** Elevation for a dialog that floats over the live page with no scrim behind it (DS `.dv-modal`). */
  shadowFloating: '0 16px 40px rgba(19,29,36,0.28), 0 4px 12px rgba(19,29,36,0.12)',
  shadowFocusNegative: '0 0 0 2px #D12D04', // an invalid field's focus: a solid ring in negative, over 3:1 on white
  focusRing: '0 0 0 2px #FFFFFF, 0 0 0 4px #2C2E32', // a button with the keyboard focus
  secondaryFill: themed('secondary', '#DFE0E2'), // the secondary button
  secondaryText: themed('on-secondary', '#2C2E32'), // text on the secondary button
  veil: themed('veil', 'rgba(249, 249, 251, 0.68)'), // read-only while an AI suggestion waits
} as const;
