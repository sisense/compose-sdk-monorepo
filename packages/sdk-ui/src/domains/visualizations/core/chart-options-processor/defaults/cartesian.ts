/* eslint-disable @typescript-eslint/no-use-before-define */
import merge from 'deepmerge';
import type { DeepPick } from 'ts-essentials';

import type { ChartType } from '../../../../../types';
import type { HighchartsOptionsInternal, Stacking } from '../chart-options-service';
import type { AxisSettings } from '../translations/axis-section';
import type { PolarType } from '../translations/design-options';
import { getLegendSettings } from '../translations/legend-section';
import type { TextStyle } from '../translations/types';

export const lineColorDefault = '#d1d1d7';
const titleMargin = 25;
const autoRotation = [-10, -20, -30, -40, -50, -60, -70, -80, -90];

export const fontStyleDefault: TextStyle = {
  fontSize: '13px',
  fontWeight: 'normal',
  textOutline: 'none',
  pointerEvents: 'none',
};

export const stackTotalFontStyleDefault: TextStyle = {
  fontSize: '13px',
  textOverflow: 'ellipsis',
  pointerEvents: 'none',
  textOutline: 'none',
  fontWeight: 'bold',
};

export const xAxisDefaults: AxisSettings = {
  labels: {
    overflow: 'none',
    enabled: true,
    autoRotation,
    style: fontStyleDefault,
  },
  tickmarkPlacement: 'on',
  title: {
    text: '',
    enabled: false,
    margin: titleMargin,
    style: fontStyleDefault,
  },
  gridLineDashStyle: 'Dot',
  minorGridLineWidth: 0,
  startOnTick: false,
  endOnTick: false,
  lineColor: lineColorDefault,
  lineWidth: 1,
  tickColor: lineColorDefault,
  minorTickColor: lineColorDefault,
  gridLineColor: lineColorDefault,
  minorGridLineColor: lineColorDefault,
};

export const yAxisDefaults: AxisSettings = {
  labels: {
    autoRotation,
    style: fontStyleDefault,
  },
  tickmarkPlacement: 'on',
  startOnTick: true,
  endOnTick: true,
  title: {
    text: '',
    margin: titleMargin,
    enabled: false,
    style: fontStyleDefault,
  },
  gridLineWidth: 1,
  minorTickWidth: 0,
  tickWidth: 0,
  minorGridLineWidth: 0,
  gridLineDashStyle: 'Dot',
  lineColor: lineColorDefault,
  lineWidth: 1,
  tickColor: lineColorDefault,
  minorTickColor: lineColorDefault,
  gridLineColor: lineColorDefault,
  minorGridLineColor: lineColorDefault,
  minorGridLineDashStyle: 'Dot',
  stackLabels: {
    style: stackTotalFontStyleDefault,
    crop: true,
    allowOverlap: false,
    enabled: false,
    rotation: 0,
    labelrank: 99999,
    x: 0,
    y: 0,
  },
  showLastLabel: true,
};

/**
 * Returns the default Highcharts options for a cartesian chart type: {@link cartesianDefaults}
 * merged with the area, bar, column or polar defaults the type needs. Line charts and unknown
 * types get `cartesianDefaults` itself, not a copy.
 *
 * @param chartType - The chart type.
 * @param polarType - How a polar chart draws its series. Used only for `polar`.
 * @param stacking - The stacking mode. Used only for area, bar, column and area range charts.
 * @returns The default Highcharts options.
 */
export const chartOptionsDefaults = (
  chartType: ChartType,
  polarType?: PolarType,
  stacking?: Stacking,
): HighchartsOptionsInternal => {
  switch (chartType) {
    case 'line':
      return cartesianDefaults;
    case 'area':
      return merge(cartesianDefaults, areaDefaults(stacking));
    case 'bar':
      return merge(cartesianDefaults, barDefaults(stacking));
    case 'column':
      return merge(cartesianDefaults, columnDefaults(stacking));
    case 'polar':
      return merge(
        cartesianDefaults,
        polarDefaults(polarType) as Partial<HighchartsOptionsInternal>,
      );
    case 'arearange':
      return merge(cartesianDefaults, areaDefaults(stacking));
    default:
      return cartesianDefaults;
  }
};

/**
 * Default Highcharts options shared by every cartesian chart: no credits, exporting on, faded
 * inactive areas, hidden data labels, and the selected-point state.
 */
export const cartesianDefaults: HighchartsOptionsInternal = {
  chart: {
    type: 'line',
    spacing: [],
    alignTicks: false,
    polar: false,
  },
  legend: getLegendSettings(),
  credits: {
    enabled: false,
  },
  exporting: {
    enabled: true,
  },
  plotOptions: {
    area: {
      className: 'area-series--without-pointer-events',
      states: {
        inactive: {
          enabled: true,
          opacity: 0.3,
        },
      },
    },
    series: {
      dataLabels: {
        enabled: false,
        crop: false,
        style: {
          ...fontStyleDefault,
          textOutline: 'none',
        },
      },
      stickyTracking: false,
      states: {
        select: {
          color: null, // Explicitly set to null in order to inherit from series color
          opacity: 0.3,
          borderColor: 'transparent',
        },
      },
    },
  },
  xAxis: [],
  yAxis: [],
  series: [],
  boost: {
    useGPUTranslations: true,
    usePreAllocated: true,
  },
};

/**
 * Default Highcharts options for an area chart. A stacked area gets white lines between areas.
 *
 * @param stacking - The stacking mode. Optional; without it nothing stacks.
 * @returns The area plot options.
 */
export const areaDefaults = (stacking?: Stacking) => ({
  plotOptions: {
    area: {
      ...(stacking && {
        lineColor: '#ffffff',
      }),
    },
    series: {
      ...(stacking && {
        stacking,
      }),
    },
  },
});

/**
 * Default Highcharts options for a column chart: tight group and point padding, and no borders
 * when stacked.
 *
 * @param stacking - The stacking mode. Optional; without it nothing stacks.
 * @returns The column plot options.
 */
export const columnDefaults = (stacking?: Stacking) => ({
  plotOptions: {
    column: {
      groupPadding: 0.1,
      pointPadding: 0.01,
      ...(stacking && { borderWidth: 0 }),
    },
    series: {
      ...(stacking && { stacking }),
    },
  },
});

/**
 * Default Highcharts options for a bar chart: tight group and point padding, and no borders when
 * stacked.
 *
 * @param stacking - The stacking mode. Optional; without it nothing stacks.
 * @returns The bar plot options.
 */
export const barDefaults = (stacking?: Stacking) => ({
  plotOptions: {
    bar: {
      groupPadding: 0.1,
      pointPadding: 0.01,
      ...(stacking && { borderWidth: 0 }),
    },
    series: {
      ...(stacking && { stacking }),
    },
  },
});

function polarDefaults(polarType?: PolarType): DeepPick<
  HighchartsOptionsInternal,
  {
    plotOptions: { series: { stacking: true; fillOpacity: true } };
  }
> {
  return {
    plotOptions: {
      series: {
        ...(polarType !== 'line' && { stacking: 'normal' }),
        fillOpacity: 1,
      },
    },
  };
}
