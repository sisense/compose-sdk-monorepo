import type { DataColorOptions } from '../../../../../../../types.js';
import { createDataColoringFunction } from '../../../../../core/chart-data/data-coloring/create-data-coloring-function.js';
import type { ScattermapChartLocation } from '../../../../../core/chart-data/types.js';

const DEFAULT_COLOR = '#00cee6';

type LocationColor = {
  colorValue?: number;
  color?: string;
};

const seriesColoringFunction = createDataColoringFunction({
  getValueFromDataStructure: ({ colorValue }: LocationColor) => parseFloat(`${colorValue}`),
  applyColorToDataStructure: (obj: LocationColor, color?: string) => ({ ...obj, color }),
});

/**
 * Picks a marker color for each location from its color value.
 *
 * @param locations - The locations to color, in order.
 * @param colorOptions - The color options of the `colorBy` data option; without them every marker
 *   gets the default color.
 * @returns One CSS color per location, in the same order.
 */
export function getLocationsMarkerColors(
  locations: ScattermapChartLocation[],
  colorOptions?: DataColorOptions,
) {
  if (!colorOptions) {
    return locations.map(() => DEFAULT_COLOR);
  }

  return seriesColoringFunction(
    locations.map(({ colorValue }) => ({ colorValue })),
    colorOptions,
  ).map(({ color }) => color) as string[];
}
