import { type FunctionComponent, useMemo } from 'react';

import type { Filter } from '@sisense/sdk-data';
import { getFiltersArray } from '@sisense/sdk-data';
import flow from 'lodash-es/flow';
import isUndefined from 'lodash-es/isUndefined';
import omitBy from 'lodash-es/omitBy';

import type { DashboardModel } from '@/domains/dashboarding/dashboard-model/index.js';
import { dashboardModelTranslator } from '@/domains/dashboarding/dashboard-model/index.js';
import { useGetDashboardModelInternal } from '@/domains/dashboarding/dashboard-model/use-get-dashboard-model.js';
import type { DashboardProps } from '@/domains/dashboarding/types.js';
import { useComposedDashboardInternal } from '@/domains/dashboarding/use-composed-dashboard.js';
import { useDashboardThemeInternal } from '@/domains/dashboarding/use-dashboard-theme.js';
import type { ChartWidget } from '@/domains/widgets/components/chart-widget/chart-widget.js';
import { Widget } from '@/domains/widgets/components/widget';
import { useWidgetDefinitionRegistry } from '@/domains/widgets/widget-definitions';
import { widgetKeyOf, widgetMetadataOfKey } from '@/domains/widgets/widget-identity';
import { loadingSkeletonOf } from '@/domains/widgets/widget-metadata/loading-skeleton';
import { ThemeProvider } from '@/infra/contexts/theme-provider/index.js';
import { asSisenseComponent } from '@/infra/decorators/component-decorators/as-sisense-component.js';
import { TranslatableError } from '@/infra/translation/translatable-error.js';
import type { WidgetByIdProps } from '@/props.js';
import { VisualizationLoadingOverlay } from '@/shared/components/visualization-loading-indicator/visualization-loading-indicator';
import type { FiltersMergeStrategy } from '@/shared/utils/filter-relations.js';
import { mergeFiltersByStrategy } from '@/shared/utils/filter-relations.js';
import type { DrilldownOptions, PivotTableDrilldownOptions } from '@/types.js';

import type { WidgetProps } from '../widget/types';
import { useScrollerLocationSave } from './use-scroller-location-save';

function withNavigatorScrollSave(
  onScrollerChange: (min: number, max: number) => void,
): (widgetProps: WidgetProps) => WidgetProps {
  // Generic so the merged props keep the variant they came in as. It does not check that the
  // styleOptions fit that variant; the loaded widget decides which variant it is.
  return <P extends WidgetProps>(widgetProps: P): P => {
    const props: WidgetProps = widgetProps;
    if (!('styleOptions' in props) || !props.styleOptions) {
      return widgetProps;
    }
    const styleOptions: { navigator?: { enabled?: boolean } } & WidgetProps['styleOptions'] =
      props.styleOptions;
    if (!styleOptions.navigator) {
      return widgetProps;
    }
    return {
      ...widgetProps,
      styleOptions: {
        ...styleOptions,
        navigator: {
          ...styleOptions.navigator,
          onScrollerChange,
        },
      },
    };
  };
}

/**
 * The WidgetById component, which is a thin wrapper on the {@link ChartWidget} component,
 * is used to render a widget created in a Sisense Fusion instance.
 *
 * To learn more about using Sisense Fusion Widgets in Compose SDK,
 * see [Sisense Fusion Widgets](/guides/sdk/guides/charts/guide-fusion-widgets.html).
 *
 * **Note:** Widget extensions based on JS scripts and add-ons in Fusion are not supported.
 *
 * @example
 * Display two dashboard widgets from a Fusion instance.
 *
 * ```tsx
 * import { WidgetById } from '@sisense/sdk-ui';
 *
 * const CodeExample = () => (
 *   <>
 *     <WidgetById
 *       dashboardOid="65a82171719e7f004018691c"
 *       widgetOid="65a82171719e7f0040186924"
 *       includeDashboardFilters={true}
 *       styleOptions={{ height: 380 }}
 *     />
 *     <WidgetById
 *       dashboardOid="65a82171719e7f004018691c"
 *       widgetOid="65a82171719e7f004018691f"
 *       styleOptions={{ height: 380 }}
 *     />
 *   </>
 * );
 *
 * export default CodeExample;
 * ```
 *
 * <img src="media://widget-by-id-example-1.png" width="700px" />
 *
 * @group Fusion Assets
 * @fusionEmbed
 * @public
 */
export const WidgetById: FunctionComponent<WidgetByIdProps> = asSisenseComponent({
  componentName: 'WidgetById',
  // The widget type is not known before the dashboard model loads.
  loadingSkeleton: loadingSkeletonOf(undefined),
  customContextErrorMessageKey: 'errors.widgetByIdNoSisenseContext',
})((props) => {
  const {
    widgetOid,
    dashboardOid,
    includeDashboardFilters = false,
    filters: filtersFromProps,
    highlights: highlightsFromProps,
    filtersMergeStrategy,
    drilldownOptions: drilldownOptionsFromProps,
    styleOptions: styleOptionsFromProps,
    ...restExternalProps
  } = props;

  const {
    dashboard: dashboardModel,
    isLoading,
    error,
  } = useGetDashboardModelInternal({
    dashboardOid,
    includeWidgets: true,
    includeFilters: includeDashboardFilters,
  });
  const widgetRegistry = useWidgetDefinitionRegistry();

  if (error) throw new TranslatableError('errors.widgetLoadFailed', { error: error.message });

  if (dashboardModel && !dashboardModel.widgets.some((widget) => widget.oid === widgetOid)) {
    throw new TranslatableError('errors.widgetByIdInvalidIdentifier', {
      widgetOid,
      dashboardOid,
    });
  }

  const customizedDashboardModel: DashboardModel | undefined = useMemo(() => {
    if (!dashboardModel) {
      return undefined;
    }
    return flow(withOnlySingleWidget(widgetOid), withDisabledCrossfiltering)(dashboardModel);
  }, [dashboardModel, widgetOid]);

  const fetchedDashboardProps: DashboardProps | undefined = useMemo(() => {
    return customizedDashboardModel
      ? dashboardModelTranslator.toDashboardProps(customizedDashboardModel)
      : undefined;
  }, [customizedDashboardModel]);

  const { dashboard: composedDashboardProps } = useComposedDashboardInternal(
    fetchedDashboardProps || {
      widgets: [],
    },
  );

  const { themeSettings: dashboardThemeSettings } = useDashboardThemeInternal(
    fetchedDashboardProps ? composedDashboardProps : {},
  );

  const widgetProps = composedDashboardProps?.widgets.find((widget) => widget.id === widgetOid);

  const widgetDtoOptions =
    customizedDashboardModel?.widgetsOptions[widgetOid]?.partialDtoOptions?.options;
  const saveScrollerLocation = useScrollerLocationSave(dashboardOid, widgetOid, widgetDtoOptions);

  const customizedWidgetProps = useMemo(() => {
    if (!widgetProps) {
      return undefined;
    }
    return flow(
      withFiltersFromProps(filtersFromProps, filtersMergeStrategy),
      withHighlightsFromProps(highlightsFromProps, filtersMergeStrategy),
      withDrilldownOptionsFromProps(drilldownOptionsFromProps),
      withStyleOptionsFromProps(styleOptionsFromProps),
      withRestExternalProps(restExternalProps),
      withNavigatorScrollSave(saveScrollerLocation),
    )(widgetProps);
  }, [
    widgetProps,
    filtersFromProps,
    filtersMergeStrategy,
    highlightsFromProps,
    drilldownOptionsFromProps,
    styleOptionsFromProps,
    restExternalProps,
    saveScrollerLocation,
  ]);

  return (
    <ThemeProvider theme={dashboardThemeSettings}>
      {/* The widget type is not known until its model loads, so a first load is generic. */}
      <VisualizationLoadingOverlay
        variant={
          customizedWidgetProps
            ? loadingSkeletonOf(
                widgetMetadataOfKey(widgetKeyOf(customizedWidgetProps), widgetRegistry),
              )
            : loadingSkeletonOf(undefined)
        }
        isVisible={isLoading}
        isRefresh={!!customizedWidgetProps}
      >
        {customizedWidgetProps && <Widget {...customizedWidgetProps} />}
      </VisualizationLoadingOverlay>
    </ThemeProvider>
  );
});

/**
 * Returns a dashboard model with only the widget with the given oid.
 *
 * @param widgetOid - The oid of the widget to return.
 * @returns The dashboard model with only the widget with the given oid.
 */
function withOnlySingleWidget(widgetOid: string): DashboardModelTransformer {
  return (dashboardModel: DashboardModel) => {
    const targetWidget = dashboardModel.widgets.find((widget) => widget.oid === widgetOid);

    if (!targetWidget) {
      return dashboardModel;
    }

    return {
      ...dashboardModel,
      // leave only the target widget
      widgets: [targetWidget],
      widgetsOptions: {
        // leave only the options for the target widget
        [targetWidget.oid]: dashboardModel.widgetsOptions[targetWidget.oid],
      },
    };
  };
}

/**
 * Disables crossfiltering behavior for all widgets in the dashboard model.
 *
 * @param dashboardModel - The dashboard model to disable crossfiltering for.
 * @returns The dashboard model with crossfiltering disabled for all widgets.
 */
function withDisabledCrossfiltering(dashboardModel: DashboardModel): DashboardModel {
  const customizedWidgetsOptionsEntries = Object.entries(dashboardModel.widgetsOptions).map(
    ([widgetOid, widgetOptions]) => {
      return [
        widgetOid,
        {
          ...widgetOptions,
          filtersOptions: {
            ...widgetOptions.filtersOptions,
            shouldAffectFilters: false,
          },
        },
      ];
    },
  );
  return {
    ...dashboardModel,
    widgetsOptions: Object.fromEntries(customizedWidgetsOptionsEntries),
  };
}

/**
 * Merges the filters from the external props with the local filters of the widget props.
 *
 * @param filtersFromProps - The filters from the props.
 * @param filtersMergeStrategy - The strategy to merge the filters.
 * @returns The widget props with the merged filters.
 */
function withFiltersFromProps(
  filtersFromProps?: Filter[],
  filtersMergeStrategy?: FiltersMergeStrategy,
): WidgetPropsTransformer {
  return (widgetProps: WidgetProps) => {
    if (!filtersFromProps || !('filters' in widgetProps)) {
      return widgetProps;
    }

    const mergedFilters = mergeFiltersByStrategy(
      widgetProps.filters || [],
      filtersFromProps,
      filtersMergeStrategy,
    );

    return { ...widgetProps, filters: mergedFilters };
  };
}

/**
 * Merges the highlights from the external props with the local highlights of the widget props.
 *
 * @param highlightsFromProps - The highlights from the props.
 * @param filtersMergeStrategy - The strategy to merge the highlights.
 * @returns The widget props with the merged highlights.
 */
function withHighlightsFromProps(
  highlightsFromProps?: Filter[],
  filtersMergeStrategy?: FiltersMergeStrategy,
): WidgetPropsTransformer {
  return (widgetProps: WidgetProps) => {
    if (!highlightsFromProps || !('highlights' in widgetProps)) {
      return widgetProps;
    }
    const mergedHighlights = getFiltersArray(
      mergeFiltersByStrategy(widgetProps.highlights, highlightsFromProps, filtersMergeStrategy),
    );
    return { ...widgetProps, highlights: mergedHighlights };
  };
}

/**
 * Merges the drilldown options from the external props with the local drilldown options of the widget props.
 *
 * @param drilldownOptions - The drilldown options from the props.
 * @returns The widget props with the merged drilldown options.
 */
function withDrilldownOptionsFromProps(
  drilldownOptions?: DrilldownOptions | PivotTableDrilldownOptions,
): WidgetPropsTransformer {
  // Generic so the merged props keep the variant they came in as. It does not check that the
  // drilldown options fit that variant (pivot vs. chart); the loaded widget decides which it is.
  return <P extends WidgetProps>(widgetProps: P): P => {
    const props: WidgetProps = widgetProps;
    if (!drilldownOptions || !('drilldownOptions' in props)) {
      return widgetProps;
    }
    return {
      ...widgetProps,
      drilldownOptions: {
        ...props.drilldownOptions,
        ...drilldownOptions,
      },
    };
  };
}

/**
 * Merges the style options from the external props with the local style options of the widget props.
 *
 * @param styleOptions - The style options from the props.
 * @returns The widget props with the merged style options.
 */
function withStyleOptionsFromProps(
  styleOptions?: WidgetProps['styleOptions'],
): WidgetPropsTransformer {
  // Generic so the merged props keep the variant they came in as. It does not check that the
  // style options fit that variant; the loaded widget decides which variant it is.
  return <P extends WidgetProps>(widgetProps: P): P => {
    const props: WidgetProps = widgetProps;
    if (!styleOptions || !('styleOptions' in props)) {
      return widgetProps;
    }
    return {
      ...widgetProps,
      styleOptions: {
        ...props.styleOptions,
        ...styleOptions,
      },
    };
  };
}

/**
 * Merges the rest external props with the widget props, omitting undefined values.
 *
 * @param restExternalProps - The rest external props.
 * @returns The widget props with the merged rest external props.
 */
function withRestExternalProps(restExternalProps: Partial<WidgetProps>): WidgetPropsTransformer {
  return (widgetProps: WidgetProps) => {
    const nonEmptyExternalProps = omitBy(restExternalProps, isUndefined);
    return { ...widgetProps, ...nonEmptyExternalProps };
  };
}

/** A function that transforms a dashboard model. */
type DashboardModelTransformer = (dashboardModel: DashboardModel) => DashboardModel;

/** A function that transforms widget props. */
type WidgetPropsTransformer = (widgetProps: WidgetProps) => WidgetProps;
