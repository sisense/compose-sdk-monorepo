import { convertDataSource } from '@sisense/sdk-data';

import type { WidgetProps } from '@/domains/widgets/components/widget/types.js';
import type { GenericDataOptions } from '@/types.js';

import type { NlqTranslationOptions, NlqTranslationResult } from '../../types.js';
import { translateChartFromJSON } from '../chart/translate-chart-from-json.js';
import { translatePivotTableFromJSON } from '../pivot-table/translate-pivot-table-from-json.js';
import { createSchemaIndex } from '../shared/utils/schema-index.js';
import type { DrilldownOptionsJSON, WidgetInput } from '../types.js';
import {
  hasRequiredWidgetId,
  missingWidgetIdError,
  toChartWidgetProps,
  toPivotTableWidgetProps,
  translateCustomWidgetFiltersFromJSON,
  translateEnvelopeWidgetFromJSON,
  translateFilterWidgetFromJSON,
  validateWidgetType,
} from './helpers/index.js';
import {
  customWidgetSlotMetadata,
  translateCustomDataOptionsFromJSON,
} from './helpers/translate-custom-data-options.js';
import { translateDrilldownOptionsFromJSON } from './helpers/translate-drilldown-options.js';

/** Chart or pivot widget JSON, as far as its drilldown options go. */
type WithDrilldownOptionsJSON = { drilldownOptions?: DrilldownOptionsJSON };

/**
 * Adds the drilldown options of chart or pivot widget JSON to the widget props translated from it.
 *
 * @param result - The widget props, or the errors translating them.
 * @param widgetJSON - The chart or pivot widget JSON.
 * @param context - The data source the JSON is translated against.
 * @returns The widget props with their drilldown options, or the errors found.
 */
const withDrilldownOptions = <T extends Extract<WidgetProps, { widgetType: 'chart' | 'pivot' }>>(
  result: NlqTranslationResult<T>,
  widgetJSON: WithDrilldownOptionsJSON,
  context: WidgetInput['context'],
): NlqTranslationResult<T> => {
  if (widgetJSON.drilldownOptions === undefined) return result;
  const drilldownResult = translateDrilldownOptionsFromJSON(widgetJSON.drilldownOptions, {
    dataSource: context.dataSource,
    schemaIndex: createSchemaIndex(context.tables),
  });
  if (!result.success || !drilldownResult.success) {
    return {
      success: false,
      errors: [
        ...(result.success ? [] : result.errors),
        ...(drilldownResult.success ? [] : drilldownResult.errors),
      ],
    };
  }
  return { success: true, data: { ...result.data, drilldownOptions: drilldownResult.data } };
};

/**
 * Translates NLQ WidgetJSON format to CSDK widget props.
 * Direction: JSON → CSDK.
 *
 * Dispatches to the appropriate sub-translator based on `widgetType`:
 * - `'chart'` → `translateChartFromJSON`.
 * - `'pivot'` → `translatePivotTableFromJSON`.
 * - `'text'` → pass-through (no data translation).
 * - `'narrative'` → pass-through (no data translation).
 * - `'custom'` → filters/highlights translated; `dataOptions` is translated by the data slots the
 *   widget type declares when `options.widgetMetadata` holds its key (`custom:<customWidgetType>`)
 *   with slots, and passed through as opaque JSON otherwise. Translated, each declared key takes
 *   dimension or measure item JSON by the type of its slot (by the content of the value for a slot
 *   that accepts both, each item by its own), a slot with `minItems >= 1` is required, the shape
 *   of each slot's value is checked as a chart's is, each cross-slot rule of the type asks for at
 *   least one of the slots it names, and the result holds every declared key in declared order,
 *   with `[]` for a slot the JSON leaves out. The JSON holds a slot that declares
 *   `cardinality: 'single'` as ONE ITEM, the shape the composed data options JSON Schema
 *   describes; the translated props hold it as `[item]`, because a custom widget's data options
 *   are a `GenericDataOptions`, where every slot's value is a list. A key the type does not
 *   declare is data a plugin may read, so it is copied through after the declared keys.
 * - `'filter'` → the widget's settings; `filters` become its `dimensionFilters` and
 *   `parentFilters`, and the data source defaults to the one in `context`.
 *
 * @param input - WidgetInput containing widgetJSON and data schema context.
 * @param options - The widget types the JSON is translated against; without them every custom
 *   widget's `dataOptions` is read as opaque JSON.
 * @returns NlqTranslationResult with WidgetProps or errors.
 * @sisenseInternal
 */
export const translateWidgetFromJSON = (
  input: WidgetInput,
  options?: NlqTranslationOptions,
): NlqTranslationResult<WidgetProps> => {
  const { data: widgetJSON, context } = input;

  const widgetTypeError = validateWidgetType(widgetJSON);
  if (widgetTypeError) {
    return { success: false, errors: [widgetTypeError] };
  }

  if (!hasRequiredWidgetId(widgetJSON)) {
    return { success: false, errors: [missingWidgetIdError(widgetJSON)] };
  }

  switch (widgetJSON.widgetType) {
    case 'chart':
      return withDrilldownOptions(
        translateEnvelopeWidgetFromJSON(
          widgetJSON,
          context,
          translateChartFromJSON,
          toChartWidgetProps,
          options,
        ),
        widgetJSON,
        context,
      );

    case 'pivot':
      return withDrilldownOptions(
        translateEnvelopeWidgetFromJSON(
          widgetJSON,
          context,
          translatePivotTableFromJSON,
          toPivotTableWidgetProps,
          options,
        ),
        widgetJSON,
        context,
      );

    case 'text': {
      const textProps: Extract<WidgetProps, { widgetType: 'text' }> = {
        widgetType: 'text',
        id: widgetJSON.id,
        styleOptions: widgetJSON.styleOptions,
        ...(widgetJSON.config !== undefined && { config: widgetJSON.config }),
      };
      return { success: true, data: textProps };
    }

    case 'narrative': {
      const { id, title, styleOptions, config, dashboardId } = widgetJSON;
      const narrativeProps: Extract<WidgetProps, { widgetType: 'narrative' }> = {
        widgetType: 'narrative',
        id,
        ...(title !== undefined && { title }),
        ...(styleOptions !== undefined && { styleOptions }),
        ...(config !== undefined && { config }),
        ...(dashboardId !== undefined && { dashboardId }),
      };
      return { success: true, data: narrativeProps };
    }

    case 'custom': {
      const {
        id,
        customWidgetType,
        title,
        description,
        dataSource,
        config,
        filters,
        highlights,
        dataOptions,
        styleOptions,
        customOptions,
      } = widgetJSON;

      const filtersResult = translateCustomWidgetFiltersFromJSON(filters, highlights, context);
      if (!filtersResult.success) {
        return filtersResult;
      }

      // The widget type's own slots, when the caller's metadata view describes them. Without them
      // the data options are opaque to the translator and pass through as they always have.
      const slotMetadata = customWidgetSlotMetadata(options?.widgetMetadata, customWidgetType);
      let translatedDataOptions = (dataOptions ?? {}) as GenericDataOptions;
      if (slotMetadata) {
        const dataOptionsResult = translateCustomDataOptionsFromJSON(
          dataOptions,
          slotMetadata,
          customWidgetType,
          { dataSource: context.dataSource, schemaIndex: createSchemaIndex(context.tables) },
        );
        if (!dataOptionsResult.success) {
          return dataOptionsResult;
        }
        translatedDataOptions = dataOptionsResult.data;
      }

      const customProps: Extract<WidgetProps, { widgetType: 'custom' }> = {
        widgetType: 'custom',
        id,
        customWidgetType,
        dataSource: dataSource !== undefined ? dataSource : convertDataSource(context.dataSource),
        dataOptions: translatedDataOptions,
        ...(title !== undefined && { title }),
        ...(description !== undefined && { description }),
        ...(config !== undefined && { config }),
        ...(styleOptions !== undefined && { styleOptions }),
        ...(customOptions !== undefined && { customOptions }),
        ...filtersResult.data,
      };

      return { success: true, data: customProps };
    }

    case 'filter':
      return translateFilterWidgetFromJSON(widgetJSON, context);

    default: {
      return {
        success: false,
        errors: [
          {
            path: 'widgetType',
            input: widgetJSON,
            message: `Unknown widgetType: ${String(
              (widgetJSON as { widgetType?: unknown }).widgetType,
            )}`,
          },
        ],
      };
    }
  }
};
