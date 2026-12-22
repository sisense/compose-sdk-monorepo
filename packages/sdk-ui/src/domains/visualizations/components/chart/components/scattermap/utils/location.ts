import trim from 'lodash-es/trim';

import type {
  ScattermapChartDataOptionsInternal,
  ScattermapLocationLevel,
} from '@/domains/visualizations/core/chart-data-options/types';
import type { ScattermapChartLocation } from '@/domains/visualizations/core/chart-data/types';
import { getDataPointMetadata } from '@/domains/visualizations/core/chart-options-processor/data-points';
import type { DataPointEntry, ScattermapDataPoint } from '@/types';

export const LOCATION_DELIMITER = ',';

/**
 * Joins the names of a location's levels into one display name.
 *
 * @param names - The level names, from the first location data option to the last.
 * @returns The names joined with `", "`.
 */
export function combineLocationNames(names: string[]) {
  return names.join(`${LOCATION_DELIMITER} `);
}

/**
 * Splits a combined location name back into its level names.
 *
 * @param combinedLocation - A name built by {@link combineLocationNames}.
 * @returns The level names, trimmed.
 */
export function splitLocationName(combinedLocation: string) {
  return combinedLocation.split(LOCATION_DELIMITER).map(trim);
}

/**
 * Maps a scattermap location level to the geo level the geocoding service expects.
 *
 * @param level - The location level.
 * @returns `city`, `adm` (for `state`) or `country`; `undefined` for any other level.
 */
export function getLocationGeoLevel(level: ScattermapLocationLevel) {
  switch (level) {
    case 'city':
      return 'city';
    case 'state':
      return 'adm';
    case 'country':
      return 'country';
  }

  return undefined;
}

/**
 * Builds the data point passed to scattermap event handlers for a location.
 *
 * @param location - The location the event is about.
 * @param dataOptions - The chart's internal data options, used to describe each entry.
 * @returns The data point, with an entry for each geo level and for size, `colorBy` and `details`
 *   when set (`details` only when it is a measure).
 */
export function getScattermapDataPoint(
  location: ScattermapChartLocation,
  dataOptions: ScattermapChartDataOptionsInternal,
): ScattermapDataPoint {
  const { name, rawName, coordinates, value, colorValue, details } = location;

  const geoEntries: DataPointEntry[] = dataOptions.locations.map((item, index) => {
    return {
      ...getDataPointMetadata(item),
      value: rawName[index],
    };
  });

  const entries: NonNullable<ScattermapDataPoint['entries']> = {
    geo: geoEntries,
  };

  if (dataOptions.size) {
    entries.size = {
      ...getDataPointMetadata(dataOptions.size),
      value: value,
    };
  }

  if (dataOptions.colorBy) {
    entries.colorBy = {
      ...getDataPointMetadata(dataOptions.colorBy),
      value: colorValue as number,
    };
  }

  if (dataOptions.details) {
    const metadata = getDataPointMetadata(dataOptions.details);
    // Supports only measure "details" that already part of a map data
    if (metadata.measure) {
      entries.details = {
        ...metadata,
        value: details as number,
      };
    }
  }

  if (!coordinates) {
    throw new Error(`Scattermap location "${name}" has no coordinates`);
  }

  return {
    categories: rawName,
    displayName: name,
    coordinates: {
      lat: coordinates.lat,
      lng: coordinates.lng,
    },
    value,
    entries,
  };
}
