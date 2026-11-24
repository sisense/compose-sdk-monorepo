import { type CSSProperties, useMemo } from 'react';

import { useThemeContext } from '@/infra/contexts/theme-provider';
import { toColor } from '@/shared/utils/color';
import type { CompleteThemeSettingsInternal } from '@/types';

import { tokens } from './tokens';

/**
 * Custom properties the editor's themed tokens read (see `tokens.ts`). Each token falls back to the
 * editor's own design value, so the editor still renders when nothing sets them.
 */
const VAR = {
  brand: '--csdk-fe-brand',
  brandHover: '--csdk-fe-brand-hover',
  onBrand: '--csdk-fe-on-brand',
  brand25: '--csdk-fe-brand-25',
  brand50: '--csdk-fe-brand-50',
  brand100: '--csdk-fe-brand-100',
  brand200: '--csdk-fe-brand-200',
  brand800: '--csdk-fe-brand-800',
  secondary: '--csdk-fe-secondary',
  onSecondary: '--csdk-fe-on-secondary',
  font: '--csdk-fe-font',
  text: '--csdk-fe-text',
  textStrong: '--csdk-fe-text-strong',
  textSecondary: '--csdk-fe-text-secondary',
  textTertiary: '--csdk-fe-text-tertiary',
  textDisabled: '--csdk-fe-text-disabled',
  link: '--csdk-fe-link',
  linkHover: '--csdk-fe-link-hover',
  icon: '--csdk-fe-icon',
  bg: '--csdk-fe-bg',
  surface: '--csdk-fe-surface',
  bgSecondary: '--csdk-fe-bg-secondary',
  bgSubtle: '--csdk-fe-bg-subtle',
  bgSunken: '--csdk-fe-bg-sunken',
  bgPressed: '--csdk-fe-bg-pressed',
  border: '--csdk-fe-border',
  borderSubtle: '--csdk-fe-border-subtle',
  borderStrong: '--csdk-fe-border-strong',
  borderHover: '--csdk-fe-border-hover',
  borderFocus: '--csdk-fe-border-focus',
  hover: '--csdk-fe-hover',
  hoverStrong: '--csdk-fe-hover-strong',
  scroll: '--csdk-fe-scroll',
  scrollHover: '--csdk-fe-scroll-hover',
  veil: '--csdk-fe-veil',
  negative: '--csdk-fe-negative',
  negativeBg: '--csdk-fe-negative-bg',
  negativeBorder: '--csdk-fe-negative-border',
  warningBg: '--csdk-fe-warning-bg',
  warningBorder: '--csdk-fe-warning-border',
  positiveText: '--csdk-fe-positive-text',
  chipBg: '--csdk-fe-chip-bg',
  chipText: '--csdk-fe-chip-text',
  chipEdge: '--csdk-fe-chip-edge',
  sharedBg: '--csdk-fe-shared-bg',
  sharedText: '--csdk-fe-shared-text',
  sharedEdge: '--csdk-fe-shared-edge',
  synFn: '--csdk-fe-syn-fn',
  synValue: '--csdk-fe-syn-value',
  synString: '--csdk-fe-syn-string',
  synBoolean: '--csdk-fe-syn-boolean',
} as const;

/** A colour as its sRGB channels and alpha, each from 0 to 1. */
type Rgba = readonly [number, number, number, number];

const WHITE: Rgba = [1, 1, 1, 1];
const BLACK: Rgba = [0, 0, 0, 1];
const TRANSPARENT: Rgba = [0, 0, 0, 0];

/** WCAG AA for body text: the least contrast the editor keeps between a text and its fill. */
const READABLE = 4.5;
/** What a colour the editor adjusts aims for: a little over {@link READABLE}, so rounding to whole bytes keeps it there. */
const AIM = 4.6;

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/**
 * Parses a colour the theme gives.
 *
 * @param color - Any CSS colour: a name, hex of any length, `rgb()` or `hsl()`.
 * @returns The colour, or `undefined` when it is empty or does not parse.
 */
function parseColor(color: string): Rgba | undefined {
  const given = color.trim();
  // CSS reads a fourth comma-separated `rgb()` argument as alpha; the colour library drops it.
  const trimmed =
    /^rgb\(/i.test(given) && given.split(',').length === 4 ? `rgba(${given.slice(4)}` : given;
  // The colour library reads the first bytes of a hex of any other length, which CSS rejects.
  if (!trimmed || /^#(?![\da-f]{3,4}$|[\da-f]{6}$|[\da-f]{8}$)/i.test(trimmed)) {
    return undefined;
  }
  try {
    const parsed = toColor(trimmed);
    // colorjs.io gives a parsed alpha as a Number object: read the value.
    const alpha = Number(parsed.alpha);
    const [r, g, b] = [0, 1, 2].map((i) => clamp(Number(parsed.srgb[i])));
    if (![r, g, b].every(Number.isFinite)) {
      return undefined;
    }
    return [r, g, b, Number.isFinite(alpha) ? clamp(alpha) : 1];
  } catch {
    return undefined;
  }
}

/**
 * A colour the editor's own code knows is valid.
 *
 * @param color - A hex colour.
 * @returns The colour.
 */
function toRgba(color: string): Rgba {
  return parseColor(color) ?? BLACK;
}

/**
 * A themed token's design value: what CSS shows when the editor sets no property for it.
 *
 * @param token - A themed token from `tokens.ts`, `var(--csdk-fe-…, <design value>)`.
 * @returns The design value.
 */
const designOf = (token: string): Rgba => toRgba(token.slice(token.indexOf(',') + 1, -1));

/** The design's red and amber, which the status fills on a dark surface are tinted from. */
const NEGATIVE = toRgba('#D12D04');
const WARNING = toRgba('#F79009');

/**
 * A colour blended into a base, as CSS `color-mix(in srgb, color p%, base)` blends them: alpha
 * included, so a mix into `transparent` keeps the colour and thins it.
 *
 * @param color - The colour to blend in.
 * @param percent - How much of `color` is kept, 0–100.
 * @param base - The colour it is blended into.
 * @returns The blend.
 */
function mix(color: Rgba, percent: number, base: Rgba): Rgba {
  const p = percent / 100;
  const alpha = color[3] * p + base[3] * (1 - p);
  if (alpha === 0) {
    return TRANSPARENT;
  }
  const channel = (i: number) => (color[i] * color[3] * p + base[i] * base[3] * (1 - p)) / alpha;
  return [channel(0), channel(1), channel(2), alpha];
}

/**
 * A colour as it shows over an opaque one.
 *
 * @param top - The colour on top, translucent or not.
 * @param under - The opaque colour under it.
 * @returns The opaque colour the eye sees.
 */
function over(top: Rgba, under: Rgba): Rgba {
  const channel = (i: number) => top[i] * top[3] + under[i] * (1 - top[3]);
  return [channel(0), channel(1), channel(2), 1];
}

/**
 * A colour as CSS: hex when it is opaque, `rgba()` when it is not.
 *
 * @param color - The colour.
 * @returns The CSS colour.
 */
function toCss(color: Rgba): string {
  const [r, g, b, a] = color;
  const byte = (v: number) => Math.round(clamp(v) * 255);
  if (a >= 1) {
    return `#${[r, g, b].map((v) => byte(v).toString(16).padStart(2, '0')).join('')}`;
  }
  return `rgba(${byte(r)}, ${byte(g)}, ${byte(b)}, ${Math.round(a * 1000) / 1000})`;
}

/**
 * The relative luminance WCAG defines, of an opaque colour.
 *
 * @param color - The colour.
 * @returns Its luminance, from 0 (black) to 1 (white).
 */
function luminance(color: Rgba): number {
  const [r, g, b] = [0, 1, 2].map((i) => {
    const c = color[i];
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * The WCAG contrast between a text colour and the fill it sits on.
 *
 * @param ink - The text colour; a translucent one is read as it shows over the fill.
 * @param fill - The opaque fill.
 * @returns The ratio, from 1 to 21.
 */
function contrast(ink: Rgba, fill: Rgba): number {
  const [light, dark] = [luminance(over(ink, fill)), luminance(fill)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}

/**
 * The share, to a tenth of a percent, where a test of the share flips from passing to failing.
 *
 * @param from - A share that passes.
 * @param to - A share that fails.
 * @param passes - The test.
 * @returns The passing share closest to `to`.
 */
function lastPassing(from: number, to: number, passes: (share: number) => boolean): number {
  let [good, bad] = [from, to];
  while (Math.abs(bad - good) > 0.1) {
    const middle = (good + bad) / 2;
    if (passes(middle)) {
      good = middle;
    } else {
      bad = middle;
    }
  }
  return good;
}

/**
 * A text colour that reads on its fill: the colour itself when it already does, or else the colour
 * moved towards white or black — whichever the fill sets off better — only as far as it needs to
 * reach {@link AIM}, so its hue stays.
 *
 * @param ink - The text colour.
 * @param fill - The opaque fill it sits on.
 * @returns The text colour to use.
 */
function readableOn(ink: Rgba, fill: Rgba): Rgba {
  if (contrast(ink, fill) >= READABLE) {
    return ink;
  }
  const solid = over(ink, fill);
  const target = contrast(WHITE, fill) > contrast(BLACK, fill) ? WHITE : BLACK;
  const share = lastPassing(100, 0, (p) => contrast(mix(target, p, solid), fill) >= AIM);
  return mix(target, share, solid);
}

/**
 * A tint of a colour into the surface: as strong as the design asks, or weaker where the text that
 * sits on it would no longer read — a bright brand lightens a dark surface towards light text.
 *
 * @param color - The colour to tint with.
 * @param percent - How much of it the design keeps, 0–100.
 * @param surface - The opaque surface.
 * @param ink - The text that sits on the tint, if the theme gives one that parses.
 * @returns The tint.
 */
function tintUnder(color: Rgba, percent: number, surface: Rgba, ink?: Rgba): Rgba {
  const tint = mix(color, percent, surface);
  if (!ink || contrast(ink, tint) >= READABLE || contrast(ink, surface) < READABLE) {
    return tint;
  }
  // Where the untinted surface reads but not at AIM, no tint reaches AIM: the search keeps the surface.
  return mix(
    color,
    lastPassing(0, percent, (p) => contrast(ink, mix(color, p, surface)) >= AIM),
    surface,
  );
}

/**
 * Whether a colour reads as dark — the surface the editor sits on decides which palette its code
 * and status colours come from. Any CSS colour is read (a name, `hsl()`, 8-digit hex…), a translucent
 * one as it shows over white; one that does not parse counts as light.
 *
 * @param color - A CSS colour.
 * @returns `true` when its relative luminance is low.
 */
export function isDarkColor(color: string): boolean {
  const parsed = parseColor(color);
  return parsed !== undefined && luminance(over(parsed, WHITE)) < 0.4;
}

/**
 * The code colours on a light surface and on a dark one. The chips are a translucent tint of their
 * hue, so the fill takes on the surface under it; only the ink changes — deep on a light surface,
 * pale on a dark one.
 */
const CODE_PALETTE = {
  light: {
    // Translucent fills: a tint of the chip's hue over whatever the surface is.
    chipBg: 'rgba(122, 92, 245, 0.16)',
    chipText: '#5B2DE8',
    // A shared formula in the blue-teal it had before, its ink deep enough to read on its fill.
    sharedBg: 'rgba(29, 228, 235, 0.18)',
    sharedText: '#0B6E72',
    fn: '#2563EB',
    value: '#0E9255',
    // Text values in red, apart from the numbers' green — a deeper red than an error's.
    string: '#B42318',
    // TRUE and FALSE in a dark cyan, apart from the numbers' green.
    boolean: '#0E7490',
  },
  dark: {
    chipBg: 'rgba(150, 125, 255, 0.24)',
    chipText: '#BBA8FF',
    sharedBg: 'rgba(29, 228, 235, 0.22)',
    sharedText: '#7FE9EE',
    fn: '#9DB9FF',
    value: '#5EDB9C',
    string: '#FF8A80',
    boolean: '#5FD4E8',
  },
} as const;

/**
 * The chip and code colours for a surface: the dark palette when it is dark, the light one
 * otherwise. A chip's ink reads on its fill wherever the chip sits, the sunken fill of a read-only
 * field included.
 *
 * @param dark - Whether the surface is dark.
 * @param sunken - The darkest fill a chip sits on.
 * @returns The custom properties for the chip and syntax colours.
 */
function codeColours(dark: boolean, sunken: Rgba): Record<string, string> {
  const p = dark ? CODE_PALETTE.dark : CODE_PALETTE.light;
  const chipText = readableOn(toRgba(p.chipText), over(toRgba(p.chipBg), sunken));
  const sharedText = readableOn(toRgba(p.sharedText), over(toRgba(p.sharedBg), sunken));
  return {
    [VAR.chipBg]: p.chipBg,
    [VAR.chipText]: toCss(chipText),
    // The bracket edges are the chip's ink thinned into its fill — a formula, not a fixed colour, so
    // they keep a clear step from the fill on a light surface and on a dark one.
    [VAR.chipEdge]: toCss(mix(chipText, 32, TRANSPARENT)),
    [VAR.sharedBg]: p.sharedBg,
    [VAR.sharedText]: toCss(sharedText),
    [VAR.sharedEdge]: toCss(mix(sharedText, 32, TRANSPARENT)),
    [VAR.synFn]: p.fn,
    [VAR.synValue]: p.value,
    [VAR.synString]: p.string,
    [VAR.synBoolean]: p.boolean,
  };
}

/**
 * The status colours on a dark surface: the design's red and amber tinted into it, with the ink
 * light enough to read on those fills. A light surface keeps the design's own status colours, so it
 * sets none.
 *
 * @param surface - The dark surface.
 * @returns The custom properties for the status colours.
 */
function darkStatusColours(surface: Rgba): Record<string, string> {
  const negativeBg = mix(NEGATIVE, 18, surface);
  return {
    [VAR.negative]: toCss(readableOn(mix(NEGATIVE, 55, WHITE), negativeBg)),
    [VAR.negativeBg]: toCss(negativeBg),
    [VAR.negativeBorder]: toCss(mix(NEGATIVE, 45, surface)),
    [VAR.warningBg]: toCss(mix(WARNING, 16, surface)),
    [VAR.warningBorder]: toCss(mix(WARNING, 45, surface)),
    [VAR.positiveText]: CODE_PALETTE.dark.value,
    // The surface itself, thinned, so a read-only area dims without a light slab over a dark one.
    [VAR.veil]: toCss(mix(surface, 68, TRANSPARENT)),
  };
}

/** A theme colour: the value as the theme wrote it, and as parsed. */
interface ThemeColor {
  css: string;
  rgba: Rgba;
}

/**
 * The first of a theme's candidate values for one colour that parses.
 *
 * @param values - The candidates, in order of preference.
 * @returns The colour, or `undefined` when none parses.
 */
function firstColor(...values: unknown[]): ThemeColor | undefined {
  for (const value of values) {
    const rgba = typeof value === 'string' ? parseColor(value) : undefined;
    if (typeof value === 'string' && rgba) {
      return { css: value.trim(), rgba };
    }
  }
  return undefined;
}

/**
 * A button colour that a theme may give as one value or per state.
 *
 * @param color - The theme's value.
 * @param state - Which state to read when the theme gives one per state.
 * @returns The colour for that state, or `undefined` when the theme has none.
 */
const forState = (
  color: string | { default: string; hover: string } | undefined,
  state: 'default' | 'hover',
): string | undefined => (typeof color === 'string' ? color : color?.[state]);

/**
 * A text colour fitted to its fill, as CSS: the theme's own value, or nothing for the design value,
 * when that reads there.
 *
 * @param ink - The theme's text colour, if it parses.
 * @param design - The design's text colour, which CSS shows when the theme gives none.
 * @param fill - The opaque fill, as CSS shows it.
 * @returns The CSS colour, or `undefined` to keep the design value.
 */
const inkOn = (ink: ThemeColor | undefined, design: Rgba, fill: Rgba) => {
  const base = ink?.rgba ?? design;
  const fitted = readableOn(base, fill);
  return fitted === base ? ink?.css : toCss(fitted);
};

/**
 * Maps the app's look and feel onto the editor's themed tokens.
 *
 * - The brand: the public brand fields (`general.brandColor`, `primaryButtonHoverColor`,
 *   `primaryButtonTextColor`), or the primary button's settings where those are not set. Its tints
 *   are blended into the surface, so they stay faint on a dark one.
 * - The secondary buttons (Back, Cancel, Reject): the theme's cancel button, fill and ink.
 * - The text, link and font tokens: the typography settings. The surface: the page background,
 *   lifted a little on a dark page; its faint fills and rules are the text colour thinned into it.
 * - The status colours keep the design's on a light surface and are tinted into a dark one.
 *
 * A colour that does not parse sets nothing, so the tokens that come from it keep their design
 * values; only a text colour on a dark surface is set to white instead, as the design's dark ink
 * would not read there. Every text that sits on a fill — the inks on the brand and secondary
 * buttons, the deep brand shade on its tints, the tertiary text, the red text and the chips — is
 * fitted against the fill CSS shows and moved towards white or black where it would read under 4.5:1.
 *
 * @param theme - The resolved theme settings.
 * @returns The custom properties to set on the editor's root element.
 */
export function buildFormulaEditorThemeVars(
  theme: Pick<CompleteThemeSettingsInternal, 'general' | 'typography'>,
): CSSProperties {
  const { typography, general } = theme;
  const { primary, cancel } = general.buttons;
  const brand = firstColor(general.brandColor, forState(primary.backgroundColor, 'default'));
  const brandHover = firstColor(
    general.primaryButtonHoverColor,
    forState(primary.backgroundColor, 'hover'),
  );
  const onBrand = firstColor(general.primaryButtonTextColor, primary.textColor);
  const secondaryFill = firstColor(forState(cancel.backgroundColor, 'default'));
  const onSecondary = firstColor(cancel.textColor);
  const secondary = firstColor(typography.secondaryTextColor);
  const bg = firstColor(general.backgroundColor);
  // A translucent page colour, as it paints over the design's white page.
  const page = bg && over(bg.rgba, WHITE);

  const dark = bg !== undefined && isDarkColor(bg.css);
  // What the dialog and its cards are drawn on: the page background itself on a light theme, a mix of
  // 10% white into it on a dark one. The rules, faint fills and muted ink are tints measured from it,
  // so they keep their step from the surface they sit on. Without a readable background, the design's
  // white.
  const surface = page ? (dark ? mix(page, 90, WHITE) : page) : WHITE;
  const surfaceCss = bg && (dark ? toCss(surface) : bg.css);
  // A text colour that does not parse leaves the design's dark ink, which would not read on a dark
  // surface: there the editor sets white, the SDK's dark text, fitted to the surface (a mid grey
  // counts as dark but does not carry white), so every token derived from it follows.
  const fallbackInk = readableOn(WHITE, surface);
  const text =
    firstColor(typography.primaryTextColor) ??
    (dark ? { css: toCss(fallbackInk), rgba: fallbackInk } : undefined);
  // The text colour thinned into the surface or into transparent; nothing when the theme's text
  // colour does not parse on a light surface, where CSS shows the design's fills.
  const ofText = (percent: number, base: Rgba = surface) => text && mix(text.rgba, percent, base);
  const bgSubtle = ofText(2) ?? designOf(tokens.bgSubtle);
  const bgSunken = ofText(dark ? 12 : 6) ?? designOf(tokens.bgSunken);
  // The faint tints that text sits on — the explanation, Explain when on.
  const brand25 = brand && tintUnder(brand.rgba, 6, surface, text?.rgba);
  const css = (color: Rgba | undefined) => color && toCss(color);

  const vars: Record<string, string | undefined> = {
    [VAR.brand]: brand?.css,
    [VAR.brandHover]: brandHover?.css,
    // Fitted to the colours the button shows: the design's for whichever of fill and ink is not set.
    [VAR.onBrand]: inkOn(
      onBrand,
      designOf(tokens.brandText),
      over(brand?.rgba ?? designOf(tokens.brand), surface),
    ),
    [VAR.brand25]: css(brand25),
    [VAR.brand50]: brand && toCss(tintUnder(brand.rgba, 12, surface, text?.rgba)),
    [VAR.brand100]: brand && toCss(mix(brand.rgba, 24, surface)),
    [VAR.brand200]: brand && toCss(mix(brand.rgba, 42, surface)),
    // Deep shade for labels and icons sitting on a brand tint: darker than the brand on a light
    // surface, lighter on a dark one.
    [VAR.brand800]:
      brand &&
      brand25 &&
      toCss(
        readableOn(
          dark ? mix(brand.rgba, 65, WHITE) : mix(brand.rgba, 45, BLACK),
          over(brand25, surface),
        ),
      ),
    [VAR.secondary]: secondaryFill?.css,
    [VAR.onSecondary]: inkOn(
      onSecondary,
      designOf(tokens.secondaryText),
      over(secondaryFill?.rgba ?? designOf(tokens.secondaryFill), surface),
    ),
    [VAR.font]: typography.fontFamily || undefined,
    [VAR.text]: text?.css,
    [VAR.textStrong]: css(ofText(85, BLACK)),
    [VAR.textSecondary]: secondary?.css,
    [VAR.textTertiary]:
      secondary && toCss(readableOn(mix(secondary.rgba, 85, surface), over(bgSubtle, surface))),
    [VAR.textDisabled]: css(ofText(40)),
    [VAR.link]: firstColor(typography.hyperlinkColor)?.css,
    [VAR.linkHover]: firstColor(typography.hyperlinkHoverColor)?.css,
    [VAR.icon]: text?.css,
    // The cards inside the dialog — the formula, the results, the fields — are the dialog's own
    // colour, set off by their borders: on a dark page, 10% white into it.
    [VAR.bg]: surfaceCss,
    // The floating dialog's surface: the page background itself on a light theme; on a dark one a mix
    // of 10% white into it, so the dialog stands off the page (as the control library's dialog does).
    [VAR.surface]: surfaceCss,
    [VAR.bgSecondary]: css(ofText(3)),
    [VAR.bgSubtle]: css(ofText(2)),
    // On a dark surface the ink's tints read fainter, so the hover and pressed fills take more of it.
    [VAR.bgSunken]: css(ofText(dark ? 12 : 6)),
    [VAR.bgPressed]: css(ofText(dark ? 18 : 10)),
    // The control library's tints of the ink: 15% for a field or card edge, 10% for a hairline.
    [VAR.border]: css(ofText(15)),
    // On a dark surface the hairlines take the card edge's strength, so the rules inside a card read
    // as the card's own border does.
    [VAR.borderSubtle]: css(ofText(dark ? 15 : 10)),
    [VAR.borderStrong]: css(ofText(40)),
    [VAR.borderHover]: secondary?.css,
    [VAR.borderFocus]: text?.css,
    // Translucent text colour, so a hover reads on a light surface and on a dark one alike.
    // A light hover: the row or the button under the pointer only just lifts off the surface.
    [VAR.hover]: css(ofText(dark ? 7 : 4, TRANSPARENT)),
    [VAR.hoverStrong]: css(ofText(dark ? 16 : 10, TRANSPARENT)),
    [VAR.scroll]: css(ofText(30, TRANSPARENT)),
    [VAR.scrollHover]: css(ofText(50, TRANSPARENT)),
    ...(dark ? darkStatusColours(surface) : {}),
    ...codeColours(dark, over(bgSunken, surface)),
  };
  return Object.fromEntries(
    Object.entries(vars).filter((entry): entry is [string, string] => entry[1] !== undefined),
  );
}

/**
 * The editor's look and feel, as the custom properties to put on its root: follows the nearest
 * `ThemeProvider`, or the SDK's default theme without one, as the SDK's other components do.
 *
 * @returns Inline style carrying the themed custom properties.
 */
export function useFormulaEditorThemeVars(): CSSProperties {
  const { themeSettings } = useThemeContext();
  return useMemo(() => buildFormulaEditorThemeVars(themeSettings), [themeSettings]);
}
