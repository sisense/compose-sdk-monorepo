/* eslint-disable sonarjs/no-duplicate-string */
import { parseExpression } from '../../utils.js';
import type { createAttribute } from '../attributes/attributes.js';
import {
  DimensionalAttribute,
  DimensionalLevelAttribute,
  jaqlSimpleColumnType,
} from '../attributes/attributes.js';
import {
  DimensionalElement,
  normalizeName,
  resolveElementNames,
  wrapIfNeedsNormalization,
} from '../base.js';
import { DATA_MODEL_MODULE_NAME } from '../consts.js';
import type { Attribute, DateDimension, Dimension, LevelAttribute } from '../interfaces.js';
import type { AnyObject, JaqlDataSource, JSONObject } from '../types.js';
import { DateLevels, MetadataTypes, Sort } from '../types.js';

/**
 * Checks whether a property is defined anywhere on an object's prototype chain
 * (as a data or accessor property), regardless of its current value. Used to
 * detect reserved instance members (e.g. getters) before attaching a child
 * attribute/dimension under the same name.
 *
 * @param obj - The object whose prototype chain is inspected.
 * @param propName - The property name to look for.
 * @returns True when the property is defined on the prototype chain, otherwise false.
 * @internal
 */
const isDefinedOnPrototypeChain = (obj: object, propName: string): boolean => {
  let proto = Object.getPrototypeOf(obj);
  while (proto !== null) {
    if (Object.getOwnPropertyDescriptor(proto, propName) !== undefined) {
      return true;
    }
    proto = Object.getPrototypeOf(proto);
  }
  return false;
};

/**
 * Represents a Dimension in a Dimensional Model.
 *
 * @internal
 */
export class DimensionalDimension extends DimensionalElement implements Dimension, Attribute {
  /**
   * @internal
   */
  readonly __serializable: string = 'DimensionalDimension';

  static parseType(type: string): string {
    switch (type) {
      case 'datetime':
      case MetadataTypes.DateDimension:
        return MetadataTypes.DateDimension;

      case 'text':
      case MetadataTypes.TextDimension:
        return MetadataTypes.TextDimension;

      case 'numeric':
      case MetadataTypes.NumericDimension:
        return MetadataTypes.NumericDimension;
    }

    return MetadataTypes.TextDimension;
  }

  [propName: string]: any;

  defaultAttribute: Attribute | undefined;

  protected _dimensions: Dimension[] = [];

  protected _attributes: Attribute[] = [];

  private _expression: string;

  protected _sort: Sort = Sort.None;

  constructor(
    name: string,
    expression: string,
    attributes: Attribute[],
    dimensions?: Dimension[],
    type?: string,
    desc?: string,
    sort?: Sort,
    dataSource?: JaqlDataSource,
    composeCode?: string,
    defaultAttribute?: Attribute,
    title?: string,
  ) {
    super(name, type || MetadataTypes.Dimension, desc, dataSource, composeCode, title);

    // if composeCode is not explicitly set by the caller, extract it from expression
    // Use [[delimiters]] to preserve original names that need normalization
    if (!composeCode && expression) {
      const { table, column } = parseExpression(expression);
      this.composeCode = `${DATA_MODEL_MODULE_NAME}.${wrapIfNeedsNormalization(
        table,
      )}.${wrapIfNeedsNormalization(column)}`;
    }

    this._sort = sort || Sort.None;
    this._expression = expression;
    this.setDimensions(dimensions || []);
    this.setAttributes(attributes);
    if (defaultAttribute) {
      this.defaultAttribute = defaultAttribute;
    }
  }

  private getAttachedName(name: string, expression: string): string {
    let result = name;

    // if exists fallback to expression
    const normalizedName = normalizeName(name);
    if (
      normalizedName === 'id' ||
      normalizedName === 'name' ||
      Object.getOwnPropertyDescriptor(this, normalizedName) !== undefined ||
      // Catch accessor/data members inherited from the prototype (e.g. the
      // `dataSource`/`attributes`/`dimensions` getters). These may still read as
      // `undefined` while the instance is being constructed, so an own-value
      // check alone would let the name through and clobber a getter-only member.
      isDefinedOnPrototypeChain(this, normalizedName) ||
      this[normalizedName] !== undefined
    ) {
      result = expression;
    }

    return result;
  }

  protected setDimensions(dimensions: Dimension[]) {
    this._dimensions = dimensions;

    for (let i = 0; i < dimensions.length; i++) {
      const n = this.getAttachedName(dimensions[i].name, dimensions[i].attributes[0].expression);

      this[normalizeName(n)] = dimensions[i];

      if (n != dimensions[i].name) {
        dimensions[i].name = n;
      }
    }
  }

  protected setAttributes(attributes: Attribute[]) {
    this._attributes = attributes || [];

    for (let i = 0; i < attributes.length; i++) {
      const n = this.getAttachedName(attributes[i].name, attributes[i].expression);

      this[normalizeName(n)] = attributes[i];

      if (attributes[i].name != n) {
        attributes[i].name = n;
      }

      // attaching to dimension
      //this.attributes[i].dimension = this;
    }
  }

  /**
   * Gets the element's ID.
   *
   * @returns The dimension's expression, e.g. `[Commerce.Category]`.
   */
  get id(): string {
    return this._expression;
  }

  /**
   * Gets the child attributes.
   *
   * @returns The attributes of this dimension, each also attached as a property of the instance.
   */
  get attributes(): Attribute[] {
    return this._attributes;
  }

  /**
   * Gets the child dimensions.
   *
   * @returns The nested dimensions of this dimension, each also attached as a property of the
   *   instance.
   */
  get dimensions(): Dimension[] {
    return this._dimensions;
  }

  get expression(): string {
    return this._expression;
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
   * Gets a sorted {@link Dimension} with the given definition.
   *
   * @param sort - Sort definition.
   * @returns An instance representing the sorted {@link Dimension} of this instance.
   */
  sort(sort: Sort): Attribute {
    return new DimensionalDimension(
      this.name,
      this.expression,
      this.attributes,
      this.dimensions,
      this.type,
      this.description,
      sort,
      this.dataSource,
      this.composeCode,
      this.defaultAttribute,
      this.title,
    );
  }

  /**
   * Gets a serializable representation of the element.
   *
   * @returns The base element JSON plus `expression`, `sort`, the serialized `attributes` and
   *   `dimensions`, and `defaultAttribute` when set.
   */
  serialize(): JSONObject {
    const result = super.serialize();

    result.expression = this.expression;

    if (this.getSort() !== undefined) {
      result.sort = this.getSort();
    }

    result.attributes = this._attributes.map((att) => att.serialize());
    result.dimensions = this._dimensions.map((dim) => dim.serialize());

    if (this.defaultAttribute) {
      result.defaultAttribute = this.defaultAttribute.serialize();
    }

    return result;
  }

  /**
   * Gets the JAQL representation of this instance.
   *
   * @param nested - Defines whether the JAQL is nested within parent JAQL statement or a root JAQL element.
   * @returns The JAQL of the default attribute when set, else of the first child dimension; otherwise
   *   the dimension's own JAQL (`dim`, `datatype`, `title`, `sort`), as the inner object when
   *   `nested` is `true` or wrapped in `{ jaql }` otherwise.
   */
  jaql(nested?: boolean): any {
    if (this.defaultAttribute) {
      return this.defaultAttribute.jaql(nested);
    }

    if (this.dimensions.length > 0) {
      return this.dimensions[0].jaql(nested);
    }

    const result = {
      jaql: {
        title: this.title,
        dim: this.expression,
        datatype: jaqlSimpleColumnType(this.type),
      },
    } as any;

    if (this._sort != Sort.None) {
      result.jaql.sort = this._sort == Sort.Ascending ? 'asc' : 'desc';
    }

    return nested === true ? result.jaql : result;
  }
}

/**
 * Checks whether the given value is a {@link DimensionalDimension}.
 *
 * @param v - The value to check.
 * @returns `true` when the value's `__serializable` marker is `'DimensionalDimension'` (`false` for
 *   a {@link DimensionalDateDimension}); a falsy `v` is returned as is.
 * @internal
 */
export const isDimensionalDimension = (v: AnyObject): v is DimensionalDimension => {
  return v && v.__serializable === 'DimensionalDimension';
};

/**
 * Represents a Date Dimension in a Dimensional Model.
 *
 * @internal
 */
export class DimensionalDateDimension extends DimensionalDimension implements DateDimension {
  /**
   * @internal
   */
  readonly __serializable: string = 'DimensionalDateDimension';

  /** `indexed` and `merged` of the date column, passed to every level and kept by `sort()`. */
  private readonly _indexed?: boolean;
  private readonly _merged?: boolean;

  constructor(
    name: string,
    expression: string,
    desc?: string,
    sort?: Sort,
    dataSource?: JaqlDataSource,
    composeCode?: string,
    indexed?: boolean,
    merged?: boolean,
    title?: string,
  ) {
    const defaultAttribute: Attribute | undefined = undefined;
    super(
      name,
      expression,
      [],
      [],
      MetadataTypes.DateDimension,
      desc,
      sort,
      dataSource,
      composeCode,
      defaultAttribute,
      title,
    );
    this._indexed = indexed;
    this._merged = merged;
    const commonProps = [desc, sort, dataSource, undefined, undefined, indexed, merged] as const;

    this.defaultLevel = DateLevels.Years;
    this.Years = new DimensionalLevelAttribute(
      DateLevels.Years,
      expression,
      DateLevels.Years,
      'yyyy',
      ...commonProps,
    );
    this.Quarters = new DimensionalLevelAttribute(
      DateLevels.Quarters,
      expression,
      DateLevels.Quarters,
      'Q yyyy',
      ...commonProps,
    );
    this.Months = new DimensionalLevelAttribute(
      DateLevels.Months,
      expression,
      DateLevels.Months,
      'yyyy-MM',
      ...commonProps,
    );
    this.Weeks = new DimensionalLevelAttribute(
      DateLevels.Weeks,
      expression,
      DateLevels.Weeks,
      'ww yyyy',
      ...commonProps,
    );
    this.Days = new DimensionalLevelAttribute(
      DateLevels.Days,
      expression,
      DateLevels.Days,
      'yyyy-MM-dd',
      ...commonProps,
    );
    this.Hours = new DimensionalLevelAttribute(
      DateLevels.Hours,
      expression,
      DateLevels.Hours,
      'yyyy-MM-dd HH:mm',
      ...commonProps,
    );
    this.MinutesRoundTo30 = new DimensionalLevelAttribute(
      DateLevels.MinutesRoundTo30,
      expression,
      DateLevels.MinutesRoundTo30,
      'yyyy-MM-dd HH:mm',
      ...commonProps,
    );
    this.MinutesRoundTo15 = new DimensionalLevelAttribute(
      DateLevels.MinutesRoundTo15,
      expression,
      DateLevels.MinutesRoundTo15,
      'yyyy-MM-dd HH:mm',
      ...commonProps,
    );
    this.Minutes = new DimensionalLevelAttribute(
      DateLevels.Minutes,
      expression,
      DateLevels.Minutes,
      'yyyy-MM-dd HH:mm',
      ...commonProps,
    );
    this.Seconds = new DimensionalLevelAttribute(
      DateLevels.Seconds,
      expression,
      DateLevels.Seconds,
      'yyyy-MM-dd HH:mm:ss',
      ...commonProps,
    );

    this.AggHours = new DimensionalLevelAttribute(
      DateLevels.AggHours,
      expression,
      DateLevels.AggHours,
      'HH:mm',
      ...commonProps,
    );
    this.AggMinutesRoundTo30 = new DimensionalLevelAttribute(
      DateLevels.AggMinutesRoundTo30,
      expression,
      DateLevels.AggMinutesRoundTo30,
      'HH:mm',
      ...commonProps,
    );
    this.AggMinutesRoundTo15 = new DimensionalLevelAttribute(
      DateLevels.AggMinutesRoundTo15,
      expression,
      DateLevels.AggMinutesRoundTo15,
      'HH:mm',
      ...commonProps,
    );
    this.AggMinutesRoundTo1 = new DimensionalLevelAttribute(
      DateLevels.AggMinutesRoundTo1,
      expression,
      DateLevels.AggMinutesRoundTo1,
      'HH:mm',
      ...commonProps,
    );

    this.setAttributes([
      this.Years,
      this.Quarters,
      this.Months,
      this.Weeks,
      this.Days,
      this.Hours,
      this.MinutesRoundTo30,
      this.MinutesRoundTo15,
      this.Minutes,
      this.Seconds,
      this.AggHours,
      this.AggMinutesRoundTo30,
      this.AggMinutesRoundTo15,
      this.AggMinutesRoundTo1,
    ]);
  }

  /**
   * Years level.
   */
  readonly Years: LevelAttribute;

  /**
   * Quarters level.
   */
  readonly Quarters: LevelAttribute;

  /**
   * Months level.
   */
  readonly Months: LevelAttribute;

  /**
   * Weeks level.
   */
  readonly Weeks: LevelAttribute;

  /**
   * Days level.
   */
  readonly Days: LevelAttribute;

  /**
   * Hours level.
   */
  readonly Hours: LevelAttribute;

  /**
   * Minutes (round to 30) level.
   */
  readonly MinutesRoundTo30: LevelAttribute;

  /**
   * Minutes (round to 15) level.
   */
  readonly MinutesRoundTo15: LevelAttribute;

  /**
   * Minutes level (for Live Models).
   */
  readonly Minutes: LevelAttribute;

  /**
   * Seconds level (for Live Models).
   */
  readonly Seconds: LevelAttribute;

  /**
   * Aggregated Hours  level.
   */
  readonly AggHours: LevelAttribute;

  /**
   * Aggregated Minutes (round to 30) level.
   */
  readonly AggMinutesRoundTo30: LevelAttribute;

  /**
   * Aggregated Minutes (round to 15) level.
   */
  readonly AggMinutesRoundTo15: LevelAttribute;

  /**
   * Aggregated Minutes (every minute) level.
   */
  readonly AggMinutesRoundTo1: LevelAttribute;

  defaultLevel: string;

  /**
   * Gets the element's ID.
   *
   * @returns The date dimension's expression, e.g. `[Commerce.Date]`.
   */
  get id(): string {
    return this.expression;
  }

  protected setDimensions() {
    /* */
  }

  protected setAttributes(attributes: Attribute[]) {
    this._attributes = attributes;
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
   * Gets a sorted {@link Dimension} with the given definition.
   *
   * @param sort - Sort definition.
   * @returns An instance representing the sorted {@link Dimension} of this instance.
   */
  sort(sort: Sort): Attribute {
    return new DimensionalDateDimension(
      this.name,
      this.expression,
      this.description,
      sort,
      this.dataSource,
      this.composeCode,
      this._indexed,
      this._merged,
      this.title,
    );
  }

  /**
   * Gets a serializable representation of the element, with the `indexed` and `merged` given to
   * the constructor, so a dimension rebuilt from it passes them to its levels again.
   *
   * @returns The serialized dimension.
   */
  serialize(): JSONObject {
    const result = super.serialize();
    if (this._indexed !== undefined) {
      result.indexed = this._indexed;
    }
    if (this._merged !== undefined) {
      result.merged = this._merged;
    }
    return result;
  }

  /**
   * Gets the JAQL representation of this instance.
   *
   * @param nested - Defines whether the JAQL is nested within parent JAQL statement or a root JAQL element.
   * @returns The JAQL of the default level (years unless changed), titled with this dimension's
   *   title: the inner JAQL object when `nested` is truthy, otherwise wrapped in `{ jaql }`.
   */
  jaql(nested?: boolean): any {
    const result = this[this.defaultLevel].jaql();
    result.jaql.title = this.title;
    return nested ? result.jaql : result;
  }
}

/**
 * Checks whether the given value is a {@link DimensionalDateDimension}.
 *
 * @param v - The value to check.
 * @returns `true` when the value's `__serializable` marker is `'DimensionalDateDimension'`; a falsy
 *   `v` is returned as is.
 * @internal
 */
export const isDimensionalDateDimension = (v: AnyObject): v is DimensionalDateDimension => {
  return v && v.__serializable === 'DimensionalDateDimension';
};

/**
 * Creates a new Dimension instance from the given JSON object.
 *
 * This function is used in the generated data model code to create dimensions for an input data source.
 *
 * See also functions {@link createDateDimension} and {@link createAttribute}.
 *
 * @example
 * ```ts
 * import { createAttribute, createDimension } from '@sisense/sdk-data';
 *
 * const Category = createDimension({
 *   name: 'Category',
 *   Category: createAttribute({
 *     name: 'Category',
 *     type: 'text-attribute',
 *     expression: '[Category.Category]',
 *   }),
 *   CategoryID: createAttribute({
 *     name: 'Category ID',
 *     type: 'numeric-attribute',
 *     expression: '[Category.Category ID]',
 *   }),
 * });
 * ```
 *
 * @param json - JSON object representing the Dimension.
 * @returns A new Dimension instance.
 * @group Data Model Utilities
 */
export function createDimension(json: any): Dimension {
  const { name, title } = resolveElementNames(json);
  const description = json.desc || json.description;
  const expression = json.expression || json.dim;
  const type = DimensionalDimension.parseType(json.dimtype || json.type);
  const sort = json.sort;
  const dataSource = json.dataSource;
  const indexed = json.indexed;
  const merged = json.merged;
  const composeCode: string | undefined = undefined;
  const defaultAttribute: Attribute | undefined = undefined;
  // date dimension
  if (type == MetadataTypes.DateDimension) {
    return new DimensionalDateDimension(
      name,
      expression,
      description,
      sort,
      dataSource,
      composeCode,
      indexed,
      merged,
      title,
    );
  }

  // attributes
  const atts: DimensionalAttribute[] = Object.getOwnPropertyNames(json)
    .map((p) => json[p])
    .filter((v) => MetadataTypes.isAttribute(v?.type));
  if (atts.length == 0) {
    if (json.attributes) {
      let att;
      for (let i = 0; i < json.attributes.length; i++) {
        att = json.attributes[i];
        const { name: attName, title: attTitle } = resolveElementNames(att);
        atts.push(
          new DimensionalAttribute(
            attName,
            att.expression || att.attribute || att.dim,
            att.type,
            att.desc || att.description,
            att.sort,
            att.dataSource,
            undefined,
            undefined,
            att.indexed,
            att.merged,
            attTitle,
          ),
        );
      }
    }

    // default attribute
    else if (expression) {
      atts.push(
        new DimensionalAttribute(
          name,
          expression,
          type,
          description,
          sort,
          dataSource,
          undefined,
          undefined,
          indexed,
          merged,
        ),
      );
    }
  }

  // nested dimensions
  const dims: Dimension[] = Object.getOwnPropertyNames(json)
    .map((p) => json[p])
    .filter((v) => MetadataTypes.isDimension(v?.type));
  if (dims.length == 0 && json.dimensions) {
    for (let i = 0; i < json.dimensions.length; i++) {
      dims.push(createDimension(json.dimensions[i]));
    }
  }

  const d = new DimensionalDimension(
    name,
    expression,
    atts,
    dims,
    type,
    description,
    sort,
    dataSource,
    composeCode,
    defaultAttribute,
    title,
  );

  if (json.defaultAttribute) {
    d.defaultAttribute = atts.find((a) => a.name === json.defaultAttribute);
  }

  return d;
}

/**
 * Creates a new Date Dimension instance from the given JSON object.
 *
 * This function is used in the generated data model code to create date dimensions for an input data source.
 *
 * See also functions {@link createDimension} and {@link createAttribute}.
 *
 * @example
 * ```ts
 * import { createDateDimension } from '@sisense/sdk-data';
 *
 * const Date = createDateDimension({
 *   name: 'Date',
 *   expression: '[Commerce.Date (Calendar)]',
 * });
 *
 * // Access a specific granularity level as a dimension in a query.
 * const years = Date.Years;
 * ```
 *
 * @param json - JSON object representing the Date Dimension.
 * @returns A new Date Dimension instance.
 * @group Data Model Utilities
 */
export function createDateDimension(json: any): DateDimension {
  const { name, title } = resolveElementNames(json);
  const expression = json.expression || json.dim;
  const description = json.desc || json.description;
  const sort = json.sort;
  const dataSource = json.dataSource;
  const composeCode: string | undefined = undefined;
  return new DimensionalDateDimension(
    name,
    expression,
    description,
    sort,
    dataSource,
    composeCode,
    json.indexed,
    json.merged,
    title,
  );
}
