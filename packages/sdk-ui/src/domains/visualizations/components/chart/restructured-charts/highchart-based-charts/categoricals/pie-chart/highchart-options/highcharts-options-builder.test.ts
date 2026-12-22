import type { TFunction } from 'i18next';
import { describe, expect, it, vi } from 'vitest';

import type { CompleteThemeSettingsInternal } from '@/types';

import type { BuildContext } from '../../../types.js';
import type { PieChartDesignOptions } from '../types.js';
import { pieHighchartsOptionsBuilder } from './highcharts-options-builder.js';

/** Returns the pie plot options the builder produces, failing the test when they are missing. */
function getPieOptions(ctx: BuildContext<'pie'>) {
  const pieOptions = pieHighchartsOptionsBuilder.getPlotOptions(ctx)?.pie;
  if (!pieOptions) throw new Error('pie plot options are missing');
  return pieOptions;
}

describe('Pie Highcharts Options Builder', () => {
  const createMockContext = (
    designOptions: Partial<PieChartDesignOptions> = {},
  ): BuildContext<'pie'> => ({
    // Simplified on purpose: plain numbers as series points.
    chartData: {
      type: 'categorical',
      xAxisCount: 1,
      xValues: [['A', 'B', 'C']],
      series: [
        {
          name: 'Series 1',
          data: [10, 20, 30],
          type: 'pie',
        },
      ],
    } as unknown as BuildContext<'pie'>['chartData'],
    // Simplified on purpose: a bare column where a styled column is expected.
    dataOptions: {
      y: [{ name: 'Values', aggregation: 'sum' }],
      breakBy: [],
    } as unknown as BuildContext<'pie'>['dataOptions'],
    designOptions: {
      pieType: 'classic',
      seriesLabels: {
        enabled: true,
        showCategory: true,
        showValue: false,
        percentageLabels: {
          enabled: true,
          showDecimals: false,
        },
      },
      legend: {
        enabled: true,
        position: 'bottom',
      },
      convolution: { enabled: false },
      dataLimits: {
        seriesCapacity: 50000,
        categoriesCapacity: 50000,
      },
      ...designOptions,
    } as PieChartDesignOptions,
    extraConfig: {
      translate: vi.fn((key: string) => key) as unknown as TFunction,
      themeSettings: {
        chart: {
          textColor: '#000000',
        },
        typography: {
          fontFamily: 'Arial',
          primaryTextColor: '#000000',
        },
      } as CompleteThemeSettingsInternal,
      dateFormatter: vi.fn(() => 'formatted-date'),
      accessibilityEnabled: false,
      defaultNumberFormattingEnabled: true,
    },
  });

  describe('getPlotOptions', () => {
    it('should return basic plot options without semicircle', () => {
      const ctx = createMockContext();

      const pieOptions = getPieOptions(ctx);

      expect(pieOptions).toBeDefined();
      expect(pieOptions.startAngle).toBeUndefined();
      expect(pieOptions.endAngle).toBeUndefined();
    });

    it('should add startAngle, endAngle, and center positioning when semiCircle is true', () => {
      const ctx = createMockContext({ semiCircle: true });

      const pieOptions = getPieOptions(ctx);

      expect(pieOptions).toBeDefined();
      expect(pieOptions.startAngle).toBe(-90);
      expect(pieOptions.endAngle).toBe(90);
      expect(pieOptions.center).toEqual(['50%', '75%']);
    });

    it('should not add startAngle, endAngle, or center when semiCircle is false', () => {
      const ctx = createMockContext({ semiCircle: false });

      const pieOptions = getPieOptions(ctx);

      expect(pieOptions).toBeDefined();
      expect(pieOptions.startAngle).toBeUndefined();
      expect(pieOptions.endAngle).toBeUndefined();
      expect(pieOptions.center).toBeUndefined();
    });

    it('should preserve other pie options when adding semicircle', () => {
      const ctx = createMockContext({
        semiCircle: true,
        pieType: 'donut',
      });

      const pieOptions = getPieOptions(ctx);

      expect(pieOptions).toBeDefined();
      expect(pieOptions.startAngle).toBe(-90);
      expect(pieOptions.endAngle).toBe(90);
      expect(pieOptions.center).toEqual(['50%', '75%']);
      expect(pieOptions.innerSize).toBe('40%'); // donut has 40% inner size
      expect(pieOptions.showInLegend).toBe(true);
    });
  });
});
