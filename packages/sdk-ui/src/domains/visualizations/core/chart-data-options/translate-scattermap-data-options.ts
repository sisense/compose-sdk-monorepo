import type {
  ScattermapChartDataOptions,
  ScattermapChartDataOptionsInternal,
  ScattermapLocationLevel,
  StyledColumn,
} from './types.js';
import { normalizeAnyColumn, normalizeColumn, normalizeMeasureColumn } from './utils.js';

const locationLevelPriorityMap = {
  city: 4,
  state: 3,
  country: 2,
  auto: 1,
} as const;

/**
 * Picks the most specific geo level set on the location columns (city, then state, then country).
 *
 * @param locationDataOptions - The scattermap's `geo` columns.
 * @returns The most specific `geoLevel` found, or `'auto'` when none is set.
 */
export function getLocationLevel(locationDataOptions: ScattermapChartDataOptions['geo']) {
  const locationLevels = locationDataOptions
    .filter((option) => 'geoLevel' in option && option.geoLevel)
    .map((option) => (option as StyledColumn).geoLevel as ScattermapLocationLevel);

  return locationLevels.reduce((selectedLevel: ScattermapLocationLevel, level) => {
    if (locationLevelPriorityMap[level] > locationLevelPriorityMap[selectedLevel]) {
      return level;
    }
    return selectedLevel;
  }, 'auto');
}

/**
 * Translates scattermap data options to the internal shape.
 *
 * @param scattermap - Scattermap data options as the user passed them.
 * @returns Internal options with normalized columns and the resolved location level.
 */
export function translateScattermapChartDataOptions(
  scattermap: ScattermapChartDataOptions,
): ScattermapChartDataOptionsInternal {
  const { geo, size, colorBy, details } = scattermap;
  return {
    locations: geo.map((c) => normalizeColumn(c)),
    size: size && normalizeMeasureColumn(size),
    colorBy: colorBy && normalizeMeasureColumn(colorBy),
    details: details && normalizeAnyColumn(details),
    locationLevel: getLocationLevel(geo),
  };
}
