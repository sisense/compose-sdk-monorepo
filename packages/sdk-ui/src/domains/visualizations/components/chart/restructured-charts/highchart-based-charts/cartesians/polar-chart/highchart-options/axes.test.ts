import type { TFunction } from '@sisense/sdk-common';

import { withPolarSpecificAxisSettings } from '@/domains/visualizations/core/chart-options-processor/cartesian/utils/axis/axis-transformers.js';
import type { AxisSettings } from '@/domains/visualizations/core/chart-options-processor/translations/axis-section.js';
import type { CompleteThemeSettingsInternal } from '@/types';

import type { BuildContext } from '../../../types.js';
import { getCartesianXAxis } from '../../helpers/highchart-options/axis.js';
import { getBasicYAxisSettings } from '../../helpers/highchart-options/y-axis.js';
import { getAxes } from './axes.js';

// Mock dependencies
vi.mock('../../helpers/highchart-options/axis', () => ({
  getCartesianXAxis: vi.fn(),
}));

vi.mock('../../helpers/highchart-options/y-axis', () => ({
  getBasicYAxisSettings: vi.fn(),
}));

vi.mock(
  '@/domains/visualizations/core/chart-options-processor/cartesian/utils/axis/axis-transformers',
  () => ({
    withPolarSpecificAxisSettings: vi.fn(),
  }),
);

const mockedGetCartesianXAxis = vi.mocked(getCartesianXAxis);
const mockedGetBasicYAxisSettings = vi.mocked(getBasicYAxisSettings);
const mockedWithPolarSpecificAxisSettings = vi.mocked(withPolarSpecificAxisSettings);

describe('polar-chart axes', () => {
  const mockContext: BuildContext<'polar'> = {
    chartData: {
      type: 'cartesian',
      xValues: [],
      series: [],
      xAxisCount: 1,
    },
    dataOptions: {
      x: [{ column: { name: 'x', type: 'text' } }],
      y: [{ column: { name: 'y', type: 'number' } }],
      breakBy: [],
    },
    designOptions: {
      lineType: 'straight',
      legend: {
        enabled: true,
        position: 'bottom',
      },
      lineWidth: 2,
      marker: { enabled: false, size: 'small', fill: 'full' },
      xAxis: {
        type: 'linear',
        enabled: true,
        titleEnabled: false,
        title: null,
        gridLine: true,
        labels: true,
        min: null,
        max: null,
        tickInterval: null,
      },
      yAxis: {
        type: 'linear',
        enabled: true,
        titleEnabled: false,
        title: null,
        gridLine: true,
        labels: true,
        min: null,
        max: null,
        tickInterval: null,
      },
      autoZoom: { enabled: true },
      dataLimits: { seriesCapacity: 50, categoriesCapacity: 100000 },
      polarType: 'column',
      designPerSeries: {},
    },
    extraConfig: {
      translate: vi.fn() as unknown as TFunction,
      themeSettings: {} as CompleteThemeSettingsInternal,
      dateFormatter: vi.fn(),
      accessibilityEnabled: false,
      defaultNumberFormattingEnabled: true,
    },
  };

  const mockXAxisSettings = [
    {
      type: 'linear',
      enabled: true,
      title: { text: 'X Axis' },
      categories: ['A', 'B', 'C'],
    },
  ];

  const mockYAxisSettings = [
    {
      type: 'linear',
      enabled: true,
      title: { text: null },
      min: 0,
      max: 100,
    },
  ];

  const mockPolarXAxisSettings = [
    {
      type: 'linear',
      enabled: true,
      title: { text: 'X Axis' },
      categories: ['A', 'B', 'C'],
      startOnTick: false,
      endOnTick: false,
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();

    mockedGetCartesianXAxis.mockReturnValue(mockXAxisSettings as AxisSettings[]);
    mockedGetBasicYAxisSettings.mockReturnValue(mockYAxisSettings as AxisSettings[]);
    mockedWithPolarSpecificAxisSettings.mockReturnValue(mockPolarXAxisSettings as AxisSettings[]);
  });

  describe('getAxes', () => {
    it('should generate axes for polar charts', () => {
      const result = getAxes(mockContext);

      expect(result).toEqual({
        xAxis: mockPolarXAxisSettings,
        yAxis: mockYAxisSettings,
      });
    });

    it('should call getCartesianXAxis with horizontal orientation', () => {
      getAxes(mockContext);

      expect(mockedGetCartesianXAxis).toHaveBeenCalledWith(mockContext, 'horizontal');
    });

    it('should call getBasicYAxisSettings with polar chart type', () => {
      getAxes(mockContext);

      expect(mockedGetBasicYAxisSettings).toHaveBeenCalledWith(mockContext, 'polar');
    });

    it('should apply polar-specific axis settings to X-axis', () => {
      getAxes(mockContext);

      expect(mockedWithPolarSpecificAxisSettings).toHaveBeenCalledWith(mockXAxisSettings);
    });

    it('should not modify Y-axis settings (handled at design options level)', () => {
      const result = getAxes(mockContext);

      // Y-axis should be returned as-is from getBasicYAxisSettings
      expect(result.yAxis).toBe(mockYAxisSettings);
      // Should not be passed through any polar-specific transformers
      expect(mockedWithPolarSpecificAxisSettings).not.toHaveBeenCalledWith(mockYAxisSettings);
    });

    it('should handle empty axis settings', () => {
      mockedGetCartesianXAxis.mockReturnValue([]);
      mockedGetBasicYAxisSettings.mockReturnValue([]);
      mockedWithPolarSpecificAxisSettings.mockReturnValue([]);

      const result = getAxes(mockContext);

      expect(result).toEqual({
        xAxis: [],
        yAxis: [],
      });
    });

    it('should handle multiple axis settings', () => {
      const multipleXAxis = [
        { type: 'linear', enabled: true, title: { text: 'X1' } },
        { type: 'linear', enabled: true, title: { text: 'X2' } },
      ];
      const multipleYAxis = [
        { type: 'linear', enabled: true, title: { text: null } },
        { type: 'linear', enabled: true, title: { text: null } },
      ];
      const polarMultipleXAxis = [
        { type: 'linear', enabled: true, title: { text: 'X1' }, startOnTick: false },
        { type: 'linear', enabled: true, title: { text: 'X2' }, startOnTick: false },
      ];

      mockedGetCartesianXAxis.mockReturnValue(multipleXAxis as AxisSettings[]);
      mockedGetBasicYAxisSettings.mockReturnValue(multipleYAxis as AxisSettings[]);
      mockedWithPolarSpecificAxisSettings.mockReturnValue(polarMultipleXAxis as AxisSettings[]);

      const result = getAxes(mockContext);

      expect(result).toEqual({
        xAxis: polarMultipleXAxis,
        yAxis: multipleYAxis,
      });

      expect(mockedWithPolarSpecificAxisSettings).toHaveBeenCalledWith(multipleXAxis);
    });
  });
});
