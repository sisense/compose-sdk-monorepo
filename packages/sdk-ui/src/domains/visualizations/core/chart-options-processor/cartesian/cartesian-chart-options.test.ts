import type { TFunction } from '@sisense/sdk-common';
import { DateLevels } from '@sisense/sdk-data';
import Highcharts from '@sisense/sisense-charts';
import { describe, expect, it, vi } from 'vitest';

import type { CartesianChartDataOptionsInternal } from '../../chart-data-options/types';
import { createDataTableFromData } from '../../chart-data-processor/table-creators';
import { cartesianData } from '../../chart-data/cartesian-data';
import type { CartesianChartData } from '../../chart-data/types';
import { BaseDesignOptions } from '../translations/base-design-options';
import type { LineChartDesignOptions } from '../translations/design-options';
import { getCartesianChartOptions } from './cartesian-chart-options.js';

const minimalChartData: CartesianChartData = {
  type: 'cartesian',
  xAxisCount: 1,
  xValues: [],
  series: [],
};

const minimalDesignOptions: LineChartDesignOptions = {
  ...(BaseDesignOptions as unknown as LineChartDesignOptions),
  designPerSeries: {},
  line: { width: 2 },
};

const translate = ((key: string) => key) as unknown as TFunction;

const makeDataOptions = (types: string[]): CartesianChartDataOptionsInternal => ({
  x: types.map((type) => ({
    column: { type, name: 'Dim' },
  })),
  y: [],
  breakBy: [],
});

describe('getCartesianChartOptions', () => {
  describe('API shape', () => {
    it('should be a function', () => {
      expect(typeof getCartesianChartOptions).toBe('function');
    });
  });

  describe('navigator guard in chart.events.load', () => {
    it('skips navigator update for 2 non-datetime X-axes', () => {
      const { options } = getCartesianChartOptions(
        minimalChartData,
        'line',
        minimalDesignOptions,
        makeDataOptions(['text', 'text']),
        translate,
      );

      const mockUpdate = vi.fn();
      const loadFn = (
        options.chart as {
          events?: {
            load?: (this: {
              chartWidth: number;
              chartHeight: number;
              update: ReturnType<typeof vi.fn>;
            }) => void;
          };
        }
      ).events?.load;
      expect(loadFn).toBeDefined();
      if (!loadFn) throw new Error('chart.events.load is missing');
      loadFn.call({ chartWidth: 800, chartHeight: 400, update: mockUpdate });

      expect(mockUpdate).not.toHaveBeenCalled();
    });

    it('runs navigator update for 2 datetime X-axes (doubled date granularity)', () => {
      const { options } = getCartesianChartOptions(
        minimalChartData,
        'line',
        minimalDesignOptions,
        makeDataOptions(['datetime', 'datetime']),
        translate,
      );

      const mockUpdate = vi.fn();
      const loadFn = (
        options.chart as {
          events?: {
            load?: (this: {
              chartWidth: number;
              chartHeight: number;
              update: ReturnType<typeof vi.fn>;
            }) => void;
          };
        }
      ).events?.load;
      if (!loadFn) throw new Error('chart.events.load is missing');
      loadFn.call({ chartWidth: 800, chartHeight: 400, update: mockUpdate });

      expect(mockUpdate).toHaveBeenCalled();
    });

    it('runs navigator update for a single X-axis', () => {
      const { options } = getCartesianChartOptions(
        minimalChartData,
        'line',
        minimalDesignOptions,
        makeDataOptions(['datetime']),
        translate,
      );

      const mockUpdate = vi.fn();
      const loadFn = (
        options.chart as {
          events?: {
            load?: (this: {
              chartWidth: number;
              chartHeight: number;
              update: ReturnType<typeof vi.fn>;
            }) => void;
          };
        }
      ).events?.load;
      if (!loadFn) throw new Error('chart.events.load is missing');
      loadFn.call({ chartWidth: 800, chartHeight: 400, update: mockUpdate });

      expect(mockUpdate).toHaveBeenCalled();
    });

    it('skips navigator update for 2 mixed (datetime + text) X-axes', () => {
      const { options } = getCartesianChartOptions(
        minimalChartData,
        'line',
        minimalDesignOptions,
        makeDataOptions(['datetime', 'text']),
        translate,
      );

      const mockUpdate = vi.fn();
      const loadFn = (
        options.chart as {
          events?: {
            load?: (this: {
              chartWidth: number;
              chartHeight: number;
              update: ReturnType<typeof vi.fn>;
            }) => void;
          };
        }
      ).events?.load;
      if (!loadFn) throw new Error('chart.events.load is missing');
      loadFn.call({ chartWidth: 800, chartHeight: 400, update: mockUpdate });

      expect(mockUpdate).not.toHaveBeenCalled();
    });
  });

  describe('line chart step in plotOptions.series', () => {
    it('sets step to false when design options omit step (clears step on merged Highcharts update)', () => {
      const { options } = getCartesianChartOptions(
        minimalChartData,
        'line',
        minimalDesignOptions,
        makeDataOptions(['datetime']),
        translate,
      );

      expect(options.plotOptions?.series?.step).toBe(false);
    });

    it('sets step to the design position when step line is enabled', () => {
      const { options } = getCartesianChartOptions(
        minimalChartData,
        'line',
        { ...minimalDesignOptions, step: 'center' },
        makeDataOptions(['datetime']),
        translate,
      );

      expect(options.plotOptions?.series?.step).toBe('center');
    });
  });

  describe('time options of continuous date axes', () => {
    const daysTable = createDataTableFromData({
      columns: [
        { name: 'Days', type: 'date' },
        { name: 'Quantity', type: 'number' },
      ],
      rows: [
        ['2024-01-04', 10],
        ['2024-01-05', 20],
        ['2024-01-08', 30],
      ],
    });

    const makeDaysDataOptions = (continuous: boolean): CartesianChartDataOptionsInternal => ({
      x: [
        {
          column: { name: 'Days', type: 'date' },
          continuous,
          granularity: DateLevels.Days,
          dateFormat: 'yyyy-MM-dd',
        },
      ],
      y: [{ column: { name: 'Quantity', aggregation: 'sum', title: 'Quantity' } }],
      breakBy: [],
    });

    const getOptions = (continuous: boolean, table = daysTable) => {
      const dataOptions = makeDaysDataOptions(continuous);
      return getCartesianChartOptions(
        cartesianData(dataOptions, table),
        'column',
        minimalDesignOptions,
        dataOptions,
        translate,
      ).options;
    };

    it('renders the ticks of a continuous date axis in UTC, like its data points', () => {
      expect(getOptions(true).time).toEqual({ useUTC: true });
    });

    it('puts every point of a continuous days axis on a tick in a non-UTC browser (Europe/Kyiv)', () => {
      const originalTimeZone = process.env.TZ;
      process.env.TZ = 'Europe/Kyiv';
      try {
        const options = getOptions(
          true,
          createDataTableFromData({
            columns: [
              { name: 'Days', type: 'date' },
              { name: 'Quantity', type: 'number' },
            ],
            rows: [
              ['2024-01-04', 10],
              ['2024-01-05', 20],
              ['2024-01-08', 30],
            ],
          }),
        );
        const xs = (options.series[0].data as { x: number }[]).map((point) => point.x);
        // The ticks Highcharts draws for this chart: like a chart, it uses its own time options when
        // it has them, else the library's shared time, which the bundled theme keeps in local time
        const time = options.time ? new Highcharts.Time(options.time) : Highcharts.time;
        const ticks = Array.from(
          time.getTimeTicks(
            {
              unitName: 'day',
              unitRange: 24 * 60 * 60 * 1000,
              count: 1,
            } as Highcharts.TimeNormalizedObject,
            Math.min(...xs),
            Math.max(...xs),
          ),
        );

        expect(xs).toHaveLength(5); // three days with data and two gap points
        xs.forEach((x) => expect(ticks).toContain(x));
      } finally {
        process.env.TZ = originalTimeZone;
      }
    });

    it('leaves the time options of a non-continuous date axis unset', () => {
      expect(getOptions(false)).not.toHaveProperty('time');
    });
  });
});
