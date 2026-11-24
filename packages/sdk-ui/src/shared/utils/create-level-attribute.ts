import type { TFunction } from '@sisense/sdk-common';
import type { DimensionalCalculatedLevelAttribute, LevelAttribute } from '@sisense/sdk-data';
import {
  asCalculatedLevelAttribute,
  DimensionalLevelAttribute,
  getColumnNameFromAttribute,
  isDimensionalCalculatedLevelAttribute,
} from '@sisense/sdk-data';

import { generateAttributeName } from '@/shared/utils/generate-attribute-name';

/**
 * Creates a level attribute from a base level attribute and a granularity.
 *
 * @param baseLevelAttribute - The base level attribute.
 * @param granularity - The granularity.
 * @param t - The translation function.
 * @returns The level attribute.
 */
export function createLevelAttribute(
  baseLevelAttribute: DimensionalLevelAttribute,
  granularity: string,
  t?: TFunction,
): DimensionalLevelAttribute;
/**
 * Creates a level attribute from any level attribute and a granularity. A calculated dimension at
 * a date level stays a calculated dimension, with its name and formula, at the new level. Any other
 * level attribute is rebuilt as a date column first, so it is named after its column at the new
 * level.
 *
 * @param baseLevelAttribute - The base level attribute.
 * @param granularity - The granularity.
 * @param t - The translation function.
 * @returns The level attribute.
 */
export function createLevelAttribute(
  baseLevelAttribute: LevelAttribute,
  granularity: string,
  t?: TFunction,
): DimensionalLevelAttribute | DimensionalCalculatedLevelAttribute;
/**
 * Implementation of the overloads above.
 *
 * @param baseLevelAttribute - The base level attribute.
 * @param granularity - The granularity.
 * @param t - The translation function.
 * @returns The level attribute.
 */
export function createLevelAttribute(
  baseLevelAttribute: LevelAttribute,
  granularity: string,
  t?: TFunction,
): DimensionalLevelAttribute | DimensionalCalculatedLevelAttribute {
  const format = DimensionalLevelAttribute.getDefaultFormatForGranularity(granularity);

  // A calculated dimension has a formula, not a column, so it cannot be rebuilt from a column
  if (isDimensionalCalculatedLevelAttribute(baseLevelAttribute)) {
    return asCalculatedLevelAttribute(baseLevelAttribute, granularity, format);
  }

  // A level attribute built some other way is rebuilt as a column first, so it is renamed like one
  const column =
    baseLevelAttribute instanceof DimensionalLevelAttribute
      ? baseLevelAttribute
      : new DimensionalLevelAttribute(
          baseLevelAttribute.name,
          baseLevelAttribute.expression,
          baseLevelAttribute.granularity,
        );

  // todo: change after adding 'title' support for Filter
  const columnName = getColumnNameFromAttribute(column);
  const name = t ? generateAttributeName(t, columnName, granularity) : columnName;

  return new DimensionalLevelAttribute(
    name,
    column.expression,
    granularity,
    format,
    undefined,
    undefined,
    column.dataSource,
  );
}
