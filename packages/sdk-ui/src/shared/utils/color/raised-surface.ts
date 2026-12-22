const HEX_COLOR = /^#([0-9a-f]+)$/i;
const HEX_LENGTHS = [3, 4, 6, 8];
const RGB_COLOR = /^rgba?\(([^()]*)\)$/i;

/**
 * @param part - One argument of `rgb()`.
 * @returns Whether it is a plain non-negative number, optionally a percentage.
 */
const isNumberArg = (part: string): boolean => {
  const value = Number(part.endsWith('%') ? part.slice(0, -1) : part);
  return part !== '' && Number.isFinite(value) && value >= 0;
};

/**
 * @param part - A red, green or blue argument of `rgb()`, a number or a percentage.
 * @returns The channel on the 0–255 scale.
 */
const toChannel = (part: string): number =>
  Math.min(part.endsWith('%') ? parseFloat(part) * 2.55 : Number(part), 255);

/** Relative luminance under which a background counts as dark, as the formula editor reads it. */
const DARK_LUMINANCE = 0.4;

/** Share of white mixed into a dark background for a surface raised over it, as the formula editor does. */
const RAISED_SURFACE_WHITE_PERCENT = 10;

/** Share of the text colour in the line round a raised surface. */
const RAISED_SURFACE_LINE_PERCENT = 15;

type Rgba = readonly [number, number, number, number];

const parseRgba = (color: string): Rgba | undefined => {
  const hex = HEX_COLOR.exec(color.trim())?.[1];
  if (hex && HEX_LENGTHS.includes(hex.length)) {
    const full = hex.length <= 4 ? [...hex].map((digit) => digit + digit).join('') : hex;
    const channel = (start: number) => parseInt(full.slice(start, start + 2), 16);
    return [channel(0), channel(2), channel(4), full.length === 8 ? channel(6) / 255 : 1];
  }
  const args = RGB_COLOR.exec(color.trim())?.[1]
    .split(/[\s,/]+/)
    .filter((part) => part !== '');
  if (!args || args.length < 3 || args.length > 4 || !args.every(isNumberArg)) {
    return undefined;
  }
  const [r, g, b, alphaText] = args;
  const alpha =
    alphaText === undefined
      ? 1
      : alphaText.endsWith('%')
      ? parseFloat(alphaText) / 100
      : parseFloat(alphaText);
  return [toChannel(r), toChannel(g), toChannel(b), Math.min(Math.max(alpha, 0), 1)];
};

/**
 * A translucent colour as it shows over white.
 *
 * @param rgba - Red, green and blue (0–255) and alpha (0–1).
 * @returns The opaque red, green and blue it shows as.
 */
const overWhite = (rgba: Rgba): readonly [number, number, number] => {
  const [r, g, b, a] = rgba;
  const blend = (channel: number) => channel * a + 255 * (1 - a);
  return [blend(r), blend(g), blend(b)];
};

/**
 * @param color - A hex or rgb() colour; a translucent one is read as it shows over white.
 * @returns Whether it reads as dark; a colour that does not parse counts as light.
 */
export const isDarkColor = (color: string): boolean => {
  const rgba = parseRgba(color);
  if (!rgba) return false;
  const [r, g, b] = overWhite(rgba).map((channel) => {
    const c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < DARK_LUMINANCE;
};

/**
 * The surface of a popover or tooltip over a background: the background itself when it is light
 * (white stays white), a mix of 10% white into it when it is dark, since a dark surface cannot
 * stand off its page by staying the same.
 *
 * @param backgroundColor - The background the surface opens over.
 * @returns The raised surface colour.
 */
export const toRaisedSurface = (backgroundColor: string): string =>
  isDarkColor(backgroundColor)
    ? `color-mix(in srgb, ${backgroundColor} ${100 - RAISED_SURFACE_WHITE_PERCENT}%, #ffffff)`
    : backgroundColor;

/**
 * The line round a raised surface on a dark background: the text colour at 15%, which a shadow
 * alone cannot give on a dark page.
 *
 * @param textColor - The text colour on the surface.
 * @returns The line colour.
 */
export const toRaisedSurfaceLine = (textColor: string): string =>
  `color-mix(in srgb, ${textColor} ${RAISED_SURFACE_LINE_PERCENT}%, transparent)`;
