import { convertDataSource, type Filter, isFilterRelations } from '@sisense/sdk-data';
import omit from 'lodash-es/omit';

import {
  type FilterWidgetDimension,
  type FilterWidgetFilterType,
  filterWidgetFilterTypeLabels,
} from '@/domains/widgets/components/filter-widget/types.js';
import type { WidgetProps } from '@/domains/widgets/components/widget/types.js';

import type {
  DataSchemaContext,
  NlqTranslationError,
  NlqTranslationResult,
} from '../../../types.js';
import { translateDimensionsFromJSON } from '../../constructs/dimensions/translate-dimensions-from-json.js';
import { translateDimensionsToJSON } from '../../constructs/dimensions/translate-dimensions-to-json.js';
import { translateFiltersFromJSONWithSchemaIndex } from '../../constructs/filters/translate-filters-from-json.js';
import { translateFiltersToJSON } from '../../constructs/filters/translate-filters-to-json.js';
import { translateMeasuresFromJSON } from '../../constructs/measures/translate-measures-from-json.js';
import { translateMeasuresToJSON } from '../../constructs/measures/translate-measures-to-json.js';
import { prefixPath } from '../../shared/utils/error-path.js';
import { createSchemaIndex, type SchemaIndex } from '../../shared/utils/schema-index.js';
import {
  stripDelimitersFromJson,
  translateDataSourceToJSON,
} from '../../shared/utils/translation-helpers.js';
import type {
  FilterWidgetDimensionJSON,
  FilterWidgetDimensionSettingsJSON,
  WidgetJSON,
} from '../../types.js';
import { isRecordStringUnknown } from '../../types.js';

type FilterWidgetPropsWithId = Extract<WidgetProps, { widgetType: 'filter' }>;
type FilterWidgetWithIdJSON = Extract<WidgetJSON, { widgetType: 'filter' }>;

/** The settings one filter of a filter widget carries, on the props: the top level or a dimension. */
type FilterSettingsProps = Pick<
  FilterWidgetDimension,
  'attribute' | 'filterType' | 'isMultiselect' | 'timeFrames' | 'showAsChips' | 'rankBy'
>;

const FILTER_TYPES = Object.keys(filterWidgetFilterTypeLabels) as FilterWidgetFilterType[];
const SETTINGS_KEYS = [
  'attribute',
  'filterType',
  'isMultiselect',
  'timeFrames',
  'showAsChips',
  'rankBy',
] as const;
const DIMENSION_KEYS: readonly string[] = [...SETTINGS_KEYS, 'label'];
const WIDGET_KEYS: readonly string[] = [
  ...SETTINGS_KEYS,
  'widgetType',
  'id',
  'title',
  'dataSource',
  'dimensions',
  'showTitleInViewMode',
  'filters',
  'styleOptions',
  'config',
];

/**
 * Checks the shape of one filter's settings in filter widget JSON: known keys, a known filter
 * type, booleans, and a list of strings for the frames.
 *
 * @param json - The settings: the widget JSON, or one of its dimensions.
 * @param allowedKeys - The keys this object may hold.
 * @param path - Where the object sits, for error paths (`''` for the widget, else ending in `.`).
 * @returns The errors found.
 */
const validateSettingsShape = (
  json: Record<string, unknown>,
  allowedKeys: readonly string[],
  path: string,
): NlqTranslationError[] => {
  const errors: NlqTranslationError[] = [];
  const fail = (key: string, message: string) =>
    errors.push({ path: `${path}${key}`, input: json[key], message });

  Object.keys(json)
    .filter((key) => !allowedKeys.includes(key))
    .forEach((key) => fail(key, `Unknown filter widget key '${key}'.`));
  if (json.filterType !== undefined && !FILTER_TYPES.includes(json.filterType as never)) {
    fail('filterType', `filterType must be one of: ${FILTER_TYPES.join(', ')}.`);
  }
  (['isMultiselect', 'showAsChips', 'showTitleInViewMode'] as const)
    .filter((key) => json[key] !== undefined && typeof json[key] !== 'boolean')
    .forEach((key) => fail(key, `${key} must be a boolean.`));
  if (
    json.timeFrames !== undefined &&
    !(Array.isArray(json.timeFrames) && json.timeFrames.every((frame) => typeof frame === 'string'))
  ) {
    fail('timeFrames', 'timeFrames must be a list of frame keys, such as "last:7:Day".');
  }
  return errors;
};

/**
 * Checks the shape of filter widget JSON before it is translated, so that malformed JSON is
 * reported with paths instead of throwing.
 *
 * @param json - The filter widget JSON.
 * @returns The errors found.
 */
const validateFilterWidgetShape = (json: FilterWidgetWithIdJSON): NlqTranslationError[] => {
  const raw = json as unknown as Record<string, unknown>;
  const errors = validateSettingsShape(raw, WIDGET_KEYS, '');
  if (raw.filters !== undefined && !Array.isArray(raw.filters)) {
    errors.push({ path: 'filters', input: raw.filters, message: 'filters must be a list.' });
  }
  if (raw.dimensions !== undefined) {
    if (!Array.isArray(raw.dimensions) || raw.dimensions.length === 0) {
      errors.push({
        path: 'dimensions',
        input: raw.dimensions,
        message: 'dimensions must be a non-empty list of filter settings.',
      });
    } else {
      raw.dimensions.forEach((dimension, index) => {
        if (!isRecordStringUnknown(dimension)) {
          errors.push({
            path: `dimensions[${index}]`,
            input: dimension,
            message: 'Each dimension must be an object.',
          });
          return;
        }
        errors.push(...validateSettingsShape(dimension, DIMENSION_KEYS, `dimensions[${index}].`));
      });
    }
  }
  return errors;
};

/**
 * Translates the settings of one filter to JSON.
 *
 * @param settings - The top-level settings of the widget props, or one of their dimensions.
 * @param path - Where the settings sit in the props, for error paths.
 * @returns The settings as JSON, or the errors found.
 */
const filterSettingsToJSON = (
  settings: FilterSettingsProps,
  path: string,
): NlqTranslationResult<FilterWidgetDimensionSettingsJSON> => {
  const errors: NlqTranslationError[] = [];

  const attributeResult = translateDimensionsToJSON([settings.attribute]);
  if (!attributeResult.success) {
    errors.push(...attributeResult.errors.map(prefixPath(`${path}attribute`)));
  }

  const rankByResult = settings.rankBy ? translateMeasuresToJSON([settings.rankBy]) : undefined;
  if (rankByResult && !rankByResult.success) {
    errors.push(...rankByResult.errors.map(prefixPath(`${path}rankBy`)));
  }

  if (!attributeResult.success || (rankByResult && !rankByResult.success)) {
    return { success: false, errors };
  }

  return {
    success: true,
    data: {
      attribute: attributeResult.data[0],
      ...(settings.filterType !== undefined && { filterType: settings.filterType }),
      ...(settings.isMultiselect !== undefined && { isMultiselect: settings.isMultiselect }),
      ...(settings.timeFrames !== undefined && { timeFrames: [...settings.timeFrames] }),
      ...(settings.showAsChips !== undefined && { showAsChips: settings.showAsChips }),
      ...(rankByResult?.success && { rankBy: rankByResult.data[0] }),
    },
  };
};

/**
 * Translates filter widget props to NLQ JSON: the widget's settings, never its selection.
 *
 * The selection (`filter`) lives in the dashboard filter on the widget's attribute and travels with
 * the dashboard's filters. A widget with `dimensions` is written by its dimensions alone, as the
 * props ignore the top-level settings then. `dimensionFilters` are written as `filters`, or
 * `parentFilters` when there are none, as the widget model reads them. Callbacks and host-only flags are dropped.
 *
 * @param widgetProps - The filter widget props.
 * @returns The widget JSON, or the errors found.
 */
export const translateFilterWidgetToJSON = (
  widgetProps: FilterWidgetPropsWithId,
): NlqTranslationResult<FilterWidgetWithIdJSON> => {
  const errors: NlqTranslationError[] = [];
  const { dimensions } = widgetProps;

  const settingsResult = dimensions?.length ? undefined : filterSettingsToJSON(widgetProps, '');
  if (settingsResult && !settingsResult.success) errors.push(...settingsResult.errors);

  const dimensionsJSON: FilterWidgetDimensionJSON[] = [];
  dimensions?.forEach((dimension, index) => {
    const result = filterSettingsToJSON(dimension, `dimensions[${index}].`);
    if (!result.success) {
      errors.push(...result.errors);
      return;
    }
    dimensionsJSON.push({
      ...result.data,
      ...(dimension.label !== undefined && { label: dimension.label }),
    });
  });

  // The widget's restriction: its dimension filters, or its parent filters when it has none, as
  // the widget model reads it (`fromFilterWidgetProps`).
  const filtersResult = translateFiltersToJSON(
    widgetProps.dimensionFilters ?? widgetProps.parentFilters,
  );
  if (!filtersResult.success) {
    errors.push(...filtersResult.errors.map(prefixPath('dimensionFilters')));
  }

  if (errors.length > 0 || !filtersResult.success) {
    return { success: false, errors };
  }

  const json: FilterWidgetWithIdJSON = {
    widgetType: 'filter',
    id: widgetProps.id,
    ...(settingsResult?.success && settingsResult.data),
    ...(widgetProps.title !== undefined && { title: widgetProps.title }),
    ...(widgetProps.dataSource !== undefined && {
      dataSource: translateDataSourceToJSON(widgetProps.dataSource),
    }),
    ...(dimensions?.length && { dimensions: dimensionsJSON }),
    ...(widgetProps.showTitleInViewMode !== undefined && {
      showTitleInViewMode: widgetProps.showTitleInViewMode,
    }),
    ...(filtersResult.data.length > 0 && { filters: filtersResult.data }),
    ...(widgetProps.styleOptions !== undefined && { styleOptions: widgetProps.styleOptions }),
    ...(widgetProps.config !== undefined && { config: widgetProps.config }),
  };
  return { success: true, data: stripDelimitersFromJson(json) };
};

/** The data source the settings of a filter are translated against, and its schema index. */
type SettingsContext = { dataSource: DataSchemaContext['dataSource']; schemaIndex: SchemaIndex };

/**
 * Translates the settings of one filter from JSON.
 *
 * @param settings - The top-level settings of the widget JSON, or one of its dimensions.
 * @param path - Where the settings sit in the JSON, for error paths.
 * @param context - The data source and its schema index.
 * @returns The settings as props, or the errors found.
 */
const filterSettingsFromJSON = (
  settings: Partial<FilterWidgetDimensionSettingsJSON>,
  path: string,
  context: SettingsContext,
): NlqTranslationResult<FilterSettingsProps> => {
  const errors: NlqTranslationError[] = [];

  if (settings.attribute === undefined) {
    return {
      success: false,
      errors: [
        {
          path: `${path}attribute`,
          input: settings,
          message: 'A filter widget needs the attribute it filters, or a list of dimensions.',
        },
      ],
    };
  }

  const attributeResult = translateDimensionsFromJSON({ data: [settings.attribute], context });
  if (!attributeResult.success) {
    errors.push(...attributeResult.errors.map(prefixPath(`${path}attribute`)));
  }

  const rankByResult =
    settings.rankBy !== undefined
      ? translateMeasuresFromJSON({ data: [settings.rankBy], context })
      : undefined;
  if (rankByResult && !rankByResult.success) {
    errors.push(...rankByResult.errors.map(prefixPath(`${path}rankBy`)));
  }

  if (!attributeResult.success || (rankByResult && !rankByResult.success)) {
    return { success: false, errors };
  }

  return {
    success: true,
    data: {
      attribute: attributeResult.data[0].attribute,
      ...(settings.filterType !== undefined && { filterType: settings.filterType }),
      ...(settings.isMultiselect !== undefined && { isMultiselect: settings.isMultiselect }),
      ...(settings.timeFrames !== undefined && { timeFrames: [...settings.timeFrames] }),
      ...(settings.showAsChips !== undefined && { showAsChips: settings.showAsChips }),
      ...(rankByResult?.success && { rankBy: rankByResult.data[0].measure }),
    },
  };
};

/**
 * The top-level settings of filter widget props taken from their first dimension.
 *
 * @param dimension - The first dimension.
 * @returns Its settings, without the label.
 */
const settingsOfDimension = (dimension: FilterWidgetDimension): FilterSettingsProps =>
  omit(dimension, 'label');

/**
 * Translates filter widget JSON to props.
 *
 * The shape is checked first, and each problem is returned with its path. With `dimensions`, the
 * top-level settings are not read: the props take them from the first dimension, as a saved
 * dashboard's filter widget does. `filters` become both `dimensionFilters` and `parentFilters`; a
 * dashboard adds its own filters to `parentFilters` when it renders the widget. The data source
 * defaults to the one the JSON is translated against.
 *
 * @param widgetJSON - The filter widget JSON.
 * @param context - The data source the JSON is translated against.
 * @returns The widget props, or the errors found.
 */
export const translateFilterWidgetFromJSON = (
  widgetJSON: FilterWidgetWithIdJSON,
  context: DataSchemaContext,
): NlqTranslationResult<FilterWidgetPropsWithId> => {
  const shapeErrors = validateFilterWidgetShape(widgetJSON);
  if (shapeErrors.length > 0) return { success: false, errors: shapeErrors };

  const schemaIndex = createSchemaIndex(context.tables);
  const translationContext = { dataSource: context.dataSource, schemaIndex };
  const errors: NlqTranslationError[] = [];

  const dimensions: FilterWidgetDimension[] = [];
  widgetJSON.dimensions?.forEach((dimension, index) => {
    const result = filterSettingsFromJSON(dimension, `dimensions[${index}].`, translationContext);
    if (!result.success) {
      errors.push(...result.errors);
      return;
    }
    dimensions.push({
      ...result.data,
      ...(dimension.label !== undefined && { label: dimension.label }),
    });
  });

  const settingsResult = widgetJSON.dimensions
    ? undefined
    : filterSettingsFromJSON(widgetJSON, '', translationContext);
  if (settingsResult && !settingsResult.success) errors.push(...settingsResult.errors);

  let dimensionFilters: Filter[] | undefined;
  if (widgetJSON.filters !== undefined && widgetJSON.filters.length > 0) {
    const filtersResult = translateFiltersFromJSONWithSchemaIndex({
      data: widgetJSON.filters,
      context: translationContext,
    });
    if (!filtersResult.success) {
      errors.push(...filtersResult.errors);
    } else if (isFilterRelations(filtersResult.data)) {
      errors.push({
        path: 'filters',
        input: widgetJSON.filters,
        message: "A filter widget's filters must be a list; filter relations are not supported.",
      });
    } else {
      dimensionFilters = filtersResult.data;
    }
  }

  if (errors.length > 0) return { success: false, errors };

  // The top-level settings: the widget's own, or its first dimension's.
  const topLevel = settingsResult?.success
    ? settingsResult.data
    : settingsOfDimension(dimensions[0]);

  const { id, title, dataSource, showTitleInViewMode, styleOptions, config } = widgetJSON;
  const props: FilterWidgetPropsWithId = {
    widgetType: 'filter',
    id,
    ...topLevel,
    dataSource: dataSource !== undefined ? dataSource : convertDataSource(context.dataSource),
    ...(title !== undefined && { title }),
    ...(widgetJSON.dimensions !== undefined && { dimensions }),
    ...(showTitleInViewMode !== undefined && { showTitleInViewMode }),
    ...(dimensionFilters && { dimensionFilters, parentFilters: [...dimensionFilters] }),
    ...(styleOptions !== undefined && { styleOptions }),
    ...(config !== undefined && { config }),
  };
  return { success: true, data: props };
};
