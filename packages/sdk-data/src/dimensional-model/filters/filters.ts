import hash from 'hash-it';
import merge from 'lodash-es/merge.js';
import omit from 'lodash-es/omit.js';

import { TranslatableError } from '../../translation/translatable-error.js';
import { DimensionalElement } from '../base.js';
import { create } from '../factory.js';
import type {
  Attribute,
  BaseFilterConfig,
  BaseMeasure,
  CalculatedMeasure,
  CompleteBaseFilterConfig,
  CompleteMembersFilterConfig,
  Filter,
  LevelAttribute,
  Measure,
  MembersFilterConfig,
} from '../interfaces.js';
import {
  DimensionalBaseMeasure,
  DimensionalCalculatedMeasure,
  getDateMeasureAttribute,
  getMeasureAttribute,
  isDateMeasure,
  isDimensionalBaseMeasure,
  isDimensionalCalculatedMeasure,
} from '../measures/measures.js';
import type { AnyObject, JSONObject, JSONValue } from '../types.js';
import { CALCULATED_DIMENSION_JAQL_TYPE, DateLevels, MetadataTypes } from '../types.js';
import {
  getDefaultBaseFilterConfig,
  getDefaultMembersFilterConfig,
} from './filter-config-utils.js';

/**
 * Different text operators that can be used with text filters.
 *
 * @internal
 */
export const TextOperators = {
  Contains: 'contains',
  StartsWith: 'startsWith',
  EndsWith: 'endsWith',
  Equals: 'equals',
  DoesntEqual: 'doesntEqual',
  DoesntStartWith: 'doesntStartWith',
  DoesntContain: 'doesntContain',
  DoesntEndWith: 'doesntEndWith',
  Like: 'like',
} as const;

/**
 * Different numeric operators that can be used with numeric filters.
 */
export const NumericOperators = {
  Equals: 'equals',
  DoesntEqual: 'doesntEqual',
  From: 'from',
  FromNotEqual: 'fromNotEqual',
  To: 'to',
  ToNotEqual: 'toNotEqual',
} as const;

/**
 * Different date operators that can be used with date filters.
 *
 * @internal
 */
export const DateOperators = {
  From: 'from',
  FromNotEqual: 'fromNotEqual',
  To: 'to',
  ToNotEqual: 'toNotEqual',
  Last: 'last',
  Next: 'next',
  Anchor: 'Anchor',
} as const;

/**
 * Different logical operators that can be used with logical filters.
 *
 * @internal
 */
export const LogicalOperators = {
  Union: 'or',
  Intersection: 'and',
  Exclude: 'exclude',
};

/**
 * Different ranking operators that can be used with ranking filter.
 *
 * @internal
 */
export const RankingOperators = {
  Top: 'top',
  Bottom: 'bottom',
} as const;

/**
 * Different filter types.
 *
 * @internal
 */
export const FilterTypes = {
  logicalAttribute: 'logicalAttribute',
  members: 'members',
  exclude: 'exclude',
  measure: 'measure',
  ranking: 'ranking',
  measureRanking: 'measure-ranking',
  dateMeasureMembers: 'date-measure-members',
  dateMeasureRelative: 'date-measure-relative',
  text: 'text',
  empty: 'empty',
  numeric: 'numeric',
  dateRange: 'dateRange',
  relativeDate: 'relativeDate',
  cascading: 'cascading',
  advanced: 'advanced',
} as const;

// CLASSES

/**
 * Base implementation for filter classes.
 *
 * @internal
 */
abstract class AbstractFilter extends DimensionalElement implements Filter {
  /**
   * @internal
   */
  readonly __serializable: string = 'AbstractFilter';

  /**
   * Attribute this filter instance is filtering.
   */
  readonly attribute: Attribute;

  /**
   * Filter type.
   */
  readonly filterType: string;

  /**
   * Filter configuration.
   */
  config: CompleteBaseFilterConfig;

  constructor(att: Attribute, filterType: string, config?: BaseFilterConfig, composeCode?: string) {
    super('filter', MetadataTypes.Filter, undefined, undefined, composeCode);
    this.filterType = filterType;

    // need to set isScope
    // to make filter complete for comparison
    this.isScope = true;

    AbstractFilter.checkAttributeSupport(att);
    this.attribute = att;

    this.config = merge({}, getDefaultBaseFilterConfig(), config ?? {});
  }

  get name(): string {
    // to hexadecimal string
    return hash(this.jaql()).toString(16);
  }

  /**
   * Gets JAQL representing this Filter instance.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- published API type; typing it is a breaking change
  abstract filterJaql(): any;

  /**
   * Gets the element's ID.
   */
  abstract get id(): string;

  /**
   * Defines whether the filter is a scope filters.
   */
  isScope: boolean;

  /**
   * Gets a serializable representation of the element.
   *
   * @returns The base element fields plus `filterType`, the serialized `attribute`, `config` and
   * `composeCode`.
   */
  serialize(): JSONObject {
    const result = super.serialize();

    result.filterType = this.filterType;
    result.attribute = this.attribute.serialize();
    if (this.config) {
      result.config = this.config;
    }
    result.composeCode = this.composeCode;

    return result;
  }

  /**
   * Gets the JAQL representation of this instance.
   *
   * @param nested - Defines whether the JAQL is nested within parent JAQL statement or a root JAQL element.
   * @returns The attribute JAQL with this filter's `filter` set (only the inner `jaql` object when
   * `nested` is `true`), or an empty filter JAQL when the filter is disabled.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- published API type; typing it is a breaking change
  jaql(nested?: boolean): any {
    if (this.config.disabled) {
      return AbstractFilter.disabledJaql(nested);
    }

    const result = this.attribute.jaql(false);

    const level = this.attribute as LevelAttribute;
    if (level.getFormat && level.getFormat() !== undefined) {
      const granularityJaql = level.translateGranularityToJaql();
      result.format = {
        mask: {
          [granularityJaql.level as string]: level.getFormat(),
        },
      };
    }

    result.jaql.filter = this.filterJaql();

    // Preserve agg from original filter JAQL when the attribute doesn't carry it
    // (e.g., a members filter whose underlying field is an aggregated measure)
    if (!result.jaql.agg && this.config.originalFilterJaql?.agg) {
      result.jaql.agg = this.config.originalFilterJaql.agg;
    }

    // prioritize attribute dataSource for the use case of multi-source dashboard
    if (this.attribute.dataSource) {
      result.jaql.datasource = this.attribute.dataSource;
    }

    if (this.isScope) {
      result.panel = 'scope';
    }

    return nested === true ? result.jaql : result;
  }

  static checkAttributeSupport(attribute: Attribute) {
    const { granularity } = attribute as LevelAttribute;
    if (
      granularity === DateLevels.Hours ||
      granularity === DateLevels.MinutesRoundTo30 ||
      granularity === DateLevels.MinutesRoundTo15 ||
      granularity === DateLevels.Minutes ||
      granularity === DateLevels.Seconds
    ) {
      throw new TranslatableError('errors.filter.unsupportedDatetimeLevel');
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- published API type; typing it is a breaking change
  static disabledJaql(nested?: boolean): any {
    return nested ? { filter: {} } : { jaql: { filter: {} } };
  }
}

/**
 * @internal
 */
export class LogicalAttributeFilter extends AbstractFilter {
  /**
   * @internal
   */
  readonly __serializable: string = 'LogicalAttributeFilter';

  readonly filters: Filter[];

  readonly operator: string;

  constructor(
    filters: Filter[],
    operator: string,
    config?: BaseFilterConfig,
    composeCode?: string,
  ) {
    super(filters[0].attribute, FilterTypes.logicalAttribute, config, composeCode);

    this.operator = operator;
    this.filters = filters;
  }

  /**
   * Gets the element's ID.
   *
   * @returns The operator and the child filter IDs joined, e.g. `and_<id1>,<id2>`.
   */
  get id(): string {
    return `${this.operator}_${this.filters.map((f) => f.id).join()}`;
  }

  /**
   * Gets a serializable representation of the element.
   *
   * @returns The base filter fields plus the `operator` and the serialized child `filters`.
   */
  serialize(): JSONObject {
    const result = super.serialize();
    result.operator = this.operator;
    result.filters = this.filters.map((f) => f.serialize());

    return result;
  }

  /**
   * Gets JAQL representing this Filter instance.
   *
   * @returns The child filters' JAQL in an array under the operator key, e.g. `{ or: [...] }`.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- published API type; typing it is a breaking change
  filterJaql(): any {
    const result: Record<string, unknown> = {};
    result[this.operator] = this.filters.map((f) => f.filterJaql());

    return result;
  }
}

/**
 * @internal
 */
export class MembersFilter extends AbstractFilter {
  /**
   * @internal
   */
  readonly __serializable: string = 'MembersFilter';

  readonly members: string[];

  config: CompleteMembersFilterConfig;

  constructor(
    attribute: Attribute,
    members?: string[],
    config?: MembersFilterConfig,
    composeCode?: string,
    filterType: string = FilterTypes.members,
  ) {
    super(attribute, filterType, undefined, composeCode);
    this.members = members ?? [];

    if (this.members.filter((m) => m === null || m === undefined).length > 0) {
      throw new TranslatableError('errors.filter.membersFilterNullMember', {
        attributeId: attribute.id,
      });
    }

    // merge default config and input config into a new object
    // to avoid mutation
    this.config = merge({}, getDefaultMembersFilterConfig(), config ?? {});
  }

  /**
   * Gets the element's ID.
   *
   * @returns The attribute ID and the members joined, e.g. `<attributeId>_<m1>,<m2>`.
   */
  get id(): string {
    return `${this.attribute.id}_${this.members.map((m) => m.toString()).join()}`;
  }

  get name(): string {
    // to hexadecimal string; config is hashed so that tiles see config-only edits, except for
    // instance ids, raw source JAQL and the tile expand state, which don't make a different filter
    return hash([
      this.jaql(),
      omit(this.config, ['guid', 'originalFilterJaql', 'collapsed']),
    ]).toString(16);
  }

  /**
   * Gets a serializable representation of the element.
   *
   * @returns The base filter fields plus the `members`, with a background filter in `config`
   * serialized too.
   */
  serialize(): JSONObject {
    const result = super.serialize();
    if (this.config) {
      result.config = (
        this.config.backgroundFilter
          ? { ...this.config, backgroundFilter: this.config.backgroundFilter.serialize() }
          : this.config
      ) as JSONObject;
    }
    result.members = this.members;
    return result;
  }

  /**
   * Gets JAQL representing this Filter instance.
   *
   * @returns `{ members }`, or `{ exclude: { members } }` when members are excluded, combined with
   * the background filter's JAQL under `and` when one is set.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- published API type; typing it is a breaking change
  filterJaql(): any {
    const membersFilterJaql = {
      members: this.members.map((m) => m.toString()),
    };

    const filterJaql = this.config.excludeMembers
      ? { exclude: membersFilterJaql }
      : membersFilterJaql;

    if (this.config.backgroundFilter) {
      return {
        and: [filterJaql, this.config.backgroundFilter.filterJaql()],
      };
    }

    return filterJaql;
  }
}

/**
 * @internal
 */
export class CascadingFilter extends AbstractFilter {
  /**
   * @internal
   */
  readonly __serializable: string = 'CascadingFilter';

  // level filters
  readonly _filters: Filter[];

  constructor(filters: Filter[], config?: BaseFilterConfig, composeCode?: string) {
    super(filters[0].attribute, FilterTypes.cascading, config, composeCode);
    this._filters = filters;
  }

  /**
   * Returns the level filters with the root `disabled`/`locked` applied, copying any that differ.
   *
   * @returns The level filters, each carrying this filter's `disabled` and `locked` flags.
   */
  get filters(): Filter[] {
    const { disabled, locked } = this.config;
    return this._filters.map((filter) =>
      filter.config.disabled === disabled && filter.config.locked === locked
        ? filter
        : withOverrides(filter, { config: { ...filter.config, disabled, locked } }),
    );
  }

  /**
   * Gets the element's ID.
   *
   * @returns The filter type and the level filter IDs joined, e.g. `cascading_<id1>,<id2>`.
   */
  get id(): string {
    return `${this.filterType}_${this._filters.map((f) => f.id).join()}`;
  }

  /**
   * Gets a serializable representation of the element.
   *
   * @returns The base filter fields plus the serialized level filters under `_filters`.
   */
  serialize(): JSONObject {
    const result = super.serialize();
    result._filters = this.filters.map((f) => f.serialize());
    return result;
  }

  /**
   * Gets JAQL representing this Filter instance.
   *
   * @returns An empty object; the level filters' JAQL is produced by `jaql()` instead.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- published API type; typing it is a breaking change
  filterJaql(): any {
    // return empty object as jaql is handled by jaql() method
    return {};
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- published API type; typing it is a breaking change
  jaql(nested?: boolean): any {
    if (this.config.disabled) {
      return AbstractFilter.disabledJaql(nested);
    }

    // return jaql of all level filters treated as scope filters
    return this.filters.map((f) => {
      const scoped = f.isScope ? f : withOverrides(f, { isScope: true });
      return scoped.jaql(nested);
    });
  }
}

/**
 * @internal
 */
export class ExcludeFilter extends AbstractFilter {
  /**
   * @internal
   */
  readonly __serializable: string = 'ExcludeFilter';

  readonly filter: Filter;

  readonly input?: Filter;

  constructor(filter: Filter, input?: Filter, config?: BaseFilterConfig, composeCode?: string) {
    super(filter.attribute, FilterTypes.exclude, config, composeCode);

    this.input = input;
    this.filter = filter;
  }

  /**
   * Gets the element's ID.
   *
   * @returns `exclude_<filterId>`, suffixed with `_from_<inputId>` when an input filter is set.
   */
  get id(): string {
    let result = `exclude_${this.filter.id}`;

    if (this.input) {
      result += '_from_' + this.input.id;
    }

    return result;
  }

  /**
   * Gets a serializable representation of the element.
   *
   * @returns The base filter fields plus the serialized `filter` and, when set, `input`.
   */
  serialize(): JSONObject {
    const result = super.serialize();

    result.filter = this.filter.serialize();

    if (this.input) {
      result.input = this.input.serialize();
    }

    return result;
  }

  /**
   * Gets JAQL representing this Filter instance.
   *
   * @returns `{ exclude: <filter JAQL> }`; with an input filter, the input's JAQL under `filter`,
   * carrying the exclusion in its own nested `filter`.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- published API type; typing it is a breaking change
  filterJaql(): any {
    const result: Record<string, unknown> = {};

    const exclusion = this.filter.filterJaql();

    if (this.input) {
      const inputJaql = this.input.filterJaql();
      result.filter = inputJaql;
      inputJaql.filter = { exclude: exclusion };
    } else {
      result.exclude = exclusion;
    }

    return result;
  }
}

/**
 * @internal
 */
export class DoubleOperatorFilter<Type> extends AbstractFilter {
  /**
   * @internal
   */
  readonly __serializable: string = 'DoubleOperatorFilter';

  operatorA?: string;

  operatorB?: string;

  valueA?: Type;

  valueB?: Type;

  constructor(
    att: Attribute,
    filterType: string,
    operatorA?: string,
    valueA?: Type,
    operatorB?: string,
    valueB?: Type,
    config?: BaseFilterConfig,
    composeCode?: string,
  ) {
    super(att, filterType, config, composeCode);

    if (operatorA && valueA !== undefined) {
      this.valueA = valueA;
      this.operatorA = operatorA;
    }

    if (operatorB && valueB !== undefined) {
      this.operatorB = operatorB;
      this.valueB = valueB;
    }
  }

  /**
   * Gets the element's ID.
   *
   * @returns The attribute ID followed by each set operator and value, e.g.
   * `<attributeId>_from:1_to:10`.
   */
  get id(): string {
    let result = `${this.attribute.id}`;

    if (this.operatorA && this.valueA !== undefined) {
      result += `_${this.operatorA}:${this.valueA}`;
    }

    if (this.operatorB && this.valueB !== undefined) {
      result += `_${this.operatorB}:${this.valueB}`;
    }

    return result;
  }

  /**
   * Gets a serializable representation of the element.
   *
   * @returns The base filter fields plus whichever of `operatorA`, `operatorB`, `valueA` and
   * `valueB` are set.
   */
  serialize(): JSONObject {
    const result = super.serialize();
    if (this.operatorA) {
      result.operatorA = this.operatorA;
    }

    if (this.operatorB) {
      result.operatorB = this.operatorB;
    }

    if (this.valueA !== undefined) {
      result.valueA = this.valueA as JSONValue;
    }

    if (this.valueB !== undefined) {
      result.valueB = this.valueB as JSONValue;
    }

    return result;
  }

  /**
   * Gets JAQL representing this Filter instance.
   *
   * @returns Each set operator mapped to its value, e.g. `{ from: 1, to: 10 }`.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- published API type; typing it is a breaking change
  filterJaql(): any {
    const result: Record<string, unknown> = {};

    if (this.operatorA && this.valueA !== undefined) {
      result[this.operatorA] = this.valueA;
    }

    if (this.operatorB && this.valueB !== undefined) {
      result[this.operatorB] = this.valueB;
    }

    return result;
  }
}

/**
 * Puts a measure's own jaql keys onto a filter item.
 *
 * Every filter that carries a measure copies the measure's jaql keys onto its item. Kept in one
 * place so the copies cannot drift.
 *
 * @param item - Filter item to write onto.
 * @param measure - Measure whose jaql keys are copied.
 * @internal
 */
function applyMeasureJaqlKeys(item: AnyObject, measure: Measure): void {
  if (!isDimensionalBaseMeasure(measure) && !isDimensionalCalculatedMeasure(measure)) {
    return;
  }

  const measureJaql = measure.jaql().jaql;
  Object.entries(measureJaql).forEach(([key, value]) => {
    item.jaql[key] = value;
  });

  // A formula answers with a number unless it is a date measure, whose jaql already says so. The
  // item otherwise keeps the type of the attribute the filter was built on, and the server rejects
  // `equals` on a formula typed as that attribute's date.
  if (isDimensionalCalculatedMeasure(measure) && measureJaql.datatype === undefined) {
    item.jaql.datatype = measure.datatype ?? 'numeric';
  }

  // A formula built only on a calculated dimension lends the filter that dimension's `type`, and
  // the measure's jaql has no `type` to replace it, so the item would read back as a filter on the
  // calculated dimension.
  if (
    isDimensionalCalculatedMeasure(measure) &&
    item.jaql.type === CALCULATED_DIMENSION_JAQL_TYPE
  ) {
    item.jaql.type = 'measure';
  }
}

/**
 * Puts the level a measure filter matches at back onto the item.
 *
 * The measure keys carry its own operand's level, `days` for a max over days, so the level the
 * caller asked for has to be written after them.
 *
 * @param item - Filter item to write onto.
 * @param level - Level the filter matches at, from the level attribute.
 * @param dateTimeLevel - Datetime level the filter matches at, when the granularity uses one.
 * @param bucket - Bucket the filter matches at, when the granularity uses one.
 * @internal
 */
function applyFilterLevel(
  item: AnyObject,
  level?: string,
  dateTimeLevel?: string,
  bucket?: string,
): void {
  // The measure's level, dateTimeLevel and bucket are dropped and the filter's written back: a
  // stored sub-day measure carries a bucket that would group at a granularity nobody asked for
  delete item.jaql.level;
  delete item.jaql.dateTimeLevel;
  delete item.jaql.bucket;

  if (level !== undefined) {
    item.jaql.level = level;
  }

  if (dateTimeLevel !== undefined) {
    item.jaql.dateTimeLevel = dateTimeLevel;
  }

  if (bucket !== undefined) {
    item.jaql.bucket = bucket;
  }
}

/**
 * @internal
 */
export class MeasureFilter extends DoubleOperatorFilter<number | string | Date> {
  /**
   * @internal
   */
  readonly __serializable: string = 'MeasureFilter';

  measure: Measure;

  constructor(
    att: Attribute,
    measure: Measure,
    operatorA?: string,
    valueA?: number | string | Date,
    operatorB?: string,
    valueB?: number | string | Date,
    config?: BaseFilterConfig,
    composeCode?: string,
  ) {
    super(att, FilterTypes.measure, operatorA, valueA, operatorB, valueB, config, composeCode);

    // use this.valueA, not the argument: DoubleOperatorFilter leaves it unset when the operator is missing
    if (this.valueA instanceof Date) {
      this.valueA = toLocalIsoDateTime(this.valueA);
    }

    if (this.valueB instanceof Date) {
      this.valueB = toLocalIsoDateTime(this.valueB);
    }

    this.measure = measure;
  }

  /**
   * Gets the element's ID.
   *
   * @returns The attribute and measure IDs followed by each set operator and value, e.g.
   * `<attributeId>_<measureId>_from:1_to:10`.
   */
  get id(): string {
    let result = `${this.attribute.id}_${this.measure.id}`;

    if (this.operatorA && this.valueA !== undefined) {
      result += `_${this.operatorA}:${this.valueA}`;
    }

    if (this.operatorB && this.valueB !== undefined) {
      result += `_${this.operatorB}:${this.valueB}`;
    }

    return result;
  }

  /**
   * Gets a serializable representation of the element.
   *
   * @returns The double-operator filter fields plus the serialized `measure`.
   */
  serialize(): JSONObject {
    const result = super.serialize();

    result.measure = this.measure.serialize();

    return result;
  }

  jaql(nested?: boolean | undefined) {
    if (this.config.disabled) {
      return AbstractFilter.disabledJaql(nested);
    }

    // the measure keys go onto the wrapped item, so unwrap only after writing them
    const result = super.jaql(false);

    applyMeasureJaqlKeys(result, this.measure);

    return nested === true ? result.jaql : result;
  }
}

/**
 * @internal
 */
export class RankingFilter extends AbstractFilter {
  /**
   * @internal
   */
  readonly __serializable: string = 'RankingFilter';

  count: number;

  operator: string;

  measure: Measure;

  constructor(
    att: Attribute,
    measure: Measure,
    operator: string,
    count: number,
    config?: BaseFilterConfig,
    composeCode?: string,
  ) {
    super(att, FilterTypes.ranking, config, composeCode);

    this.count = count;
    this.operator = operator;
    this.measure = measure;
  }

  /**
   * Gets the element's ID.
   *
   * @returns The operator, count, attribute ID and measure ID, e.g.
   * `top_10_<attributeId>_by_<measureId>`.
   */
  get id(): string {
    return `${this.operator}_${this.count}_${this.attribute.id}_by_${this.measure.id}`;
  }

  /**
   * Gets a serializable representation of the element.
   *
   * @returns The base filter fields plus the `count`, `operator` and serialized `measure`.
   */
  serialize(): JSONObject {
    const result = super.serialize();

    result.count = this.count;
    result.operator = this.operator;
    result.measure = this.measure.serialize();

    return result;
  }

  /**
   * Gets JAQL representing this Filter instance.
   *
   * @returns The count under the operator key and the ranking measure's JAQL under `by`, e.g.
   * `{ top: 10, by: {...} }`.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- published API type; typing it is a breaking change
  filterJaql(): any {
    const result: Record<string, unknown> = {};

    result[this.operator] = this.count;
    result.by = this.measure.jaql(true);

    return result;
  }
}

/**
 * @internal
 */
export class MeasureRankingFilter extends AbstractFilter {
  /**
   * @internal
   */
  readonly __serializable: string = 'MeasureRankingFilter';

  count: number;

  operator: string;

  measure: BaseMeasure | CalculatedMeasure;

  constructor(
    measure: BaseMeasure | CalculatedMeasure,
    operator: string,
    count: number,
    config?: BaseFilterConfig,
    composeCode?: string,
  ) {
    super(getMeasureAttribute(measure), FilterTypes.measureRanking, config, composeCode);

    this.count = count;
    this.operator = operator;
    this.measure = measure;
  }

  /**
   * Gets the element's ID.
   *
   * @returns The operator, count and measure ID, e.g. `top_10_measure_<measureId>`.
   */
  get id(): string {
    return `${this.operator}_${this.count}_measure_${this.measure.id}`;
  }

  /**
   * Gets a serializable representation of the element.
   *
   * @returns The base filter fields plus the serialized `measure`, `count` and `operator`.
   */
  serialize(): JSONObject {
    const result = super.serialize();
    result.measure = this.measure.serialize();
    result.count = this.count;
    result.operator = this.operator;

    return result;
  }

  /**
   * Gets JAQL representing this Filter instance.
   *
   * @returns The count under the operator key, e.g. `{ top: 10 }`; the measure is added by `jaql()`.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- published API type; typing it is a breaking change
  filterJaql(): any {
    const result: Record<string, unknown> = {};

    result[this.operator] = this.count;

    return result;
  }

  jaql(nested?: boolean | undefined) {
    if (this.config.disabled) {
      return AbstractFilter.disabledJaql(nested);
    }

    // the measure keys go onto the wrapped item, so unwrap only after writing them
    const result = super.jaql(false);

    applyMeasureJaqlKeys(result, this.measure);

    // Add type: 'measure' for measure-based filters
    result.jaql.type = 'measure';

    return nested === true ? result.jaql : result;
  }
}

/**
 * @internal
 */
export class NumericFilter extends DoubleOperatorFilter<number> {
  /**
   * @internal
   */
  readonly __serializable: string = 'NumericFilter';

  constructor(
    att: Attribute,
    operatorA?: string,
    valueA?: number,
    operatorB?: string,
    valueB?: number,
    config?: BaseFilterConfig,
    composeCode?: string,
  ) {
    super(att, FilterTypes.numeric, operatorA, valueA, operatorB, valueB, config, composeCode);
  }

  /**
   * Gets a serializable representation of the element.
   *
   * @returns The double-operator filter fields; a numeric filter adds none.
   */
  serialize(): JSONObject {
    return super.serialize();
  }
}

/**
 * @internal
 */
export class TextFilter extends DoubleOperatorFilter<string> {
  /**
   * @internal
   */
  readonly __serializable: string = 'TextFilter';

  constructor(
    att: Attribute,
    operator: string,
    value: string,
    config?: BaseFilterConfig,
    composeCode?: string,
  ) {
    super(att, FilterTypes.text, operator, value, undefined, undefined, config, composeCode);
  }

  /**
   * Gets a serializable representation of the element.
   *
   * @returns The double-operator filter fields; a text filter adds none.
   */
  serialize(): JSONObject {
    return super.serialize();
  }
}

/**
 * Filter that isolates attribute values that are empty/null (or, when negated, not empty/null).
 *
 * Emits the JAQL the backend expects for emptiness checks: a numeric attribute gets
 * `{ members: [null] }` (negated: `{ exclude: { members: [null] } }`); any other attribute gets
 * `{ equals: '', isEmpty: true }` (negated: `{ doesntEqual: '', isEmpty: true }`).
 *
 * @internal
 */
export class EmptyFilter extends AbstractFilter {
  /**
   * @internal
   */
  readonly __serializable: string = 'EmptyFilter';

  readonly not: boolean;

  constructor(att: Attribute, not = false, config?: BaseFilterConfig, composeCode?: string) {
    super(att, FilterTypes.empty, config, composeCode);
    this.not = not;
  }

  /**
   * Gets the element's ID.
   *
   * @returns `<attributeId>_isEmpty`, or `<attributeId>_isNotEmpty` when negated.
   */
  get id(): string {
    return `${this.attribute.id}_${this.not ? 'isNotEmpty' : 'isEmpty'}`;
  }

  /**
   * Gets a serializable representation of the element.
   *
   * @returns The base filter fields plus the `not` flag.
   */
  serialize(): JSONObject {
    const result = super.serialize();
    result.not = this.not;
    return result;
  }

  /**
   * Gets JAQL representing this Filter instance.
   *
   * @returns `{ members: [null] }` for a numeric attribute, else `{ equals: '', isEmpty: true }`;
   * negated, `{ exclude: { members: [null] } }` or `{ doesntEqual: '', isEmpty: true }`.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- published API type; typing it is a breaking change
  filterJaql(): any {
    // A numeric column cannot parse '' as a number, so match its NULL member instead.
    if (this.attribute.type === MetadataTypes.NumericAttribute) {
      return this.not ? { exclude: { members: [null] } } : { members: [null] };
    }
    return this.not ? { doesntEqual: '', isEmpty: true } : { equals: '', isEmpty: true };
  }
}

/**
 * Strips clock and offset tail from an ISO-like bound at the first `T`, leaving the calendar prefix.
 *
 * @param bound - Serialized date or datetime string.
 * @returns `bound` unchanged when there is no `T` separator.
 * @internal
 */
function stripClockTimeFromIsoDateTime(bound: string): string {
  const tIndex = bound.indexOf('T');
  return tIndex === -1 ? bound : bound.slice(0, tIndex);
}

/**
 * Serializes a date as `yyyy-MM-ddTHH:mm:ss` from its local calendar fields.
 *
 * Exported, unlike its neighbour, so the upcoming member and relative-period filters on a date
 * measure emit the same wire format instead of writing a fourth serializer.
 *
 * @param value - Date to serialize.
 * @returns Local date and clock time, with no timezone suffix.
 * @throws TranslatableError when `value` is an invalid `Date`.
 * @internal
 */
export function toLocalIsoDateTime(value: Date): string {
  // an invalid Date would format as `0NaN-NaN-NaN...` and reach the server; `toISOString` throws
  // here, and this serializer stands in for it
  if (Number.isNaN(value.getTime())) {
    throw new TranslatableError('errors.filter.invalidDateValue');
  }

  const pad = (part: number, width = 2) => `${part}`.padStart(width, '0');

  // not `toISOString`: its `Z` tells the server the value is UTC, which shifts the day
  return (
    `${pad(value.getFullYear(), 4)}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}` +
    `T${pad(value.getHours())}:${pad(value.getMinutes())}:${pad(value.getSeconds())}`
  );
}

/**
 * Closed or open-ended range filter on a date {@link LevelAttribute}.
 *
 * @remarks
 * When the level is a **period** granularity (`Years`–`Days`, see `DateLevels.dateOnly`), **each
 * bound that is set** is aligned to a **calendar date**: `Date` values become ISO strings, then the
 * segment from the first `T` onward is removed. Omitted bounds are unchanged. Matches calendar-style
 * behavior in dashboard date filters.
 *
 * @internal
 */
export class DateRangeFilter extends DoubleOperatorFilter<Date | string> {
  /**
   * @internal
   */
  readonly __serializable: string = 'DateRangeFilter';

  constructor(
    levelAttribute: LevelAttribute,
    valueFrom?: Date | string,
    valueTo?: Date | string,
    config?: BaseFilterConfig,
    composeCode?: string,
    // Exclusive bounds (Before / After) pass `fromNotEqual` / `toNotEqual` here instead of the
    // default `from` / `to`, so the JAQL round-trips without shifting the calendar date.
    operatorFrom: string = DateOperators.From,
    operatorTo: string = DateOperators.To,
  ) {
    super(
      levelAttribute,
      FilterTypes.dateRange,
      operatorFrom,
      valueFrom,
      operatorTo,
      valueTo,
      config,
      composeCode,
    );

    if (typeof valueFrom === 'object') {
      this.valueA = valueFrom.toISOString();
    }

    if (typeof valueTo === 'object') {
      this.valueB = valueTo.toISOString();
    }

    if (DateLevels.dateOnly.includes(levelAttribute.granularity)) {
      if (valueFrom !== undefined && typeof this.valueA === 'string') {
        this.valueA = stripClockTimeFromIsoDateTime(this.valueA);
      }
      if (valueTo !== undefined && typeof this.valueB === 'string') {
        this.valueB = stripClockTimeFromIsoDateTime(this.valueB);
      }
    }
  }

  get level(): LevelAttribute {
    return this.attribute as LevelAttribute;
  }

  get from(): string {
    return this.valueA as string;
  }

  get to(): string {
    return this.valueB as string;
  }

  /**
   * Gets JAQL representing this Filter instance.
   *
   * @remarks
   * Exclusive bounds (`fromNotEqual` / `toNotEqual`) publish `isAdvanced: true` and
   * `custom: true` alongside — the backend requires this envelope to persist the clause,
   * same as Fusion's own custom-filter JAQL for the equivalent condition.
   * @returns The bound operators mapped to their values, plus `isAdvanced` and `custom` when a
   * bound is exclusive.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- published API type; typing it is a breaking change
  filterJaql(): any {
    const base = super.filterJaql();
    if (
      this.operatorA === DateOperators.FromNotEqual ||
      this.operatorB === DateOperators.ToNotEqual
    ) {
      return { ...base, isAdvanced: true, custom: true };
    }
    return base;
  }

  /**
   * Gets a serializable representation of the element.
   *
   * @returns The double-operator filter fields; a date range filter adds none.
   */
  serialize(): JSONObject {
    return super.serialize();
  }
}

/**
 * @internal
 */
export class RelativeDateFilter extends AbstractFilter {
  /**
   * @internal
   */
  readonly __serializable: string = 'RelativeDateFilter';

  readonly offset: number;

  readonly count: number;

  readonly operator: typeof DateOperators.Last | typeof DateOperators.Next;

  readonly anchor?: Date | string;

  constructor(
    levelAttribute: LevelAttribute,
    offset: number,
    count: number,
    operator?: typeof DateOperators.Last | typeof DateOperators.Next,
    anchor?: Date | string,
    config?: BaseFilterConfig,
    composeCode?: string,
    filterType: string = FilterTypes.relativeDate,
  ) {
    super(levelAttribute, filterType, config, composeCode);

    if (!operator) {
      operator = DateOperators.Next;
    }

    this.anchor = anchor;
    this.operator = operator;
    this.offset = offset;
    this.count = count;
  }

  get level(): LevelAttribute {
    return this.attribute as LevelAttribute;
  }

  /**
   * Gets the element's ID.
   *
   * @returns The level ID, operator, offset and count, plus the anchor as an ISO string when set,
   * e.g. `<levelId>_next_0_1`.
   */
  get id(): string {
    let result = `${this.level.id}_${this.operator}_${this.offset}_${this.count}`;

    if (this.anchor) {
      if (typeof this.anchor === 'string') {
        result += `_${this.anchor}`;
      } else if (typeof this.anchor === 'object') {
        result += `_${this.anchor.toISOString()}`;
      }
    }

    return result;
  }

  /**
   * Gets a serializable representation of the element.
   *
   * @returns The base filter fields plus `offset`, `count`, `operator` and, when set, the `anchor`
   * as an ISO string.
   */
  serialize(): JSONObject {
    const result = super.serialize();
    result.offset = this.offset;
    result.count = this.count;
    result.operator = this.operator;

    if (this.anchor) {
      result.anchor = typeof this.anchor === 'string' ? this.anchor : this.anchor.toISOString();
    }

    return result;
  }

  /**
   * Gets JAQL representing this Filter instance.
   *
   * @returns The `offset`, `count` and optional ISO `anchor` under the operator key, e.g.
   * `{ last: { offset: 0, count: 3 } }`.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- published API type; typing it is a breaking change
  filterJaql(): any {
    const result: Record<string, unknown> = {};

    const range: Record<string, unknown> = {
      offset: this.offset,
      count: this.count,
    };
    result[this.operator] = range;

    if (this.anchor) {
      if (typeof this.anchor === 'string') {
        range.anchor = this.anchor;
      } else if (typeof this.anchor === 'object') {
        range.anchor = this.anchor.toISOString();
      }
    }

    return result;
  }
}

/* A member is matched against what the measure answers with, a datetime, so a `Date` goes on the
   wire exactly as a measure filter bound does: local calendar, no `Z`, no day shift. */
function toMeasureMember(member: string | Date): string {
  return member instanceof Date ? toLocalIsoDateTime(member) : member;
}

/* A measure period is anchored on a calendar day, so the anchor is normalised before the base class
   stores it: `toISOString` would both add a time and shift the day into UTC. */
function toMeasureAnchor(anchor?: Date | string): string | undefined {
  if (anchor === undefined) {
    return undefined;
  }

  return anchor instanceof Date ? toLocalIsoDateTime(anchor).slice(0, 10) : anchor;
}

/** Context token of the operand when an aggregation is rewritten as a formula. */
const FORMULA_OPERAND_TOKEN = '[Operand]';

/**
 * Rewrites a `min`/`max` aggregation as the same call in formula form, the shape Fusion sends.
 *
 * The aggregation form has one `level`, which the filter level overwrites, so the server would
 * aggregate the filter over the filter-level column, `MIN(<year>)` for a min over days. In the
 * formula form the operand keeps its own level inside `context` and the top-level `level` is left
 * to the filter alone.
 *
 * Only a date measure is rewritten. A saved filter is rebuilt without the guards, so it can hold
 * any measure, and that one is sent as it always was.
 *
 * @param measure - Measure this filter carries.
 * @returns The measure as a formula, or the measure itself when it is not a date aggregation.
 * @internal
 */
function asFormulaMeasure(measure: Measure): Measure {
  if (!isDimensionalBaseMeasure(measure) || !isDateMeasure(measure)) {
    return measure;
  }

  const agg = DimensionalBaseMeasure.aggregationToJAQL(measure.aggregation);

  return new DimensionalCalculatedMeasure(measure.name, `${agg}(${FORMULA_OPERAND_TOKEN})`, {
    [FORMULA_OPERAND_TOKEN]: measure.attribute,
  });
}

/**
 * Builds the item for `DateMeasureMembersFilter` and `DateMeasureRelativeFilter`: the measure keys,
 * in formula form, plus the filter's own level.
 *
 * @param item - Item the base filter produced.
 * @param measure - Measure this filter carries.
 * @returns The same item, carrying the measure keys and the filter's own level.
 * @internal
 */
function withMeasureOnFilterItem(item: AnyObject, measure: Measure): AnyObject {
  // `jaql(true)` returns the inner object with no `jaql` wrapper. Re-wrap it so the writes below
  // use one path, then hand back what the caller passed.
  const wrapper = item.jaql ? item : { jaql: item };
  const { level, dateTimeLevel, bucket } = wrapper.jaql;

  applyMeasureJaqlKeys(wrapper, asFormulaMeasure(measure));
  // the base filter restores `agg` from the original filter jaql before these keys are written,
  // and beside a formula the server would read it as the aggregation
  if (wrapper.jaql.formula) {
    delete wrapper.jaql.agg;
  }
  applyFilterLevel(wrapper, level, dateTimeLevel, bucket);

  return item;
}

/**
 * Refuses a measure that is not a date measure, and a level from a different dimension than the
 * measure's.
 *
 * @param measure - Measure this filter carries.
 * @param levelAttribute - Level the caller asked the filter to match at.
 * @throws TranslatableError `errors.filter.dateMeasure.notADateMeasure` when the measure is not a
 * date measure.
 * @throws TranslatableError `errors.filter.dateMeasure.levelDimensionMismatch` when the level
 * belongs to a different dimension than the measure.
 * @internal
 */
function guardMeasureFilterLevel(measure: Measure, levelAttribute: LevelAttribute): void {
  if (!isDateMeasure(measure)) {
    throw new TranslatableError('errors.filter.dateMeasure.notADateMeasure', {
      measure: measure.name,
      level: levelAttribute.granularity,
    });
  }

  const measureDimension = getDateMeasureAttribute(measure)?.expression;
  const levelDimension = levelAttribute.expression;

  // skipped, not refused, when either side is unresolvable, so a custom dimension cannot start
  // throwing; the measure side is unreachable today because isDateMeasure already resolved it
  if (!measureDimension || !levelDimension || measureDimension === levelDimension) {
    return;
  }

  throw new TranslatableError('errors.filter.dateMeasure.levelDimensionMismatch', {
    measure: measure.name,
    level: levelAttribute.granularity,
    levelDimension,
    measureDimension,
  });
}

/**
 * The shape `measureFilterJaql` needs, satisfied by `DateMeasureMembersFilter` and
 * `DateMeasureRelativeFilter`.
 */
type MeasureBearingFilter = { config: CompleteBaseFilterConfig; measure: Measure };

/**
 * Builds the jaql both measure filters answer with.
 *
 * @param filter - Filter being serialized.
 * @param baseItem - Returns the item the dimension class it extends would produce; a callback
 * because only the subclass can call its own `super`.
 * @param nested - Whether the item is nested inside another filter.
 * @returns The scope item, or the empty one when the filter is disabled.
 * @internal
 */
function measureFilterJaql(
  filter: MeasureBearingFilter,
  baseItem: () => AnyObject,
  nested?: boolean,
): AnyObject {
  return filter.config.disabled
    ? AbstractFilter.disabledJaql(nested)
    : withMeasureOnFilterItem(baseItem(), filter.measure);
}

/**
 * A members filter on the values a measure answers with, rather than on a dimension's own values.
 *
 * @internal
 */
export class DateMeasureMembersFilter extends MembersFilter {
  /**
   * @internal
   */
  readonly __serializable: string = 'DateMeasureMembersFilter';

  readonly measure: Measure;

  constructor(
    measure: Measure,
    levelAttribute: LevelAttribute,
    members?: (string | Date)[],
    config?: MembersFilterConfig,
    composeCode?: string,
    skipGuards = false,
  ) {
    super(
      levelAttribute,
      members?.map(toMeasureMember),
      config,
      composeCode,
      FilterTypes.dateMeasureMembers,
    );

    if (!skipGuards) {
      guardMeasureFilterLevel(measure, levelAttribute);
    }

    this.measure = measure;
  }

  /**
   * Level the members are matched at, which is not the measure's own operand level.
   *
   * @returns The level attribute the filter matches at.
   */
  get level(): LevelAttribute {
    return this.attribute as LevelAttribute;
  }

  /**
   * Gets the element's ID.
   *
   * @returns The id, prefixed with the measure so two filters on one level stay distinct.
   */
  get id(): string {
    return `${this.measure.id}_${super.id}`;
  }

  /**
   * Gets a serializable representation of the element.
   *
   * @returns The serialized filter, carrying the measure it holds.
   */
  serialize(): JSONObject {
    return { ...super.serialize(), measure: this.measure.serialize() };
  }

  /**
   * Gets JAQL representing this Filter instance.
   *
   * @param nested - Whether the item is nested inside another filter.
   * @returns The scope item this filter produces.
   */
  jaql(nested?: boolean | undefined) {
    return measureFilterJaql(this, () => super.jaql(nested), nested);
  }
}

/**
 * A relative period filter on the values a measure answers with, rather than on a dimension's own
 * values.
 *
 * @internal
 */
export class DateMeasureRelativeFilter extends RelativeDateFilter {
  /**
   * @internal
   */
  readonly __serializable: string = 'DateMeasureRelativeFilter';

  readonly measure: Measure;

  constructor(
    measure: Measure,
    levelAttribute: LevelAttribute,
    offset: number,
    count: number,
    operator?: typeof DateOperators.Last | typeof DateOperators.Next,
    anchor?: Date | string,
    config?: BaseFilterConfig,
    composeCode?: string,
    skipGuards = false,
  ) {
    super(
      levelAttribute,
      offset,
      count,
      operator,
      toMeasureAnchor(anchor),
      config,
      composeCode,
      FilterTypes.dateMeasureRelative,
    );

    if (!skipGuards) {
      guardMeasureFilterLevel(measure, levelAttribute);
    }

    this.measure = measure;
  }

  /**
   * Gets the element's ID.
   *
   * @returns The id, prefixed with the measure so two filters on one level stay distinct.
   */
  get id(): string {
    return `${this.measure.id}_${super.id}`;
  }

  /**
   * Gets a serializable representation of the element.
   *
   * @returns The serialized filter, carrying the measure it holds.
   */
  serialize(): JSONObject {
    return { ...super.serialize(), measure: this.measure.serialize() };
  }

  /**
   * Gets JAQL representing this Filter instance.
   *
   * @param nested - Whether the item is nested inside another filter.
   * @returns The scope item this filter produces.
   */
  jaql(nested?: boolean | undefined) {
    return measureFilterJaql(this, () => super.jaql(nested), nested);
  }
}

/**
 * @internal
 */
export class CustomFilter extends AbstractFilter {
  /**
   * @internal
   */
  readonly __serializable: string = 'CustomFilter';

  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- published API type; typing it is a breaking change
  readonly jaqlExpression: any;

  constructor(att: Attribute, jaql: unknown, config?: BaseFilterConfig, composeCode?: string) {
    super(att, FilterTypes.advanced, config, composeCode);
    // filterType is not part of the filter JAQL. Drop it from a copy, so the caller's object
    // keeps it
    this.jaqlExpression = omit(jaql as object, 'filterType');
  }

  /**
   * Gets the element's ID.
   *
   * @returns The id of this filter.
   */
  get id(): string {
    return `custom_${this.attribute.id}_${this.config.guid}`;
  }

  /**
   * Gets JAQL representing this Filter instance.
   *
   * @returns The JAQL expression the filter was created with, without its `filterType`.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- published API type; typing it is a breaking change
  filterJaql(): any {
    return this.jaqlExpression;
  }

  /**
   * Gets a serializable representation of the element.
   *
   * @returns The base filter fields plus the raw `jaqlExpression`.
   */
  serialize(): JSONObject {
    const result = super.serialize();
    result.jaqlExpression = this.jaqlExpression;

    return result;
  }
}

/**
 * Checks if a filter is a CustomFilter.
 *
 * @param filter - The filter to check.
 * @returns `true` when the filter is a `CustomFilter`, judged by its `__serializable` tag.
 * @internal
 */
export function isCustomFilter(filter: Filter & AnyObject): filter is CustomFilter {
  return Boolean(filter) && filter.__serializable === 'CustomFilter';
}

/**
 * Checks if a filter is a MembersFilter.
 *
 * @param filter - The filter to check.
 * @returns `true` when the filter is a `MembersFilter`, judged by its `__serializable` tag.
 * @internal
 */
export function isMembersFilter(filter: Filter & AnyObject): filter is MembersFilter {
  return filter && filter.__serializable === 'MembersFilter';
}

/**
 * Checks if a filter is a NumericFilter.
 *
 * @param filter - The filter to check.
 * @returns `true` when the filter is a `NumericFilter`, judged by its `__serializable` tag.
 * @internal
 */
export function isNumericFilter(filter: Filter & AnyObject): filter is NumericFilter {
  return filter && filter.__serializable === 'NumericFilter';
}

/**
 * Checks if a filter is a DateMeasureMembersFilter.
 *
 * @param filter - The filter to check.
 * @returns Whether the filter is a DateMeasureMembersFilter.
 * @internal
 */
export function isDateMeasureMembersFilter(
  filter: Filter & AnyObject,
): filter is DateMeasureMembersFilter {
  return filter && filter.__serializable === 'DateMeasureMembersFilter';
}

/**
 * Checks if a filter is a DateMeasureRelativeFilter.
 *
 * @param filter - The filter to check.
 * @returns Whether the filter is a DateMeasureRelativeFilter.
 * @internal
 */
export function isDateMeasureRelativeFilter(
  filter: Filter & AnyObject,
): filter is DateMeasureRelativeFilter {
  return filter && filter.__serializable === 'DateMeasureRelativeFilter';
}

/**
 * Checks if a filter is a RankingFilter.
 *
 * @param filter - The filter to check.
 * @returns `true` when the filter is a `RankingFilter`, judged by its `__serializable` tag.
 * @internal
 */
export function isRankingFilter(filter: Filter & AnyObject): filter is RankingFilter {
  return filter && filter.__serializable === 'RankingFilter';
}

/**
 * Checks if a filter is a MeasureRankingFilter.
 *
 * @param filter - The filter to check.
 * @returns `true` when the filter is a `MeasureRankingFilter`, judged by its `__serializable`
 * tag.
 * @internal
 */
export function isMeasureRankingFilter(filter: Filter & AnyObject): filter is MeasureRankingFilter {
  return filter && filter.__serializable === 'MeasureRankingFilter';
}

/**
 * Checks if a filter is a MeasureFilter.
 *
 * @param filter - The filter to check.
 * @returns `true` when the filter is a `MeasureFilter`, judged by its `__serializable` tag.
 * @internal
 */
export function isMeasureFilter(filter: Filter & AnyObject): filter is MeasureFilter {
  return filter && filter.__serializable === 'MeasureFilter';
}

/**
 * Checks if a filter is a ExcludeFilter.
 *
 * @param filter - The filter to check.
 * @returns `true` when the filter is an `ExcludeFilter`, judged by its `__serializable` tag.
 * @internal
 */
export function isExcludeFilter(filter: Filter & AnyObject): filter is ExcludeFilter {
  return filter && filter.__serializable === 'ExcludeFilter';
}

/**
 * Checks if a filter is a LogicalAttributeFilter.
 *
 * @param filter - The filter to check.
 * @returns `true` when the filter is a `LogicalAttributeFilter`, judged by its `__serializable`
 * tag.
 * @internal
 */
export function isLogicalAttributeFilter(
  filter: Filter & AnyObject,
): filter is LogicalAttributeFilter {
  return filter && filter.__serializable === 'LogicalAttributeFilter';
}

/**
 * Checks if a filter is a CascadingFilter.
 *
 * @param filter - The filter to check.
 * @returns `true` when the filter is a `CascadingFilter`, judged by its `__serializable` tag.
 * @internal
 */
export function isCascadingFilter(filter: Filter & AnyObject): filter is CascadingFilter {
  return filter && filter.__serializable === 'CascadingFilter';
}

/**
 * Checks if a filter is a RelativeDateFilter.
 *
 * @param filter - The filter to check.
 * @returns `true` when the filter is a `RelativeDateFilter`, judged by its `__serializable`
 * tag.
 * @internal
 */
export function isRelativeDateFilter(filter: Filter & AnyObject): filter is RelativeDateFilter {
  return filter && filter.__serializable === 'RelativeDateFilter';
}

/**
 * Checks if a filter is a TextFilter.
 *
 * @param filter - The filter to check.
 * @returns `true` when the filter is a `TextFilter`, judged by its `__serializable` tag.
 * @internal
 */
export function isTextFilter(filter: Filter & AnyObject): filter is TextFilter {
  return filter && filter.__serializable === 'TextFilter';
}

/**
 * Checks if a filter is a DateRangeFilter.
 *
 * @param filter - The filter to check.
 * @returns `true` when the filter is a `DateRangeFilter`, judged by its `__serializable` tag.
 * @internal
 */
export function isDateRangeFilter(filter: Filter & AnyObject): filter is DateRangeFilter {
  return filter && filter.__serializable === 'DateRangeFilter';
}

/**
 * Checks if a filter is an EmptyFilter.
 *
 * @param filter - The filter to check.
 * @returns Whether the filter is an EmptyFilter.
 * @internal
 */
export function isEmptyFilter(filter: Filter & AnyObject): filter is EmptyFilter {
  return filter && filter.__serializable === 'EmptyFilter';
}

/* A saved config keeps its backgroundFilter as plain JSON, and `jaql()` calls `filterJaql()` on it,
   so it has to be a Filter again before the rebuilt filter is ever used. `createFilter` reads no
   config for a members filter, so the saved one is laid back on, or an exclude would turn include.
   That saved config is JSON too, so a background filter of its own is rebuilt the same way. */
function withRebuiltBackgroundFilter(config: AnyObject | undefined): AnyObject | undefined {
  if (!config?.backgroundFilter) {
    return config;
  }

  const saved = config.backgroundFilter;
  const backgroundFilter = createFilter(saved);
  if (saved.config) {
    backgroundFilter.config = {
      ...backgroundFilter.config,
      ...withRebuiltBackgroundFilter(saved.config),
    };
  }

  return { ...config, backgroundFilter };
}

/** The fields of a serialized filter that {@link createFilter} reads, per filter type. */
type FilterJson =
  | {
      filterType: typeof FilterTypes.logicalAttribute;
      filters: unknown[];
      operator: string;
    }
  | { filterType: typeof FilterTypes.members; attribute: unknown; members?: string[] }
  | { filterType: typeof FilterTypes.exclude; filter: unknown; input?: FilterJson }
  | {
      filterType: typeof FilterTypes.measure;
      attribute: unknown;
      measure: unknown;
      operatorA?: string;
      valueA?: number | string | Date;
      operatorB?: string;
      valueB?: number | string | Date;
    }
  | {
      filterType: typeof FilterTypes.ranking;
      attribute: unknown;
      measure: unknown;
      operator: string;
      count: number;
    }
  | {
      filterType: typeof FilterTypes.measureRanking;
      measure: unknown;
      operator: string;
      count: number;
    }
  | {
      filterType: typeof FilterTypes.numeric;
      attribute: unknown;
      operatorA?: string;
      valueA?: number;
      operatorB?: string;
      valueB?: number;
    }
  | { filterType: typeof FilterTypes.text; attribute: unknown; operatorA: string; valueA: string }
  | { filterType: typeof FilterTypes.empty; attribute: unknown; not?: boolean }
  | {
      filterType: typeof FilterTypes.relativeDate;
      attribute: unknown;
      offset: number;
      count: number;
      operator?: typeof DateOperators.Last | typeof DateOperators.Next;
      anchor?: Date | string;
    }
  | {
      filterType: typeof FilterTypes.dateMeasureMembers;
      measure: unknown;
      attribute: unknown;
      members?: (string | Date)[];
      config?: AnyObject;
    }
  | {
      filterType: typeof FilterTypes.dateMeasureRelative;
      measure: unknown;
      attribute: unknown;
      offset: number;
      count: number;
      operator?: typeof DateOperators.Last | typeof DateOperators.Next;
      anchor?: Date | string;
      config?: BaseFilterConfig;
    }
  | {
      filterType: typeof FilterTypes.dateRange;
      attribute: unknown;
      valueA?: Date | string;
      valueB?: Date | string;
      operatorA?: string;
      operatorB?: string;
    }
  | { filterType: typeof FilterTypes.cascading | typeof FilterTypes.advanced };

/**
 * Recreates a filter from the JSON its `serialize()` method produced, recursing into nested
 * filters.
 *
 * @param json - Filter JSON representation.
 * @returns A new filter of the serialized type. Only the date measure filters restore the saved
 * `config`; the others get the default config.
 * @throws TranslatableError `errors.filter.unsupportedType` when the filter type cannot be
 * recreated, such as `cascading` or `advanced`.
 * @internal
 */
export function createFilter(json: unknown): Filter {
  const j = json as FilterJson;
  switch (j.filterType) {
    case FilterTypes.logicalAttribute:
      return new LogicalAttributeFilter(
        j.filters.map((f) => createFilter(f)),
        j.operator,
      );

    case FilterTypes.members:
      return new MembersFilter(create(j.attribute) as Attribute, j.members);

    case FilterTypes.exclude:
      return new ExcludeFilter(createFilter(j.filter), j.input && createFilter(j.input));

    case FilterTypes.measure:
      return new MeasureFilter(
        create(j.attribute) as Attribute,
        create(j.measure) as Measure,
        j.operatorA,
        j.valueA,
        j.operatorB,
        j.valueB,
      );

    case FilterTypes.ranking:
      return new RankingFilter(
        create(j.attribute) as Attribute,
        create(j.measure) as Measure,
        j.operator,
        j.count,
      );

    case FilterTypes.measureRanking:
      return new MeasureRankingFilter(
        create(j.measure) as BaseMeasure | CalculatedMeasure,
        j.operator,
        j.count,
      );

    case FilterTypes.numeric:
      return new NumericFilter(
        create(j.attribute) as Attribute,
        j.operatorA,
        j.valueA,
        j.operatorB,
        j.valueB,
      );

    case FilterTypes.text:
      return new TextFilter(create(j.attribute) as Attribute, j.operatorA, j.valueA);

    case FilterTypes.empty:
      return new EmptyFilter(create(j.attribute) as Attribute, j.not);

    case FilterTypes.relativeDate:
      return new RelativeDateFilter(
        create(j.attribute) as LevelAttribute,
        j.offset,
        j.count,
        j.operator,
        j.anchor,
      );

    case FilterTypes.dateMeasureMembers:
      return new DateMeasureMembersFilter(
        create(j.measure) as Measure,
        create(j.attribute) as LevelAttribute,
        j.members,
        withRebuiltBackgroundFilter(j.config),
        undefined,
        true,
      );

    case FilterTypes.dateMeasureRelative:
      return new DateMeasureRelativeFilter(
        create(j.measure) as Measure,
        create(j.attribute) as LevelAttribute,
        j.offset,
        j.count,
        j.operator,
        j.anchor,
        j.config,
        undefined,
        true,
      );

    case FilterTypes.dateRange:
      return new DateRangeFilter(
        create(j.attribute) as LevelAttribute,
        j.valueA,
        j.valueB,
        undefined,
        undefined,
        j.operatorA,
        j.operatorB,
      );
  }

  throw new TranslatableError('errors.filter.unsupportedType', {
    filterType: j.filterType,
  });
}

/**
 * Copies a filter, keeping its class, with some of its fields replaced.
 *
 * @param filter - Filter to copy; it is not changed.
 * @param overrides - Fields to replace in the copy.
 * @returns The copy.
 */
function withOverrides<T extends Filter>(filter: T, overrides: Partial<T>): T {
  const prototype: object | null = Object.getPrototypeOf(filter);
  const copy: T = Object.create(prototype);
  return Object.assign(copy, filter, overrides);
}
