import type { WidgetProps } from '@/domains/widgets/components/widget/types.js';
import type { WidgetMetadata } from '@/domains/widgets/widget-metadata/types.js';

import type {
  NlqTranslationError,
  NlqTranslationOptions,
  NlqTranslationResult,
} from '../../types.js';
import { translateChartToJSON } from '../chart/translate-chart-to-json.js';
import {
  translateFiltersToJSON,
  translateHighlightsToJSON,
} from '../constructs/filters/translate-filters-to-json.js';
import { translatePivotTableToJSON } from '../pivot-table/translate-pivot-table-to-json.js';
import {
  collectTranslationErrors,
  stripDelimitersFromJson,
  translateDataSourceToJSON,
} from '../shared/utils/translation-helpers.js';
import type { WidgetJSON } from '../types.js';
import { isRecordStringUnknown } from '../types.js';
import {
  customWidgetSlotMetadata,
  translateCustomDataOptionsToJSON,
} from './helpers/translate-custom-data-options.js';
import { translateDrilldownOptionsToJSON } from './helpers/translate-drilldown-options.js';
import { translateFilterWidgetToJSON } from './helpers/translate-filter-widget.js';

/**
 * The `dataOptions` of a custom widget as JSON: written by the data slots its widget type declares
 * when the caller's metadata view describes them, and passed through as opaque JSON otherwise.
 *
 * @param dataOptions - The `dataOptions` of the custom widget props, absent when it has none.
 * @param slotMetadata - The metadata of its widget type, absent when the view describes no slots.
 * @returns The data options as JSON, `undefined` when the props hold none, or the errors found.
 */
const customDataOptionsToJSON = (
  dataOptions: Record<string, unknown> | undefined,
  slotMetadata: WidgetMetadata | undefined,
): NlqTranslationResult<Record<string, unknown> | undefined> => {
  if (dataOptions === undefined) return { success: true, data: undefined };
  if (!slotMetadata) {
    // Serialize CSDK elements (attributes, measures) through their toJSON(), so the result is
    // plain JSON like the rest of WidgetJSON instead of live class instances. Serialization is
    // the caller's data and can fail — a cyclic record throws, and a record whose `toJSON()`
    // returns nothing leaves `JSON.parse` no JSON to read — so it is reported as a translation
    // error rather than thrown, which would discard the errors collected before it.
    let serialized: unknown;
    try {
      serialized = JSON.parse(JSON.stringify(dataOptions)) as unknown;
    } catch (error) {
      return {
        success: false,
        errors: [
          {
            path: 'dataOptions',
            input: dataOptions,
            message: `Failed to serialize the dataOptions of the custom widget: ${
              error instanceof Error ? error.message : 'Unknown error'
            }`,
          },
        ],
      };
    }
    // The parsed value is the caller's too: a record whose own `toJSON()` returns a scalar
    // serializes to one, and `dataOptions` holds a record.
    if (!isRecordStringUnknown(serialized)) {
      return {
        success: false,
        errors: [
          {
            path: 'dataOptions',
            input: dataOptions,
            message:
              'The dataOptions of the custom widget serialized to a value that is not an object.',
          },
        ],
      };
    }
    return { success: true, data: serialized };
  }
  return translateCustomDataOptionsToJSON(dataOptions, slotMetadata);
};

/**
 * Translates CSDK widget props to NLQ WidgetJSON format.
 * Direction: CSDK → JSON.
 *
 * Drilldown options that cannot be written fail the widget here. Only the dashboard translators
 * keep such a widget without them (see `translateDashboardToPartialJSON`).
 *
 * Dispatches to the appropriate sub-translator based on `widgetType`:
 * - `'chart'` → `translateChartToJSON`
 * - `'pivot'` → `translatePivotTableToJSON`
 * - `'text'` → pass-through of styleOptions
 * - `'narrative'` → pass-through of title, styleOptions, config and dashboardId
 * - `'custom'` → filters/highlights translated; `dataOptions` is written by the data slots the
 *   widget type declares when `options.widgetMetadata` holds its key (`custom:<customWidgetType>`)
 *   with slots, and passed through as opaque JSON otherwise. Written by its slots, each item
 *   becomes dimension or measure item JSON by its own CONTENT, whatever type its slot declares,
 *   exactly as the chart writer writes one. A slot that declares `cardinality: 'single'` is
 *   written as ONE ITEM when the props hold exactly one, and as the LIST the props hold
 *   otherwise, never truncated; every other slot is written as the list it is. A key the props
 *   hold that the type does not declare is copied through as plain JSON, after the declared keys,
 *   so a plugin's own keys and the saved items of a slot it declares no more both survive. This
 *   direction writes what the props hold and validates nothing; the declared slot type, the
 *   cardinality, the required slots and the cross-slot constraints are all checked on read, so
 *   props the slots do not satisfy are written faithfully and rejected when they are read back.
 * - `'filter'` → the widget's settings: attribute(s) and render options, with `rankBy` written as
 *   measure JSON and `dimensionFilters` as `filters`. Its selection is not written: it lives in the
 *   dashboard filter on the same attribute.
 *
 * @param widgetProps - Widget props with widgetType discriminant (id required).
 * @param options - The widget types the props are translated against; without them every custom
 *   widget's `dataOptions` is written as opaque JSON.
 * @returns NlqTranslationResult with WidgetJSON or errors.
 * @sisenseInternal
 */
export const translateWidgetToJSON = (
  widgetProps: WidgetProps,
  options?: NlqTranslationOptions,
): NlqTranslationResult<WidgetJSON> => {
  const { widgetType } = widgetProps;

  switch (widgetType) {
    case 'chart': {
      const result = translateChartToJSON(widgetProps);
      const drilldownResult = translateDrilldownOptionsToJSON(widgetProps.drilldownOptions);
      if (!result.success || !drilldownResult.success) {
        return {
          success: false,
          errors: [
            ...(result.success ? [] : result.errors),
            ...(drilldownResult.success ? [] : drilldownResult.errors),
          ],
        };
      }
      const chartWidgetJSON: Extract<WidgetJSON, { widgetType: 'chart' }> = {
        ...result.data,
        widgetType: 'chart',
        id: widgetProps.id,
        ...(widgetProps.title !== undefined && { title: widgetProps.title }),
        ...(widgetProps.description !== undefined && { description: widgetProps.description }),
        ...(widgetProps.dataSource !== undefined && {
          dataSource: translateDataSourceToJSON(widgetProps.dataSource),
        }),
        ...(widgetProps.config !== undefined && { config: widgetProps.config }),
        ...(widgetProps.highlightSelectionDisabled !== undefined && {
          highlightSelectionDisabled: widgetProps.highlightSelectionDisabled,
        }),
      };
      // Drilldown options are added after the delimiters are stripped: their dimension references
      // are stripped already, and their selection points are values that must stay as they are.
      return {
        success: true,
        data: {
          ...stripDelimitersFromJson(chartWidgetJSON),
          ...(drilldownResult.data !== undefined && { drilldownOptions: drilldownResult.data }),
        },
      };
    }

    case 'pivot': {
      const result = translatePivotTableToJSON(widgetProps);
      const drilldownResult = translateDrilldownOptionsToJSON(widgetProps.drilldownOptions);
      if (!result.success || !drilldownResult.success) {
        return {
          success: false,
          errors: [
            ...(result.success ? [] : result.errors),
            ...(drilldownResult.success ? [] : drilldownResult.errors),
          ],
        };
      }
      const pivotTableWidgetJSON: Extract<WidgetJSON, { widgetType: 'pivot' }> = {
        ...result.data,
        widgetType: 'pivot',
        id: widgetProps.id,
        ...(widgetProps.title !== undefined && { title: widgetProps.title }),
        ...(widgetProps.description !== undefined && { description: widgetProps.description }),
        ...(widgetProps.dataSource !== undefined && {
          dataSource: translateDataSourceToJSON(widgetProps.dataSource),
        }),
        ...(widgetProps.config !== undefined && { config: widgetProps.config }),
      };
      // Drilldown options are added after the delimiters are stripped: their dimension references
      // are stripped already, and their selection points are values that must stay as they are.
      return {
        success: true,
        data: {
          ...stripDelimitersFromJson(pivotTableWidgetJSON),
          ...(drilldownResult.data !== undefined && { drilldownOptions: drilldownResult.data }),
        },
      };
    }

    case 'text': {
      const textJSON: Extract<WidgetJSON, { widgetType: 'text' }> = {
        widgetType: 'text',
        id: widgetProps.id,
        styleOptions: widgetProps.styleOptions,
        ...(widgetProps.config !== undefined && { config: widgetProps.config }),
      };
      return { success: true, data: textJSON };
    }

    case 'narrative': {
      const narrativeJSON: Extract<WidgetJSON, { widgetType: 'narrative' }> = {
        widgetType: 'narrative',
        id: widgetProps.id,
        ...(widgetProps.title !== undefined && { title: widgetProps.title }),
        ...(widgetProps.styleOptions !== undefined && { styleOptions: widgetProps.styleOptions }),
        ...(widgetProps.config !== undefined && { config: widgetProps.config }),
        ...(widgetProps.dashboardId !== undefined && { dashboardId: widgetProps.dashboardId }),
      };
      return { success: true, data: narrativeJSON };
    }

    case 'custom': {
      const translationErrors: NlqTranslationError[] = [];

      const filtersJSON =
        widgetProps.filters !== undefined
          ? collectTranslationErrors(
              () => translateFiltersToJSON(widgetProps.filters),
              translationErrors,
            )
          : undefined;

      const highlightsJSON =
        widgetProps.highlights !== undefined
          ? collectTranslationErrors(
              () => translateHighlightsToJSON(widgetProps.highlights),
              translationErrors,
            )
          : undefined;

      // The widget type's own slots, when the caller's metadata view describes them. Without them
      // the data options are opaque to the translator and pass through as they always have.
      const slotMetadata = customWidgetSlotMetadata(
        options?.widgetMetadata,
        widgetProps.customWidgetType,
      );
      const dataOptionsResult = customDataOptionsToJSON(widgetProps.dataOptions, slotMetadata);
      if (!dataOptionsResult.success) {
        translationErrors.push(...dataOptionsResult.errors);
      }

      if (translationErrors.length > 0) {
        return { success: false, errors: translationErrors };
      }

      const customJSON: Extract<WidgetJSON, { widgetType: 'custom' }> = {
        widgetType: 'custom',
        customWidgetType: widgetProps.customWidgetType,
        id: widgetProps.id,
        ...(widgetProps.title !== undefined && { title: widgetProps.title }),
        ...(widgetProps.description !== undefined && { description: widgetProps.description }),
        ...(widgetProps.dataSource !== undefined && {
          dataSource: translateDataSourceToJSON(widgetProps.dataSource),
        }),
        ...(widgetProps.config !== undefined && { config: widgetProps.config }),
        ...(dataOptionsResult.success &&
          dataOptionsResult.data !== undefined && { dataOptions: dataOptionsResult.data }),
        ...(widgetProps.styleOptions !== undefined && { styleOptions: widgetProps.styleOptions }),
        ...(widgetProps.customOptions !== undefined && {
          customOptions: widgetProps.customOptions,
        }),
        ...(filtersJSON &&
          filtersJSON.length > 0 && {
            filters: filtersJSON,
          }),
        ...(highlightsJSON &&
          highlightsJSON.length > 0 && {
            highlights: highlightsJSON,
          }),
      };

      return { success: true, data: customJSON };
    }

    case 'filter':
      return translateFilterWidgetToJSON(widgetProps);

    default: {
      return {
        success: false,
        errors: [
          {
            path: 'widgetType',
            input: widgetProps,
            message: `Unknown widgetType: ${String(widgetType)}`,
          },
        ],
      };
    }
  }
};
