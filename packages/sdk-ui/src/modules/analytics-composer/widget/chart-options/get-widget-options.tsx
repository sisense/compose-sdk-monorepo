import type { MetadataItem } from '@sisense/sdk-data';
import { createDimensionalElementFromMetadataItem, isDatetime } from '@sisense/sdk-data';
import { merge } from 'ts-deepmerge';

import { normalizeAnyColumn } from '@/domains/visualizations/core/chart-data-options/utils';
import { getDefaultStyleOptions } from '@/domains/visualizations/core/chart-options-processor/chart-options-service';
import type { ChartSubtype } from '@/domains/visualizations/core/chart-options-processor/subtype-to-design-options';
import { isCartesian } from '@/domains/visualizations/core/chart-options-processor/translations/types';
import { readDatetimeMaskFormat } from '@/domains/widgets/components/widget-by-id/translate-widget-data-options';
import { INDICATOR_DEFAULT_STYLE_OPTIONS } from '@/modules/analytics-composer/code/default-options/style-options';
import type {
  AxesMapping,
  ChartRecommendations,
  ExpandedQueryModel,
} from '@/modules/analytics-composer/types';
import type {
  ChartDataOptions,
  ChartStyleOptions,
  ChartType,
  IndicatorStyleOptions,
} from '@/types';

/**
 * Returns the chart recommendations of a query response, or a table when it has none.
 *
 * @param response - The expanded query model returned by the NLQ API.
 * @returns The response's chart recommendations, or a table recommendation with no axes mapping.
 * @sisenseInternal
 */
export const getChartRecommendationsOrDefault = (
  response: ExpandedQueryModel,
): ChartRecommendations => {
  if ('chartType' in response.chartRecommendations) {
    return response.chartRecommendations;
  }

  return {
    chartType: 'table',
    chartFamily: 'table',
    axesMapping: {},
  };
};

const getTableDataOptions = (jaql: MetadataItem[]) => {
  const columns = jaql.map(createDimensionalElementFromMetadataItem);

  return {
    dataOptions: { columns },
  };
};

const DEFAULT_STYLE_OPTIONS = Object.freeze<ChartStyleOptions>({
  convolution: {
    enabled: true,
    selectedConvolutionType: 'bySlicesCount',
    independentSlicesCount: 7,
  },
  lineWidth: { width: 'bold' },
  markers: {
    enabled: false,
  },
  legend: {
    enabled: false,
  },
  yAxis: {
    gridLines: false,
  },
  xAxis: {
    gridLines: false,
  },
});

const DEFAULT_SUBTYPE_FOR = Object.freeze<Partial<Record<ChartType, ChartSubtype>>>({
  area: 'area/stacked',
  arearange: 'arearange/spline',
  bar: 'bar/stacked',
  boxplot: 'boxplot/full',
  column: 'column/stackedcolumn',
  line: 'line/spline',
  pie: 'pie/donut',
  polar: 'polar/column',
});

/**
 * Maps the metadata items to the chart data options.
 *
 * @param metadataItems - Metadata items.
 * @param chartFamily - Chart family.
 * @param axesMapping - Axes mapping.
 * @returns Chart data options.
 * @sisenseInternal
 */
export const getChartDataOptions = (
  metadataItems: MetadataItem[],
  chartFamily: string,
  axesMapping: AxesMapping,
): ChartDataOptions => {
  const metadataItemByTitle = metadataItems.reduce<Record<string, MetadataItem>>((acc, item) => {
    // String() keys a missing title as 'undefined', the key the plain index gave it
    acc[String(item.jaql.title)] = item;
    return acc;
  }, {});

  const intermediateOptions = Object.entries(axesMapping).reduce<Record<string, unknown>>(
    (acc, item) => {
      const [key, value] = item;

      acc[`${key}`] = Array.isArray(value)
        ? value.map((v) => {
            const nColumn = normalizeAnyColumn(v);
            // enabled is an internal property that should not be excluded in the generated widget code
            delete nColumn.enabled;
            const m = metadataItemByTitle[nColumn.column.name];
            // this will generate an error in the chart instead of failing
            // error will contain the name of the problematic item
            // TODO: remove when proper validation is introduced
            if (!m) return { column: { type: '', name: nColumn.column.name } };
            const column = createDimensionalElementFromMetadataItem(m);

            if (m.panel === 'measures') {
              return {
                ...nColumn,
                column,
              };
            }

            if (isDatetime(column.type)) {
              const dateFormat = readDatetimeMaskFormat(m.jaql, m.format?.mask);
              if (dateFormat) {
                return {
                  ...nColumn,
                  column,
                  dateFormat,
                };
              }
            }

            return { ...nColumn, column };
          })
        : value;

      return acc;
    },
    {},
  );

  switch (chartFamily) {
    case 'cartesian':
      return {
        category: [],
        value: [],
        breakBy: [],
        ...intermediateOptions,
      };
    case 'categorical':
      return {
        category: [],
        value: [],
        ...intermediateOptions,
      };
    case 'scatter':
      Object.keys(intermediateOptions).forEach((key) => {
        intermediateOptions[`${key}`] = (intermediateOptions[`${key}`] as unknown[])[0];
      });
      return intermediateOptions;
    case 'scattermap':
      Object.keys(intermediateOptions).forEach((key) => {
        if (key !== 'geo') {
          intermediateOptions[`${key}`] = (intermediateOptions[`${key}`] as unknown[])[0];
        }
      });
      return intermediateOptions;
    case 'table':
      if (Object.keys(intermediateOptions).length === 0) {
        return getTableDataOptions(metadataItems).dataOptions;
      }
      return intermediateOptions;
    case 'boxplot':
    case 'areamap':
    case 'indicator':
    default:
      return intermediateOptions;
  }
};

const getAxisTitle = (axesMapping: AxesMapping, axis: 'x' | 'y') => {
  if (axis === 'x') {
    return (axesMapping.category ?? axesMapping.x)
      ?.map((item) => normalizeAnyColumn(item).column.name)
      .join(', ');
  }

  return (axesMapping.value ?? axesMapping.y)
    ?.map((item) => normalizeAnyColumn(item).column.name)
    .join(', ');
};

const getIndicatorValueTitle = (axesMapping: AxesMapping, valueType: 'value' | 'secondary') => {
  return axesMapping[valueType]?.map((item) => normalizeAnyColumn(item).column.name).join(', ');
};

/**
 * Minimal chart style overrides for consumers that persist widget props without merged SDK defaults.
 * Compose merges these with per-chart defaults at render time (`extendStyleOptionsWithDefaults`).
 *
 * This function is used by buildChartEngine in sdk-ai-core.
 *
 * @param chartType - Chart type.
 * @param axesMapping - Axes mapping.
 * @returns Partial style options.
 * @sisenseInternal
 */
export const getMinimalChartStyleOptions = (
  chartType: ChartType,
  axesMapping: AxesMapping,
): Partial<ChartStyleOptions> => {
  if (chartType in DEFAULT_SUBTYPE_FOR) {
    const subtype = DEFAULT_SUBTYPE_FOR[`${chartType}`];

    if (!isCartesian(chartType)) {
      return { subtype } as Partial<ChartStyleOptions>;
    }

    return {
      subtype,
      yAxis: {
        title: {
          enabled: true,
          text: getAxisTitle(axesMapping, 'y'),
        },
      },
      xAxis: {
        title: {
          enabled: true,
          text: getAxisTitle(axesMapping, 'x'),
        },
      },
    } as Partial<ChartStyleOptions>;
  }

  if (chartType === 'scatter') {
    return {
      xAxis: {
        title: {
          enabled: true,
          text: getAxisTitle(axesMapping, 'x'),
        },
      },
      yAxis: {
        title: {
          enabled: true,
          text: getAxisTitle(axesMapping, 'y'),
        },
      },
    };
  }

  if (chartType === 'indicator') {
    const indicatorComponents: NonNullable<IndicatorStyleOptions['indicatorComponents']> = {
      title: {
        shouldBeShown: true,
        text: getIndicatorValueTitle(axesMapping, 'value') ?? '',
      },
    };

    const secondaryTitle = getIndicatorValueTitle(axesMapping, 'secondary');
    if (secondaryTitle) {
      indicatorComponents.secondaryTitle = {
        text: secondaryTitle,
      };
    }

    // The discriminators the public `IndicatorStyleOptions` requires, read from the SDK's own
    // indicator defaults rather than spelled out again here. They are the values the renderer
    // already assumes when they are missing (`BaseDesignOptions`: numeric, numericSimple,
    // vertical), so writing them changes nothing that is drawn and the style options now satisfy
    // the public type and its generated schema.
    const { subtype, numericSubtype, skin } = INDICATOR_DEFAULT_STYLE_OPTIONS;

    return { subtype, numericSubtype, skin, indicatorComponents };
  }

  return {};
};

/**
 * Get chart style options for the chart widget.
 *
 * @param chartType - Chart type.
 * @param axesMapping - Axes mapping.
 * @param initialStyleOptions - Initial style options.
 * @param useCustomizedStyleOptions - Whether to use customized style. Charts as inline response messages use customized style. Charts for Query Composer use default style.
 * @returns Chart style options.
 * @sisenseInternal
 */
export const getChartStyleOptions = (
  chartType: ChartType,
  axesMapping: AxesMapping,
  initialStyleOptions: ChartStyleOptions,
  useCustomizedStyleOptions: boolean,
) => {
  let chartStyleOptions;

  if (useCustomizedStyleOptions && chartType in DEFAULT_SUBTYPE_FOR) {
    chartStyleOptions = merge(
      merge(DEFAULT_STYLE_OPTIONS, {
        subtype: DEFAULT_SUBTYPE_FOR[`${chartType}`],
      }),
      {
        legend: {
          enabled: true,
          position: 'right',
        },
        yAxis: {
          title: {
            enabled: true,
            text: getAxisTitle(axesMapping, 'y'),
          },
        },
        xAxis: {
          title: {
            enabled: true,
            text: getAxisTitle(axesMapping, 'x'),
          },
        },
      },
      initialStyleOptions,
    ) as ChartStyleOptions;
  } else if (useCustomizedStyleOptions && chartType === 'indicator') {
    const indicatorOptions: Partial<IndicatorStyleOptions> = {
      indicatorComponents: {
        title: {
          shouldBeShown: true,
          text: getIndicatorValueTitle(axesMapping, 'value'),
        },
      },
    };

    const secondaryTitle = getIndicatorValueTitle(axesMapping, 'secondary');
    if (secondaryTitle && indicatorOptions?.indicatorComponents) {
      indicatorOptions.indicatorComponents.secondaryTitle = {
        text: secondaryTitle,
      };
    }

    chartStyleOptions = merge(
      getDefaultStyleOptions(),
      indicatorOptions,
      initialStyleOptions,
    ) as ChartStyleOptions;
  } else {
    chartStyleOptions = merge(getDefaultStyleOptions(), initialStyleOptions);
  }

  return chartStyleOptions;
};

/**
 * Get chart options for the chart widget.
 *
 * @param jaql - Metadata items.
 * @param chartRecommendations - Chart recommendations.
 * @param useCustomizedStyleOptions - Whether to use customized style. Charts as inline response messages use customized style. Charts for Query Composer use default style.
 * @returns The chart data options and style options.
 * @sisenseInternal
 */
export const getChartOptions = (
  jaql: MetadataItem[],
  chartRecommendations: ChartRecommendations,
  useCustomizedStyleOptions = true,
) => {
  const {
    chartFamily,
    chartType,
    axesMapping = {},
    styleOptions: initialStyleOptions = {},
  } = chartRecommendations;
  const dataOptions = getChartDataOptions(jaql, chartFamily, axesMapping);

  const chartStyleOptions = getChartStyleOptions(
    chartType as ChartType,
    axesMapping,
    initialStyleOptions,
    useCustomizedStyleOptions,
  );

  return {
    dataOptions,
    chartStyleOptions,
  };
};
