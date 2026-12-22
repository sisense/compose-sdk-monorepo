import { type FunctionComponent, type MouseEvent, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { NOT_AVAILABLE_TEXT } from '@/shared/const';

import { useThemeContext } from '../../../../../../infra/contexts/theme-provider';
import type { IndicatorDataPointEventHandler } from '../../../../../../props';
import type { IndicatorDataPoint, StyledMeasureColumn } from '../../../../../../types';
import type {
  ChartDataOptionsInternal,
  IndicatorChartDataOptionsInternal,
} from '../../../../core/chart-data-options/types';
import type { IndicatorChartData } from '../../../../core/chart-data/types';
import type { ChartData } from '../../../../core/chart-data/types';
import { getDataPointMetadata } from '../../../../core/chart-options-processor/data-points';
import type {
  GaugeSpecificDesignOptions,
  IndicatorChartDesignOptions,
} from '../../../../core/chart-options-processor/translations/design-options';
import {
  applyFormatPlainText,
  getCompleteNumberFormatConfig,
} from '../../../../core/chart-options-processor/translations/number-format-config';
import type { DesignOptions } from '../../../../core/chart-options-processor/translations/types';
import type { ChartRendererProps } from '../../types';
import { Indicator } from '../indicator/chart/indicator';
import type { IndicatorLegacyChartDataOptions } from '../indicator/indicator-legacy-chart-data-options';
import { createLegacyChartDataOptions } from '../indicator/indicator-legacy-chart-data-options';
import { createIndicatorLegacyChartOptions } from '../indicator/indicator-legacy-chart-options';
import type { IndicatorRenderOptions } from '../indicator/indicator-render-options';
import {
  applyIndicatorRenderOptions,
  buildRenderOptionsFromLegacyOptions,
} from '../indicator/indicator-render-options';

/** Legacy chart options produced for the indicator chart. */
export type IndicatorLegacyChartOptions = ReturnType<typeof createIndicatorLegacyChartOptions>;

type IndicatorOnBeforeRender = (options: IndicatorRenderOptions) => IndicatorRenderOptions;
/** Props of the indicator canvas. */
export interface IndicatorCanvasProps {
  chartData: IndicatorChartData;
  dataOptions: IndicatorChartDataOptionsInternal;
  designOptions: IndicatorChartDesignOptions;
  onBeforeRender?: IndicatorOnBeforeRender;
  onDataPointClick?: IndicatorDataPointEventHandler;
}

const defaultOnBeforeRender: IndicatorOnBeforeRender = (options) => options;

// Helper function to create an IndicatorDataPoint
const createIndicatorDataPoint = (
  chartData: IndicatorChartData,
  dataOptions: IndicatorChartDataOptionsInternal,
): IndicatorDataPoint => {
  const entries: NonNullable<IndicatorDataPoint['entries']> = {};

  /**
   * Builds the display value of one data point entry: `undefined` when there is no value, `#N/A`
   * when the value is not available, else the carried text or the formatted number. Availability is
   * checked before the text, in the same order as `getValueText`, which produces the text drawn on
   * screen.
   *
   * @param value - The entry's value.
   * @param dataOption - The entry's data option, whose number format is applied.
   * @param text - Text the data already carries for the value.
   * @returns The display value.
   */
  const createDisplayValue = (
    value: number | undefined,
    dataOption: StyledMeasureColumn,
    text?: string,
  ) => {
    if (value === undefined) return undefined;
    if (!Number.isFinite(value)) return `#${NOT_AVAILABLE_TEXT}`;
    if (text !== undefined) return text;
    const formatConfig = getCompleteNumberFormatConfig(dataOption.numberFormatConfig);
    return applyFormatPlainText(formatConfig, value);
  };

  // Create entries for each available data option
  if (dataOptions.value && dataOptions.value.length > 0) {
    entries.value = {
      ...getDataPointMetadata(dataOptions.value[0]),
      value: chartData.value ?? 0,
      displayValue: createDisplayValue(chartData.value, dataOptions.value[0], chartData.valueText),
    };
  }

  if (
    dataOptions.secondary &&
    dataOptions.secondary.length > 0 &&
    chartData.secondary !== undefined
  ) {
    entries.secondary = {
      ...getDataPointMetadata(dataOptions.secondary[0]),
      value: chartData.secondary,
      displayValue: createDisplayValue(
        chartData.secondary,
        dataOptions.secondary[0],
        chartData.secondaryText,
      ),
    };
  }

  if (dataOptions.min && dataOptions.min.length > 0 && chartData.min !== undefined) {
    entries.min = {
      ...getDataPointMetadata(dataOptions.min[0]),
      value: chartData.min,
      displayValue: createDisplayValue(chartData.min, dataOptions.min[0], chartData.minText),
    };
  }

  if (dataOptions.max && dataOptions.max.length > 0 && chartData.max !== undefined) {
    entries.max = {
      ...getDataPointMetadata(dataOptions.max[0]),
      value: chartData.max,
      displayValue: createDisplayValue(chartData.max, dataOptions.max[0], chartData.maxText),
    };
  }

  return { entries };
};

/**
 * Canvas that renders the indicator chart.
 *
 * @param props - The chart data, data and design options, `onBeforeRender` and the click handler.
 * @returns The indicator canvas element.
 */
export const IndicatorCanvas: FunctionComponent<IndicatorCanvasProps> = (props) => {
  const {
    chartData,
    dataOptions,
    designOptions,
    onBeforeRender = defaultOnBeforeRender,
    onDataPointClick,
  } = props;
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const { t } = useTranslation();
  const { themeSettings } = useThemeContext();

  useEffect(() => {
    if (!canvasRef.current || !containerRef.current) {
      return;
    }
    const indicator = new Indicator();
    const legacyDataOptions: IndicatorLegacyChartDataOptions = createLegacyChartDataOptions(
      chartData,
      designOptions,
      dataOptions,
    );
    const legacyChartOptions = createIndicatorLegacyChartOptions(
      {
        type: designOptions.indicatorType,
        numericSubtype:
          'numericSubtype' in designOptions ? designOptions.numericSubtype : undefined,
        forceTickerView: designOptions.forceTickerView,
        tickerBarHeight: (designOptions as GaugeSpecificDesignOptions).tickerBarHeight,
      },
      {
        chartData,
        dataOptions,
        themeSettings,
      },
    );

    // convert legacy options to render options, apply 'onBeforeRender' and convert back to legacy options
    const renderOptions = buildRenderOptionsFromLegacyOptions(
      legacyDataOptions,
      legacyChartOptions,
    );
    const customizedRenderOptions = onBeforeRender(renderOptions);
    const {
      legacyDataOptions: customizedLegacyDataOptions,
      legacyChartOptions: customizedLegacyChartOptions,
    } = applyIndicatorRenderOptions(customizedRenderOptions, legacyDataOptions, legacyChartOptions);

    indicator.render(
      canvasRef.current,
      customizedLegacyDataOptions,
      customizedLegacyChartOptions,
      containerRef.current,
    );
  }, [chartData, dataOptions, designOptions, themeSettings, onBeforeRender]);

  const handleContainerClick = (event: MouseEvent<HTMLDivElement>) => {
    if (onDataPointClick) {
      const point = createIndicatorDataPoint(chartData, dataOptions);
      onDataPointClick(point, event.nativeEvent);
    }
  };

  return (
    <div
      ref={containerRef}
      data-testid="indicator-root"
      role="img"
      aria-label={t('chart.indicator.label')}
      style={{
        display: 'flex',
        justifyContent: 'center',
        width: '100%',
        height: '100%',
        alignItems: 'center',
        backgroundColor: themeSettings?.chart?.backgroundColor,
        cursor: onDataPointClick ? 'pointer' : 'default',
      }}
      onClick={handleContainerClick}
    >
      <canvas ref={canvasRef} />
    </div>
  );
};

const isIndicatorChartData = (chartData: ChartData): chartData is IndicatorChartData => {
  return chartData.type === 'indicator';
};

const isIndicatorChartDataOptionsInternal = (
  dataOptions: ChartDataOptionsInternal,
): dataOptions is IndicatorChartDataOptionsInternal => {
  return 'min' in dataOptions;
};

const isIndicatorDesignOptions = (
  designOptions: DesignOptions,
): designOptions is IndicatorChartDesignOptions => {
  return 'indicatorComponents' in designOptions;
};

/**
 * Type guard that checks whether chart renderer props are indicator canvas props.
 *
 * @param props - The chart renderer props.
 * @returns True if the props are indicator canvas props.
 */
export const isIndicatorCanvasProps = (props: ChartRendererProps): props is IndicatorCanvasProps =>
  !!props.chartData &&
  isIndicatorChartData(props.chartData) &&
  isIndicatorChartDataOptionsInternal(props.dataOptions) &&
  isIndicatorDesignOptions(props.designOptions);
