import React from 'react';
import ReactDOMServer from 'react-dom/server';
import { useTranslation } from 'react-i18next';

import type { TFunction } from '@sisense/sdk-common';

import { DEFAULT_TEXT_COLOR } from '@/shared/const.js';

import AdvancedAnalyticsTooltipFooter from './tooltip-footer.js';
import AdvancedAnalyticsTooltipRow from './tooltip-row.js';
import AdvancedAnalyticsTooltipTitle from './tooltip-title.js';

const TrendTypesFromExpression = {
  smooth: 'Advanced Smoothing',
  linear: 'Linear Trend',
  local: 'Local Estimates',
  logarithmic: 'Logarithmic Trend',
};

type TrendToolipProps = {
  x1Value?: string;
  x2Value?: string;
  modelType: keyof typeof TrendTypesFromExpression | string;
  title: string;
  trendData: {
    min: string;
    max: string;
    median: string;
    average: string;
  };
  localValue: string;
  translate?: TFunction;
};

/**
 * Renders the tooltip body for a trend series point: the trend model type, the local trend value
 * and the min / max / median / average of the trend data, under a "Trend" title and above the
 * x-axis value footer.
 *
 * @param props - The pre-formatted strings to show: the series `title`, the `modelType` key
 *   (`smooth`, `linear`, `local` or `logarithmic`; any other key shows an empty type), the
 *   `localValue`, the `trendData` statistics, the `x1Value` / `x2Value` axis labels for the
 *   footer, and an optional `translate` function that overrides the i18next one from context.
 * @returns The trend tooltip content.
 */
export default function TrendToolip(props: TrendToolipProps) {
  const { t } = useTranslation();
  const translate = props.translate || t;
  const { localValue, trendData, modelType, title, x1Value, x2Value } = props;

  const trendDataFormatted = [
    `${translate('advanced.tooltip.trendData.min')} ${trendData.min}`,
    `${translate('advanced.tooltip.trendData.max')} ${trendData.max}`,
    `${translate('advanced.tooltip.trendData.median')} ${trendData.median}`,
    `${translate('advanced.tooltip.trendData.average')} ${trendData.average}`,
  ];
  return (
    <div
      style={{
        color: DEFAULT_TEXT_COLOR,
        fontSize: '13px',
        lineHeight: '18px',
        margin: '4px 6px',
      }}
    >
      <AdvancedAnalyticsTooltipTitle prefix={translate('advanced.tooltip.trend')} title={title} />
      <div style={{ display: 'table' }}>
        <AdvancedAnalyticsTooltipRow
          name={translate('advanced.tooltip.trendType')}
          value={[TrendTypesFromExpression[modelType as keyof typeof TrendTypesFromExpression]]}
        />
        <AdvancedAnalyticsTooltipRow
          name={translate('advanced.tooltip.trendLocalValue')}
          value={[localValue]}
        />
        <AdvancedAnalyticsTooltipRow
          name={translate('advanced.tooltip.trendDataKey')}
          value={trendDataFormatted}
        />
      </div>
      <AdvancedAnalyticsTooltipFooter x1Value={x1Value} x2Value={x2Value} />
    </div>
  );
}

/**
 * Renders the trend tooltip to an HTML string, for use as a Highcharts tooltip formatter result.
 *
 * @param props - The trend tooltip props; see `TrendToolip`.
 * @returns The tooltip markup as a static HTML string.
 */
export const renderTrendTooltipString = (props: TrendToolipProps) =>
  ReactDOMServer.renderToString(<TrendToolip {...props} />);
