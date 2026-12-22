/** @vitest-environment jsdom */
import { areamapChartBuilder } from '@/domains/visualizations/components/chart/restructured-charts/areamap-chart/areamap-chart-builder';
import { lineChartBuilder } from '@/domains/visualizations/components/chart/restructured-charts/highchart-based-charts/cartesians/line-chart/line-chart-builder';
import { columnChartBuilder } from '@/domains/visualizations/components/chart/restructured-charts/highchart-based-charts/cartesians/stackable/column-chart/column-chart-builder';
import { funnelChartBuilder } from '@/domains/visualizations/components/chart/restructured-charts/highchart-based-charts/categoricals/funnel-chart/funnel-chart-builder';
import type {
  AreamapChartDataOptionsInternal,
  CartesianChartDataOptionsInternal,
  CategoricalChartDataOptionsInternal,
  ScattermapChartDataOptionsInternal,
} from '@/domains/visualizations/core/chart-data-options/types';
import type {
  AreamapStyleOptions,
  FunnelStyleOptions,
  LineStyleOptions,
  ScattermapStyleOptions,
  StackableStyleOptions,
} from '@/types';

import { prepareChartDesignOptions } from './prepare-design-options.js';

describe('prepareChartDesignOptions', () => {
  it('should return design options for combo "line + area" chart', () => {
    const chartType = 'line';
    const dataOptionsInternal: CartesianChartDataOptionsInternal = {
      x: [
        {
          column: {
            name: 'Months',
            type: 'datelevel',
          },
          dateFormat: 'yy-MM',
        },
      ],
      y: [
        { column: { name: '$measure0_avg Cost', title: 'avg Cost' } },
        {
          column: {
            name: '$measure1_Total Revenue',
            title: 'Total Revenue',
          },
          seriesStyleOptions: {
            lineWidth: {
              width: 'thick',
            },
            markers: {
              enabled: true,
              fill: 'filled',
              size: 'large',
            },
          },
        },
      ],
      breakBy: [],
    };
    const styleOptions: LineStyleOptions = {
      subtype: 'line/basic',
      lineWidth: {
        width: 'thin',
      },
      yAxis: {
        title: {
          enabled: true,
          text: 'AVG COST',
        },
      },
      y2Axis: {
        title: {
          enabled: true,
          text: 'REVENUE',
        },
      },
      markers: {
        enabled: true,
        fill: 'hollow',
        size: 'small',
      },
      seriesLabels: {
        enabled: true,
        rotation: -90,
      },
    };
    const result = prepareChartDesignOptions(
      lineChartBuilder,
      chartType,
      dataOptionsInternal,
      styleOptions,
    );
    expect(result).toMatchSnapshot();
  });

  it('should return design options for areamap chart', () => {
    const chartType = 'areamap';
    const dataOptionsInternal: AreamapChartDataOptionsInternal = {
      geo: {
        column: {
          name: 'Country',
          type: 'text-attribute',
        },
      },
      color: {
        column: {
          name: '$measure0_sum Cost',
          title: 'Total Cost',
        },
      },
    };
    const styleOptions: AreamapStyleOptions = {
      mapType: 'world',
    };
    const result = prepareChartDesignOptions(
      areamapChartBuilder,
      chartType,
      dataOptionsInternal,
      styleOptions,
    );
    expect(result).toMatchSnapshot();
  });

  it('should throw an error if style options is not compatible with chart type (for restructured charts)', () => {
    const chartType = 'column';
    const dataOptionsInternal: CartesianChartDataOptionsInternal = {
      x: [
        {
          column: {
            name: 'Months',
            type: 'datelevel',
          },
          dateFormat: 'yy-MM',
        },
      ],
      y: [
        { column: { name: '$measure0_avg Cost', title: 'avg Cost' } },
        {
          column: {
            name: '$measure1_Total Revenue',
            title: 'Total Revenue',
          },
          seriesStyleOptions: {
            lineWidth: {
              width: 'thick',
            },
            markers: {
              enabled: true,
              fill: 'filled',
              size: 'large',
            },
          },
        },
      ],
      breakBy: [],
    };

    const incorrectStyleOptions: LineStyleOptions = {
      subtype: 'line/basic',
    };

    expect(() =>
      prepareChartDesignOptions(
        columnChartBuilder,
        chartType,
        dataOptionsInternal,
        incorrectStyleOptions,
      ),
    ).toThrowErrorMatchingSnapshot();
  });

  it('should throw an error if internal data options is not compatible with chart type (for restructured charts)', () => {
    const chartType = 'column';
    const incorrectDataOptionsInternal: AreamapChartDataOptionsInternal = {
      geo: {
        column: {
          name: 'Country',
          type: 'text-attribute',
        },
      },
      color: {
        column: {
          name: '$measure0_sum Cost',
          title: 'Total Cost',
        },
      },
    };
    const styleOptions: StackableStyleOptions = {
      subtype: 'column/stackedcolumn100',
    };

    expect(() =>
      prepareChartDesignOptions(
        columnChartBuilder,
        chartType,
        incorrectDataOptionsInternal,
        styleOptions,
      ),
    ).toThrowErrorMatchingSnapshot();
  });

  it('should return design options for scattermap chart', () => {
    const chartType = 'scattermap';
    const dataOptionsInternal: ScattermapChartDataOptionsInternal = {
      locations: [
        {
          column: {
            name: 'Country',
            type: 'text-attribute',
          },
        },
      ],
      locationLevel: 'auto',
    };
    const styleOptions: ScattermapStyleOptions = {
      markers: {
        fill: 'hollow-bold',
      },
    };
    const result = prepareChartDesignOptions(
      undefined,
      chartType,
      dataOptionsInternal,
      styleOptions,
    );
    expect(result).toMatchSnapshot();
  });

  it('should return design options for funnel chart', () => {
    const chartType = 'funnel';
    const dataOptionsInternal: CategoricalChartDataOptionsInternal = {
      y: [
        {
          column: {
            title: 'Unique Users',
            aggregation: 'sum',
            name: '$measure0_Unique Users',
          },
          enabled: true,
          sortType: 'sortDesc',
        },
      ],
      breakBy: [{ column: { name: 'Stage', type: 'string' } }],
    };
    const styleOptions: FunnelStyleOptions = {
      legend: {
        enabled: true,
        position: 'left',
      },
      seriesLabels: {
        showCategory: true,
        showPercentage: true,
        showPercentDecimals: true,
        enabled: true,
        showValue: true,
      },
      funnelDirection: 'regular',
      dataLimits: {
        seriesCapacity: 3,
      },
    };
    const result = prepareChartDesignOptions(
      funnelChartBuilder,
      chartType,
      dataOptionsInternal,
      styleOptions,
    );
    expect(result).toMatchSnapshot();
  });
});
