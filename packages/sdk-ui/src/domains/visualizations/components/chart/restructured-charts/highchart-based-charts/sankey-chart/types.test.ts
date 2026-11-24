import { describe, expect, it } from 'vitest';

import type { ChartData } from '@/domains/visualizations/core/chart-data/types';

import type { SankeyChartData } from './types.js';
import { isSankeyChartData } from './types.js';

describe('Sankey chart types', () => {
  it('isSankeyChartData narrows when type is sankey', () => {
    const data: ChartData = {
      type: 'sankey',
      links: [],
      nodes: [],
    };
    expect(isSankeyChartData(data)).toBe(true);
    if (!isSankeyChartData(data)) {
      return;
    }
    const typed: SankeyChartData = data;
    expect(typed.links).toEqual([]);
  });

  it('isSankeyChartData is false for other chart data', () => {
    const data: ChartData = {
      type: 'cartesian',
      xAxisCount: 1,
      xValues: [],
      series: [],
    };
    expect(isSankeyChartData(data)).toBe(false);
  });
});
