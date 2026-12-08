import type { Attribute } from '@sisense/sdk-data';

import type { Hierarchy, HierarchyId } from '@/domains/drilldown/hierarchy-model/index.js';
import type {
  DataOptionLocation,
  DrilldownOptions,
  DrilldownSelection,
  PivotTableDrilldownOptions,
} from '@/types.js';

import type { NlqTranslationError, NlqTranslationResult } from '../../../types.js';
import { translateDimensionsFromJSON } from '../../constructs/dimensions/translate-dimensions-from-json.js';
import { translateDimensionsToJSON } from '../../constructs/dimensions/translate-dimensions-to-json.js';
import { prefixPath } from '../../shared/utils/error-path.js';
import { stripDelimitersFromJson } from '../../shared/utils/translation-helpers.js';
import type {
  DimensionItemJSON,
  DrilldownOptionsJSON,
  DrilldownPathJSON,
  DrilldownSelectionJSON,
  InternalDataSchemaContext,
} from '../../types.js';
import { isRecordStringUnknown } from '../../types.js';

const TARGET_PATH = 'drilldownOptions.drilldownTarget';

type AnyDrilldownOptions = DrilldownOptions | PivotTableDrilldownOptions;

const DATA_OPTION_NAMES: ReadonlyArray<DataOptionLocation['dataOptionName']> = [
  'rows',
  'columns',
  'values',
  'category',
  'value',
  'breakBy',
  'x',
  'y',
  'breakByPoint',
  'breakByColor',
  'size',
  'date',
  'geo',
  'color',
  'colorBy',
  'details',
  'outliers',
  'secondary',
  'min',
  'max',
];

/**
 * Whether a value is a data option location: a known data option name, and a whole index.
 *
 * @param value - The value to check.
 * @returns Whether it is a data option location.
 */
const isDataOptionLocation = (value: unknown): value is DataOptionLocation =>
  isRecordStringUnknown(value) &&
  DATA_OPTION_NAMES.includes(value.dataOptionName as DataOptionLocation['dataOptionName']) &&
  (value.dataOptionIndex === undefined ||
    (Number.isInteger(value.dataOptionIndex) && (value.dataOptionIndex as number) >= 0));

const isHierarchy = (value: unknown): value is Hierarchy =>
  isRecordStringUnknown(value) && Array.isArray(value.levels) && typeof value.title === 'string';

/**
 * Translates one dimension to JSON, collecting its errors under `path`.
 *
 * @param attribute - The dimension.
 * @param path - Where it sits in the drilldown options.
 * @param errors - The errors found so far, added to.
 * @returns The dimension JSON, or `undefined` when it has errors.
 */
const dimensionToJSON = (
  attribute: Attribute,
  path: string,
  errors: NlqTranslationError[],
): DimensionItemJSON | undefined => {
  const result = translateDimensionsToJSON([attribute]);
  if (!result.success) {
    errors.push(...result.errors.map(prefixPath(path)));
    return undefined;
  }
  return stripDelimitersFromJson(result.data[0]);
};

/**
 * Translates the drilldown options of a chart or pivot widget to JSON.
 *
 * Paths become dimension JSON, `{ hierarchyId }`, or `{ title, levels }`. Selections keep their
 * points as plain JSON and give the next dimension as dimension JSON. Options with no path, no
 * selection and no target are left out, as a saved widget always carries empty ones.
 *
 * @param drilldownOptions - The drilldown options of the widget props.
 * @returns The JSON, `undefined` when there is nothing to carry, or the errors found.
 */
export const translateDrilldownOptionsToJSON = (
  drilldownOptions: AnyDrilldownOptions | undefined,
): NlqTranslationResult<DrilldownOptionsJSON | undefined> => {
  const { drilldownPaths = [], drilldownSelections = [] } = drilldownOptions ?? {};
  const drilldownTarget = (drilldownOptions as PivotTableDrilldownOptions | undefined)
    ?.drilldownTarget;
  if (!drilldownPaths.length && !drilldownSelections.length && !drilldownTarget) {
    return { success: true, data: undefined };
  }

  const errors: NlqTranslationError[] = [];

  const pathsJSON = drilldownPaths.map((path, index): DrilldownPathJSON | undefined => {
    const at = `drilldownOptions.drilldownPaths[${index}]`;
    if (typeof path === 'string') return { hierarchyId: path };
    if (isHierarchy(path)) {
      const levels = path.levels.map((level, levelIndex) =>
        dimensionToJSON(level, `${at}.levels[${levelIndex}]`, errors),
      );
      return { title: path.title, levels: levels as DimensionItemJSON[] };
    }
    return dimensionToJSON(path, at, errors);
  });

  const selectionsJSON = drilldownSelections.map(
    (selection, index): DrilldownSelectionJSON | undefined => {
      const at = `drilldownOptions.drilldownSelections[${index}]`;
      const nextDimension = dimensionToJSON(selection.nextDimension, `${at}.nextDimension`, errors);
      if (nextDimension === undefined) return undefined;
      return {
        points: JSON.parse(JSON.stringify(selection.points)) as Record<string, unknown>[],
        nextDimension,
      };
    },
  );

  let targetJSON: DrilldownOptionsJSON['drilldownTarget'];
  if (drilldownTarget !== undefined) {
    targetJSON = isDataOptionLocation(drilldownTarget)
      ? { ...drilldownTarget }
      : dimensionToJSON(drilldownTarget, TARGET_PATH, errors);
  }

  if (errors.length > 0) return { success: false, errors };

  return {
    success: true,
    data: {
      ...(pathsJSON.length > 0 && { drilldownPaths: pathsJSON as DrilldownPathJSON[] }),
      ...(selectionsJSON.length > 0 && {
        drilldownSelections: selectionsJSON as DrilldownSelectionJSON[],
      }),
      ...(targetJSON !== undefined && { drilldownTarget: targetJSON }),
    },
  };
};

/**
 * Translates one dimension from JSON, collecting its errors under `path`.
 *
 * @param json - The dimension JSON.
 * @param path - Where it sits in the drilldown options.
 * @param context - The data source and its schema index.
 * @param errors - The errors found so far, added to.
 * @returns The dimension, or `undefined` when it has errors.
 */
const dimensionFromJSON = (
  json: DimensionItemJSON,
  path: string,
  context: InternalDataSchemaContext,
  errors: NlqTranslationError[],
): Attribute | undefined => {
  const result = translateDimensionsFromJSON({ data: [json], context });
  if (!result.success) {
    errors.push(...result.errors.map(prefixPath(path)));
    return undefined;
  }
  return result.data[0].attribute;
};

/**
 * Translates drilldown options JSON to the drilldown options of chart or pivot widget props.
 *
 * @param json - The drilldown options JSON.
 * @param context - The data source and its schema index.
 * @returns The drilldown options, or the errors found.
 */
export const translateDrilldownOptionsFromJSON = (
  json: DrilldownOptionsJSON,
  context: InternalDataSchemaContext,
): NlqTranslationResult<AnyDrilldownOptions> => {
  if (!isRecordStringUnknown(json)) {
    return {
      success: false,
      errors: [{ path: 'drilldownOptions', input: json, message: 'Expected an object.' }],
    };
  }

  const errors: NlqTranslationError[] = [];

  for (const key of ['drilldownPaths', 'drilldownSelections'] as const) {
    if (json[key] !== undefined && !Array.isArray(json[key])) {
      errors.push({
        path: `drilldownOptions.${key}`,
        input: json[key],
        message: `${key} must be a list.`,
      });
    }
  }
  if (errors.length > 0) return { success: false, errors };

  const paths = (json.drilldownPaths ?? []).map(
    (path: unknown, index): Attribute | Hierarchy | HierarchyId | undefined => {
      const at = `drilldownOptions.drilldownPaths[${index}]`;
      if (typeof path !== 'string' && !isRecordStringUnknown(path)) {
        errors.push({
          path: at,
          input: path,
          message: 'A drilldown path must be a dimension, { hierarchyId }, or { title, levels }.',
        });
        return undefined;
      }
      if (isRecordStringUnknown(path) && 'hierarchyId' in path) {
        if (typeof path.hierarchyId === 'string') return path.hierarchyId;
        errors.push({ path: `${at}.hierarchyId`, input: path, message: 'Expected a string.' });
        return undefined;
      }
      if (isRecordStringUnknown(path) && 'levels' in path) {
        if (!Array.isArray(path.levels) || typeof path.title !== 'string') {
          errors.push({
            path: at,
            input: path,
            message: "A hierarchy needs a 'title' and a list of 'levels'.",
          });
          return undefined;
        }
        const levels = (path.levels as DimensionItemJSON[]).map((level, levelIndex) =>
          dimensionFromJSON(level, `${at}.levels[${levelIndex}]`, context, errors),
        );
        return { title: path.title, levels: levels as Attribute[] };
      }
      return dimensionFromJSON(path as DimensionItemJSON, at, context, errors);
    },
  );

  const selections = (json.drilldownSelections ?? []).map(
    (selection, index): DrilldownSelection | undefined => {
      const at = `drilldownOptions.drilldownSelections[${index}]`;
      if (!isRecordStringUnknown(selection) || !Array.isArray(selection.points)) {
        errors.push({
          path: at,
          input: selection,
          message: "Expected an object with 'points' and 'nextDimension'.",
        });
        return undefined;
      }
      // A drilled chart reads each point's `categoryValue`; anything else breaks or empties it.
      const pointErrors = (selection.points as unknown[]).flatMap((point, pointIndex) =>
        isRecordStringUnknown(point) &&
        (typeof point.categoryValue === 'string' || typeof point.categoryValue === 'number') &&
        (point.categoryDisplayValue === undefined || typeof point.categoryDisplayValue === 'string')
          ? []
          : [
              {
                path: `${at}.points[${pointIndex}]`,
                input: point,
                message:
                  "A drilldown point must be an object with a string or number 'categoryValue' (and an optional string 'categoryDisplayValue').",
              },
            ],
      );
      if (pointErrors.length > 0) {
        errors.push(...pointErrors);
        return undefined;
      }
      const nextDimension = dimensionFromJSON(
        selection.nextDimension,
        `${at}.nextDimension`,
        context,
        errors,
      );
      if (!nextDimension) return undefined;
      return {
        points: selection.points as unknown as DrilldownSelection['points'],
        nextDimension,
      };
    },
  );

  let target: Attribute | DataOptionLocation | undefined;
  if (json.drilldownTarget !== undefined) {
    const targetJSON: unknown = json.drilldownTarget;
    if (isDataOptionLocation(targetJSON)) {
      target = { ...targetJSON };
    } else if (isRecordStringUnknown(targetJSON) && 'dataOptionName' in targetJSON) {
      errors.push({
        path: TARGET_PATH,
        input: targetJSON,
        message: `A data option location needs a dataOptionName of ${DATA_OPTION_NAMES.join(
          ', ',
        )} and, if given, a whole dataOptionIndex of 0 or more.`,
      });
    } else if (typeof targetJSON === 'string' || isRecordStringUnknown(targetJSON)) {
      target = dimensionFromJSON(targetJSON as DimensionItemJSON, TARGET_PATH, context, errors);
    } else {
      errors.push({
        path: TARGET_PATH,
        input: targetJSON,
        message: 'A drilldown target must be a dimension or a data option location.',
      });
    }
  }

  if (errors.length > 0) return { success: false, errors };

  const drilldownOptions = {
    ...(json.drilldownPaths !== undefined && {
      drilldownPaths: paths as (Attribute | Hierarchy | HierarchyId)[],
    }),
    ...(json.drilldownSelections !== undefined && {
      drilldownSelections: selections as DrilldownSelection[],
    }),
    ...(target !== undefined && { drilldownTarget: target }),
  };
  return { success: true, data: drilldownOptions as AnyDrilldownOptions };
};
