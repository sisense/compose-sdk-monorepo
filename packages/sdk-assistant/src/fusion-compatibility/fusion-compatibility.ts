/**
 * A Fusion release line, `year.quarter.release` (for example `2026.4.2`). Builds, hotfixes and
 * prefixes of a version do not change its line.
 */
export type FusionLine = readonly [year: number, quarter: number, release: number];

/**
 * How the Fusion version compares with the minimum the Assistant needs.
 *
 * - `compatible`: the version is on the minimum line or a newer one, or it is a develop build
 *   (`0.0.23207-develop`, `custom-develop`), whatever line it shows.
 * - `too-old`: the version is on an older line.
 * - `unknown`: the version is empty or cannot be read, or the minimum is not a line. The Assistant
 *   is never blocked on an unknown version.
 */
export type FusionCompatibility = {
  status: 'compatible' | 'too-old' | 'unknown';
  /** The minimum, as declared. */
  minimum: string;
  /** The Fusion version, as the server reports it (`serverVersion` of the app settings). */
  current: string;
};

// The declared minimum: exactly a line.
const LINE_PATTERN = /^(\d{4})\.(\d{1,2})\.(\d{1,3})$/;
// A server version: a line, with an optional non-digit prefix (`L2026.4.2`) and anything after
// it that is not another digit (`.311`, `-build.34`, `-hotfix`).
const VERSION_PATTERN = /^[^\d]*(\d{4})\.(\d{1,2})\.(\d{1,3})(?!\d)/;
// A develop or custom-develop build of Fusion: the bare word `develop`, in any case.
const DEVELOP_BUILD_PATTERN = /\bdevelop\b/i;

const toLine = (match: RegExpExecArray | null): FusionLine | undefined => {
  if (!match) return undefined;
  const [year, quarter, release] = [match[1], match[2], match[3]].map(Number);
  if (quarter < 1 || quarter > 4) return undefined;
  return [year, quarter, release];
};

/**
 * Reads the release line of a declared minimum, which must be exactly `year.quarter.release`.
 *
 * @param minimum - The declared minimum, for example `2026.4.2`.
 * @returns The line, or `undefined` when the value is not a line.
 */
export const parseMinimumLine = (minimum: string): FusionLine | undefined =>
  toLine(LINE_PATTERN.exec(minimum));

/**
 * Reads the release line of a Fusion version as the server reports it. Lenient: a prefix, a build
 * number and a suffix are ignored.
 *
 * @param version - The server version, for example `L2026.4.2.311`.
 * @returns The line, or `undefined` when no line can be read.
 */
export const parseFusionLine = (version: string): FusionLine | undefined =>
  toLine(VERSION_PATTERN.exec(version));

/**
 * Compares two release lines.
 *
 * @param a - A line.
 * @param b - The line to compare it with.
 * @returns A negative number when `a` is older, `0` when they are the same line, a positive number
 * when `a` is newer.
 */
export const compareFusionLines = (a: FusionLine, b: FusionLine): number =>
  a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

/**
 * Tells whether a Fusion version is a develop or custom-develop build (for example
 * `0.0.23207-develop`): it contains the word `develop`, in any case.
 *
 * @param version - The server version.
 * @returns `true` for a develop build.
 */
export const isDevelopFusionBuild = (version: string): boolean =>
  DEVELOP_BUILD_PATTERN.test(version.trim());

/**
 * Compares the Fusion version with the minimum the Assistant needs. A develop build is always
 * `compatible`, even when it shows an older line (`2026.3.1-develop`): its line says nothing about
 * what it contains.
 *
 * @param current - `serverVersion` of the app settings; may be empty.
 * @param minimum - The declared minimum line.
 * @returns The status with both versions as given.
 */
export const checkFusionCompatibility = (
  current: string | undefined,
  minimum: string,
): FusionCompatibility => {
  const currentValue = current ?? '';
  if (isDevelopFusionBuild(currentValue)) {
    return { status: 'compatible', minimum, current: currentValue };
  }
  const currentLine = parseFusionLine(currentValue);
  const minimumLine = parseMinimumLine(minimum);
  if (!currentLine || !minimumLine) {
    return { status: 'unknown', minimum, current: currentValue };
  }
  return {
    status: compareFusionLines(currentLine, minimumLine) < 0 ? 'too-old' : 'compatible',
    minimum,
    current: currentValue,
  };
};
