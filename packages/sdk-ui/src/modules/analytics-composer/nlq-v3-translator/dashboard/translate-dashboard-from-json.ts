import {
  type Filter,
  type FilterRelations,
  isFilterRelations,
  splitFiltersAndRelations,
} from '@sisense/sdk-data';

import type { WidgetsOptions } from '@/domains/dashboarding/dashboard-model/types.js';
import type { DashboardProps } from '@/domains/dashboarding/types.js';
import type { WidgetProps } from '@/domains/widgets/components/widget/types.js';

import type { DataSchemaContext } from '../../types.js';
import type {
  NlqTranslationError,
  NlqTranslationOptions,
  NlqTranslationResult,
} from '../../types.js';
import { translateFiltersFromJSONWithSchemaIndex } from '../constructs/filters/translate-filters-from-json.js';
import {
  mapTranslationErrors,
  prefixPath,
  withWidgetsArrayPath,
} from '../shared/utils/error-path.js';
import { mergeTranslatedFilters } from '../shared/utils/merge-translated-filters.js';
import { createSchemaIndex, type SchemaIndex } from '../shared/utils/schema-index.js';
import { translateJtdConfigFromJSON } from '../shared/utils/translate-jtd-config.js';
import type { DashboardInput, WidgetsOptionsJSON } from '../types.js';
import { isDashboardFilterWithDataSource, isRecordStringUnknown } from '../types.js';
import { translateWidgetFromJSON } from '../widget/translate-widget-from-json.js';

/**
 * Remaps a translated filter's error path from `filters[0]...` (the index inside the
 * single-element array each filter tile is translated as) to `filters[<filterIndex>]...` (the
 * tile's actual position in the dashboard's top-level `filters` array).
 *
 * @param filterIndex - Position of the filter tile in the dashboard's top-level `filters` array.
 * @returns A function that remaps a translation error's path to that position.
 */
function remapSingleFilterErrorPath(
  filterIndex: number,
): (error: NlqTranslationError) => NlqTranslationError {
  return (error) => ({
    ...error,
    path: error.path.replace(/^filters\[0\]/, `filters[${filterIndex}]`),
  });
}

/**
 * Resolves which supplied context matches a target data source title.
 *
 * When no title is given (neither the widget nor the dashboard specifies one) and exactly one
 * context was supplied, that single context is used — preserves single-datasource behavior
 * where nothing in the JSON needs to name its data source. Otherwise the title must match exactly
 * one supplied context's `dataSource.title` — two contexts sharing a title is treated the same as
 * no match (ambiguous), never silently resolved against an arbitrary one of them — so a
 * multi-datasource dashboard never silently resolves a widget or filter against the wrong schema.
 *
 * @param contexts - The data schema contexts supplied for the dashboard.
 * @param targetDataSource - The data source title the widget or filter names, if any.
 * @returns The single matching context, or `undefined` when none or more than one matches.
 */
function resolveDataSchemaContext(
  contexts: readonly DataSchemaContext[],
  targetDataSource: string | undefined,
): DataSchemaContext | undefined {
  if (targetDataSource !== undefined) {
    const matches = contexts.filter((context) => context.dataSource.title === targetDataSource);
    return matches.length === 1 ? matches[0] : undefined;
  }
  return contexts.length === 1 ? contexts[0] : undefined;
}

/** What the widget options of dashboard JSON are read against. */
type WidgetsOptionsSources = {
  /** The data schema context of a widget, by its id. */
  contextOf: (widgetId: string) => DataSchemaContext | undefined;
  /** Whether a widget is a pivot table, by its id. */
  isPivot: (widgetId: string) => boolean;
  /** The dashboard filters translated from the JSON: every leaf, when they are combined. */
  filters: readonly Filter[];
  /** The filter each JSON entry became, by its index. */
  entryFilters: ReadonlyArray<Filter | undefined>;
  /** How many entries the dashboard JSON `filters` holds. */
  entryCount: number;
};

/**
 * Checks a filter widget's link in JSON: a list holding, per dimension, `null` or the integer
 * index of a dashboard filter entry. Each problem is reported with its path.
 *
 * @param links - The `filterWidgetOptions` JSON.
 * @param path - Its path, `widgetsOptions.<widgetId>.filterWidgetOptions`.
 * @param entryCount - How many entries the dashboard JSON `filters` holds.
 * @returns The errors found.
 */
const validateFilterLinks = (
  links: unknown,
  path: string,
  entryCount: number,
): NlqTranslationError[] => {
  if (!isRecordStringUnknown(links) || !Array.isArray(links.filterIndexes)) {
    return [
      {
        path: `${path}.filterIndexes`,
        input: links,
        message: 'filterWidgetOptions.filterIndexes must be a list of filter indexes or null.',
      },
    ];
  }
  return links.filterIndexes.flatMap((index: unknown, position) =>
    index === null ||
    (Number.isInteger(index) && (index as number) >= 0 && (index as number) < entryCount)
      ? []
      : [
          {
            path: `${path}.filterIndexes[${position}]`,
            input: index,
            message: `Expected null or the index of a dashboard filter (0 to ${entryCount - 1}).`,
          },
        ],
  );
};

/**
 * Reads the widget options of dashboard JSON. They are JSON already, except two settings:
 *
 * - A Jump to Dashboard config: its pivot targets and extra filters are read against the data
 *   source of the widget they belong to, and a pivot's config is read as a pivot's even when it
 *   lists no target.
 * - A filter widget's link to its dashboard filters: the JSON names each filter by its index in
 *   the dashboard JSON `filters`, and the props name it by the guid of the filter that entry
 *   became. A link to a filter the merge of dashboard filters dropped is read as `null`, so the
 *   widget falls back to matching by attribute.
 *
 * An entry that is not an object is reported as an error at `widgetsOptions.<widgetId>`.
 *
 * @param widgetsOptionsJSON - The widget options of the dashboard JSON.
 * @param sources - What the options are read against.
 * @param translationErrors - The errors found so far, added to.
 * @returns The widget options.
 */
function translateWidgetsOptionsFromJSON(
  widgetsOptionsJSON: WidgetsOptionsJSON,
  sources: WidgetsOptionsSources,
  translationErrors: NlqTranslationError[],
): WidgetsOptions {
  const { contextOf, isPivot, filters, entryFilters } = sources;
  const guidAt = (index: number | null): string | null => {
    const filter = typeof index === 'number' ? entryFilters[index] : undefined;
    return filter && filters.includes(filter) ? filter.config.guid : null;
  };
  const widgetsOptions: WidgetsOptions = {};
  for (const [widgetId, optionsJSON] of Object.entries(widgetsOptionsJSON)) {
    if (!isRecordStringUnknown(optionsJSON)) {
      translationErrors.push({
        path: `widgetsOptions.${widgetId}`,
        input: optionsJSON,
        message: 'Widget options must be an object.',
      });
      continue;
    }
    const { jtdConfig, filterWidgetOptions, ...rest } = optionsJSON;
    // The JSON's partialDtoOptions is the loose Record shape of the saved DTO slice, as before.
    const widgetOptions: WidgetsOptions[string] = { ...(rest as WidgetsOptions[string]) };
    widgetsOptions[widgetId] = widgetOptions;
    let filterIds: Array<string | null> = [];
    if (filterWidgetOptions !== undefined) {
      const linkErrors = validateFilterLinks(
        filterWidgetOptions,
        `widgetsOptions.${widgetId}.filterWidgetOptions`,
        sources.entryCount,
      );
      translationErrors.push(...linkErrors);
      if (linkErrors.length === 0) filterIds = filterWidgetOptions.filterIndexes.map(guidAt);
    }
    if (filterIds.some((guid) => guid !== null)) {
      widgetOptions.filterWidgetOptions = { filterId: filterIds[0] ?? '', filterIds };
    }
    if (jtdConfig === undefined) continue;

    const context = contextOf(widgetId);
    if (!context) {
      translationErrors.push({
        path: `widgetsOptions.${widgetId}.jtdConfig`,
        input: jtdConfig,
        message: `No data schema context found for the widget '${widgetId}'.`,
      });
      continue;
    }
    const jtdResult = translateJtdConfigFromJSON(
      jtdConfig,
      { dataSource: context.dataSource, schemaIndex: createSchemaIndex(context.tables) },
      { isPivot: isPivot(widgetId) },
    );
    if (jtdResult.success) widgetOptions.jtdConfig = jtdResult.data;
    else translationErrors.push(...jtdResult.errors.map(prefixPath(`widgetsOptions.${widgetId}`)));
  }
  return widgetsOptions;
}

/**
 * Translates NLQ DashboardJSON format to CSDK DashboardProps.
 * Direction: JSON → CSDK.
 *
 * Translates each widget using `translateWidgetFromJSON` (which requires each widget JSON to
 * have an `id`). Each widget is resolved against the {@link DataSchemaContext} matching its own
 * `dataSource` (falling back to `dashboardJSON.defaultDataSource`), since widgets can span
 * multiple data sources. Each dashboard-level filter tile is translated independently and
 * resolved against the context matching its own `dataSource` when tagged (see
 * `DashboardFilterWithDataSourceJSON`), falling back to `dashboardJSON.defaultDataSource`
 * otherwise, then merged back together — since a filter panel can also span multiple data
 * sources.
 *
 * Translation fails if any widget or filter translation fails, or if a widget's or a filter's
 * data source doesn't match any supplied context.
 *
 * @param input - DashboardInput containing dashboardJSON and the multi-data-source schema context.
 * @param options - The widget types the JSON is translated against, passed to every widget
 *   whatever its data source; without them every custom widget's `dataOptions` is read as opaque
 *   JSON.
 * @returns NlqTranslationResult with DashboardProps or errors.
 * @sisenseInternal
 */
export const translateDashboardFromJSON = (
  input: DashboardInput,
  options?: NlqTranslationOptions,
): NlqTranslationResult<DashboardProps> => {
  const { data: dashboardJSON, context: contexts } = input;

  const translationErrors: NlqTranslationError[] = [];

  // Translate each widget — id is required, translateWidgetFromJSON errors if missing
  const widgets: WidgetProps[] = [];
  // The context each widget was translated against, for its dashboard-level options.
  const contextByWidgetId = new Map<string, DataSchemaContext>();
  const pivotWidgetIds = new Set<string>();
  if (!Array.isArray(dashboardJSON.widgets)) {
    translationErrors.push({
      path: 'widgets',
      input: dashboardJSON.widgets,
      message: 'Invalid dashboard JSON. Expected widgets to be an array.',
    });
  } else {
    dashboardJSON.widgets.forEach((widgetJSON, widgetIndex) => {
      const widgetDataSource = 'dataSource' in widgetJSON ? widgetJSON.dataSource : undefined;
      const targetDataSource = widgetDataSource ?? dashboardJSON.defaultDataSource;
      const context = resolveDataSchemaContext(contexts, targetDataSource);
      if (!context) {
        translationErrors.push({
          path: `widgets[${widgetIndex}]`,
          input: widgetJSON,
          message:
            targetDataSource !== undefined
              ? `No data schema context found for data source '${targetDataSource}'.`
              : 'Widget has no data source, and no unambiguous default context was supplied ' +
                '(multiple contexts given, none marked as default).',
        });
        return;
      }

      contextByWidgetId.set(widgetJSON.id, context);
      if (widgetJSON.widgetType === 'pivot') pivotWidgetIds.add(widgetJSON.id);
      const widgetResult = translateWidgetFromJSON({ data: widgetJSON, context }, options);
      if (!widgetResult.success) {
        translationErrors.push(
          ...mapTranslationErrors(widgetResult.errors, withWidgetsArrayPath(widgetIndex)),
        );
        return;
      }
      widgets.push(widgetResult.data);
    });
  }

  // Translate dashboard-level filters — each tile independently, then merged, since a filter
  // panel can span multiple data sources just like the widgets above.
  let filters: Filter[] | FilterRelations | null = null;
  // The filter each JSON entry became, by its index, for the links of filter widgets.
  let entryFilters: Array<Filter | undefined> = [];
  if (dashboardJSON.filters && dashboardJSON.filters.length > 0) {
    const schemaIndexByContext = new Map<DataSchemaContext, SchemaIndex>();
    let merged: Filter[] | FilterRelations = [];
    let hasFilterErrors = false;
    entryFilters = [];

    dashboardJSON.filters.forEach((entry, filterIndex) => {
      const tagged = isDashboardFilterWithDataSource(entry);
      const targetDataSource =
        (tagged ? entry.dataSource : undefined) ?? dashboardJSON.defaultDataSource;
      const context = resolveDataSchemaContext(contexts, targetDataSource);
      if (!context) {
        hasFilterErrors = true;
        translationErrors.push({
          path: `filters[${filterIndex}]`,
          input: entry,
          message:
            targetDataSource !== undefined
              ? `No data schema context found for data source '${targetDataSource}'.`
              : 'Filter has no data source, and no unambiguous default context was supplied ' +
                '(multiple contexts given, none marked as default).',
        });
        return;
      }

      let schemaIndex = schemaIndexByContext.get(context);
      if (!schemaIndex) {
        schemaIndex = createSchemaIndex(context.tables);
        schemaIndexByContext.set(context, schemaIndex);
      }

      const functionCall = tagged ? entry.filter : entry;
      const result = translateFiltersFromJSONWithSchemaIndex({
        data: [functionCall],
        context: { dataSource: context.dataSource, schemaIndex },
      });
      if (!result.success) {
        hasFilterErrors = true;
        translationErrors.push(
          ...mapTranslationErrors(result.errors, remapSingleFilterErrorPath(filterIndex)),
        );
        return;
      }
      if (Array.isArray(result.data)) entryFilters[filterIndex] = result.data[0];
      merged = mergeTranslatedFilters(merged, result.data);
    });

    filters = hasFilterErrors ? null : merged;
  }

  let widgetsOptions: WidgetsOptions | undefined;
  if (dashboardJSON.widgetsOptions !== undefined) {
    if (isRecordStringUnknown(dashboardJSON.widgetsOptions)) {
      // A link may name a leaf of combined relations, so membership is checked against the leaves.
      const leaves =
        filters === null
          ? []
          : isFilterRelations(filters)
          ? splitFiltersAndRelations(filters).filters
          : filters;
      widgetsOptions = translateWidgetsOptionsFromJSON(
        dashboardJSON.widgetsOptions,
        {
          contextOf: (widgetId) =>
            contextByWidgetId.get(widgetId) ??
            resolveDataSchemaContext(contexts, dashboardJSON.defaultDataSource),
          isPivot: (widgetId) => pivotWidgetIds.has(widgetId),
          filters: leaves,
          entryFilters,
          entryCount: dashboardJSON.filters?.length ?? 0,
        },
        translationErrors,
      );
    } else {
      translationErrors.push({
        path: 'widgetsOptions',
        input: dashboardJSON.widgetsOptions,
        message: 'widgetsOptions must be an object, by widget id.',
      });
    }
  }

  if (translationErrors.length > 0) {
    return { success: false, errors: translationErrors };
  }

  const result: DashboardProps = {
    widgets,
    ...(dashboardJSON.id !== undefined && { id: dashboardJSON.id }),
    ...(dashboardJSON.title !== undefined && { title: dashboardJSON.title }),
    ...(filters !== null && { filters }),
    ...(dashboardJSON.layoutOptions !== undefined && {
      layoutOptions: dashboardJSON.layoutOptions,
    }),
    ...(dashboardJSON.config !== undefined && { config: dashboardJSON.config }),
    ...(dashboardJSON.defaultDataSource !== undefined && {
      defaultDataSource: dashboardJSON.defaultDataSource,
    }),
    ...(dashboardJSON.styleOptions !== undefined && { styleOptions: dashboardJSON.styleOptions }),
    ...(widgetsOptions !== undefined && { widgetsOptions }),
  };

  return { success: true, data: result };
};
