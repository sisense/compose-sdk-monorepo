import { BUILT_IN_CHART_TYPES } from '@/domains/widgets/built-in-widgets/__test-helpers__/chart-types';
import { DEFAULT_WIDGET_HEADER_HEIGHT } from '@/domains/widgets/constants';
import type { ChartType } from '@/types';

import { getChartDefaultSize, getWidgetDefaultSize } from './default-size';

describe('getChartDefaultSize', () => {
  it('returns the same size for every chart type as before', () => {
    const sizeBefore = (chartType: ChartType) => {
      if (chartType === 'table') return { width: 400, height: 500 };
      if (chartType === 'indicator') return { width: 200, height: 200 };
      return { width: 400, height: 400 };
    };

    BUILT_IN_CHART_TYPES.forEach((chartType) => {
      expect(getChartDefaultSize(chartType)).toEqual(sizeBefore(chartType));
    });
  });

  it('returns the chart size for an unknown chart type, as before', () => {
    expect(getChartDefaultSize('unknown' as ChartType)).toEqual({ width: 400, height: 400 });
  });
});

describe('getWidgetDefaultSize', () => {
  it('returns the pivot table size for a pivot', () => {
    expect(getWidgetDefaultSize('pivot')).toEqual({ width: 400, height: 500 });
  });

  it('adds the header height when the widget has a header', () => {
    expect(getWidgetDefaultSize('indicator', { hasHeader: true })).toEqual({
      width: 200,
      height: 200 + DEFAULT_WIDGET_HEADER_HEIGHT,
    });
  });
});
