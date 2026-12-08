import { type Attribute, type Filter, type Measure, MetadataTypes } from '@sisense/sdk-data';

import type {
  JtdTarget,
  JumpToDashboardConfig,
  JumpToDashboardConfigForPivot,
} from '@/domains/dashboarding/hooks/jtd/jtd-types.js';

import type { NlqTranslationError, NlqTranslationResult } from '../../../types.js';
import { translateDimensionsFromJSON } from '../../constructs/dimensions/translate-dimensions-from-json.js';
import { translateDimensionsToJSON } from '../../constructs/dimensions/translate-dimensions-to-json.js';
import { translateFiltersFromJSONWithSchemaIndex } from '../../constructs/filters/translate-filters-from-json.js';
import { translateFiltersToJSON } from '../../constructs/filters/translate-filters-to-json.js';
import { translateMeasuresFromJSON } from '../../constructs/measures/translate-measures-from-json.js';
import { translateMeasuresToJSON } from '../../constructs/measures/translate-measures-to-json.js';
import type {
  InternalDataSchemaContext,
  JtdPivotTargetJSON,
  JtdTargetJSON,
  JumpToDashboardConfigJSON,
} from '../../types.js';
import { isRecordStringUnknown } from '../../types.js';
import { prefixPath } from './error-path.js';

const TARGETS_PATH = 'jtdConfig.targets';
const EXTRA_FILTERS_PATH = 'jtdConfig.filtering.extraFilters';

type AnyJtdConfig = JumpToDashboardConfig | JumpToDashboardConfigForPivot;
type PivotTargetKey =
  | Attribute
  | Measure
  | { dimension: Attribute; location: 'row' | 'column' | 'value' };

/**
 * Translates the dashboard targets of a widget to JSON. Only a saved dashboard by id can be
 * written: a target holding dashboard props is refused.
 *
 * @param targets - The targets.
 * @param path - Where they sit, for error paths.
 * @param errors - The errors found so far, added to.
 * @returns The targets as JSON.
 */
const targetsToJSON = (
  targets: JtdTarget[],
  path: string,
  errors: NlqTranslationError[],
): JtdTargetJSON[] =>
  targets.flatMap((target, index) => {
    if ('id' in target) return [{ caption: target.caption, id: target.id }];
    errors.push({
      path: `${path}[${index}]`,
      input: target.caption,
      message: `Jump to Dashboard target "${target.caption}" holds dashboard props, which the JSON cannot carry; only a dashboard id can be written.`,
    });
    return [];
  });

/**
 * Translates one pivot target key, a dimension or a measure, to JSON.
 *
 * @param key - The dimension (with its location) or the measure.
 * @param path - Where it sits, for error paths.
 * @param errors - The errors found so far, added to.
 * @returns The key fields of the pivot target JSON, or `undefined` when it has errors.
 */
const pivotKeyToJSON = (
  key: PivotTargetKey,
  path: string,
  errors: NlqTranslationError[],
): Omit<JtdPivotTargetJSON, 'targets'> | undefined => {
  if ('dimension' in key) {
    const result = translateDimensionsToJSON([key.dimension]);
    if (!result.success) {
      errors.push(...result.errors.map(prefixPath(`${path}.dimension`)));
      return undefined;
    }
    return { dimension: result.data[0], location: key.location };
  }
  if (MetadataTypes.isMeasure(key)) {
    const result = translateMeasuresToJSON([key as Measure]);
    if (!result.success) {
      errors.push(...result.errors.map(prefixPath(`${path}.measure`)));
      return undefined;
    }
    return { measure: result.data[0] };
  }
  const result = translateDimensionsToJSON([key as Attribute]);
  if (!result.success) {
    errors.push(...result.errors.map(prefixPath(`${path}.dimension`)));
    return undefined;
  }
  return { dimension: result.data[0] };
};

/**
 * Translates the Jump to Dashboard config of a widget to JSON.
 *
 * A pivot's targets, a Map keyed by dimension or measure, become a list with one entry per key.
 * Extra filters become filter JSON. Every other field is JSON already and is copied.
 *
 * @param config - The Jump to Dashboard config.
 * @returns The config as JSON, or the errors found.
 */
export function translateJtdConfigToJSON(
  config: AnyJtdConfig,
): NlqTranslationResult<JumpToDashboardConfigJSON> {
  const errors: NlqTranslationError[] = [];
  const { targets, filtering, ...rest } = config;

  let targetsJSON: JumpToDashboardConfigJSON['targets'];
  if (targets instanceof Map) {
    const pivotTargets: JtdPivotTargetJSON[] = [];
    let index = 0;
    targets.forEach((keyTargets, key) => {
      const path = `${TARGETS_PATH}[${index}]`;
      index += 1;
      const keyJSON = pivotKeyToJSON(key, path, errors);
      const targetsOfKey = targetsToJSON(keyTargets, `${path}.targets`, errors);
      if (keyJSON) pivotTargets.push({ ...keyJSON, targets: targetsOfKey });
    });
    targetsJSON = pivotTargets;
  } else {
    targetsJSON = targetsToJSON(targets, TARGETS_PATH, errors);
  }

  let filteringJSON: JumpToDashboardConfigJSON['filtering'];
  if (filtering !== undefined) {
    const { extraFilters, ...filteringRest } = filtering;
    filteringJSON = { ...filteringRest };
    if (extraFilters !== undefined && extraFilters.length > 0) {
      const result = translateFiltersToJSON(extraFilters);
      if (result.success) filteringJSON.extraFilters = result.data;
      else errors.push(...result.errors.map(prefixPath(EXTRA_FILTERS_PATH)));
    }
  }

  if (errors.length > 0) return { success: false, errors };
  return {
    success: true,
    data: {
      ...rest,
      targets: targetsJSON,
      ...(filteringJSON !== undefined && { filtering: filteringJSON }),
    },
  };
}

const isPivotTargetJSON = (value: unknown): value is JtdPivotTargetJSON =>
  typeof value === 'object' && value !== null && 'targets' in value;

/**
 * Translates one pivot target key from JSON.
 *
 * @param json - The pivot target JSON.
 * @param path - Where it sits, for error paths.
 * @param context - The data source of the widget and its schema index.
 * @param errors - The errors found so far, added to.
 * @returns The Map key, or `undefined` when it has errors.
 */
const pivotKeyFromJSON = (
  json: JtdPivotTargetJSON,
  path: string,
  context: InternalDataSchemaContext,
  errors: NlqTranslationError[],
): PivotTargetKey | undefined => {
  if (json.measure !== undefined) {
    const result = translateMeasuresFromJSON({ data: [json.measure], context });
    if (!result.success) {
      errors.push(...result.errors.map(prefixPath(`${path}.measure`)));
      return undefined;
    }
    return result.data[0].measure;
  }
  if (json.dimension === undefined) {
    errors.push({
      path,
      input: json,
      message: "A pivot Jump to Dashboard target needs a 'dimension' or a 'measure'.",
    });
    return undefined;
  }
  const result = translateDimensionsFromJSON({ data: [json.dimension], context });
  if (!result.success) {
    errors.push(...result.errors.map(prefixPath(`${path}.dimension`)));
    return undefined;
  }
  const dimension = result.data[0].attribute;
  return json.location !== undefined ? { dimension, location: json.location } : dimension;
};

/**
 * Checks one dashboard target in JSON and reads it.
 *
 * @param value - The target JSON.
 * @param path - Where it sits, for error paths.
 * @param errors - The errors found so far, added to.
 * @returns The target, or `undefined` when it is malformed.
 */
const targetFromJSON = (
  value: unknown,
  path: string,
  errors: NlqTranslationError[],
): JtdTarget | undefined => {
  if (isRecordStringUnknown(value) && typeof value.id === 'string') {
    return { caption: typeof value.caption === 'string' ? value.caption : '', id: value.id };
  }
  errors.push({
    path,
    input: value,
    message: "A Jump to Dashboard target must be an object with a dashboard 'id' and a 'caption'.",
  });
  return undefined;
};

/**
 * Reads the targets of a pivot's config from JSON: one entry per dimension or measure.
 *
 * @param targets - The targets JSON.
 * @param context - The data source of the widget and its schema index.
 * @param errors - The errors found so far, added to.
 * @returns The pivot's Map of targets.
 */
const pivotTargetsFromJSON = (
  targets: readonly unknown[],
  context: InternalDataSchemaContext,
  errors: NlqTranslationError[],
): JumpToDashboardConfigForPivot['targets'] => {
  const map: JumpToDashboardConfigForPivot['targets'] = new Map();
  targets.forEach((target, index) => {
    const path = `${TARGETS_PATH}[${index}]`;
    if (!isPivotTargetJSON(target) || !Array.isArray(target.targets)) {
      errors.push({
        path,
        input: target,
        message:
          "A pivot's Jump to Dashboard target must be an object with a 'dimension' or a 'measure' and a list of 'targets'.",
      });
      return;
    }
    const key = pivotKeyFromJSON(target, path, context, errors);
    const keyTargets = target.targets
      .map((item: unknown, itemIndex) =>
        targetFromJSON(item, `${path}.targets[${itemIndex}]`, errors),
      )
      .filter((item): item is JtdTarget => item !== undefined);
    if (key) map.set(key, keyTargets);
  });
  return map;
};

/** What a Jump to Dashboard config is read for. */
type JtdReadOptions = {
  /** Whether the widget is a pivot table, so its targets are a Map even when there are none. */
  isPivot?: boolean;
};

/**
 * Reads the extra filters of a Jump to Dashboard config from JSON.
 *
 * @param extraFilters - The extra filters JSON.
 * @param context - The data source of the widget and its schema index.
 * @param errors - The errors found so far, added to.
 * @returns The filters, or `undefined` when there are none or they have errors.
 */
const extraFiltersFromJSON = (
  extraFilters: unknown,
  context: InternalDataSchemaContext,
  errors: NlqTranslationError[],
): Filter[] | undefined => {
  if (extraFilters === undefined) return undefined;
  if (!Array.isArray(extraFilters)) {
    errors.push({
      path: EXTRA_FILTERS_PATH,
      input: extraFilters,
      message: 'extraFilters must be a list.',
    });
    return undefined;
  }
  if (extraFilters.length === 0) return undefined;
  const result = translateFiltersFromJSONWithSchemaIndex({ data: extraFilters, context });
  if (!result.success) {
    errors.push(...result.errors.map(prefixPath(EXTRA_FILTERS_PATH)));
    return undefined;
  }
  if (Array.isArray(result.data)) return result.data;
  errors.push({
    path: EXTRA_FILTERS_PATH,
    input: extraFilters,
    message: 'Jump to Dashboard extra filters must be a list; filter relations are not supported.',
  });
  return undefined;
};

/**
 * Translates the Jump to Dashboard config JSON of a widget back to the config.
 *
 * The shape is checked as it is read, and each problem is returned with its path. A pivot's
 * targets, listed per dimension or measure, become its Map; the kind is taken from the widget
 * (`options.isPivot`), so a pivot's config with no target is still a pivot's. Without that
 * option, targets that all name a dimension or a measure are read as a pivot's.
 *
 * @param json - The Jump to Dashboard config JSON.
 * @param context - The data source of the widget and its schema index.
 * @param options - What the config belongs to.
 * @returns The config, or the errors found.
 */
export function translateJtdConfigFromJSON(
  json: JumpToDashboardConfigJSON,
  context: InternalDataSchemaContext,
  options: JtdReadOptions = {},
): NlqTranslationResult<AnyJtdConfig> {
  if (!isRecordStringUnknown(json)) {
    return {
      success: false,
      errors: [{ path: 'jtdConfig', input: json, message: 'Expected an object.' }],
    };
  }
  const errors: NlqTranslationError[] = [];
  const { targets = [], filtering, ...rest } = json;
  if (!Array.isArray(targets)) {
    return {
      success: false,
      errors: [{ path: TARGETS_PATH, input: targets, message: 'targets must be a list.' }],
    };
  }

  const isPivot =
    options.isPivot ?? (targets.length > 0 && (targets as unknown[]).every(isPivotTargetJSON));
  let config: AnyJtdConfig;
  if (isPivot) {
    config = { ...rest, targets: pivotTargetsFromJSON(targets, context, errors) };
  } else {
    config = {
      ...rest,
      targets: (targets as unknown[])
        .map((target, index) => targetFromJSON(target, `${TARGETS_PATH}[${index}]`, errors))
        .filter((target): target is JtdTarget => target !== undefined),
    };
  }

  if (filtering !== undefined) {
    if (!isRecordStringUnknown(filtering)) {
      errors.push({
        path: 'jtdConfig.filtering',
        input: filtering,
        message: 'Expected an object.',
      });
    } else {
      const { extraFilters, ...filteringRest } = filtering;
      const translatedExtraFilters = extraFiltersFromJSON(extraFilters, context, errors);
      config.filtering = {
        ...filteringRest,
        ...(translatedExtraFilters && { extraFilters: translatedExtraFilters }),
      };
    }
  }

  return errors.length > 0 ? { success: false, errors } : { success: true, data: config };
}
