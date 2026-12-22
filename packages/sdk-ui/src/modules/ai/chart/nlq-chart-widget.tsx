import { memo, useEffect, useMemo, useState } from 'react';

import type { Data, Filter, FilterRelations, MetadataItem } from '@sisense/sdk-data';
import upperFirst from 'lodash-es/upperFirst';
import { merge } from 'ts-deepmerge';

import { useCommonFilters } from '@/domains/dashboarding/common-filters/use-common-filters';
import { ChartWidget } from '@/domains/widgets/components/chart-widget';
import type { ChartWidgetProps } from '@/domains/widgets/components/chart-widget/types';
import { isChartWidgetProps } from '@/domains/widgets/components/widget-by-id/utils';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';
import type { GetNlgInsightsRequest, NlqResponseData } from '@/modules/ai';
import { ChartInsights } from '@/modules/ai/chart/chart-insights';
import LoadingDotsIcon from '@/modules/ai/icons/loading-dots-icon';
import { useGetNlgInsightsInternal } from '@/modules/ai/use-get-nlg-insights.js';
import { widgetComposer } from '@/modules/analytics-composer';
import { useSyncedState } from '@/shared/hooks/use-synced-state';
import { getFiltersArray } from '@/shared/utils/filter-relations';
import type { NlqChartWidgetStyleOptions } from '@/types';

/**
 * Props for {@link NlqChartWidget} component.
 *
 * @group Generative AI
 * @internal
 */
export interface NlqChartWidgetProps {
  /**
   * Chatbot NLQ Response.
   */
  nlqResponse: NlqResponseData;

  /**
   * The dashboard filters to be applied to the chart.
   */
  filters?: Filter[] | FilterRelations;

  /**
   * A callback that allows to modify data immediately after it has been retrieved.
   * It can be used to inject modification of queried data.
   */
  onDataReady?: (data: Data) => Data;

  /**
   * Boolean flag to show or hide the widget header.
   *
   * Note: set to 'false' to hide the widget header.
   *
   * @default true
   */

  styleOptions?: NlqChartWidgetStyleOptions;

  /**
   * Widget props if we have them in full, to ensure NlqChartWidget will be rendered
   * the same way as ChartWidget.
   */
  widgetProps?: ChartWidgetProps;
}

/**
 * Compares NlqChartWidgetProps based on timestamp for memoization.
 * Only re-renders when nlqResponse.timestamp changes.
 *
 * @param prevProps - Props of the previous render.
 * @param nextProps - Props of the next render.
 * @returns `true` when both responses have the same timestamp, so the render can be skipped.
 */
const arePropsEqual = (prevProps: NlqChartWidgetProps, nextProps: NlqChartWidgetProps): boolean => {
  return prevProps.nlqResponse.timestamp === nextProps.nlqResponse.timestamp;
};

/**
 * React component that renders a chart widget based on NLQ response data.
 *
 * @deprecated Prefer composing `ChartWidget` with `WidgetNarrative` when using `WidgetProps` for new embeds.
 *
 * @example
 * ```tsx
 * import { NlqChartWidget, NlqResponseData } from '@sisense/sdk-ui/ai';
 * import { Filter } from '@sisense/sdk-data';
 *
 * function ExampleComponent(nlqResponse: NlqResponseData, filters?: Filter[]) {
 *
 *    return (
 *      <ChartWidgetWithInsights
 *        nlqResponse={nlqResponse}
 *        filters={filters}
 *      />
 *    );
 * }
 * ```
 * @param props - {@link NlqChartWidgetProps}.
 * @group Generative AI
 * @internal
 */
export const NlqChartWidget = memo(function NlqChartWidget({
  nlqResponse,
  onDataReady,
  styleOptions,
  widgetProps,
  filters = [],
}: NlqChartWidgetProps) {
  const timestamp = nlqResponse.timestamp;

  const normalizedNlqResponse = useMemo(
    () => ({
      ...nlqResponse,
      queryTitle: upperFirst(nlqResponse.queryTitle),
    }),
    // Memoize based on timestamp to prevent unnecessary recomputations
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [timestamp],
  );

  // Deep-equal filters keep their reference, so the connected widget is not rebuilt on every render.
  const [stableFilters] = useSyncedState(filters);
  const { connectToWidgetProps } = useCommonFilters({ filters: stableFilters });
  const [chartWidgetProps, setChartWidgetProps] = useState<WidgetProps | null>(null);

  useEffect(() => {
    const widgetPropsFromComposer = widgetComposer.toWidgetProps(normalizedNlqResponse, {
      useCustomizedStyleOptions: true,
    });
    if (!widgetPropsFromComposer) setChartWidgetProps(null);
    else {
      if (styleOptions && widgetPropsFromComposer.styleOptions) {
        widgetPropsFromComposer.styleOptions = merge(
          widgetPropsFromComposer.styleOptions,
          styleOptions,
        );
      }

      const connectedProps = connectToWidgetProps(widgetPropsFromComposer, {
        shouldAffectFilters: false,
        applyMode: 'filter',
      });

      setChartWidgetProps(connectedProps);
    }
  }, [normalizedNlqResponse, connectToWidgetProps, styleOptions]);

  const nlqResponseWithFilters: GetNlgInsightsRequest = useMemo(() => {
    const filtersArray =
      chartWidgetProps && isChartWidgetProps(chartWidgetProps)
        ? getFiltersArray(chartWidgetProps?.filters)
        : [];

    const metadata = normalizedNlqResponse.jaql.metadata
      .filter((meta) => !meta.jaql.filter)
      .concat(
        filtersArray
          .filter((filter) => !filter.config.disabled)
          .map((filter) => filter.jaql() as MetadataItem),
      );

    return {
      ...normalizedNlqResponse,
      jaql: { ...normalizedNlqResponse.jaql, metadata },
      verbosity: 'Low',
    };
  }, [normalizedNlqResponse, chartWidgetProps]);

  const { data: summary, isLoading, isError } = useGetNlgInsightsInternal(nlqResponseWithFilters);

  if (isLoading || !chartWidgetProps) {
    return <LoadingDotsIcon />;
  }

  if (!isChartWidgetProps(chartWidgetProps)) {
    return <></>;
  }

  const finalChartWidgetProps = widgetProps || {
    ...chartWidgetProps,
    styleOptions,
    onDataReady,
  };
  return (
    <ChartWidget
      {...finalChartWidgetProps}
      highlightSelectionDisabled={true}
      topSlot={
        summary &&
        !isError && (
          <ChartInsights nlgRequest={nlqResponseWithFilters} summary={summary}></ChartInsights>
        )
      }
    ></ChartWidget>
  );
},
arePropsEqual);
