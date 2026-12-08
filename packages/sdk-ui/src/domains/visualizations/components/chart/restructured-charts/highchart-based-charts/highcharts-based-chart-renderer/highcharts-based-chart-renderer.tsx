import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import type {
  SisenseChartDataPointEventHandler,
  SisenseChartDataPointsEventHandler,
} from '@/domains/visualizations/components/chart/components/sisense-chart/types.js';
import type { ChartRendererProps } from '@/domains/visualizations/components/chart/types.js';
import type { HighchartsOptionsInternal } from '@/domains/visualizations/core/chart-options-processor/chart-options-service.js';
import { HighchartsRenderer } from '@/domains/visualizations/core/highcharts-renderer';
import type { BeforeRenderHandler } from '@/props';
import AlertBox from '@/shared/components/alert-box/alert-box.js';
import type { ContainerSize } from '@/shared/components/dynamic-size-container/dynamic-size-container.js';

import type { TypedChartData, TypedDataOptionsInternal, TypedDesignOptions } from '../../types.js';
import type { BuildContext, HighchartBasedChartTypes, HighchartsOptionsBuilder } from '../types.js';
import { buildHighchartsOptions } from './build-highchart-options.js';
import { useExtraConfig } from './use-extra-config.js';
import { isHighchartsBasedChart } from './utils.js';

/**
 * Props of the renderer component that {@link createHighchartsBasedChartRenderer} creates.
 */
export type HighchartsBasedChartRendererProps<CT extends HighchartBasedChartTypes> = {
  chartData: TypedChartData<CT>;
  dataOptions: TypedDataOptionsInternal<CT>;
  designOptions: TypedDesignOptions<CT>;
  size: ContainerSize;
  onDataPointClick?: SisenseChartDataPointEventHandler;
  onDataPointContextMenu?: SisenseChartDataPointEventHandler;
  onDataPointsSelected?: SisenseChartDataPointsEventHandler;
  onBeforeRender?: BeforeRenderHandler;
  /**
   * Called when Highcharts finishes painting the chart (`chart.events.load` /
   * `render`). Used by RegularChart as the paint signal for the shared chart
   * `onReady` readiness contract (see `BaseChartEventProps.onReady` in props).
   */
  onReady?: () => void;
};

/**
 * Chart type pieces that {@link createHighchartsBasedChartRenderer} builds a renderer from.
 */
type HighchartsBasedChartRendererParams<CT extends HighchartBasedChartTypes> = {
  /**
   * The builder of highcharts options for specific chart type.
   */
  highchartsOptionsBuilder: HighchartsOptionsBuilder<CT>;
  /**
   * The function to get the alerts for specific chart type.
   */
  getAlerts: (ctx: BuildContext<CT>) => string[];
};

/**
 * Creates a specific highcharts based chart renderer component
 * with memoized highcharts options builder and alerts builder.
 *
 * @param params - Chart type pieces: `highchartsOptionsBuilder` builds the Highcharts options
 *   sections, and `getAlerts` returns the alerts shown above the chart.
 * @returns The highcharts based chart renderer component. It renders the chart sized to the
 *   container, with an alert box when `getAlerts` returns any alerts.
 */
export function createHighchartsBasedChartRenderer<CT extends HighchartBasedChartTypes>(
  params: HighchartsBasedChartRendererParams<CT>,
): React.FC<HighchartsBasedChartRendererProps<CT>> {
  const { highchartsOptionsBuilder, getAlerts } = params;
  return function HighchartsBasedChartRenderer({
    chartData,
    dataOptions,
    designOptions,
    onDataPointClick,
    onDataPointContextMenu,
    onDataPointsSelected,
    onBeforeRender,
    onReady,
    size,
  }: HighchartsBasedChartRendererProps<CT>) {
    const { t } = useTranslation();
    const extraConfig = useExtraConfig();

    const highchartsOptions: HighchartsOptionsInternal = useMemo(
      () =>
        buildHighchartsOptions({
          highchartsOptionsBuilder,
          chartData,
          dataOptions,
          designOptions,
          dataPointsEventHandlers: {
            onDataPointClick,
            onDataPointContextMenu,
            onDataPointsSelected,
          },
          extraConfig,
          onBeforeRender,
        }),
      [
        chartData,
        dataOptions,
        designOptions,
        onDataPointClick,
        onDataPointContextMenu,
        onDataPointsSelected,
        extraConfig,
        onBeforeRender,
      ],
    );

    const highchartsOptionsWithSize = useMemo(() => {
      if (!highchartsOptions) return null;

      return {
        ...highchartsOptions,
        chart: {
          ...highchartsOptions.chart,
          ...(size?.width && { width: size.width }),
          ...(size?.height && { height: size.height }),
        },
      };
    }, [highchartsOptions, size]);

    const alerts: string[] = getAlerts({
      chartData,
      dataOptions,
      designOptions,
      extraConfig,
    });

    return (
      highchartsOptionsWithSize && (
        <div
          data-testid="chart-root"
          role="img"
          aria-label={t('chart.visualization.label')}
          style={{
            display: 'flex',
            justifyContent: 'center',
            height: '100%',
            width: '100%',
          }}
        >
          {!!alerts.length && <AlertBox alerts={alerts} />}
          <HighchartsRenderer options={highchartsOptionsWithSize} onReady={onReady} />
        </div>
      )
    );
  };
}

/**
 * Type guard to check if a value is a valid props object for the HighchartsBasedChartRenderer component.
 *
 * @param props - Chart renderer props of any chart type.
 * @returns `true` when the props carry chart data and a Highcharts-based chart type, `false`
 *   otherwise.
 */
export function isHighchartsBasedChartRendererProps<CT extends HighchartBasedChartTypes>(
  props: ChartRendererProps,
): props is HighchartsBasedChartRendererProps<CT> {
  return !!props.chartData && !!props.chartType && isHighchartsBasedChart(props.chartType);
}
