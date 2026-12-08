import { getPaletteColor } from '@/domains/visualizations/core/chart-data-options/coloring/utils.js';
import { applyOpacity, scaleBrightness } from '@/shared/utils/color/color-interpolation.js';

import type { Color, SeriesWithAlerts } from '../../../../../../types.js';
import type { BoxplotChartData } from '../../../chart-data/types.js';
import type { SeriesType } from '../../chart-options-service.js';
import type { BoxplotChartDesignOptions } from '../design-options.js';

/**
 * Builds the Highcharts series of a boxplot chart: the box series and, when the data has one, the
 * outliers series drawn as scatter points. Colors are shades of the first palette color.
 *
 * @param data - The boxplot chart data: the box series, the optional outliers series and the x
 *   values.
 * @param chartDesignOptions - The boxplot design options; a `hollow` box type makes the boxes
 *   transparent.
 * @param paletteColors - The theme palette. Optional; the default palette is used when not set.
 * @returns The series, with an always empty alerts list.
 */
export const buildBoxplotSeries = (
  data: BoxplotChartData,
  chartDesignOptions: BoxplotChartDesignOptions,
  paletteColors?: Color[],
): SeriesWithAlerts<SeriesType[]> => {
  // todo: add outliers limit warning into alerts
  const alerts: SeriesWithAlerts<SeriesType[]>['alerts'] = [];
  const [boxSerie, outliersSerie] = data.series;
  const { boxplotType } = chartDesignOptions;

  const colorChangeCoefficient = 0.15;

  const baseColor = getPaletteColor(paletteColors, 0);

  const upperQuartileColor = baseColor;
  const lowerQuartileColor = scaleBrightness(baseColor, -1 * colorChangeCoefficient);
  const lineColor = scaleBrightness(baseColor, -2 * colorChangeCoefficient);
  const blurredLineColor = applyOpacity(lineColor, 2 * colorChangeCoefficient);

  const series: SeriesType[] = [
    {
      ...boxSerie,
      data: boxSerie.data.map((item, index) => ({
        ...item,
        color: lineColor,
        fillColor: boxplotType === 'hollow' ? 'transparent' : upperQuartileColor,
        innerBoxColor: boxplotType === 'hollow' ? 'transparent' : lowerQuartileColor,
        selected: item.blur ?? false,
        custom: {
          xValue: data.xValues[index].rawValues,
        },
      })),
      medianWidth: 1,
      maxPointWidth: 42,
      minPointWidth: 20,
      whiskerWidth: 1,
      whiskerLength: '100%',
      fillOpacity: 0.8,
      strokeOpacity: 0.8,
      showInLegend: true,
      legendIndex: 0,
      yAxis: 0,
      color: lineColor,
    },
  ];

  if (outliersSerie) {
    series.push({
      ...outliersSerie,
      data: outliersSerie.data.map((item) => ({
        ...item,
        marker: {
          lineColor: item.blur ? blurredLineColor : lineColor,
        },
        custom: {
          xValue: data.xValues[item.x].rawValues,
        },
      })),
      type: 'scatter',
      legendIndex: 1,
      showInLegend: false,
      marker: {
        enabled: true,
        fillColor: 'transparent',
        lineWidth: 1,
        lineColor: lineColor,
      },
      color: lineColor,
    });
  }

  return { series, alerts };
};
