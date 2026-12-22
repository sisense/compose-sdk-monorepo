import { type Cell, isMembersFilter, type QueryResultData } from '@sisense/sdk-data';
import partition from 'lodash-es/partition';

import type { QueryDescription } from '@/domains/query-execution/core/execute-query.js';

import { loadDataBySingleQuery } from '../../helpers/data-loading.js';
import type { TypedLoadDataFunction } from '../../types.js';

/**
 * Name of the marker column appended to a KPI query result merged by
 * {@link mergeTotalIntoResult}. Its presence in `columns` is how a consumer
 * distinguishes a dual-query merged result from a plain single-query one --
 * when the column is absent, every row is implicitly a `'bucket'` row.
 *
 * Reserved: this assumes no real dimension/measure is ever named `$kpiRowType`. A collision
 * would misclassify a bucket row as the total row (or vice versa); not hardened against here
 * (tracked separately as a follow-up).
 */
export const KPI_ROW_TYPE_COLUMN = '$kpiRowType';

/**
 * Marks a row of a KPI dual-query merged result as either a per-bucket data point
 * (`'bucket'`, one per grouped date value) or the single ungrouped total row
 * (`'total'`), appended under the {@link KPI_ROW_TYPE_COLUMN} column.
 */
export type KpiRowType = 'bucket' | 'total';

const BUCKET_ROW_TYPE: KpiRowType = 'bucket';
const TOTAL_ROW_TYPE: KpiRowType = 'total';

/**
 * Options accepted by {@link loadKpiData}, matching `TypedLoadDataFunction<'kpi'>`'s shape
 * (`restructured-charts/types.ts`) -- kept as its own named alias since this module and its
 * tests reference it directly.
 */
export type LoadKpiDataOptions = Parameters<TypedLoadDataFunction<'kpi'>>[0];

/**
 * Loads the data for a KPI chart.
 *
 * When `valueMode` is `'total'` and a `category` dimension is configured, the headline
 * value must be the aggregate over the *entire* period, not a combination of the
 * per-bucket (e.g. per-month) values -- summing per-bucket averages, for instance,
 * would be mathematically wrong. Correct SQL semantics require a second, ungrouped
 * query (same measures, no dimensions) run alongside the regular grouped one; the
 * two results are then merged (see {@link mergeTotalIntoResult}).
 *
 * In every other case (`valueMode: 'last'`, or `'total'` without a `category`), a single
 * regular query is sufficient and its result is returned untouched.
 *
 * Only member selections highlight the card; every other highlight filters both queries (see
 * {@link withNonMemberHighlightsAsFilters}).
 *
 * @param options - The KPI's internal data options, its query description, the app to query
 * through, and the execution config.
 * @returns A promise of the query result: the single query's result as is, or the bucketed and
 * total results merged. It rejects when either query fails.
 */
export const loadKpiData = async (options: LoadKpiDataOptions): Promise<QueryResultData> => {
  const { app, chartDataOptionsInternal, executionConfig } = options;
  const queryDescription = withNonMemberHighlightsAsFilters(options.queryDescription);

  const needsTotalQuery =
    chartDataOptionsInternal.valueMode === 'total' && !!chartDataOptionsInternal.category;

  if (!needsTotalQuery) {
    return loadDataBySingleQuery({ app, queryDescription, executionConfig });
  }

  const totalQueryDescription = toTotalQueryDescription(queryDescription);

  const [bucketed, total] = await Promise.all([
    loadDataBySingleQuery({ app, queryDescription, executionConfig }),
    loadDataBySingleQuery({ app, queryDescription: totalQueryDescription, executionConfig }),
  ]);

  return mergeTotalIntoResult(bucketed, total);
};

/**
 * Keeps only member selections (a `MembersFilter`, what a click on a chart point creates) as
 * highlights, and turns every other highlight into a filter. A range, relative-date or condition
 * filter on the card's category (for example "last 30 days" from the filters panel) reaches the
 * card as a highlight too, since it is on the attribute the card selects; highlighted, it would
 * draw the category's whole history with the range marked, which a sparkline is too small to
 * read. Filtering keeps the card on that range, as it was before the card took highlights.
 *
 * @param queryDescription - The query, with the highlights the dashboard gave the card.
 * @returns The query with only member highlights left, the rest added to its filters.
 */
export function withNonMemberHighlightsAsFilters(
  queryDescription: QueryDescription,
): QueryDescription {
  const { highlights = [], filters = [] } = queryDescription;
  const [memberHighlights, otherHighlights] = partition(highlights, isMembersFilter);
  return otherHighlights.length > 0
    ? {
        ...queryDescription,
        filters: [...filters, ...otherHighlights],
        highlights: memberHighlights,
      }
    : queryDescription;
}

/**
 * Builds the ungrouped total query from the regular one: same data source, measures and filters,
 * with the grouping dimensions dropped, so the backend aggregates across the whole period into a
 * single row instead of one row per bucket.
 *
 * Highlights become filters of the total query. A highlight dims buckets rather than removing them,
 * which an ungrouped query has none of, so the total follows the selection only as a filter: it is
 * then the aggregate over the highlighted buckets, the headline a highlighted card shows. When the
 * highlights match no bucket at all, that aggregate is empty, and so is the headline. The move is
 * explicit rather than left to the query client, which sends a highlight on an attribute the query
 * doesn't group by as a filter only by default, and can be set to drop it instead.
 *
 * @param queryDescription - The regular (grouped) query.
 * @returns The total query.
 */
export function toTotalQueryDescription(queryDescription: QueryDescription): QueryDescription {
  const { highlights = [], filters = [] } = queryDescription;
  return {
    ...queryDescription,
    dimensions: [],
    ...(highlights.length > 0 && { filters: [...filters, ...highlights], highlights: [] }),
  };
}

/**
 * Merges a bucketed (grouped-by-date) KPI query result with an ungrouped total
 * query result into a single {@link QueryResultData}.
 *
 * The merge appends a {@link KPI_ROW_TYPE_COLUMN} column (type `'string'`) to the
 * bucketed columns. Every bucketed row is carried over unchanged with a `'bucket'`
 * marker cell appended; one extra row is appended holding the total query's measure
 * values -- prefixed with an empty cell in place of the (dropped) date bucket -- with
 * a `'total'` marker cell.
 *
 * The total query is expected to carry exactly the bucketed result's measure
 * columns (same measures, no dimensions), so its column count is used to work out
 * how many leading (dimension) columns the bucketed result has and need an empty
 * placeholder cell in the appended total row.
 *
 * An empty `total.rows` (the ungrouped query legitimately returning no row at all) has no
 * measure cells to append -- rather than emit a total row holding only the marker cell (missing
 * every measure value), the total row is omitted entirely and only the bucket rows are returned.
 *
 * @param bucketed - Result of the regular query, one row per date bucket.
 * @param total - Result of the ungrouped query: the same measures, at most one row.
 * @returns A new result holding the marker column, every bucket row, and the total row when the
 * total query returned one. Neither input is mutated.
 */
export function mergeTotalIntoResult(
  bucketed: QueryResultData,
  total: QueryResultData,
): QueryResultData {
  const columns = [...bucketed.columns, { name: KPI_ROW_TYPE_COLUMN, type: 'string' }];
  const bucketRows: Cell[][] = bucketed.rows.map((row) => [...row, { data: BUCKET_ROW_TYPE }]);

  if (total.rows.length === 0) {
    return { columns, rows: bucketRows };
  }

  const leadingCellCount = Math.max(bucketed.columns.length - total.columns.length, 0);
  const leadingEmptyCells: Cell[] = Array.from({ length: leadingCellCount }, () => ({ data: '' }));
  const totalRow: Cell[] = [...leadingEmptyCells, ...total.rows[0], { data: TOTAL_ROW_TYPE }];

  return {
    columns,
    rows: [...bucketRows, totalRow],
  };
}
