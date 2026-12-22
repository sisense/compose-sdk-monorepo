import {
  contrastRatio,
  GRAPHICS_MIN_CONTRAST_RATIO,
  relativeLuminance,
} from '@/shared/utils/color';

/**
 * Relative luminance (0 = black, 1 = white) below which a background color is treated as dark
 * enough that the card's headline text and sparkline should switch to white for contrast.
 * 0.179 is the WCAG crossover point: white text has a higher contrast ratio than black text
 * exactly when the background's relative luminance L satisfies
 * `(1.05) / (L + 0.05) > (L + 0.05) / 0.05`, i.e. below `sqrt(1.05 * 0.05) - 0.05 ~= 0.179`.
 * Mid-gray backgrounds (e.g. `#999999`, luminance ~0.32) therefore keep dark text instead of
 * forcing white at a failing ~2.85:1 ratio.
 */
export const DARK_BACKGROUND_LUMINANCE_THRESHOLD = 0.179;

/**
 * Whether the card's headline text and sparkline should render in white for contrast against
 * `backgroundColor`, instead of forcing white on any custom background regardless of how light
 * it is (the bug this replaces). Only `true` for a background that both parses as a hex color
 * and is dark enough ({@link relativeLuminance} below {@link DARK_BACKGROUND_LUMINANCE_THRESHOLD});
 * an unset, unparseable (named color, `rgb()`/`hsl()`), or mostly transparent background falls
 * back to `false` (the theme's own text color) rather than a guess that could make text invisible.
 *
 * @param backgroundColor - The card's custom background color, if any.
 * @returns `true` to render the headline text and sparkline in white.
 */
export function resolveOnColor(backgroundColor: string | undefined): boolean {
  const luminance = relativeLuminance(backgroundColor);
  return luminance !== undefined && luminance < DARK_BACKGROUND_LUMINANCE_THRESHOLD;
}

/** Inputs of {@link resolveSparklineColor}. */
type SparklineColorOptions = {
  /** The preferred sparkline color. */
  accent: string;
  /** The card's text color, the fallback when the accent has too little contrast. */
  textColor: string;
  /** The card's background color, if known. */
  backgroundColor: string | undefined;
};

/**
 * Resolves the sparkline color against a custom card background: keeps the theme `accent` when
 * it is legible (contrast ratio of at least {@link GRAPHICS_MIN_CONTRAST_RATIO}, per WCAG 1.4.11
 * for graphics), and otherwise falls back to whichever of the theme `textColor` or white reads
 * better against the background. With no custom background -- or one that can't be measured
 * (named color, `rgb()`, mostly transparent) -- the accent is returned unchanged, matching the
 * text behavior of {@link resolveOnColor}.
 *
 * @param options - The theme `accent` (the preferred sparkline color), the theme `textColor`
 *   (the first fallback) and the card's custom `backgroundColor`, if any.
 * @returns The color to draw the sparkline in.
 */
export function resolveSparklineColor(options: SparklineColorOptions): string {
  const { accent, textColor, backgroundColor } = options;
  const accentContrast = contrastRatio(accent, backgroundColor);
  if (accentContrast === undefined || accentContrast >= GRAPHICS_MIN_CONTRAST_RATIO) {
    return accent;
  }
  const textContrast = contrastRatio(textColor, backgroundColor) ?? 0;
  const whiteContrast = contrastRatio('#ffffff', backgroundColor) ?? 0;
  return textContrast >= whiteContrast ? textColor : '#ffffff';
}
