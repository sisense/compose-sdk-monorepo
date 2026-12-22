import { describe, expect, test, vi } from 'vitest';

import type { HighchartsOptionsInternal } from '@/domains/visualizations/core/chart-options-processor/chart-options-service.js';

import type { BuildContext } from '../../../types.js';
import { getLegacyCartesianChartOptions } from '../../helpers/highchart-options/get-legacy-cartesian-chart-options.js';
import { columnHighchartsOptionsBuilder } from './highcharts-options-builder.js';

vi.mock('../../helpers/highchart-options/get-legacy-cartesian-chart-options', () => ({
  getLegacyCartesianChartOptions: vi.fn(),
}));

describe('columnHighchartsOptionsBuilder', () => {
  describe('builder API shape', () => {
    test('exposes expected methods', () => {
      expect(typeof columnHighchartsOptionsBuilder.getChart).toBe('function');
      expect(typeof columnHighchartsOptionsBuilder.getSeries).toBe('function');
      expect(typeof columnHighchartsOptionsBuilder.getAxes).toBe('function');
      expect(typeof columnHighchartsOptionsBuilder.getLegend).toBe('function');
      expect(typeof columnHighchartsOptionsBuilder.getPlotOptions).toBe('function');
      expect(typeof columnHighchartsOptionsBuilder.getTooltip).toBe('function');
      expect(typeof columnHighchartsOptionsBuilder.getExtras).toBe('function');
    });
  });

  describe('getExtras', () => {
    test('keeps the time options of a continuous date axis', () => {
      vi.mocked(getLegacyCartesianChartOptions).mockReturnValue({
        chart: { type: 'column' },
        series: [],
        xAxis: [],
        yAxis: [],
        legend: {},
        plotOptions: {},
        tooltip: {},
        time: { useUTC: true },
      } as unknown as HighchartsOptionsInternal);

      const extras = columnHighchartsOptionsBuilder.getExtras({} as BuildContext<'column'>);

      expect(extras).toEqual({ time: { useUTC: true } });
    });
  });
});
