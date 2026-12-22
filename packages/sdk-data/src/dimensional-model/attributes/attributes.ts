import omit from 'lodash-es/omit.js';

import {
  asCalculatedDimensionContextEntry,
  createDimensionalElementFromJaql,
  parseExpression,
} from '../../utils.js';
import {
  DimensionalElement,
  normalizeName,
  resolveElementNames,
  wrapIfNeedsNormalization,
} from '../base.js';
import { stringifyHelper } from '../compose-code-utils.js';
import { DATA_MODEL_MODULE_NAME } from '../consts.js';
import type { createDateDimension, createDimension } from '../dimensions/dimensions.js';
import { create } from '../factory.js';
import type { Attribute, AttributeContext, DateLevelJaql, LevelAttribute } from '../interfaces.js';
import { simpleColumnType } from '../simple-column-types.js';
import type { AnyObject, DateLevel, Jaql, JaqlDataSource, JSONObject } from '../types.js';
import {
  CALCULATED_DIMENSION_JAQL_TYPE,
  DateLevels,
  isCalculatedAttributeDateLevel,
  MetadataTypes,
  Sort,
} from '../types.js';
import {
  getLevelIdSuffix,
  getLevelMaskKey,
  readCalculatedDimensionGranularity,
  readStoredLevelFormat,
  translateGranularityToJaql,
  translateJaqlToGranularity,
} from './date-level-jaql.js';

/**
 * The `{ jaql }` element an attribute's `jaql()` returns.
 */
type AttributeJaqlElement<TJaql> = {
  jaql: TJaql;
  panel?: string;
  format?: { mask: Record<string, string> };
};

/**
 * The JAQL of a plain attribute, as its `jaql(true)` returns it.
 */
type AttributeJaql = {
  title: string;
  dim: string;
  datatype: string;
  sort?: string;
};

/**
 * The JAQL of a calculated attribute, as its `jaql(true)` returns it.
 */
type CalculatedAttributeJaql = {
  type: string;
  title: string;
  formula: string;
  context: Record<string, unknown>;
  datatype?: string;
  sort?: string;
};

/**
 * The fields the attribute factories read from their JSON input. The constructors take the
 * expression and the granularity as they are given, so those fields are typed as present.
 */
type AttributeJson = {
  name?: string;
  title?: string;
  attribute: string;
  expression: string;
  dim: string;
  formula: string;
  granularity: string;
  type?: string;
  desc?: string;
  description?: string;
  sort?: Sort;
  format?: string;
  dataSource?: JaqlDataSource;
  panel?: string;
  indexed?: boolean;
  merged?: boolean;
  datatype?: string;
  context?: Record<string, unknown>;
  composeCode?: string;
  __serializable?: string;
};

/**
 * Maps a data-source column type name to the JAQL `datatype` of an attribute.
 *
 * @param datatype - Column type name as reported by the data source.
 * @returns `numeric`, `datetime`, `text` or `boolean`; unrecognized types fall back to `text`.
 * @internal
 */
export const jaqlSimpleColumnType = (datatype: string) =>
  simpleColumnType(datatype).replace('number', 'numeric');

/**
 * @internal
 */
export class DimensionalAttribute extends DimensionalElement implements Attribute {
  /**
   * @internal
   */
  readonly __serializable: string = 'DimensionalAttribute';

  readonly expression: string;

  readonly panel: string;

  protected _sort: Sort = Sort.None;

  /**
   * @internal
   */
  readonly merged?: boolean;

  /**
   * @internal
   */
  readonly indexed?: boolean;

  constructor(
    name: string,
    expression: string,
    type?: string,
    desc?: string,
    sort?: Sort,
    dataSource?: JaqlDataSource,
    composeCode?: string,
    panel?: string,
    indexed?: boolean,
    merged?: boolean,
    title?: string,
  ) {
    super(name, type || MetadataTypes.Attribute, desc, dataSource, composeCode, title);
    this.expression = expression;

    // if composeCode is not explicitly set by the caller, extract it from expression
    // Use [[delimiters]] to preserve original names that need normalization
    if (!composeCode && expression) {
      const { table, column } = parseExpression(expression);
      this.composeCode = `${DATA_MODEL_MODULE_NAME}.${wrapIfNeedsNormalization(
        table,
      )}.${wrapIfNeedsNormalization(column)}`;
    }

    // panel is not needed in most cases, this is to support break by columns functionality
    if (panel === 'columns') {
      this.panel = panel;
    }
    this._sort = sort || Sort.None;
    this.merged = merged;
    this.indexed = indexed;
  }

  /**
   * Gets the element's ID.
   *
   * @returns The attribute's expression, e.g. `[Commerce.Revenue]`.
   */
  get id(): string {
    return this.expression;
  }

  /**
   * Gets the sort definition of this instance.
   *
   * @returns The Sort definition of this instance.
   */
  getSort(): Sort {
    return this._sort;
  }

  /**
   * Gets a sorted {@link Attribute} with the given definition.
   *
   * @param sort - Sort definition.
   * @returns An instance representing the sorted {@link Attribute} of this instance.
   */
  sort(sort: Sort): Attribute {
    return new DimensionalAttribute(
      this.name,
      this.expression,
      this.type,
      this.description,
      sort,
      this.dataSource,
      this.composeCode,
      this.panel,
      this.indexed,
      this.merged,
      this.title,
    );
  }

  /**
   * Gets the JAQL representation of this instance.
   *
   * @param nested - Defines whether the JAQL is nested within parent JAQL statement or a root JAQL element.
   * @returns With `nested` set to `true`, the inner JAQL object (`dim`, `datatype`, `title`, `sort`);
   *   otherwise the `{ jaql }` element, plus `panel` when set.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- published API type; typing it is a breaking change
  jaql(nested?: boolean): any {
    const result: AttributeJaqlElement<AttributeJaql> = {
      jaql: {
        title: this.title,
        dim: this.expression,
        datatype: jaqlSimpleColumnType(this.type),
      },
    };
    if (this.panel) {
      result.panel = this.panel;
    }

    if (this._sort != Sort.None) {
      result.jaql.sort = this._sort == Sort.Ascending ? 'asc' : 'desc';
    }

    return nested === true ? result.jaql : result;
  }

  /**
   * Gets a serializable representation of the element.
   *
   * @returns The base element JSON plus `expression`, and `sort`, `panel`, `indexed` and `merged`
   *   when set.
   */
  serialize(): JSONObject {
    const result = super.serialize();

    result.expression = this.expression;

    if (this.getSort() !== Sort.None) {
      result.sort = this.getSort();
    }

    if (this.panel) {
      result.panel = this.panel;
    }

    if (this.indexed !== undefined) {
      result.indexed = this.indexed;
    }

    if (this.merged !== undefined) {
      result.merged = this.merged;
    }

    return result;
  }
}

/**
 * Checks whether the given value is a {@link DimensionalAttribute}.
 *
 * @param v - The value to check.
 * @returns `true` when the value's `__serializable` marker is `'DimensionalAttribute'`; `false`
 *   for subclasses such as {@link DimensionalLevelAttribute}, whose marker differs.
 * @internal
 */
export const isDimensionalAttribute = (v: AnyObject): v is DimensionalAttribute => {
  return Boolean(v && v.__serializable === 'DimensionalAttribute');
};

/**
 * @internal
 */
export class DimensionalLevelAttribute extends DimensionalAttribute implements LevelAttribute {
  /**
   * @internal
   */
  readonly __serializable: string = 'DimensionalLevelAttribute';

  private _format: string | undefined;

  readonly granularity: string;

  readonly panel: string;

  constructor(
    name: string,
    expression: string,
    granularity: string,
    format?: string,
    desc?: string,
    sort?: Sort,
    dataSource?: JaqlDataSource,
    composeCode?: string,
    panel?: string,
    indexed?: boolean,
    merged?: boolean,
    title?: string,
  ) {
    super(
      name,
      expression,
      MetadataTypes.DateLevel,
      desc,
      sort,
      dataSource,
      composeCode,
      panel,
      indexed,
      merged,
      title,
    );

    this._format = format;
    this.granularity = granularity;

    // if composeCode is not explicitly set by the caller, extract it from expression and granularity
    // Use [[delimiters]] to preserve original names that need normalization
    if (!composeCode && expression) {
      const { table, column } = parseExpression(expression);
      const granularityPart = granularity ? `.${granularity}` : '';
      this.composeCode = `${DATA_MODEL_MODULE_NAME}.${wrapIfNeedsNormalization(
        table,
      )}.${wrapIfNeedsNormalization(column)}${granularityPart}`;
    }

    // panel is not needed in most cases, this is to support break by columns functionality
    if (panel === 'columns') {
      this.panel = panel;
    }
  }

  /**
   * Gets the element's ID.
   *
   * @returns The expression followed by the level suffix, e.g. `[Commerce.Date]_years`.
   */
  get id(): string {
    return `${this.expression}${getLevelIdSuffix(this.translateGranularityToJaql())}`;
  }

  /**
   * Gets the sort definition of this instance.
   *
   * @returns The Sort definition of this instance.
   */
  getSort(): Sort {
    return this._sort;
  }

  /**
   * Gets a sorted {@link LevelAttribute} with the given definition.
   *
   * @param sort - Sort definition.
   * @returns An instance representing the sorted {@link LevelAttribute} of this instance.
   */
  sort(sort: Sort): LevelAttribute {
    return new DimensionalLevelAttribute(
      this.name,
      this.expression,
      this.granularity,
      this._format,
      this.description,
      sort,
      this.dataSource,
      this.composeCode,
      this.panel,
      this.indexed,
      this.merged,
      this.title,
    );
  }

  /**
   * The string formatting of this instance.
   *
   * @returns String formatting, or `undefined` if no format is set.
   */
  getFormat(): string | undefined {
    return this._format;
  }

  /**
   * Gets a formatted {@link LevelAttribute} with the given definition.
   *
   * @param format - Format string.
   * @returns An instance representing the formatted {@link LevelAttribute} of this instance.
   */
  format(format: string): LevelAttribute {
    return new DimensionalLevelAttribute(
      this.name,
      this.expression,
      this.granularity,
      format,
      this.description,
      this._sort,
      this.dataSource,
      this.composeCode,
      undefined,
      this.indexed,
      this.merged,
      this.title,
    );
  }

  /**
   * Gets a {@link LevelAttribute} with the given granularity.
   *
   * @param granularity - Date granularity.
   * @returns New instance representing {@link LevelAttribute} with provided granularity.
   */
  setGranularity(granularity: DateLevel): LevelAttribute {
    return new DimensionalLevelAttribute(
      this.name,
      this.expression,
      granularity,
      this._format,
      this.description,
      this._sort,
      this.dataSource,
      this.composeCode,
      undefined,
      this.indexed,
      this.merged,
      this.title,
    );
  }

  /**
   * Gets a serializable representation of the element.
   *
   * @returns The attribute JSON plus `granularity`, and `format` when set.
   */
  serialize(): JSONObject {
    const result = super.serialize();
    result.granularity = this.granularity;

    if (this.getFormat() !== undefined) {
      result.format = this.getFormat();
    }

    return result;
  }

  /**
   * Gets the JAQL representation of this instance.
   *
   * @param nested - Defines whether the JAQL is nested within parent JAQL statement or a root JAQL element.
   * @returns With `nested` set to `true`, the inner JAQL object (`dim`, `datatype`, level fields,
   *   `sort`); otherwise the `{ jaql }` element, plus `panel` and the level's `format.mask` when set.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- published API type; typing it is a breaking change
  jaql(nested?: boolean): any {
    const r: AttributeJaqlElement<AttributeJaql & DateLevelJaql> = {
      jaql: {
        title: this.title,
        dim: this.expression,
        datatype: jaqlSimpleColumnType(this.type),
        ...this.translateGranularityToJaql(),
      },
    };

    if (this.panel) {
      r.panel = this.panel;
    }

    if (this._format !== undefined) {
      r.format = { mask: {} };
      r.format.mask[getLevelMaskKey(r.jaql) as string] = this._format;
    }

    if (this._sort != Sort.None) {
      r.jaql.sort = this._sort == Sort.Ascending ? 'asc' : 'desc';
    }

    return nested === true ? r.jaql : r;
  }

  /**
   * Obtain the JAQL representation of the level that depends on the granularity.
   *
   * @returns The JAQL level fields (`level`, or `dateTimeLevel`/`dateTimePart` with `bucket`) for
   *   this attribute's granularity.
   */
  translateGranularityToJaql(): DateLevelJaql {
    return translateGranularityToJaql(this.granularity);
  }

  static translateJaqlToGranularity(json: unknown) {
    return translateJaqlToGranularity(json as DateLevelJaql);
  }

  static getDefaultFormatForGranularity(granularity: string): string {
    switch (granularity) {
      case DateLevels.Years:
        return 'yyyy';
      case DateLevels.Quarters:
        return 'Q yyyy';
      case DateLevels.Months:
        return 'yyyy-MM';
      case DateLevels.Weeks:
        return 'ww yyyy';
      case DateLevels.Days:
        return 'yyyy-MM-dd';
      case DateLevels.Hours:
        // eslint-disable-next-line sonarjs/no-duplicate-string
        return 'yyyy-MM-dd HH:mm';
      case DateLevels.MinutesRoundTo30:
        return 'yyyy-MM-dd HH:mm';
      case DateLevels.MinutesRoundTo15:
        return 'yyyy-MM-dd HH:mm';
      case DateLevels.Minutes:
        return 'yyyy-MM-dd HH:mm';
      case DateLevels.Seconds:
        return 'yyyy-MM-dd HH:mm:ss';
      case DateLevels.AggHours:
        return 'HH:mm';
      case DateLevels.AggMinutesRoundTo30:
        return 'HH:mm';
      case DateLevels.AggMinutesRoundTo15:
        return 'HH:mm';
      case DateLevels.AggMinutesRoundTo1:
        return 'HH:mm';
      default:
        return '';
    }
  }
}

/**
 * Checks whether the given value is a {@link DimensionalLevelAttribute}.
 *
 * @param v - The value to check.
 * @returns `true` when the value's `__serializable` marker is `'DimensionalLevelAttribute'`.
 * @internal
 */
export const isDimensionalLevelAttribute = (v: AnyObject): v is DimensionalLevelAttribute => {
  return Boolean(v && v.__serializable === 'DimensionalLevelAttribute');
};

/**
 * Decoration appended to the dimension expression of a datetime field
 * (`[Table.Column (Calendar)]`). It is added for display and is not part of any data model key, so a
 * calendar dimension needs an explicit table/column reference to stay resolvable.
 */
const CALENDAR_DIM_SUFFIX = '(Calendar)';

/** The JAQL fields that read a date at a granularity rather than as its raw value. */
const DATE_GRANULARITY_KEYS: readonly string[] = ['level', 'dateTimeLevel', 'bucket'];

/**
 * A calculated dimension's context entry as its formula reads it: a date as the raw column value.
 *
 * A date entry otherwise carries a granularity (e.g. `level: 'years'`, a date dimension's implicit
 * default when no granularity is chosen), which truncates the date before the formula runs and
 * silently changes the result, diverging from the Sisense UI, which references the raw column. So,
 * matching the UI, the granularity is dropped.
 *
 * A calendar date dimension (`[Table.Column (Calendar)]`) only resolves when the JAQL gives it
 * either a level or an explicit `table`/`column`, so the raw `table`/`column` reference is added in
 * the level's place, the way the UI does. A calendar dimension that arrives with no granularity at
 * all, as a raw date operand is rebuilt when a Fusion widget or filter is translated, gets it too,
 * so the dimension is described the same way whichever path built it.
 *
 * @param entry - A context entry's JAQL, as its element's `jaql(true)` returns it, or a raw context
 *   value.
 * @returns A copy of a date entry without its granularity and with the `table` and `column` its
 *   `dim` names; any other entry as it is, non-date entries carrying no granularity keys.
 * @internal
 */
export function asRawColumnJaql<T>(entry: T): T | Record<string, unknown> {
  if (typeof entry !== 'object' || entry === null) return entry;
  const dim = 'dim' in entry ? entry.dim : undefined;
  const hasDateGranularity = DATE_GRANULARITY_KEYS.some((key) => key in entry);
  const isCalendarDim = typeof dim === 'string' && dim.includes(CALENDAR_DIM_SUFFIX);
  if (!hasDateGranularity && !isCalendarDim) return entry;
  return {
    ...omit(entry, DATE_GRANULARITY_KEYS),
    ...(typeof dim === 'string' ? parseExpression(dim) : {}),
  };
}

/**
 * Represents a Calculated Attribute (a calculated dimension) in a Dimensional Model.
 *
 * A calculated attribute is a formula-based {@link Attribute}. Like a calculated measure it
 * carries a `formula` and a `context`, but it is consumed as a dimension and produces
 * categorical/grouping values. Its JAQL is emitted with `type: "calculated_dimension"`.
 *
 * Its element `type` is {@link MetadataTypes.CalculatedAttribute} (mirroring how a plain attribute
 * uses {@link MetadataTypes.Attribute}); the value type of its formula is carried in `dataType`.
 * A datetime calculated dimension stored at a date level is created as a
 * {@link DimensionalCalculatedLevelAttribute} instead.
 *
 * @internal
 */
export class DimensionalCalculatedAttribute extends DimensionalElement implements Attribute {
  /**
   * @internal
   */
  readonly __serializable: string = 'DimensionalCalculatedAttribute';

  /**
   * Defines the calculated attribute's expression (the formula).
   */
  readonly expression: string;

  /**
   * Defines the calculated attribute's context.
   */
  readonly context: AttributeContext;

  /**
   * Defines the JAQL data type of the calculated dimension (e.g. `text`, `numeric`, `datetime`).
   *
   * The analytical engine reads this from the element to resolve the formula's result type, so it
   * must be preserved on the JAQL when present (e.g. for a calculated-dimension filter created in
   * Fusion).
   *
   * @internal
   */
  readonly dataType?: string;

  /**
   * @internal
   */
  readonly panel?: string;

  /**
   * @internal
   */
  readonly merged?: boolean;

  /**
   * @internal
   */
  readonly indexed?: boolean;

  protected _sort: Sort = Sort.None;

  constructor(
    name: string,
    expression: string,
    context: AttributeContext,
    desc?: string,
    sort?: Sort,
    dataSource?: JaqlDataSource,
    composeCode?: string,
    panel?: string,
    indexed?: boolean,
    merged?: boolean,
    title?: string,
    dataType?: string,
  ) {
    super(name, MetadataTypes.CalculatedAttribute, desc, dataSource, composeCode, title);

    this.expression = expression;
    this.context = context;
    this.dataType = dataType;
    this._sort = sort || Sort.None;

    // panel is not needed in most cases, this is to support break by columns functionality
    if (panel === 'columns') {
      this.panel = panel;
    }

    this.merged = merged;
    this.indexed = indexed;
  }

  /**
   * Gets the element's ID.
   *
   * @returns The calculated attribute's formula.
   */
  get id(): string {
    return this.expression;
  }

  /**
   * Gets the sort definition of this instance.
   *
   * @returns The Sort definition of this instance.
   */
  getSort(): Sort {
    return this._sort;
  }

  /**
   * Gets a sorted {@link Attribute} with the given definition.
   *
   * @param sort - Sort definition.
   * @returns An instance representing the sorted {@link Attribute} of this instance.
   */
  sort(sort: Sort): Attribute {
    return new DimensionalCalculatedAttribute(
      this.name,
      this.expression,
      this.context,
      this.description,
      sort,
      this.dataSource,
      this.composeCode,
      this.panel,
      this.indexed,
      this.merged,
      this.title,
      this.dataType,
    );
  }

  /**
   * Gets a serializable representation of the element.
   *
   * @returns The base element JSON plus `expression` and the serialized `context`, and `sort`,
   *   `datatype`, `panel`, `indexed` and `merged` when set.
   */
  serialize(): JSONObject {
    const result = super.serialize();

    result.expression = this.expression;

    const context = this.context;
    result.context = Object.fromEntries(
      Object.getOwnPropertyNames(context).map((key) => [
        key,
        context[key]?.serialize ? context[key].serialize() : context[key],
      ]),
    );

    if (this.getSort() !== Sort.None) {
      result.sort = this.getSort();
    }

    if (this.dataType) {
      result.datatype = this.dataType;
    }

    if (this.panel) {
      result.panel = this.panel;
    }

    if (this.indexed !== undefined) {
      result.indexed = this.indexed;
    }

    if (this.merged !== undefined) {
      result.merged = this.merged;
    }

    return result;
  }

  /**
   * Gets the JAQL representation of this instance.
   *
   * @param nested - Defines whether the JAQL is nested within parent JAQL statement or a root JAQL element.
   * @returns With `nested` set to `true`, the inner `calculated_dimension` JAQL object (`formula`,
   *   `context`, `datatype`, `sort`); otherwise the `{ jaql }` element, plus `panel` when set. Date
   *   granularity is stripped from the context entries so the formula runs on raw column values.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- published API type; typing it is a breaking change
  jaql(nested?: boolean): any {
    const context: Record<string, unknown> = {};
    Object.getOwnPropertyNames(this.context).forEach((key) => {
      const value = this.context[key];
      // The formula runs on the raw column value: a date's granularity would truncate it first.
      context[key] = asRawColumnJaql(
        value && typeof value.jaql === 'function' ? value.jaql(true) : value,
      );
    });

    const result: AttributeJaqlElement<CalculatedAttributeJaql> = {
      jaql: {
        type: CALCULATED_DIMENSION_JAQL_TYPE,
        title: this.title,
        formula: this.expression,
        context,
      },
    };

    // The analytical engine resolves a formula element's result type from its `datatype`; preserve
    // it so calculated-dimension filters/queries don't fail element data-type extraction. An unknown
    // type is left off so the query client can resolve it from the server at query time.
    if (this.dataType) {
      result.jaql.datatype = this.dataType;
    }

    if (this.panel) {
      result.panel = this.panel;
    }

    if (this._sort != Sort.None) {
      result.jaql.sort = this._sort == Sort.Ascending ? 'asc' : 'desc';
    }

    return nested === true ? result.jaql : result;
  }
}

/**
 * Checks whether the given value is a {@link DimensionalCalculatedAttribute}.
 *
 * @param v - The value to check.
 * @returns `true` when the value's `__serializable` marker is `'DimensionalCalculatedAttribute'`;
 *   `false` for a {@link DimensionalCalculatedLevelAttribute}, whose marker differs.
 * @internal
 */
export const isDimensionalCalculatedAttribute = (
  v: AnyObject,
): v is DimensionalCalculatedAttribute => {
  return Boolean(v && v.__serializable === 'DimensionalCalculatedAttribute');
};

/**
 * A datetime calculated dimension grouped at a date level, the way Fusion stores one with a
 * `level` (or `dateTimeLevel`/`dateTimePart` and `bucket`) and a `format.mask`.
 *
 * It is created by `attributeFactory.customFormula` with a `level`, or when the stored form has a
 * level; a calculated dimension without one stays a plain {@link DimensionalCalculatedAttribute}.
 *
 * Its element `type` is {@link MetadataTypes.DateLevel}, like a date column at a level, so code
 * that treats elements by type handles it as a date. Code that needs to know it is a calculated
 * dimension uses {@link MetadataTypes.isCalculatedAttribute}.
 *
 * Its `composeCode` carries the level as the fifth `attributeFactory.customFormula` argument (see
 * {@link asCalculatedLevelAttribute}).
 *
 * @internal
 */
export class DimensionalCalculatedLevelAttribute
  extends DimensionalCalculatedAttribute
  implements LevelAttribute
{
  /**
   * @internal
   */
  readonly __serializable: string = 'DimensionalCalculatedLevelAttribute';

  /**
   * Element type: a date level, like a date column at a level.
   */
  readonly type: string = MetadataTypes.DateLevel;

  readonly granularity: string;

  private readonly _format: string | undefined;

  constructor(
    name: string,
    expression: string,
    context: AttributeContext,
    granularity: string,
    format?: string,
    desc?: string,
    sort?: Sort,
    dataSource?: JaqlDataSource,
    composeCode?: string,
    panel?: string,
    indexed?: boolean,
    merged?: boolean,
    title?: string,
    dataType?: string,
  ) {
    super(
      name,
      expression,
      context,
      desc,
      sort,
      dataSource,
      composeCode,
      panel,
      indexed,
      merged,
      title,
      dataType,
    );
    this.granularity = granularity;
    this._format = format;
  }

  /**
   * Gets the element's ID: the formula plus the level suffix.
   *
   * @returns The element ID.
   */
  get id(): string {
    return `${this.expression}${getLevelIdSuffix(this.translateGranularityToJaql())}`;
  }

  /**
   * Copies this instance with the given changes.
   *
   * @param changes - The fields to change.
   * @returns A new instance.
   */
  private copy(
    changes: Partial<Pick<LevelAttribute, 'granularity'> & { sort: Sort; format: string }>,
  ): DimensionalCalculatedLevelAttribute {
    const granularity = changes.granularity ?? this.granularity;
    return new DimensionalCalculatedLevelAttribute(
      this.name,
      this.expression,
      this.context,
      granularity,
      'format' in changes ? changes.format : this._format,
      this.description,
      changes.sort ?? this._sort,
      this.dataSource,
      // the compose code names the level, so a new level needs new code
      granularity === this.granularity
        ? this.composeCode
        : getCalculatedAttributeComposeCode(
            this.title,
            this.expression,
            this.context,
            this.dataType,
            granularity,
          ),
      this.panel,
      this.indexed,
      this.merged,
      this.title,
      this.dataType,
    );
  }

  /**
   * Gets a sorted copy of this instance.
   *
   * @param sort - Sort definition.
   * @returns A sorted copy of this instance.
   */
  sort(sort: Sort): LevelAttribute {
    return this.copy({ sort });
  }

  /**
   * Gets the date format of this instance.
   *
   * @returns The date format.
   */
  getFormat(): string | undefined {
    return this._format;
  }

  /**
   * Gets a copy of this instance with the given date format.
   *
   * @param format - Format string.
   * @returns A formatted copy of this instance.
   */
  format(format: string): LevelAttribute {
    return this.copy({ format });
  }

  /**
   * Gets a copy of this instance at the given granularity.
   *
   * @param granularity - Date granularity.
   * @returns A copy of this instance at the given granularity.
   */
  setGranularity(granularity: DateLevel): LevelAttribute {
    return this.copy({ granularity });
  }

  /**
   * Gets the JAQL level fields of the granularity.
   *
   * @returns The JAQL level fields.
   */
  translateGranularityToJaql(): DateLevelJaql {
    return translateGranularityToJaql(this.granularity);
  }

  /**
   * Gets a serializable representation of the element, with its granularity and format.
   *
   * @returns The serialized element.
   */
  serialize(): JSONObject {
    const result = super.serialize();
    result.granularity = this.granularity;

    if (this._format !== undefined) {
      result.format = this._format;
    }

    return result;
  }

  /**
   * Gets the JAQL representation of this instance: the calculated dimension JAQL plus its level
   * fields and the `format.mask` entry of its level.
   *
   * @param nested - Whether the JAQL is nested within a parent JAQL statement.
   * @returns The JAQL representation.
   */
  jaql(nested?: boolean) {
    const levelJaql = this.translateGranularityToJaql();
    const base = super.jaql();
    const result = {
      ...base,
      jaql: { ...base.jaql, ...levelJaql },
      ...(this._format !== undefined && {
        format: { mask: { [getLevelMaskKey(levelJaql) as string]: this._format } },
      }),
    };

    return nested === true ? result.jaql : result;
  }
}

/**
 * Checks whether the given value is a {@link DimensionalCalculatedLevelAttribute}.
 *
 * @param v - The value to check.
 * @returns True for a leveled calculated dimension.
 * @internal
 */
export const isDimensionalCalculatedLevelAttribute = (
  v: AnyObject,
): v is DimensionalCalculatedLevelAttribute => {
  return Boolean(v && v.__serializable === 'DimensionalCalculatedLevelAttribute');
};

/**
 * Builds the compose code of a calculated dimension: an `attributeFactory.customFormula` call with
 * the title, formula, context and known data type. At a date level that `customFormula` accepts,
 * the data type is `'datetime'` and the level is the fifth argument. A level it does not accept (a
 * date part, such as `WeekOfYear`) is left out, so the code still runs.
 *
 * @param title - Title of the calculated dimension.
 * @param expression - Formula.
 * @param context - Formula context.
 * @param dataType - Data type of the formula's result.
 * @param granularity - Date level, if any.
 * @returns The compose code.
 */
function getCalculatedAttributeComposeCode(
  title: string,
  expression: string,
  context: AttributeContext,
  dataType: string | undefined,
  granularity?: string,
): string {
  const args = isCalculatedAttributeDateLevel(granularity)
    ? [title, expression, context, 'datetime', granularity]
    : [title, expression, context, dataType].filter((arg) => arg !== undefined);
  return `attributeFactory.customFormula(${args.map((arg) => stringifyHelper(arg)).join(', ')})`;
}

/**
 * Places a calculated dimension at a date level, keeping every other field. Its data type is
 * `datetime` when it had none, and its compose code is rebuilt so it names the level.
 *
 * @param attribute - The calculated dimension.
 * @param granularity - Date granularity.
 * @param format - Date format of the level.
 * @returns A leveled calculated dimension.
 * @internal
 */
export const asCalculatedLevelAttribute = (
  attribute: DimensionalCalculatedAttribute,
  granularity: string,
  format?: string,
): DimensionalCalculatedLevelAttribute => {
  const dataType = attribute.dataType ?? 'datetime';
  return new DimensionalCalculatedLevelAttribute(
    attribute.name,
    attribute.expression,
    attribute.context,
    granularity,
    format,
    attribute.description,
    attribute.getSort(),
    attribute.dataSource,
    getCalculatedAttributeComposeCode(
      attribute.title,
      attribute.expression,
      attribute.context,
      dataType,
      granularity,
    ),
    attribute.panel,
    attribute.indexed,
    attribute.merged,
    attribute.title,
    dataType,
  );
};

/**
 * Creates an Attribute instance from the given JSON object.
 * If the JSON object contains a granularity property, a {@link LevelAttribute} instance is created.
 *
 * This function is used in the generated data model code to create dimension attributes from an input data source.
 *
 * See also functions {@link createDimension} and {@link createDateDimension}.
 *
 * @example
 * ```ts
 * import { createAttribute } from '@sisense/sdk-data';
 *
 * const revenue = createAttribute({
 *   name: 'Revenue',
 *   type: 'numeric-attribute',
 *   expression: '[Commerce.Revenue]',
 * });
 * ```
 *
 * @param json - JSON object representing the attribute.
 * @returns An Attribute instance.
 * @group Data Model Utilities
 */
export function createAttribute(json: unknown): Attribute {
  if (MetadataTypes.isCalculatedAttribute(json)) {
    return createCalculatedAttribute(json);
  }
  const attributeJson = json as AttributeJson;
  const { name, title } = resolveElementNames(attributeJson);

  if (attributeJson.granularity) {
    return createLevel(attributeJson);
  }

  return new DimensionalAttribute(
    name,
    attributeJson.attribute || attributeJson.expression || attributeJson.dim,
    attributeJson.type,
    attributeJson.desc || attributeJson.description,
    attributeJson.sort,
    attributeJson.dataSource,
    undefined,
    undefined,
    attributeJson.indexed,
    attributeJson.merged,
    title,
  );
}

/**
 * Creates a LevelAttribute instance from the given JSON object.
 *
 * @param json - JSON object representing the level attribute.
 * @returns A {@link DimensionalLevelAttribute} built from the JSON's expression (`attribute`,
 *   `expression` or `dim`), granularity and format.
 * @internal
 */
export function createLevel(json: unknown): LevelAttribute {
  const attributeJson = json as AttributeJson;
  const { name, title } = resolveElementNames(attributeJson);

  return new DimensionalLevelAttribute(
    name,
    attributeJson.attribute || attributeJson.expression || attributeJson.dim,
    attributeJson.granularity,
    attributeJson.format,
    attributeJson.desc || attributeJson.description,
    attributeJson.sort,
    attributeJson.dataSource,
    undefined,
    undefined,
    attributeJson.indexed,
    attributeJson.merged,
    title,
  );
}

/**
 * Creates a {@link DimensionalCalculatedAttribute} (a calculated dimension) from the given JSON object.
 *
 * Accepts both the JAQL form (`{ type: 'calculated_dimension', formula, context }`) and the
 * serialized form (`{ expression, context }`). Context items are themselves parsed
 * into dimensional elements.
 *
 * @param json - JSON object representing the calculated attribute.
 * @returns A new calculated attribute instance.
 * @internal
 */
export function createCalculatedAttribute(json: unknown): Attribute {
  const attributeJson = json as AttributeJson;
  const { name, title } = resolveElementNames(attributeJson);
  const expression = attributeJson.expression || attributeJson.formula;
  const desc = attributeJson.desc || attributeJson.description;
  const sort = attributeJson.sort;

  const context: Record<string, unknown> = {};
  const jsonContext = attributeJson.context || {};
  Object.getOwnPropertyNames(jsonContext).forEach((key) => {
    const entry = jsonContext[key];
    // A raw JAQL context entry (e.g. from a filter created in Fusion) has no `type`, so the generic
    // factory would turn it into a text dimension; translate it like widget rows instead to keep the
    // column's real data type.
    const isRawJaqlEntry =
      typeof entry === 'object' &&
      entry !== null &&
      !('type' in entry && entry.type) &&
      !('__serializable' in entry && entry.__serializable);
    context[key] = isRawJaqlEntry
      ? createDimensionalElementFromJaql(asCalculatedDimensionContextEntry(entry as Jaql))
      : create(entry);
  });

  // Match the compose code attributeFactory.customFormula would give, so a filter on this
  // attribute can reference it by code instead of serializing the instance.
  // trust a stored compose code only on a serialized element, not on raw dashboard JAQL
  const composeCode =
    (attributeJson.__serializable && attributeJson.composeCode) ||
    getCalculatedAttributeComposeCode(title ?? name, expression, context, attributeJson.datatype);

  const attribute = new DimensionalCalculatedAttribute(
    name,
    expression,
    context,
    desc,
    sort,
    attributeJson.dataSource,
    composeCode,
    attributeJson.panel,
    attributeJson.indexed,
    attributeJson.merged,
    title,
    attributeJson.datatype,
  );

  // Read exactly what was stored: a level makes a leveled calculated dimension, no level a plain one
  const granularity = readCalculatedDimensionGranularity(attributeJson);
  return granularity
    ? asCalculatedLevelAttribute(
        attribute,
        granularity,
        readStoredLevelFormat(attributeJson, granularity),
      )
    : attribute;
}

/**
 * Normalize attribute name.
 *
 * @param tableName - Table name (e.g., Commerce Sales).
 * @param columnName - Column name (e.g., Order Date).
 * @param granularity - Date granularity (e.g., Years).
 * @param modelName - Module name (e.g., DM).
 * @returns Full normalized attribute name (e.g., DM.CommerceSales.OrderDate.Years).
 * @internal
 */
export function normalizeAttributeName(
  tableName: string,
  columnName: string,
  granularity?: string,
  modelName?: string,
): string {
  return (
    (modelName && modelName.length > 0 ? modelName + '.' : '') +
    normalizeName(tableName) +
    '.' +
    normalizeName(columnName) +
    (granularity && granularity.length > 0 ? '.' + granularity : '')
  );
}
