/** A color's channels, each 0-255 except `a`, which is 0-1. */
type Rgba = { r: number; g: number; b: number; a: number };

/**
 * Parses a hex color string (`#rgb`, `#rgba`, `#rrggbb`, `#rrggbbaa`) into its channels, or
 * `undefined` when `color` doesn't match a hex color at all (named colors like `'green'`,
 * functional notations like `rgb()`/`hsl()`, or an empty/missing value).
 *
 * @param color - Color string to parse; surrounding whitespace is ignored.
 * @returns The channels, with alpha 1 for a color without one, or `undefined` for a non-hex color.
 */
export function parseHexColor(color: string | undefined): Rgba | undefined {
  if (!color) {
    return undefined;
  }
  const match = /^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(color.trim());
  if (!match) {
    return undefined;
  }

  const hex = match[1];
  if (hex.length === 3 || hex.length === 4) {
    const channels = hex.split('').map((digit) => parseInt(digit + digit, 16));
    return {
      r: channels[0],
      g: channels[1],
      b: channels[2],
      a: hex.length === 4 ? channels[3] / 255 : 1,
    };
  }

  return {
    r: parseInt(hex.slice(0, 2), 16),
    g: parseInt(hex.slice(2, 4), 16),
    b: parseInt(hex.slice(4, 6), 16),
    a: hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1,
  };
}

/**
 * Linearizes one sRGB channel (0-255) per the WCAG relative luminance formula.
 *
 * @param channel - Channel value, 0-255.
 * @returns The linear-light channel value, 0-1.
 */
function linearizeChannel(channel: number): number {
  const normalized = channel / 255;
  return normalized <= 0.03928 ? normalized / 12.92 : Math.pow((normalized + 0.055) / 1.055, 2.4);
}

/**
 * Computes the WCAG relative luminance of a hex color string (0 = black, 1 = white), or
 * `undefined` when the color can't be parsed as hex, or is mostly transparent (alpha below 0.5)
 * -- a mostly-transparent background shows whatever is behind it, so there's no reliable
 * color to measure contrast against.
 *
 * @param color - Hex color string.
 * @returns The relative luminance, 0-1, or `undefined` when it can't be measured.
 */
export function relativeLuminance(color: string | undefined): number | undefined {
  const rgba = parseHexColor(color);
  if (!rgba || rgba.a < 0.5) {
    return undefined;
  }
  const r = linearizeChannel(rgba.r);
  const g = linearizeChannel(rgba.g);
  const b = linearizeChannel(rgba.b);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Minimum WCAG contrast ratio for non-text graphics (WCAG 1.4.11), such as an icon or a sparkline
 * against its background.
 */
export const GRAPHICS_MIN_CONTRAST_RATIO = 3;

/**
 * Computes the WCAG contrast ratio (1-21) between two hex colors, or `undefined` when either
 * color can't be measured ({@link relativeLuminance} returns `undefined` for it).
 *
 * @param a - One hex color; the order of the two doesn't matter.
 * @param b - The other hex color.
 * @returns The contrast ratio, from 1 (identical) to 21 (black on white), or `undefined`.
 */
export function contrastRatio(a: string | undefined, b: string | undefined): number | undefined {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  if (la === undefined || lb === undefined) {
    return undefined;
  }
  const [lighter, darker] = la >= lb ? [la, lb] : [lb, la];
  return (lighter + 0.05) / (darker + 0.05);
}
