import type { PointLabelObject } from '@sisense/sisense-charts';

import { prepareDataLabelsOptions } from '@/domains/visualizations/core/chart-options-processor/series-labels';
import { getDarkFactor, toColor } from '@/shared/utils/color';

import type { CompleteThemeSettingsInternal } from '../../../../../../types';
import type { CategoricalChartDataOptionsInternal } from '../../../chart-data-options/types';
import type { CategoricalChartData } from '../../../chart-data/types';
import type { SunburstChartDesignOptions } from '../design-options';
import { formatNumberWithFallback } from '../number-format-config';
import { tooltipSeparator } from '../scatter-tooltip';

const ROOT_LEVEL_SIZE_PER_CATEGORIES = Object.freeze({
  1: 80,
  2: 70,
  3: 60,
  4: 50,
});

/**
 * Builds the Highcharts `levels` of the sunburst series. Level 1 is the center circle, which shows
 * the measure title and the formatted total; each next level is one category ring, with data
 * labels built from that category's series labels design options.
 *
 * @param chartData - The categorical chart data; its x-axis count sets the number of rings.
 * @param dataOptions - The categorical data options. The first y column's number format formats
 *   the center total; the number of categories sets the center size.
 * @param designOptions - The sunburst design options. `seriesLabels` is either one setting for
 *   all rings or an array with one setting per ring.
 * @param themeSettings - The theme, for the center background and text colors. Optional.
 * @param defaultNumberFormattingEnabled - Whether the center total is number-formatted when the
 *   y column has no explicit number format. Defaults to `true`.
 * @returns The level options: the center level followed by one level per category ring.
 */
export function prepareSunburstLevels(
  chartData: CategoricalChartData,
  dataOptions: CategoricalChartDataOptionsInternal,
  designOptions: SunburstChartDesignOptions,
  themeSettings?: CompleteThemeSettingsInternal,
  defaultNumberFormattingEnabled = true,
) {
  const rawConfig = dataOptions.y?.[0]?.numberFormatConfig;

  const rootLevelOptions = {
    level: 1,
    color: themeSettings?.chart?.backgroundColor ?? 'white',
    dataLabels: {
      enabled: true,
      useHTML: true,
      className: '!csdk-overflow-visible',
      formatter(this: PointLabelObject) {
        const { value } = this.point as unknown as { value: number };

        return `
        <div style="text-align: center; transform: translateY(calc(-50% + 15px))">
          <div style="color: ${
            themeSettings?.chart?.secondaryTextColor ?? '#9EA2AB'
          }; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: 18px; line-height: 22px">${
          this.point.name
        }</div>
          ${tooltipSeparator()}
          <div style="
            font-weight: 600;
            font-size: 18px;
            line-height: 22px;
            color: ${themeSettings?.chart?.textColor ?? '#5B6372'}
            "
            >${formatNumberWithFallback(value, rawConfig, defaultNumberFormattingEnabled)}</div>
        </div>
      `;
      },
    },
    levelSize: {
      unit: 'percentage',
      value:
        ROOT_LEVEL_SIZE_PER_CATEGORIES[
          dataOptions.breakBy.length as keyof typeof ROOT_LEVEL_SIZE_PER_CATEGORIES
        ] || 50,
    },
  };

  const secondaryLevelOptions = Array.from(new Array(chartData.xAxisCount)).map((_, i) => {
    const seriesLabelsOptions = Array.isArray(designOptions.seriesLabels)
      ? designOptions.seriesLabels[i]
      : designOptions.seriesLabels;
    const dataLabelsOptions = prepareDataLabelsOptions(seriesLabelsOptions);
    const { prefix, suffix } = seriesLabelsOptions ?? {};
    return {
      level: i + 2,
      dataLabels: {
        useHTML: true,
        ...dataLabelsOptions,
        formatter(this: PointLabelObject) {
          const isDarkBG = getDarkFactor(toColor(this.color as string)) > 0.4;
          let color = isDarkBG ? 'white' : 'rgb(43, 51, 66)';

          if (dataLabelsOptions.style?.color && dataLabelsOptions.style.color !== 'contrast') {
            color = dataLabelsOptions.style.color;
          }

          return `<div
          style="
          display: inline;
          color: ${color};
          background-color: ${dataLabelsOptions.backgroundColor ?? ''};
          padding: ${dataLabelsOptions.padding ?? 0}px;
          font-size: ${dataLabelsOptions.style?.fontSize ?? ''}px;
          font-weight: ${dataLabelsOptions.style?.fontWeight ?? ''};
          font-style: ${dataLabelsOptions.style?.fontStyle ?? ''};
          font-family: ${dataLabelsOptions.style?.fontFamily ?? ''};
          border-width: ${dataLabelsOptions.borderWidth ?? 0}px;
          border-style: solid;
          border-color: ${dataLabelsOptions.borderColor ?? ''};
          border-radius: ${dataLabelsOptions.borderRadius ?? 0}px;
          text-overflow: ${dataLabelsOptions.style?.textOverflow ?? ''};"
          >${prefix ?? ''}${this.point.name}${suffix ?? ''}</div>`;
        },
      },
    };
  });

  return [rootLevelOptions, ...secondaryLevelOptions];
}
