/**
 * Finds the smallest and largest of the values, skipping `NaN`.
 *
 * The maximum starts at `Number.MIN_VALUE`, the smallest positive number, so when every value is
 * negative the returned `max` is that number rather than the largest value.
 *
 * @param values - The values to scan.
 * @returns The minimum and maximum.
 */
export function getValuesMinMax(values: number[]): {
  min: number;
  max: number;
} {
  let min = Number.MAX_VALUE;
  let max = Number.MIN_VALUE;

  values.forEach((value) => {
    if (isNaN(value)) return;

    min = Math.min(min, value);
    max = Math.max(max, value);
  });

  return {
    min,
    max,
  };
}
