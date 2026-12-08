/* eslint-disable react-hooks/exhaustive-deps */
import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import { formatDateValue } from '@/domains/query-execution/core/date-formats/index.js';
import type { ChartRendererProps } from '@/domains/visualizations/components/chart/types';
import { applyEventHandlersToChart } from '@/domains/visualizations/core/chart-options-processor/apply-event-handlers.js';
import type {
  HighchartsOptions,
  HighchartsOptionsInternal,
} from '@/domains/visualizations/core/chart-options-processor/chart-options-service.js';
import { highchartsOptionsService } from '@/domains/visualizations/core/chart-options-processor/chart-options-service.js';
import { applyCommonHighchartsOptions } from '@/domains/visualizations/core/chart-options-processor/common-highcharts-option-service.js';
import { applyThemeToChart } from '@/domains/visualizations/core/chart-options-processor/theme-option-service.js';
import {
  BOXPLOT_CHART_TYPES,
  CARTESIAN_CHART_TYPES,
  CATEGORICAL_CHART_TYPES,
  RANGE_CHART_TYPES,
  SCATTER_CHART_TYPES,
} from '@/domains/visualizations/core/chart-options-processor/translations/types.js';
import { HighchartsRenderer } from '@/domains/visualizations/core/highcharts-renderer';
import { useSisenseContext } from '@/infra/contexts/sisense-context/sisense-context';
import { useThemeContext } from '@/infra/contexts/theme-provider';
import AlertBox from '@/shared/components/alert-box/alert-box.js';
import type { ChartType } from '@/types';

import type { SisenseChartProps, SisenseChartType } from './types.js';

const defaultOnBeforeRender = (options: HighchartsOptions) => options;

/**
 * Component that renders the Highcharts-based chart types (cartesian, categorical, scatter,
 * boxplot and range charts).
 *
 * It turns the chart data and options into Highcharts options, applies the common options, event
 * handlers and theme, then passes them through `onBeforeRender`. Alerts raised while building the
 * options are shown above the chart, but only on the render that builds them: a re-render that
 * reuses the memoized options, such as a `size` change, drops them.
 *
 * @param props - The chart type, data, data and design options, event handlers and optional size.
 * @returns The rendered chart element.
 */
export const SisenseChart = (props: SisenseChartProps) => {
  const {
    chartType,
    chartData,
    dataOptions,
    designOptions,
    onDataPointClick,
    onDataPointContextMenu,
    onDataPointsSelected,
    onBeforeRender = defaultOnBeforeRender,
    onReady,
    size,
  } = props;
  const { app } = useSisenseContext();
  const { t: translate } = useTranslation();

  const alerts: string[] = [];

  const dateFormatter = useCallback(
    (date: Date, format: string) =>
      formatDateValue(date, format, app?.settings.locale, app?.settings.dateConfig),
    [app?.settings.locale, app?.settings.dateConfig],
  );

  const { themeSettings } = useThemeContext();

  const options = useMemo((): HighchartsOptionsInternal | null => {
    const { options: highchartsOptions, alerts: highchartsOptionsAlerts } =
      highchartsOptionsService(
        chartData,
        chartType,
        designOptions,
        dataOptions,
        translate,
        themeSettings,
        dateFormatter,
      );

    alerts.push(...highchartsOptionsAlerts);

    const accessibilityEnabled = app?.settings.accessibilityConfig?.enabled || false;
    const highchartsOptionsWithCommonOptions = applyCommonHighchartsOptions(
      highchartsOptions,
      themeSettings,
      accessibilityEnabled,
    );

    const highchartsOptionsWithEventHandlers = applyEventHandlersToChart(
      highchartsOptionsWithCommonOptions,
      dataOptions,
      {
        onDataPointClick,
        onDataPointContextMenu,
        onDataPointsSelected,
      },
    );

    const highchartsThemedOptions = applyThemeToChart(
      highchartsOptionsWithEventHandlers,
      themeSettings,
    );

    return onBeforeRender(
      highchartsThemedOptions as HighchartsOptions,
    ) as HighchartsOptionsInternal;
  }, [
    chartType,
    chartData,
    dataOptions,
    designOptions,
    themeSettings,
    onDataPointClick,
    onDataPointContextMenu,
    onBeforeRender,
    translate,
  ]);

  const optionsWithSize = useMemo(() => {
    if (!options) return null;

    return {
      ...options,
      chart: {
        ...options.chart,
        ...(size?.width && { width: size.width }),
        ...(size?.height && { height: size.height }),
      },
    };
  }, [options, size]);

  return (
    optionsWithSize && (
      <div
        data-testid="chart-root"
        role="img"
        aria-label={translate('chart.visualization.label')}
        style={{
          display: 'flex',
          justifyContent: 'center',
          height: '100%',
          width: '100%',
        }}
      >
        {!!alerts.length && <AlertBox alerts={alerts} />}
        <HighchartsRenderer options={optionsWithSize} onReady={onReady} />
      </div>
    )
  );
};

const ALL_CHARTS_RENDERED_BY_SISENSE_CHART: ChartType[] = [
  ...CARTESIAN_CHART_TYPES,
  ...CATEGORICAL_CHART_TYPES,
  ...SCATTER_CHART_TYPES,
  ...BOXPLOT_CHART_TYPES,
  ...RANGE_CHART_TYPES,
];

/**
 * Type guard that checks whether a chart type is rendered by the Sisense chart.
 *
 * @param chartType - The chart type to check.
 * @returns True if the chart type is rendered by the Sisense chart.
 */
export const isSisenseChartType = (chartType: ChartType): chartType is SisenseChartType => {
  return ALL_CHARTS_RENDERED_BY_SISENSE_CHART.includes(chartType);
};

/**
 * Type guard that checks whether chart renderer props are Sisense chart props.
 *
 * @param props - The chart renderer props.
 * @returns True if the props are Sisense chart props.
 */
export const isSisenseChartProps = (props: ChartRendererProps): props is SisenseChartProps => {
  return !!props.chartType && isSisenseChartType(props.chartType) && !!props.chartData;
};
