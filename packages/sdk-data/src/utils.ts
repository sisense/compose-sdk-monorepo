import cloneDeep from 'lodash-es/cloneDeep.js';
import mapValues from 'lodash-es/mapValues.js';

import {
  asCalculatedLevelAttribute,
  DimensionalAttribute,
  DimensionalLevelAttribute,
  isDimensionalCalculatedAttribute,
} from './dimensional-model/attributes/attributes.js';
import { readCalculatedDimensionGranularity } from './dimensional-model/attributes/date-level-jaql.js';
import * as attributeFactory from './dimensional-model/attributes/factory.js';
import { isCascadingFilter } from './dimensional-model/filters/filters.js';
import { createFilterFromJaqlInternal } from './dimensional-model/filters/utils/filter-from-jaql-util.js';
import type {
  FilterJaqlInternal,
  JaqlDataSource,
  JaqlDataSourceForDto,
  RankingFilterJaql,
} from './dimensional-model/filters/utils/types.js';
import type {
  Attribute,
  AttributeContext,
  BaseMeasure,
  CalculatedMeasure,
  Filter,
  FilterRelations,
  FilterRelationsJaql,
  FilterRelationsJaqlIdNode,
  FilterRelationsJaqlNode,
  FilterRelationsNode,
  LevelAttribute,
  MeasureContext,
  SortDirection,
} from './dimensional-model/interfaces.js';
import * as measureFactory from './dimensional-model/measures/factory.js';
import {
  DimensionalBaseMeasure,
  isDimensionalCalculatedMeasure,
} from './dimensional-model/measures/measures.js';
import { isDatetime, isNumber } from './dimensional-model/simple-column-types.js';
import type {
  AggregationType,
  BaseJaql,
  FilterJaql,
  FormulaJaql,
  Jaql,
  MetadataItemJaql,
} from './dimensional-model/types.js';
import {
  AggregationTypes,
  CALCULATED_DIMENSION_JAQL_TYPE,
  DateLevels,
  isCalculatedAttributeDataType,
  JaqlSortDirection,
  MetadataTypes,
  Sort,
} from './dimensional-model/types.js';
import type { DataSource, DataSourceInfo } from './interfaces.js';

/**
 * Generates a cryptographically secure random number between 0 and 1.
 * Uses Web Crypto API which is available in both browser and Node.js environments.
 *
 * @returns A random number between 0 (inclusive) and 1 (exclusive).
 * @internal
 */
export function secureRandom(): number {
  // Use Web Crypto API for cryptographically secure random numbers
  // Available in both browser and Node.js (Node.js 15.0.0+)
  const array = new Uint32Array(1);
  crypto.getRandomValues(array);
  // Convert to 0-1 range by dividing by max Uint32 value
  return array[0] / (0xffffffff + 1);
}

/**
 * Generates a random short ID, such as a filter `guid`. This is not an RFC 4122 UUID: the result is
 * uppercase hex digits with a `-` at every fifth index (5, 10, 15, …), for example
 * `3F9A1-0C7E-B254-6D8A` at the default length. Uses cryptographically secure random numbers and
 * keeps calls to the generator down by drawing several hex digits from each one.
 *
 * @param len - Length of the generated ID, dashes included; `0` or omitted means 20.
 * @returns The generated ID.
 * @internal
 */
export const guidFast = function (len?: number) {
  if (!len) {
    len = 20;
  }

  const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'.split('');
  const uuid = new Array(len);
  let rnd = 0;
  let r;

  for (let i = 0; i < len; i += 1) {
    if (i > 0 && i % 5 == 0) {
      uuid[i] = '-';
      continue;
    }

    if (rnd <= 0x02) {
      rnd = (0x2000000 + secureRandom() * 0x1000000) | 0;
    }

    r = rnd & 0xf;
    rnd = rnd >> 4;
    uuid[i] = chars[i == 19 ? (r & 0x3) | 0x8 : r];
  }
  return uuid.join('');
};

/**
 * Function to separate list of filters from the provided relation and get logical relations for jaql.
 *
 * @param filterRelations - A filter list, a filter relations tree, or `undefined`.
 * @returns Both fields `undefined` for `undefined`, and the list as `filters` with no `relations`
 *   for a filter list. For a relations tree, it works on a deep copy (the input is not mutated) and
 *   returns the distinct filters the tree references, cascading filters expanded into their member
 *   filters, plus the tree with each filter replaced by an `{ instanceid }` node holding its guid,
 *   each cascading filter by an `AND` chain of its members, and `composeCode` dropped. The
 *   returned filters are copies, not the input instances.
 * @internal
 */
export const getFilterListAndRelationsJaql = (
  filterRelations: FilterRelations | Filter[] | undefined,
): { filters: Filter[] | undefined; relations: FilterRelationsJaql | undefined } => {
  if (!filterRelations) {
    return { filters: undefined, relations: undefined };
  }
  if (Array.isArray(filterRelations)) {
    return { filters: filterRelations, relations: undefined };
  }
  const filters = new Set<Filter>();

  function traverseCascade(cascade: Filter[]): FilterRelationsJaqlNode {
    const [firstFilter, ...restFilters] = cascade;
    filters.add(firstFilter);
    if (!restFilters.length) {
      return traverse({ instanceid: firstFilter.config.guid }) as FilterRelationsJaqlIdNode;
    }
    const left = traverse(firstFilter) as FilterRelationsJaqlNode;
    const right = traverseCascade(restFilters);
    return { left, right, operator: 'AND' };
  }

  function traverse(
    node: FilterRelationsNode | FilterRelationsJaqlNode,
  ): FilterRelationsNode | FilterRelationsJaqlNode {
    if (!node) return node;

    if (isFilter(node)) {
      if (isCascadingFilter(node)) {
        return traverseCascade(node.filters);
      }

      filters.add(node);
      return { instanceid: node.config.guid };
    } else {
      if ('left' in node) {
        node.left = traverse(node.left);
      }
      if ('right' in node) {
        node.right = traverse(node.right);
      }
      if ('composeCode' in node) {
        delete node.composeCode;
      }
      return node;
    }
  }

  // Create a deep copy of filterRelations to avoid mutation
  const copiedFilterRelations = cloneDeep(filterRelations);

  const relations = traverse(copiedFilterRelations) as FilterRelationsJaql;

  return { filters: Array.from(filters), relations };
};

/**
 * Checks whether a value is a {@link Filter} (an object whose `config` carries a `guid`).
 *
 * @param node - The value to check, for example a filter relations node.
 * @returns True when the value is a filter.
 * @internal
 */
export function isFilter(node: unknown): node is Filter {
  return (
    typeof node === 'object' &&
    node !== null &&
    'config' in node &&
    typeof node.config === 'object' &&
    node.config !== null &&
    'guid' in node.config
  );
}

/**
 * Gets the name of the data source.
 *
 * @param dataSource - A data source name, or a data source info object.
 * @returns The name itself, or the `title` of a data source info object.
 * @internal
 */
export function getDataSourceName(dataSource: DataSource): string {
  return typeof dataSource === 'string' ? dataSource : dataSource.title;
}

/**
 * Returns the Fusion `fullname` when the data source carries one.
 *
 * @param dataSource - The data source to read the full name from.
 * @returns The Fusion `fullname` if present on a {@link DataSourceInfo}; otherwise `undefined`.
 * @internal
 */
export function getDataSourceFullName(dataSource: DataSource): string | undefined {
  return isDataSourceInfo(dataSource) ? dataSource.fullname : undefined;
}

/**
 * Encodes a Fusion datasource path for use in a URL path segment while preserving `/`.
 * Encodes spaces and `:` (e.g. `live:Title` → `live%3ATitle`, `LocalHost/A B` → `LocalHost/A%20B`).
 *
 * @param path - The datasource path to encode.
 * @returns The path with each `/`-separated segment URI-encoded.
 * @internal
 */
export function encodeDataSourcePath(path: string): string {
  return path
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

/**
 * Checks if the provided 'dataSource' is a data source info structure that contains more than just the data source name.
 *
 * @param dataSource - A data source name, or a data source info object.
 * @returns `true` when `dataSource` is an object carrying both `type` and `title`; `false` for a
 *   plain name.
 * @internal
 */
export function isDataSourceInfo(dataSource: DataSource): dataSource is DataSourceInfo {
  return typeof dataSource === 'object' && 'type' in dataSource && 'title' in dataSource;
}

/**
 * Converts a JaqlDataSource to DataSource.
 *
 * @param jaqlDataSource - The data source as a JAQL query describes it.
 * @returns A data source info object with the same `id`, `address`, `title` and, when set,
 *   `fullname`; its `type` is `live` when `live` is set and `elasticube` otherwise.
 * @internal
 */
export function convertDataSource(jaqlDataSource: JaqlDataSource): DataSource {
  return {
    id: jaqlDataSource.id,
    address: jaqlDataSource.address,
    title: jaqlDataSource.title,
    type: jaqlDataSource.live ? 'live' : 'elasticube',
    ...(jaqlDataSource.fullname !== undefined ? { fullname: jaqlDataSource.fullname } : {}),
  };
}

/**
 * Converts a DataSource to a description of data source used in JAQL.
 *
 * @param dataSource - A data source name, or a data source info object.
 * @returns Only the `title` and the `live` flag, which is `true` for a `live` data source info and
 *   `false` for anything else, including a plain name.
 * @internal
 */
export function convertJaqlDataSource(dataSource: DataSource): JaqlDataSource {
  return isDataSourceInfo(dataSource)
    ? {
        title: dataSource.title,
        live: dataSource.type === 'live',
      }
    : {
        title: dataSource,
        live: false,
      };
}

/**
 * Converts a DataSource to JaqlDataSourceForDto.
 *
 * @param dataSource - A data source name, or a data source info object.
 * @returns For a data source info, its `title`, `live` flag, `id` (`''` when missing) and
 *   `address`; for a plain name, only that name as `title` and an empty `id`.
 * @internal
 */
export function convertJaqlDataSourceForDto(dataSource: DataSource): JaqlDataSourceForDto {
  if (isDataSourceInfo(dataSource)) {
    return {
      title: dataSource.title,
      live: dataSource.type === 'live',
      id: dataSource.id ?? '',
      address: dataSource.address,
    };
  } else {
    return {
      title: dataSource,
      id: '',
    };
  }
}

/**
 * Converts a string to a Sort enum.
 *
 * @param sort - The string to convert.
 * @returns The converted Sort enum.
 * @internal
 */
export function convertSort(sort?: string) {
  if (sort) {
    return sort === 'asc' ? Sort.Ascending : Sort.Descending;
  } else {
    return Sort.None;
  }
}

/**
 * Converts a SortDirection to a Sort enum.
 *
 * @param sortDirection - The SortDirection to convert.
 * @returns The converted Sort enum.
 * @internal
 */
export function convertSortDirectionToSort(sortDirection: SortDirection): Sort {
  switch (sortDirection) {
    case 'sortAsc':
      return Sort.Ascending;
    case 'sortDesc':
      return Sort.Descending;
    default:
      return Sort.None;
  }
}

/**
 * Converts Sort enum to SortDirection string.
 *
 * @param sort - Sort enum value.
 * @returns SortDirection string.
 * @internal
 */
export function convertSortToSortDirection(sort: Sort): SortDirection {
  switch (sort) {
    case Sort.Ascending:
      return 'sortAsc';
    case Sort.Descending:
      return 'sortDesc';
    default:
      return 'sortNone';
  }
}

/**
 * Creates a filter from a JAQL object.
 *
 * @param jaql - The filter JAQL object.
 * @param instanceid - Optional instance ID.
 * @param disabled - Optional disabled flag.
 * @param locked - Optional locked flag.
 * @returns - The created Filter object.
 * @internal
 */
export const createFilterFromJaql = (
  jaql: FilterJaql,
  instanceid?: string,
  disabled = false,
  locked = false,
): Filter => {
  // translation logic is based on FilterJaqlInternal type (from internal modern-analytics-filters)
  // TODO reconcile FilterJaql and FilterJaqlInternal
  const hasBackgroundFilter = jaql.filter.filter && !('turnedOff' in jaql.filter.filter);

  const guid = instanceid || guidFast();

  const filter = createFilterFromJaqlInternal(jaql as FilterJaqlInternal, guid);
  // Fusion saves the filter tile expand state in the JAQL
  const collapsedConfig = jaql.collapsed === undefined ? {} : { collapsed: jaql.collapsed };

  filter.config = {
    ...filter.config,
    ...collapsedConfig,
    originalFilterJaql: jaql,
    disabled,
    locked,
  };

  if (hasBackgroundFilter) {
    const backgroundFilter = createFilterFromJaqlInternal(
      {
        ...jaql,
        filter: jaql.filter.filter,
      } as FilterJaqlInternal,
      `${instanceid}-bg`,
    );
    filter.config = { ...filter.config, backgroundFilter };
  }

  return filter;
};

/**
 * Extracts the table and column names from the given expression string.
 *
 * Splits on the LAST dot so table names that carry their own dots (a CSV data
 * source column expression looks like `[till_2035_dates.csv.datetime (Calendar)]`
 * — the table is `till_2035_dates.csv` and the column is `datetime`) resolve
 * correctly. A greedy left-split would take `csv` as the column and drop the
 * real one — visible in derived names like `Days in csv`.
 *
 * @param expression - A bracketed column expression, for example `[Commerce.Revenue]`. The first
 *   and last characters are dropped as brackets without being checked.
 * @returns The `table` (everything before the last dot) and the `column` (everything after it,
 *   with a `(Calendar)` suffix removed); `column` is `''` when the expression has no dot.
 * @internal
 */
export function parseExpression(expression: string) {
  const inner = expression.slice(1, -1);
  const lastDot = inner.lastIndexOf('.');
  const table = lastDot === -1 ? inner : inner.slice(0, lastDot);
  const rawColumn = lastDot === -1 ? '' : inner.slice(lastDot + 1);
  return {
    table,
    column: rawColumn
      ? rawColumn
          // in case of Date we have to remove the (Calendar) part
          .replace('(Calendar)', '')
          .trim()
      : '',
  };
}

/**
 * Retrieves the table value from the attribute.
 *
 * @param attribute - The attribute whose expression to parse.
 * @returns The table part of the attribute's expression, for example `Commerce` for
 *   `[Commerce.Revenue]`.
 * @internal
 */
export function getTableNameFromAttribute(attribute: Attribute) {
  return parseExpression(attribute.expression).table;
}

/**
 * Retrieves the column value from the attribute.
 *
 * @param attribute - The attribute whose expression to parse.
 * @returns The column part of the attribute's expression, for example `Revenue` for
 *   `[Commerce.Revenue]`, or `''` when the expression has no dot.
 * @internal
 */
export function getColumnNameFromAttribute(attribute: Attribute) {
  return parseExpression(attribute.expression).column;
}

/**
 * Gets the sort type based on the jaql sort direction.
 *
 * @param jaqlSort - The jaql sort direction.
 * @returns  The sort direction.
 * @internal
 */
export function getSortType(jaqlSort: `${JaqlSortDirection}` | undefined): SortDirection {
  switch (jaqlSort) {
    case JaqlSortDirection.ASC:
      return 'sortAsc';
    case JaqlSortDirection.DESC:
      return 'sortDesc';
    default:
      return 'sortNone';
  }
}

/**
 * Fields {@link createAttributeHelper} builds an attribute from, usually read from a JAQL
 * object.
 */
type CreateAttributeHelperParams = {
  /** Dimension expression. */
  expression: string;
  /** Data type. */
  dataType: string;
  /** Date granularity. */
  granularity?: string;
  /** Datetime format; ignored for other attributes. Defaults to the granularity's format. */
  format?: string;
  /** Sort. */
  sort?: string;
  /** Attribute title. */
  title?: string;
  /** Panel. */
  panel?: string;
  /** Jaql data source. */
  dataSource?: JaqlDataSource;
  /** Indexed. */
  indexed?: boolean;
  /** Merged. */
  merged?: boolean;
};

/**
 * Creates an attribute or level attribute from the provided parameters.
 *
 * A datetime `dataType` gives a level attribute at `granularity` (years when unset), formatted
 * with `format` or the granularity's default format. Any other type gives a numeric attribute
 * when `dataType` is empty or numeric, and a text attribute otherwise. The attribute is named
 * after the column part of `expression` and titled `title`, or the column name when unset.
 * `sort` is a JAQL direction: `asc` sorts ascending and any other non-empty value descending.
 * `panel` is kept only when it is `columns`.
 *
 * @param params - The attribute definition, usually read from a JAQL object; each field is
 *   described on {@link CreateAttributeHelperParams}.
 * @returns Attribute or level attribute.
 * @internal
 */
export const createAttributeHelper = (
  params: CreateAttributeHelperParams,
): Attribute | LevelAttribute => {
  const {
    expression,
    dataType,
    granularity,
    format,
    sort,
    title,
    panel,
    dataSource,
    indexed,
    merged,
  } = params;
  const column = parseExpression(expression).column;
  const sortEnum = convertSort(sort);
  const identityName = column;
  const resolvedDisplayName = title ?? column;

  const isDataTypeDatetime = dataType !== undefined && isDatetime(dataType);

  if (isDataTypeDatetime) {
    const levelAttribute: LevelAttribute = new DimensionalLevelAttribute(
      identityName,
      expression,
      granularity || DateLevels.Years,
      format ||
        DimensionalLevelAttribute.getDefaultFormatForGranularity(granularity || DateLevels.Years),
      undefined,
      sortEnum,
      dataSource,
      undefined,
      panel,
      indexed,
      merged,
      resolvedDisplayName,
    );

    return levelAttribute;
  }

  const attributeType =
    !dataType || isNumber(dataType) ? MetadataTypes.NumericAttribute : MetadataTypes.TextAttribute;

  const attribute: Attribute = new DimensionalAttribute(
    identityName,
    expression,
    attributeType,
    undefined,
    sortEnum,
    dataSource,
    undefined,
    panel,
    indexed,
    merged,
    resolvedDisplayName,
  );

  return attribute;
};

/**
 * Fields {@link createMeasureHelper} builds a measure from, usually read from a JAQL object.
 */
type CreateMeasureHelperParams = {
  /** Dimension expression. */
  expression: string;
  /** Data type. */
  dataType: string;
  /** Aggregation function. */
  agg: string;
  /** Date granularity. */
  granularity?: string;
  /** Format. */
  format?: string;
  /** Sort of the underlying attribute. The returned measure is not sorted. */
  sort?: string;
  /** Measure title. */
  title?: string;
  /** Jaql data source. */
  dataSource?: JaqlDataSource;
  /** Indexed. */
  indexed?: boolean;
  /** Merged. */
  merged?: boolean;
};

/**
 * Creates a measure from the provided parameters.
 *
 * The aggregated attribute is built by {@link createAttributeHelper} from the same fields, so
 * `format` also becomes its datetime format. `agg` is a JAQL aggregation such as `sum` or
 * `countduplicates`; an unknown one, and `stdevp`, `varp` and `mode`, fall back to sum. The
 * measure is named `title`, or the aggregation and the column name when unset, for example
 * `sum Revenue`.
 *
 * @param params - The measure definition, usually read from a JAQL object; each field is
 *   described on {@link CreateMeasureHelperParams}.
 * @returns Measure.
 * @internal
 */
export const createMeasureHelper = (params: CreateMeasureHelperParams): BaseMeasure => {
  const {
    expression,
    dataType,
    agg,
    granularity,
    format,
    sort,
    title,
    dataSource,
    indexed,
    merged,
  } = params;
  const attribute = createAttributeHelper({
    expression,
    dataType,
    granularity,
    format,
    sort,
    title,
    dataSource,
    indexed,
    merged,
  });

  const tranformedAgg = DimensionalBaseMeasure.aggregationFromJAQL(agg);
  const column = parseExpression(expression).column;
  const updatedTitle = title ?? `${tranformedAgg} ${column}`;

  return createMeasureByAggType(tranformedAgg, attribute, updatedTitle, format);
};

/**
 * Creates a measure that aggregates the given attribute with the given aggregation type, using
 * the matching `measureFactory` builder. An aggregation type it does not recognise falls back to
 * `sum`.
 *
 * @param agg - Aggregation type.
 * @param attribute - Attribute to aggregate.
 * @param updatedTitle - Measure name.
 * @param format - Numeral.js format string.
 * @returns The measure.
 * @internal
 */
export function createMeasureByAggType(
  agg: AggregationType,
  attribute: Attribute | LevelAttribute,
  updatedTitle?: string,
  format?: string,
): BaseMeasure {
  switch (agg) {
    case AggregationTypes.Sum:
      return measureFactory.sum(attribute, updatedTitle, format);

    case AggregationTypes.Average:
      return measureFactory.avg(attribute, updatedTitle, format);

    case AggregationTypes.Min:
      return measureFactory.min(attribute, updatedTitle, format);

    case AggregationTypes.Max:
      return measureFactory.max(attribute, updatedTitle, format);

    case AggregationTypes.Count:
      return measureFactory.count(attribute, updatedTitle, format);

    case AggregationTypes.CountDistinct:
      return measureFactory.countDistinct(attribute, updatedTitle, format);

    case AggregationTypes.Median:
      return measureFactory.median(attribute, updatedTitle, format);

    case AggregationTypes.Variance:
      return measureFactory.aggregate(attribute, AggregationTypes.Variance, updatedTitle, format);

    case AggregationTypes.StandardDeviation:
      return measureFactory.aggregate(
        attribute,
        AggregationTypes.StandardDeviation,
        updatedTitle,
        format,
      );

    case AggregationTypes.StandardDeviationPop:
      return measureFactory.stdevp(attribute, updatedTitle, format);

    case AggregationTypes.VariancePop:
      return measureFactory.varp(attribute, updatedTitle, format);

    case AggregationTypes.Mode:
      return measureFactory.mode(attribute, updatedTitle, format);

    default:
      return measureFactory.sum(attribute, updatedTitle, format);
  }
}

/**
 * Creates a measure from the provided parameters.
 *
 * @param jaql - The formula jaql to build the measure from.
 * @param datetimeFormat - Mask the saved widget carried, applied when the formula answers with a date.
 * @returns Calculated measure.
 * @internal
 */
export const createCalculatedMeasureHelper = (
  jaql: FormulaJaql,
  datetimeFormat?: string,
): CalculatedMeasure => {
  const context: MeasureContext = mapValues(jaql.context ?? {}, (jaqlContextValue) => {
    if (typeof jaqlContextValue === 'string') {
      return jaqlContextValue;
    }
    return jaqlContextValue && createDimensionalElementFromJaql(jaqlContextValue);
  });

  // The saved Fusion mask only makes sense on a date formula. On any other one it would land in
  // `format.number`, where a date pattern means nothing.
  const savedMask = jaql.datatype && isDatetime(jaql.datatype) ? datetimeFormat : undefined;
  const measure = measureFactory.customFormula(
    jaql.title,
    jaql.formula,
    context,
    savedMask,
    jaql.description,
  );

  // Fusion stamps the datatype at save time. When present it says the formula answers with a
  // date, so it has to survive ingest; a bare `MIN`/`MAX` formula is read as one without it.
  const typed =
    jaql.datatype && isDimensionalCalculatedMeasure(measure)
      ? measure.withDatatype(jaql.datatype)
      : measure;

  // Apply sort if present in the JAQL
  if (jaql.sort) {
    const sortEnum = convertSort(jaql.sort);
    return typed.sort(sortEnum) as CalculatedMeasure;
  }

  return typed;
};

/**
 * Aggregation and measure functions, including time-based ones such as YTDSum, Growth and
 * PastYear. A formula calling one is a measure, not a calculated dimension.
 */
const AGGREGATION_FUNCTION =
  /\b(?:SUM|AVG|COUNT|DUPCOUNT|MIN|MAX|MEDIAN|MODE|STDEV|STDEVP|VAR|VARP|PERCENTILE|QUARTILE|RANK|CONTRIBUTION|RSUM|RAVG|PREV|NEXT|(?:YTD|QTD|MTD|WTD)\w*|GROWTH\w*|PAST\w*|DIFF\w*)\s*\(/i;

/** Column references and string literals, removed before looking for function names. */
const REFERENCES_AND_STRINGS = /\[[^\]]*\]|'[^']*'|"[^"]*"/g;

/**
 * Tells whether a context entry is a measure: it is typed as one, has an aggregation, its formula calls an
 * aggregation or measure function, or an entry in its context does, at any depth.
 *
 * @param entry - A JAQL context entry.
 * @returns True when the entry is or contains a measure.
 */
const isMeasureEntry = (entry: object): boolean => {
  if ('type' in entry && entry.type === 'measure') return true;
  if ('agg' in entry && entry.agg) return true;
  const formula = 'formula' in entry ? entry.formula : undefined;
  if (
    typeof formula === 'string' &&
    AGGREGATION_FUNCTION.test(formula.replace(REFERENCES_AND_STRINGS, ''))
  ) {
    return true;
  }
  const context = 'context' in entry ? entry.context : undefined;
  return (
    !!context &&
    typeof context === 'object' &&
    Object.values(context).some(
      (value) => !!value && typeof value === 'object' && isMeasureEntry(value),
    )
  );
};

/**
 * Marks an untyped, non-aggregating formula in a calculated dimension's context, such as a
 * shared formula, as a nested calculated dimension. Fusion leaves its type unset.
 *
 * @param entry - A JAQL context entry of a calculated dimension.
 * @returns The entry, typed as a calculated dimension when it is one.
 * @internal
 */
export const asCalculatedDimensionContextEntry = <T extends object>(entry: T): T => {
  const formula = 'formula' in entry ? entry.formula : undefined;
  const isUntypedFormula =
    typeof formula === 'string' &&
    !('type' in entry && entry.type) &&
    !('agg' in entry && entry.agg);
  if (!isUntypedFormula) return entry;
  return isMeasureEntry(entry) ? entry : { ...entry, type: CALCULATED_DIMENSION_JAQL_TYPE };
};

/**
 * Creates a calculated attribute (a calculated dimension) from the provided JAQL.
 *
 * @param jaql - The calculated dimension JAQL.
 * @param datetimeFormat - Mask the saved widget carried for the level of a datetime calculated dimension.
 * @returns Calculated attribute.
 * @internal
 */
export const createCalculatedAttributeHelper = (
  jaql: FormulaJaql,
  datetimeFormat?: string,
): Attribute => {
  const context: AttributeContext = mapValues(jaql.context ?? {}, (jaqlContextValue) => {
    if (typeof jaqlContextValue === 'string') {
      return jaqlContextValue;
    }
    return (
      jaqlContextValue &&
      createDimensionalElementFromJaql(asCalculatedDimensionContextEntry(jaqlContextValue))
    );
  });

  const attribute = attributeFactory.customFormula(
    jaql.title,
    jaql.formula,
    context,
    isCalculatedAttributeDataType(jaql.datatype) ? jaql.datatype : undefined,
  );

  // A datetime calculated dimension stored at a date level keeps its level and mask
  const granularity = readCalculatedDimensionGranularity(jaql);
  const leveled =
    granularity && isDimensionalCalculatedAttribute(attribute)
      ? asCalculatedLevelAttribute(attribute, granularity, datetimeFormat)
      : attribute;

  // Apply sort if present in the JAQL
  if (jaql.sort) {
    return leveled.sort(convertSort(jaql.sort));
  }

  return leveled;
};

/**
 * Creates a dimensional element from a JAQL object.
 *
 * @param jaql - The JAQL object.
 * @param datetimeFormat - The datetime format.
 * @param panel - Widget panel the element is placed in; only a plain attribute keeps it, and only
 *   when it is `columns`. Filters, formulas and measures ignore it.
 * @returns The created dimensional element.
 * @internal
 */
export function createDimensionalElementFromJaql(
  jaql: Jaql,
  datetimeFormat?: string,
  panel?: string,
) {
  const isFilterJaql = 'filter' in jaql;
  if (isFilterJaql) {
    return createFilterFromJaql(jaql);
  }

  // A calculated dimension is also a formula JAQL, so it must be checked before the
  // calculated-measure branch below to avoid being created as a measure.
  const isCalculatedDimensionJaql = (jaql as FormulaJaql).type === CALCULATED_DIMENSION_JAQL_TYPE;
  if (isCalculatedDimensionJaql) {
    return createCalculatedAttributeHelper(jaql as FormulaJaql, datetimeFormat);
  }

  const isFormulaJaql = 'formula' in jaql;
  if (isFormulaJaql) {
    return createCalculatedMeasureHelper(jaql, datetimeFormat);
  }

  const dataSource = 'datasource' in jaql ? jaql.datasource : undefined;

  const hasAggregation = !!jaql.agg;
  if (hasAggregation) {
    return createMeasureHelper({
      expression: jaql.dim,
      dataType: jaql.datatype,
      agg: jaql.agg || '',
      granularity: getGranularityFromJaql(jaql),
      format: datetimeFormat,
      sort: jaql.sort,
      title: jaql.title,
      dataSource,
    });
  }

  return createAttributeHelper({
    expression: jaql.dim,
    dataType: jaql.datatype,
    granularity: getGranularityFromJaql(jaql),
    format: datetimeFormat,
    sort: jaql.sort,
    title: jaql.title,
    panel: panel,
    dataSource,
    indexed: jaql.indexed,
    merged: jaql.merged,
  });
}

/**
 * Returns the granularity from the provided JAQL object.
 *
 * @param jaql - The JAQL object.
 * @returns String.
 * @internal
 */
export function getGranularityFromJaql(
  jaql: BaseJaql | FilterJaql | FilterJaqlInternal | RankingFilterJaql | MetadataItemJaql,
): string | undefined {
  return jaql?.datatype && isDatetime(jaql.datatype)
    ? DimensionalLevelAttribute.translateJaqlToGranularity(jaql)
    : undefined;
}

/**
 * Translates Fusion FormulaJaql structures to CSDK CalculatedMeasure array.
 *
 * This is a pure Node.js function that converts Fusion structures to CSDK structures.
 *
 * @param formulas - Array of Fusion FormulaJaql structures.
 * @returns Array of CSDK CalculatedMeasure objects.
 * @throws Error if any formula cannot be converted (includes formula title in error message).
 * @internal
 */
export function translateSharedFormulas(formulas: FormulaJaql[]): CalculatedMeasure[] {
  return formulas.map((formula) => {
    try {
      const result = createDimensionalElementFromJaql(formula);
      if (!('expression' in result && 'context' in result)) {
        throw new Error(
          `Expected CalculatedMeasure but got ${result.__serializable || 'unknown type'}`,
        );
      }
      return result;
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to translate shared formula "${formula.title}": ${msg}`);
    }
  });
}
