import type { AreamapChartDataOptionsInternal } from '@/domains/visualizations/core/chart-data-options/types.js';

import type { GeoDataElement } from '../types.js';
import { getAreamapDataPoint } from './areamap-utils.js';

const geoDataElement: GeoDataElement = {
  geoName: 'France',
  originalValue: 42,
  formattedOriginalValue: '42',
  color: '#123456',
};

const geo: AreamapChartDataOptionsInternal['geo'] = {
  column: { name: 'Country', type: 'text-attribute' },
};

describe('getAreamapDataPoint', () => {
  it('gives a point without a color data option an empty color entry list', () => {
    const point = getAreamapDataPoint(geoDataElement, { geo });

    expect(point).toMatchObject({
      ...geoDataElement,
      entries: {
        geo: [{ dataOption: geo, value: 'France' }],
        color: [],
      },
    });
  });

  it('gives a point with a color data option its color entry', () => {
    const color: NonNullable<AreamapChartDataOptionsInternal['color']> = {
      column: { name: 'Revenue', aggregation: 'sum' },
    };

    const point = getAreamapDataPoint(geoDataElement, { geo, color });

    expect(point.entries.color).toEqual([
      expect.objectContaining({ dataOption: color, value: 42 }),
    ]);
  });
});
