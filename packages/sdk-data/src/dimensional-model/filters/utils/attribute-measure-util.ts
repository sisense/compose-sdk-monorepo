import {
  createAttributeHelper,
  createCalculatedMeasureHelper,
  createMeasureHelper,
  getGranularityFromJaql,
} from '../../../utils.js';
import type {
  Attribute,
  BaseMeasure,
  CalculatedMeasure,
  LevelAttribute,
} from '../../interfaces.js';
import { isDatetime } from '../../simple-column-types.js';
import type { FilterJaql } from '../../types.js';
import { MetadataTypes, Sort } from '../../types.js';
import type { CustomFormulaJaql, FilterJaqlInternal, RankingFilterJaql } from './types.js';

/**
 * Creates an attribute or level attribute from the provided filter JAQL object.
 *
 * @param jaql - Filter JAQL object.
 * @returns Attribute or level attribute.
 */
export const createAttributeFromFilterJaql = (
  jaql: FilterJaql | FilterJaqlInternal,
): Attribute | LevelAttribute => {
  const { dim, datatype, title, datasource: dataSource } = jaql;
  const sort = 'sort' in jaql ? jaql.sort : undefined;
  const attribute = createAttributeHelper({
    expression: dim,
    dataType: datatype,
    granularity: getGranularityFromJaql(jaql),
    title,
    dataSource,
    sort,
  });

  // datetime member lists default to newest-first when JAQL has no sort.
  if (isDatetime(datatype) && attribute.getSort() === Sort.None) {
    return (attribute as LevelAttribute).sort(Sort.Descending);
  }

  return attribute;
};

/**
 * Creates a measure from the provided filter JAQL object.
 *
 * @param jaql - Filter JAQL object.
 * @returns Measure.
 */
export const createMeasureFromFilterJaql = (jaql: FilterJaqlInternal): BaseMeasure | undefined => {
  const { dim, title, datatype: dataType, agg, datasource: dataSource } = jaql;
  if (!agg) return undefined;
  return createMeasureHelper({
    expression: dim,
    dataType,
    agg,
    granularity: getGranularityFromJaql(jaql),
    format: undefined,
    sort: undefined,
    title,
    dataSource,
  });
};

/**
 * Creates the calculated measure a measure filter filters on, when its JAQL holds a formula rather
 * than an aggregated column. Such JAQL has a `formula` and a `context` and no `dim`.
 *
 * @param jaql - Filter JAQL object.
 * @returns Calculated measure, or `undefined` when the JAQL is not a formula measure.
 */
export const createCalculatedMeasureFromFilterJaql = (
  jaql: FilterJaqlInternal,
): CalculatedMeasure | undefined => {
  const { formula, title, context, datasource, datatype } = jaql;
  if (!formula || !MetadataTypes.isCalculatedMeasure(jaql)) return undefined;
  return createCalculatedMeasureHelper({ title, formula, context, datasource, datatype });
};

/**
 * Creates a measure from the provided ranking filter JAQL object.
 *
 * @param jaql - Ranking filter Jaql object.
 * @param rankingMessage - The title for the created base measure; ignored when `jaql` is a
 *   custom formula, which builds a calculated measure.
 * @returns Measure.
 */
export const createMeasureFromRankingFilterJaql = (
  jaql: RankingFilterJaql | CustomFormulaJaql,
  rankingMessage?: string,
): BaseMeasure | CalculatedMeasure => {
  if ('formula' in jaql) return createCalculatedMeasureHelper(jaql);
  const { dim, datatype: dataType, agg } = jaql as RankingFilterJaql;
  return createMeasureHelper({
    expression: dim,
    granularity: getGranularityFromJaql(jaql),
    dataType,
    agg,
    format: undefined,
    sort: undefined,
    title: rankingMessage,
  });
};
