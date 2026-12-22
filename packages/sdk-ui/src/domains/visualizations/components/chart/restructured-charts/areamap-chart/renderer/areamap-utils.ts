import type { AreamapChartDataOptionsInternal } from '@/domains/visualizations/core/chart-data-options/types.js';
import { getDataPointMetadata } from '@/domains/visualizations/core/chart-options-processor/data-points.js';
import type { AreamapDataPoint } from '@/types';

import type { GeoDataElement } from '../types.js';

/**
 * Builds the data point passed to areamap event handlers for a geo data element.
 *
 * @param geoDataElement - The area the event is about.
 * @param dataOptions - The chart's internal data options, used to describe each entry.
 * @returns The geo data element with `geo` and `color` entries; `color` is empty without a color
 *   data option.
 */
export function getAreamapDataPoint(
  geoDataElement: GeoDataElement,
  dataOptions: AreamapChartDataOptionsInternal,
) {
  const entries: NonNullable<AreamapDataPoint['entries']> = { geo: [], color: [] };

  if (dataOptions.geo) {
    entries.geo = [
      {
        ...getDataPointMetadata(dataOptions.geo),
        value: geoDataElement.geoName,
      },
    ];
  }

  if (dataOptions.color) {
    entries.color = [
      {
        ...getDataPointMetadata(dataOptions.color),
        value: geoDataElement.originalValue,
      },
    ];
  }

  return {
    ...geoDataElement,
    entries,
  };
}
