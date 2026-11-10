/**
 * Design tokens for the formula editor — Sisense Design System 2.0.0 (matches the Claude Design
 * "Formula Editor States" handoff: `_ds/.../colors_and_type.css`).
 *
 * Fonts follow the brand portal (Poppins display / DM Sans UI / JetBrains Mono code) with Open Sans
 * (the font Fusion ships) as the fallback, so the editor still looks right when the brand webfonts
 * are not loaded on the host. A follow-up should map these onto the sdk-ui theme system instead of
 * hardcoding.
 */
export const tokens = {
  // ---- Brand (teal / cyan) ----
  brand: '#94F5F0', // primary fill — matches the Fusion action buttons
  brandHover: '#1ACDD3', // brand-600
  brand25: '#F3FDFE',
  brand50: '#E9FDFD',
  brand100: '#D2FAFB',
  brand200: '#A5F4F7',
  brand500: '#1DE4EB', // a focused field's border, under shadowFocus
  brand800: '#11898D', // deep teal — labels / icons on brand tint

  // ---- Text ----
  textPrimary: '#131D24',
  textStrong: '#262E3D',
  textSecondary: '#6C757D',
  textTertiary: '#888C94',
  textDisabled: '#A8A8B1',
  textLink: '#0C66E4',
  textLinkHover: '#0055CC',
  textPositive: '#0E9255',
  textDestructive: '#D12D04',

  // ---- Surfaces ----
  bgPrimary: '#FFFFFF',
  bgSecondary: '#F7F8FA', // workspace fill behind the cards
  bgSubtle: '#F9F9FB', // gutter, group headers, footers
  bgSunken: '#F4F4F8',

  // ---- Borders ----
  borderDefault: '#DFE0E2',
  borderSubtle: '#EAEAED',
  borderStrong: '#C5C7CB',
  borderSecondary: '#DFE0E2', // (legacy key) — flat look, maps to default

  // ---- Status ----
  positive: '#12B76A', // status dot
  positiveText: '#0E9255',
  negative: '#D12D04',
  negativeBg: '#FAE5E5',
  warning: '#F79009', // icon — a caution, not a failure
  warningText: '#B54708',
  successBg: '#D0F1E1',
  successStrong: '#0B6E40', // mark on a green identity badge
  infoBg: '#E0E7FF', // indigo-100 — the date identity badge
  infoStrong: '#3538CD', // indigo-700
  iconPrimary: '#2C2E32',

  // ---- Syntax (code) ----
  syntaxFunction: '#0072C4', // blue-500
  syntaxField: '#5925DC', // purple-700
  syntaxFieldBg: '#F4F3FF', // purple-50
  syntaxFieldBorder: '#D9D6FE', // purple-200
  syntaxFieldGlyph: '#7A5AF8', // purple-500 — the mark that leads an aggregated token
  syntaxFieldBgHover: '#EDEAFF', // purple-100 — the token under the pointer / with its card open
  syntaxFieldUnderline: '#A48AFB', // purple-300 — dotted, marking a token the user renamed
  syntaxNumber: '#0E9255',
  syntaxString: '#0E9255',
  syntaxOperator: '#131D24',

  // ---- Type ----
  fontDisplay: "'Poppins','Open Sans','Segoe UI',system-ui,sans-serif",
  fontUi: "'DM Sans','Open Sans','Segoe UI',system-ui,sans-serif",
  fontCode: "'JetBrains Mono','SF Mono',Menlo,Consolas,monospace",

  // ---- Radius ----
  radiusS: '4px', // buttons, inputs, chips
  radiusM: '4px', // the work column's zones — formula, results preview, AI prompt bar, banners
  // The editor dialog and everything that floats over it — menus, popovers, hover and token cards,
  // the autocomplete — squared off like Fusion's modals.
  radiusModal: '2px',

  // ---- Shadow ----
  shadowCard: '0 2px 6px rgba(19,29,36,0.08), 0 1px 2px rgba(19,29,36,0.04)',
  shadowMd: '0 2px 6px rgba(19,29,36,0.08), 0 1px 2px rgba(19,29,36,0.04)',
  shadowLg: '0 8px 24px rgba(19,29,36,0.10), 0 2px 6px rgba(19,29,36,0.05)',
  shadowXl: '0 16px 40px rgba(19,29,36,0.14), 0 4px 12px rgba(19,29,36,0.06)',
  /** Elevation for a dialog that floats over the live page with no scrim behind it (DS `.dv-modal`). */
  shadowFloating: '0 16px 40px rgba(19,29,36,0.28), 0 4px 12px rgba(19,29,36,0.12)',
  shadowFocus: '0 0 0 3px rgba(29,228,235,0.35)',
} as const;
