import type { Filter, FilterRelations } from '@sisense/sdk-data';
import { isFilterRelations, splitFiltersAndRelations } from '@sisense/sdk-data';

import type { DashboardProps } from '@/domains/dashboarding/types.js';
import type { WidgetProps } from '@/domains/widgets/components/widget/types.js';

import type {
  NlqTranslationError,
  NlqTranslationOptions,
  NlqTranslationResult,
} from '../../types.js';
import { translateFiltersToJSON } from '../constructs/filters/translate-filters-to-json.js';
import {
  mapTranslationErrors,
  prefixPath,
  withWidgetsArrayPath,
} from '../shared/utils/error-path.js';
import { translateWidgetsOptionsToPartialJSON } from '../shared/utils/translate-widgets-options.js';
import {
  stripDelimitersFromJson,
  translateDataSourceToJSON,
} from '../shared/utils/translation-helpers.js';
import type { DashboardJSON, WidgetJSON } from '../types.js';
import { translateWidgetToJSON } from '../widget/translate-widget-to-json.js';

/**
 * Resolves the data source each serialized filter entry should be tagged with, one per entry in
 * `translateFiltersToJSON`'s output order (see that function for why a `FilterRelations` tree
 * always serializes as a single entry). Pushes a translation error instead of returning a value
 * when a combined `FilterRelations` tree's leaves target more than one data source — that shape
 * can't be tagged with a single source without silently guessing.
 *
 * @param filters - The dashboard's CSDK filters, used as the source of truth for each entry's data source.
 * @param translationErrors - Error accumulator to push into when a combined tree can't be resolved.
 * @returns One data source title (or `undefined`) per serialized entry, or `null` when rejected.
 */
function resolveFilterEntryDataSources(
  filters: Filter[] | FilterRelations,
  translationErrors: NlqTranslationError[],
): (string | undefined)[] | null {
  if (!isFilterRelations(filters)) {
    return filters.map(dataSourceTitleOf);
  }

  const leafDataSources = splitFiltersAndRelations(filters)
    .filters.map(dataSourceTitleOf)
    .filter((title): title is string => title !== undefined);
  const distinctDataSources = new Set(leafDataSources);
  if (distinctDataSources.size > 1) {
    translationErrors.push({
      path: 'filters',
      input: filters,
      message:
        'Cannot serialize a combined filter expression whose leaves target different data ' +
        `sources (${Array.from(distinctDataSources).join(', ')}). Each dashboard-level filter ` +
        'tile must target a single data source.',
    });
    return null;
  }
  return [leafDataSources[0]];
}

/**
 * The title of the data source a dashboard filter targets. A pass-through filter (one CSDK could
 * not classify) has no data source on its attribute, so it is read from the filter's saved JAQL.
 *
 * @param filter - The dashboard filter.
 * @returns The data source title, or `undefined` when the filter names none.
 */
function dataSourceTitleOf(filter: Filter): string | undefined {
  const savedDataSource = filter.config?.originalFilterJaql?.datasource as
    | { title?: unknown }
    | undefined;
  return (
    filter.attribute?.dataSource?.title ??
    (typeof savedDataSource?.title === 'string' ? savedDataSource.title : undefined)
  );
}

/**
 * A widget {@link translateDashboardToPartialJSON} left out of the document.
 *
 * @sisenseInternal
 */
export type UntranslatedWidget = {
  /** Position of the widget in `DashboardProps.widgets`. */
  index: number;
  /** The widget props as given. */
  widget: WidgetProps;
  /** Why it could not be translated; each path starts with `widgets[index]`. */
  errors: NlqTranslationError[];
};

/**
 * A setting of a kept widget that {@link translateDashboardToPartialJSON} left out of the document.
 *
 * @sisenseInternal
 */
export type UntranslatedSetting = {
  /** The id of the widget the setting belongs to. */
  widgetId: string;
  /** The setting left out. */
  setting: 'jtdConfig' | 'drilldownOptions';
  /** Why it could not be written. */
  errors: NlqTranslationError[];
};

/**
 * A dashboard filter {@link translateDashboardToPartialJSON} left out of the document.
 *
 * @sisenseInternal
 */
export type UntranslatedFilter = {
  /**
   * Position of the filter in `DashboardProps.filters`; absent when the filters are one
   * `FilterRelations` tree, which is kept or left out whole.
   */
  index?: number;
  /**
   * The filter, or the whole `FilterRelations` tree, as given; every filter of the array when an
   * error names none of them.
   */
  filter: Filter | Filter[] | FilterRelations;
  /** Why it could not be translated. */
  errors: NlqTranslationError[];
};

/**
 * Result of {@link translateDashboardToPartialJSON}: the document with everything that translated,
 * and what was left out.
 *
 * @sisenseInternal
 */
export type PartialDashboardTranslation = {
  /**
   * The dashboard without the untranslated widgets and filters. `layoutOptions` and
   * `widgetsOptions` are kept as given, so they may still name an untranslated widget's id.
   */
  data: DashboardJSON;
  /** Widgets left out of `data.widgets`, in dashboard order. */
  untranslatedWidgets: UntranslatedWidget[];
  /** Dashboard filters left out of `data.filters`, in dashboard order. */
  untranslatedFilters: UntranslatedFilter[];
  /**
   * Widget settings left out of a widget that is kept: a Jump to Dashboard config or drilldown
   * options that could not be written. They do not make {@link translateDashboardToJSON} fail.
   */
  untranslatedSettings: UntranslatedSetting[];
};

const UNKNOWN_ERROR_MESSAGE = 'Unknown error';

/**
 * Translates one widget, reporting a thrown error as a translation error so one widget cannot take
 * the others down. When only its drilldown options fail, the widget is translated without them and
 * their errors are returned as `droppedDrilldownErrors`.
 *
 * @param widget - The widget props.
 * @param widgetIndex - Its position in `DashboardProps.widgets`, the prefix of every error path.
 * @param options - The widget types to translate against.
 * @returns The widget JSON, or its errors.
 */
function translateDashboardWidget(
  widget: WidgetProps,
  widgetIndex: number,
  options: NlqTranslationOptions | undefined,
): NlqTranslationResult<WidgetJSON> & { droppedDrilldownErrors?: NlqTranslationError[] } {
  try {
    const result = translateWidgetToJSON(widget, options);
    if (result.success) return { ...result, droppedDrilldownErrors: [] };
    // Drilldown options are a setting: when only they fail, keep the widget without them.
    const onlyDrilldown = result.errors.every((error) => error.path.startsWith('drilldownOptions'));
    if (onlyDrilldown && 'drilldownOptions' in widget) {
      const retry = translateWidgetToJSON({ ...widget, drilldownOptions: undefined }, options);
      if (retry.success) return { ...retry, droppedDrilldownErrors: result.errors };
    }
    return {
      success: false,
      errors: mapTranslationErrors(result.errors, withWidgetsArrayPath(widgetIndex)),
    };
  } catch (error) {
    return {
      success: false,
      errors: [
        {
          path: `widgets[${widgetIndex}]`,
          input: widget,
          message: `Failed to translate the widget: ${
            error instanceof Error ? error.message : UNKNOWN_ERROR_MESSAGE
          }`,
        },
      ],
    };
  }
}

/**
 * Translates the dashboard filters, keeping the ones that translate and naming the rest.
 *
 * A filter array is split filter by filter: `translateFiltersToJSON` reports each failure with the
 * filter as its `input`. A `FilterRelations` tree is one expression, since dropping a leaf would
 * change what the rest means, so it is kept or left out whole.
 *
 * @param filters - The dashboard filters.
 * @param defaultDataSource - The dashboard's default data source; a kept filter on another one is
 *   tagged with it.
 * @returns The kept filters as JSON, and the filters left out with their errors.
 */
function translateDashboardFilters(
  filters: Filter[] | FilterRelations | undefined,
  defaultDataSource: DashboardProps['defaultDataSource'],
): {
  filtersJSON: DashboardJSON['filters'];
  untranslatedFilters: UntranslatedFilter[];
  filterIndexByGuid: Map<string, number>;
} {
  const filterIndexByGuid = new Map<string, number>();
  if (!filters) return { filtersJSON: undefined, untranslatedFilters: [], filterIndexByGuid };

  const untranslatedFilters: UntranslatedFilter[] = [];
  let keptFilters: Filter[] | FilterRelations = filters;

  const translated = translateFiltersToJSON(filters);
  if (!translated.success) {
    if (isFilterRelations(filters)) {
      return {
        filtersJSON: undefined,
        untranslatedFilters: [{ filter: filters, errors: translated.errors }],
        filterIndexByGuid,
      };
    }
    // By identity, so a failing filter object that appears more than once is left out everywhere.
    const failedFilters = new Set<unknown>(translated.errors.map((error) => error.input));
    if (translated.errors.some((error) => !filters.some((filter) => filter === error.input))) {
      // An error that names no filter of the array: none of them can be trusted.
      return {
        filtersJSON: undefined,
        untranslatedFilters: [{ filter: filters, errors: translated.errors }],
        filterIndexByGuid,
      };
    }
    filters.forEach((filter, index) => {
      if (!failedFilters.has(filter)) return;
      untranslatedFilters.push({
        index,
        filter,
        errors: translated.errors.filter((error) => error.input === filter),
      });
    });
    keptFilters = filters.filter((filter) => !failedFilters.has(filter));
  }

  const keptResult = translated.success ? translated : translateFiltersToJSON(keptFilters);
  if (!keptResult.success) {
    // Each kept filter translated in the first pass; should that ever change, name what failed
    // rather than drop the filters without a word.
    untranslatedFilters.push({ filter: keptFilters, errors: keptResult.errors });
    return { filtersJSON: undefined, untranslatedFilters, filterIndexByGuid };
  }

  // translateFiltersToJSON preserves index correspondence with its input (one FunctionCall per
  // Filter, or a single-element array for a FilterRelations tree), so each entry can be zipped
  // back to the data source it came from and tagged only when that differs from
  // defaultDataSource.
  const dataSourceErrors: NlqTranslationError[] = [];
  const entryDataSources = resolveFilterEntryDataSources(keptFilters, dataSourceErrors);
  if (!entryDataSources) {
    untranslatedFilters.push({ filter: keptFilters, errors: dataSourceErrors });
    return { filtersJSON: undefined, untranslatedFilters, filterIndexByGuid };
  }

  const defaultDataSourceTitle =
    defaultDataSource !== undefined ? translateDataSourceToJSON(defaultDataSource) : undefined;
  const filtersJSON = keptResult.data.map((functionCall, i) => {
    const entryDataSource = entryDataSources[i];
    return entryDataSource !== undefined && entryDataSource !== defaultDataSourceTitle
      ? { dataSource: entryDataSource, filter: functionCall }
      : functionCall;
  });
  // One entry per kept filter of an array, so a filter widget's link can name its filter by index.
  if (!isFilterRelations(keptFilters)) {
    keptFilters.forEach((filter, index) => filterIndexByGuid.set(filter.config.guid, index));
  }
  return { filtersJSON, untranslatedFilters, filterIndexByGuid };
}

/**
 * Translates CSDK DashboardProps to NLQ DashboardJSON format, leaving out what cannot be
 * translated instead of failing.
 * Direction: CSDK → JSON.
 *
 * Each widget is translated with `translateWidgetToJSON`; one that fails, or throws, is left out
 * and named in `untranslatedWidgets`. Dashboard filters are translated with the shared filter
 * translator; a filter that fails is left out and named in `untranslatedFilters`, and so is a
 * combined `FilterRelations` tree whose leaves target more than one data source (that shape can't
 * be represented as today's single-tag-per-tile JSON). Each kept filter tile is tagged with the
 * data source of the `Filter`/`FilterRelations` it came from (via `attribute.dataSource`) whenever
 * that differs from `defaultDataSource` — see `DashboardFilterWithDataSourceJSON` — so a
 * multi-data-source filter panel round-trips correctly. A widget's drilldown options or Jump to
 * Dashboard config that cannot be written is left out of the widget, which is kept, and named in
 * `untranslatedSettings`. Every other field is assembled as {@link translateDashboardToJSON}
 * assembles it.
 *
 * @param dashboardProps - Dashboard props to serialize.
 * @param options - The widget types the widgets are translated against, passed to each widget;
 *   without them every custom widget's `dataOptions` is written as opaque JSON.
 * @returns The document, and the widgets and filters left out of it with their errors.
 * @sisenseInternal
 */
export const translateDashboardToPartialJSON = (
  dashboardProps: DashboardProps,
  options?: NlqTranslationOptions,
): PartialDashboardTranslation => {
  const { filtersJSON, untranslatedFilters, filterIndexByGuid } = translateDashboardFilters(
    dashboardProps.filters,
    dashboardProps.defaultDataSource,
  );

  // A Jump to Dashboard config that cannot be written is left out, and its widget kept.
  const { data: widgetsOptionsJSON, errors: widgetsOptionsErrors } =
    dashboardProps.widgetsOptions !== undefined
      ? translateWidgetsOptionsToPartialJSON(dashboardProps.widgetsOptions, filterIndexByGuid)
      : { data: undefined, errors: {} };
  const untranslatedSettings: UntranslatedSetting[] = Object.entries(widgetsOptionsErrors).map(
    ([widgetId, errors]) => ({
      widgetId,
      setting: 'jtdConfig',
      errors: errors.map(prefixPath(`widgetsOptions.${widgetId}`)),
    }),
  );

  const widgetJSONs: DashboardJSON['widgets'] = [];
  const untranslatedWidgets: UntranslatedWidget[] = [];
  dashboardProps.widgets.forEach((widget, widgetIndex) => {
    const result = translateDashboardWidget(widget, widgetIndex, options);
    if (!result.success) {
      untranslatedWidgets.push({ index: widgetIndex, widget, errors: result.errors });
      return;
    }
    widgetJSONs.push(result.data);
    if (result.droppedDrilldownErrors?.length) {
      untranslatedSettings.push({
        widgetId: widget.id,
        setting: 'drilldownOptions',
        errors: mapTranslationErrors(
          result.droppedDrilldownErrors,
          withWidgetsArrayPath(widgetIndex),
        ),
      });
    }
  });

  const dashboardJSON: DashboardJSON = {
    widgets: widgetJSONs,
    ...(dashboardProps.id !== undefined && { id: dashboardProps.id }),
    ...(dashboardProps.title !== undefined && { title: dashboardProps.title }),
    ...(filtersJSON && filtersJSON.length > 0 && { filters: filtersJSON }),
    ...(dashboardProps.layoutOptions !== undefined && {
      layoutOptions: dashboardProps.layoutOptions,
    }),
    ...(dashboardProps.config !== undefined && { config: dashboardProps.config }),
    ...(dashboardProps.defaultDataSource !== undefined && {
      defaultDataSource: translateDataSourceToJSON(dashboardProps.defaultDataSource),
    }),
    ...(dashboardProps.styleOptions !== undefined && { styleOptions: dashboardProps.styleOptions }),
    ...(widgetsOptionsJSON !== undefined && { widgetsOptions: widgetsOptionsJSON }),
  };

  return {
    data: stripDelimitersFromJson(dashboardJSON),
    untranslatedWidgets,
    untranslatedFilters,
    untranslatedSettings,
  };
};

/**
 * Translates CSDK DashboardProps to NLQ DashboardJSON format.
 * Direction: CSDK → JSON.
 *
 * All or nothing: fails if any widget or filter translation fails, or if a combined
 * `FilterRelations` tree's leaves target more than one data source, and then returns every error
 * found. Use {@link translateDashboardToPartialJSON} to keep the rest of the dashboard instead.
 *
 * @param dashboardProps - Dashboard props to serialize.
 * @param options - The widget types the widgets are translated against, passed to each widget;
 *   without them every custom widget's `dataOptions` is written as opaque JSON.
 * @returns NlqTranslationResult with DashboardJSON or errors.
 * @sisenseInternal
 */
export const translateDashboardToJSON = (
  dashboardProps: DashboardProps,
  options?: NlqTranslationOptions,
): NlqTranslationResult<DashboardJSON> => {
  const { data, untranslatedWidgets, untranslatedFilters } = translateDashboardToPartialJSON(
    dashboardProps,
    options,
  );
  const errors = [
    ...untranslatedWidgets.flatMap((widget) => widget.errors),
    ...untranslatedFilters.flatMap((filter) => filter.errors),
  ];
  return errors.length > 0 ? { success: false, errors } : { success: true, data };
};
