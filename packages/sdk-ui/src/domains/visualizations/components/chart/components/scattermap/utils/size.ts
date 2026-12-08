import type { ScattermapChartLocation } from '../../../../../core/chart-data/types.js';
import { getValuesMinMax } from './values.js';

/**
 * Scales each location's value linearly to a marker radius between `minsize` and `maxsize`.
 *
 * When all values are equal, every marker gets `minsize`. When every value is negative, the
 * maximum comes out wrong (see {@link getValuesMinMax}), so the largest value gets less than
 * `maxsize`.
 *
 * @param locations - The locations to size, in order.
 * @param minsize - Radius, in pixels, for the smallest value.
 * @param maxsize - Radius, in pixels, for the largest value.
 * @returns One radius per location, in the same order.
 */
export function getLocationsMarkerSizes(
  locations: ScattermapChartLocation[],
  minsize = 4,
  maxsize = 24,
): number[] {
  let delta = 0;
  const { min, max } = getValuesMinMax(locations.map(({ value }) => value));
  const sizedelta = maxsize - minsize;

  delta = max - min;

  return locations.map((location) => {
    if (delta === 0) {
      return minsize;
    } else {
      return ((location.value - min) / delta) * sizedelta + minsize;
    }
  });
}
