import React from 'react';
import ReactDOMServer from 'react-dom/server';
import { useTranslation } from 'react-i18next';

import type { TFunction } from '@sisense/sdk-common';

import { DEFAULT_TEXT_COLOR } from '@/shared/const.js';

import AdvancedAnalyticsTooltipFooter from './tooltip-footer.js';
import AdvancedAnalyticsTooltipRow from './tooltip-row.js';
import AdvancedAnalyticsTooltipTitle from './tooltip-title.js';

type ForecastToolipProps = {
  x1Value?: string;
  x2Value?: string;
  title: string;
  forecastValue: string;
  upperValue: string;
  lowerValue: string;
  confidenceValue: string;
  translate?: TFunction;
};

/**
 * Renders the tooltip body for a forecast series point: the forecast value, its upper and lower
 * bounds and the confidence interval, under a "Forecast" title and above the x-axis value footer.
 *
 * @param props - The pre-formatted strings to show: the series `title`, the `forecastValue`,
 *   `upperValue`, `lowerValue` and `confidenceValue`, the `x1Value` / `x2Value` axis labels for
 *   the footer, and an optional `translate` function that overrides the i18next one from context.
 * @returns The forecast tooltip content.
 */
export default function ForecastToolipComponent(props: ForecastToolipProps) {
  const { t } = useTranslation();
  const translate = props.translate || t;
  const { confidenceValue, lowerValue, forecastValue, upperValue, title, x1Value, x2Value } = props;

  return (
    <div
      style={{
        color: DEFAULT_TEXT_COLOR,
        fontSize: '13px',
        lineHeight: '18px',
        margin: '4px 6px',
      }}
    >
      <AdvancedAnalyticsTooltipTitle
        prefix={translate('advanced.tooltip.forecast')}
        title={title}
      />
      <div style={{ display: 'table' }}>
        <AdvancedAnalyticsTooltipRow
          name={translate('advanced.tooltip.forecastValue')}
          value={[forecastValue]}
        />
        <AdvancedAnalyticsTooltipRow
          name={translate('advanced.tooltip.max')}
          value={[upperValue]}
        />
        <AdvancedAnalyticsTooltipRow
          name={translate('advanced.tooltip.min')}
          value={[lowerValue]}
        />
        <AdvancedAnalyticsTooltipRow
          name={translate('advanced.tooltip.confidenceInterval')}
          value={[confidenceValue]}
        />
      </div>

      <AdvancedAnalyticsTooltipFooter x1Value={x1Value} x2Value={x2Value} />
    </div>
  );
}

/**
 * Renders the forecast tooltip to an HTML string, for use as a Highcharts tooltip formatter result.
 *
 * @param props - The forecast tooltip props; see `ForecastToolipComponent`.
 * @returns The tooltip markup as a static HTML string.
 */
export const renderForecastTooltipString = (props: ForecastToolipProps) =>
  ReactDOMServer.renderToString(<ForecastToolipComponent {...props} />);
