import type {
  Attribute,
  CalculatedColumn,
  CalculatedMeasureColumn,
  Column,
  DimensionalLevelAttribute,
  JaqlElement,
  LevelAttribute,
  Measure,
  MeasureColumn,
} from '@sisense/sdk-data';
import {
  DateLevels,
  getDefaultDateMeasureFormat,
  isDateMeasure,
  isDatetime,
  isSortDirection,
  MetadataTypes,
} from '@sisense/sdk-data';
import isUndefined from 'lodash-es/isUndefined';

import type {
  AnyColumn,
  CategoryStyle,
  DerivedResultColumn,
  StyledColumn,
  StyledMeasureColumn,
  ValueStyle,
} from './types.js';

// re-exported so existing sdk-ui imports keep working; the function moved to sdk-data
export { getDefaultDateMeasureFormat };

type AnyObject = object;

/**
 * Combines the properties of two objects, where:
 *  - properties from "sourceToInherit" will be inherited by the result object.
 *  - properties from "sourceToAbsorb" will be copied into the result object.
 * Properties from "sourceToAbsorb" will safely override properties with the same name from "sourceToInherit" without modifying the original object.
 *
 * @param sourceToInherit - The object whose properties will be inherited.
 * @param sourceToAbsorb - The object whose properties will be copied as own properties.
 * @returns - A new object that combines the properties of the two input objects.
 */
export const safeMerge = <T extends AnyObject, S extends AnyObject>(
  sourceToInherit: T,
  sourceToAbsorb: S,
): T & S => {
  return Object.assign(Object.create(sourceToInherit), sourceToAbsorb) as T & S;
};

/**
 * Combines two objects into a single one with saving prototype inheritance of "sourceWithInheritance" argument.
 *
 * @param sourceWithInheritance - The object that has own and inherited properties.
 * @param sourceToAbsorb - The object whose properties will be copied as own properties.
 * @returns - A new object that combines the properties of the two input objects.
 */
export const safeCombine = <T extends AnyObject>(
  sourceWithInheritance: T,
  sourceToAbsorb: AnyObject,
): T => {
  return Object.assign(
    Object.create(Object.getPrototypeOf(sourceWithInheritance)),
    sourceWithInheritance,
    sourceToAbsorb,
  ) as T;
};

/**
 * Separates a column from its style: a styled column `{ column, ...style }` gives its inner column
 * and the rest; a plain column gives itself and an empty style.
 *
 * @typeParam C - The column type.
 * @param targetColumn - A plain or styled column.
 * @returns The inner column and its style.
 */
export const splitColumn = <C extends AnyColumn>(targetColumn: C) => {
  if (isStyledColumn(targetColumn)) {
    const { column, ...style } = targetColumn;
    return {
      column: column,
      style: style as CategoryStyle | ValueStyle,
    };
  }

  const noStyle: CategoryStyle | ValueStyle = {};
  return {
    column: targetColumn,
    style: noStyle,
  };
};

/**
 * Checks if the given argument is a measure column: it has an aggregation, a context or a formula,
 * or it has no `type` (attribute columns always have one). Calculated attributes are not measures.
 *
 * @param arg - A plain or styled column.
 * @returns `true` for a measure column.
 */
export function isMeasureColumn(
  arg: AnyColumn,
): arg is MeasureColumn | CalculatedMeasureColumn | StyledMeasureColumn {
  const column = 'column' in arg ? arg.column : arg;

  // Calculated dimensions (calculated attributes) carry a formula + context like calculated
  // measures, but must be treated as categories/dimensions — not measures.
  if (MetadataTypes.isCalculatedAttribute(column)) {
    return false;
  }

  const hasAggregation = 'aggregation' in column && !!column.aggregation;
  const hasContext = 'context' in column && !!(column as CalculatedMeasureColumn).context;
  const hasFormula = 'formula' in column && !!(column as JaqlElement).formula;

  if (hasAggregation || hasContext || hasFormula) {
    return true;
  }
  /**
   * Note: implicitly verifies that the column is a "measure" by checking that it is not
   * an "attribute" related column with a mandatory "type" property.
   */
  return !('type' in column);
}

/**
 * Checks whether a table column is a {@link DerivedResultColumn} — i.e. addressed directly by a
 * query-result column name rather than by a dimensional Attribute/Measure.
 *
 * @param column - The table column to check.
 * @returns `true` if the column is a {@link DerivedResultColumn}.
 */
export function isDerivedResultColumn(
  column: StyledColumn | StyledMeasureColumn | DerivedResultColumn,
): column is DerivedResultColumn {
  return !('column' in column);
}

/**
 * Returns the title of a column (data option).
 *
 * @param styledColumn - The column to get the title of.
 * @returns Its `name` when set, else the inner column's `title`, else its name; for a derived
 *   result column, its `title` or `name`; `''` for no column.
 */
export const getDataOptionTitle = (
  styledColumn: StyledColumn | StyledMeasureColumn | DerivedResultColumn,
) => {
  if (!styledColumn) {
    return '';
  }

  if (isDerivedResultColumn(styledColumn)) {
    return styledColumn.title ?? styledColumn.name;
  }

  const { column, name } = styledColumn;
  // Use optional `name` property of styled column
  if (name) {
    return name;
  }

  // Use `title` property of measure column if it exists
  if ('title' in column && column.title) {
    return column.title;
  }

  // Default column name — model elements expose resolved title
  return column.name;
};

/**
 * Checks whether a styled date column says how its dates are named: by a date format, or by a
 * granularity of its own or of its attribute.
 *
 * @param styledColumn - A styled date column.
 * @returns True when the column has a date format or a granularity.
 */
export const hasDateFormatOrGranularity = (styledColumn: StyledColumn | undefined): boolean =>
  !!styledColumn &&
  (!!styledColumn.dateFormat ||
    !!styledColumn.granularity ||
    !!(styledColumn.column as DimensionalLevelAttribute).granularity);

/**
 * Gives the date granularity of a styled column.
 *
 * @param styledColumn - A styled date column.
 * @returns The column's `granularity` style, else the attribute's own granularity, else years.
 */
export const getDataOptionGranularity = (styledColumn: StyledColumn) => {
  const { column, granularity } = styledColumn;
  return granularity || (column as DimensionalLevelAttribute).granularity || DateLevels.Years;
};

/**
 * Gives the attribute of a plain or styled dimension column.
 *
 * @param c - A plain or styled dimension column.
 * @returns The inner column, as an attribute.
 * @internal
 */
export const translateColumnToAttribute = (c: Column | CalculatedColumn | StyledColumn) => {
  const { column: attribute } = splitColumn(c);
  return attribute as Attribute;
};

/**
 * Gives the measure of a plain or styled measure column.
 *
 * @param c - A plain or styled measure column.
 * @returns The inner column, as a measure.
 */
export const translateColumnToMeasure = (
  c: MeasureColumn | CalculatedMeasureColumn | StyledMeasureColumn,
) => {
  const { column: measure } = splitColumn(c);
  return measure as Measure;
};

/**
 * Checks if a column is a styled column (`{ column, ...style }`) with its inner column set.
 *
 * @param targetColumn - The column to check.
 * @returns `true` for a styled column.
 */
export function isStyledColumn(
  targetColumn: AnyColumn,
): targetColumn is StyledColumn | StyledMeasureColumn {
  return 'column' in targetColumn && targetColumn.column !== undefined;
}

/**
 * Checks if a category is a bare category style rather than a column.
 *
 * @param category - The category to check.
 * @returns `true` when the object has no `column` key.
 */
export function isCategoryStyle(category: Column | CategoryStyle): category is CategoryStyle {
  return !('column' in category);
}

const columnsWarnedForPlainSortType = new Set<string>();

/**
 * Warns, once per column name, that a `sortType` set directly on a plain column is ignored:
 * style properties apply only in the wrapped `{ column, ... }` form.
 *
 * @param column - The plain (unwrapped) column.
 */
const warnIfPlainColumnHasSortType = (column: Column | CalculatedColumn) => {
  const sortType = 'sortType' in column ? column.sortType : undefined;
  if (!isSortDirection(sortType) || columnsWarnedForPlainSortType.has(column.name)) {
    return;
  }
  columnsWarnedForPlainSortType.add(column.name);
  console.warn(
    `Column "${column.name}" has "sortType" set directly on it, so it is ignored. ` +
      `Style properties apply only to a wrapped column: { column: <column>, sortType: ${JSON.stringify(
        sortType,
      )} }.`,
  );
};

/**
 * Brings a dimension column to the styled form used internally: `{ column, ...style }`, with the
 * default style under the column's own style. A date column without a `dateFormat` gets its level's
 * format. Warns once when a plain column carries a `sortType`, which is ignored.
 *
 * @param targetColumn - A plain or styled dimension column.
 * @param defaultStyle - Style to apply where the column sets none.
 * @returns The styled column.
 */
export function normalizeColumn(
  targetColumn: Column | CalculatedColumn | StyledColumn,
  defaultStyle?: CategoryStyle,
): StyledColumn {
  if (!isStyledColumn(targetColumn)) {
    warnIfPlainColumnHasSortType(targetColumn);
  }
  const { column, style } = splitColumn(targetColumn) as {
    column: Column | CalculatedColumn;
    style: CategoryStyle;
  };

  const nColumn = {
    ...defaultStyle,
    ...style,
    column,
  };

  if (isDatetime(column.type) && isUndefined(nColumn.dateFormat)) {
    // Takes level attribute format as default date format
    nColumn.dateFormat = (column as LevelAttribute)?.getFormat?.();
  }

  return nColumn;
}

/**
 * Brings a measure column to the styled form used internally: the default style under the
 * column's own style, a title (its name when missing), a `sum` aggregation when none is set, and
 * `enabled: true`. A date measure without a `dateFormat` gets the default date format.
 *
 * @param targetColumn - A plain or styled measure column.
 * @param defaultStyle - Style to apply where the column sets none.
 * @returns The styled measure column.
 */
export function normalizeMeasureColumn(
  targetColumn: MeasureColumn | CalculatedMeasureColumn | StyledMeasureColumn,
  defaultStyle?: ValueStyle,
): StyledMeasureColumn {
  const { column, style } = splitColumn(targetColumn) as {
    column: MeasureColumn | CalculatedMeasureColumn;
    style: ValueStyle;
  };

  const nMeasureColumn: StyledMeasureColumn = {
    ...defaultStyle,
    ...style,
    column: safeMerge(column, {
      title: column.title ?? column.name,
      aggregation: (column as MeasureColumn).aggregation ?? 'sum',
    }),
    enabled: true,
  };

  if (isUndefined(nMeasureColumn.dateFormat) && isDateMeasure(column)) {
    nMeasureColumn.dateFormat = getDefaultDateMeasureFormat(column);
  }

  return nMeasureColumn;
}

/**
 * Normalizes a column with {@link normalizeMeasureColumn} or {@link normalizeColumn}, depending on
 * whether it is a measure column.
 *
 * @param targetColumn - A plain or styled column of either kind.
 * @param defaultStyle - Style to apply where the column sets none.
 * @returns The styled column.
 */
export function normalizeAnyColumn(
  targetColumn: AnyColumn,
  defaultStyle?: CategoryStyle | ValueStyle,
) {
  return isMeasureColumn(targetColumn)
    ? normalizeMeasureColumn(targetColumn, defaultStyle as ValueStyle)
    : normalizeColumn(targetColumn, defaultStyle);
}
