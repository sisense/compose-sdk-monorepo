import flow from 'lodash-es/flow';

import type {
  KpiChartDataOptionsInternal,
  StyledMeasureColumn,
} from '@/domains/visualizations/core/chart-data-options/types.js';
import {
  getDataOptionGranularity,
  getDataOptionTitle,
} from '@/domains/visualizations/core/chart-data-options/utils.js';
import type {
  Column,
  DataTable,
  Row,
} from '@/domains/visualizations/core/chart-data-processor/table-processor.js';
import {
  getColumnByName,
  getValue,
  isBlurred,
} from '@/domains/visualizations/core/chart-data-processor/table-processor.js';
import { formatNumber } from '@/infra/formatting/index.js';

import { isDateCategory } from '../data-options/data-options.js';
import type { KpiChartData, KpiComparisonData } from '../types.js';
import { calcDeltaComparison, calcTargetComparison, inferPeriodLabelKey } from './comparison.js';
import { KPI_ROW_TYPE_COLUMN } from './load-data.js';
import type { SparklinePoint } from './sparkline-zero-fill.js';
import { withMissingDateBucketsAsZeros, withNullValuesAsZeros } from './sparkline-zero-fill.js';
import { resolveValueColor } from './value-colors.js';

/**
 * Reads a cell as a finite number, or `undefined` for a null/blank/NaN/Infinity cell.
 *
 * @param row - Row holding the cell.
 * @param column - Measure column selecting the cell within the row.
 * @returns The cell's number, or `undefined` when it is not a finite number.
 */
function readMeasureValue(row: Row, column: Column): number | undefined {
  const raw = getValue(row, column);
  return typeof raw === 'number' && Number.isFinite(raw) ? raw : undefined;
}

/**
 * Reads the resolved thresholds of the headline value's formula-driven conditional color rules
 * from the row the headline itself was read from, keyed by each measure's query column name
 * (what {@link resolveValueColor} looks them up by).
 *
 * Reading them from `currentRow` rather than the first row is what keeps a threshold aligned
 * with the number it gates: with a `category`, these measures are grouped per bucket like the
 * value, so a bucket headline must be compared against its own bucket's threshold, and a
 * `'total'` headline against the ungrouped total row's.
 *
 * @param row - The row the headline value was read from, or `undefined` when there is none.
 * @param dataTable - Table to locate each measure's column in.
 * @param colorConditionMeasures - Hidden measures backing the color rules.
 * @returns The resolved values, or `undefined` when there is nothing to resolve.
 */
function readColorConditionValues(
  row: Row | undefined,
  dataTable: DataTable,
  colorConditionMeasures: StyledMeasureColumn[] | undefined,
): Record<string, number> | undefined {
  if (!row || !colorConditionMeasures?.length) {
    return undefined;
  }
  const entries = colorConditionMeasures.flatMap((measure) => {
    const column = getColumnByName(dataTable, measure.column.name);
    const value = column && readMeasureValue(row, column);
    return value === undefined ? [] : [[measure.column.name, value] as const];
  });
  return entries.length ? Object.fromEntries(entries) : undefined;
}

/**
 * Reads a cell in its unparsed form (`rawValue`, falling back to `displayValue`) — the same
 * `rawValue ?? DisplayValue` rule the cartesian x-value pipeline uses, so a datetime category
 * yields its query string (`'2013-01-01T00:00:00'`) rather than `getValue`'s parsed epoch.
 *
 * @param row - Row holding the cell.
 * @param column - Column selecting the cell within the row.
 * @returns The cell's unparsed value, or `undefined` when the row has no such cell.
 */
function readRawValue(row: Row, column: Column): string | number | undefined {
  const cell = row[column.index];
  return cell ? cell.rawValue ?? cell.displayValue : undefined;
}

/**
 * Reads a cell's display text -- what the query formatted the value as, which is what a card
 * caption or tooltip should show for a category that isn't a date. A blank cell yields
 * `undefined` rather than an empty string, so a missing bucket label leaves no empty caption
 * behind.
 *
 * @param row - Row holding the cell.
 * @param column - Column selecting the cell within the row.
 * @returns The cell's display text, or `undefined` when the cell is absent or blank.
 */
function readDisplayValue(row: Row, column: Column): string | undefined {
  return row[column.index]?.displayValue || undefined;
}

/**
 * Narrows a `'target'` comparison's baseline to its fixed-number variant, without an `as` cast.
 *
 * @param target - The comparison's target: a fixed number or a measure.
 * @returns Whether the target is a fixed number rather than a measure.
 */
function isFixedTarget(target: StyledMeasureColumn | number): target is number {
  return typeof target === 'number';
}

/**
 * Display label rule shared across the module: styled `name` → measure `title` → measure `name`.
 *
 * @param measure - Measure to label.
 * @returns The first of those that is set.
 */
function measureLabel(measure: StyledMeasureColumn): string {
  return getDataOptionTitle(measure);
}

/**
 * Checks whether a label carries nothing but the number it labels.
 *
 * A comparison measure that is just a fixed number arrives as a constant formula whose default
 * title is the formula text itself (a typed-in comparison value is stored as
 * `{ formula: '1000000', title: '1000000' }`), so showing that title beside the readout prints
 * the same number twice -- `1,000,000` over `1000000`. Thousand separators and surrounding
 * whitespace are ignored, so a hand-written `'1,000,000'` reads as numeric too. A renamed item
 * (`'Goal'`) is a real label and is kept.
 *
 * @param label - Display label to test.
 * @returns Whether the label is nothing but a number.
 */
function isNumericLabel(label: string): boolean {
  const bare = label.replace(/[\s,]/g, '');
  // `Number('')` is 0, so the emptiness guard has to come first.
  return bare !== '' && Number.isFinite(Number(bare));
}

/**
 * Resolves the label of a comparison whose label is *displayed* as a title beside its readout
 * (`'delta'`, `'value'`): the shared label rule, emptied when the label would only repeat the
 * number already on display.
 *
 * `'target'` is deliberately not routed through here: its label is never a title of its own,
 * only the `{{goal}}` interpolation of the percent-of-goal readout, where the number is the
 * informative part (`'82% of 1000000 target'`).
 *
 * @param measure - Comparison measure supplying the label.
 * @returns The display label, or an empty string when it would only repeat the number.
 */
function displayedComparisonLabel(measure: StyledMeasureColumn): string {
  const label = measureLabel(measure);
  return isNumericLabel(label) ? '' : label;
}

/**
 * Reads a comparison measure's value off the given row (the same row the headline value
 * came from -- comparison measures are queried as sibling columns alongside `value`, never
 * via a separate query, so they always share the current row).
 *
 * @param dataTable - Table to locate the measure's column in.
 * @param row - The headline's row, or `undefined` when there is none.
 * @param measure - Comparison measure to read.
 * @returns The measure's value, or `undefined` when there is no row, the table has no column for
 * the measure, or the cell is not a finite number.
 */
function readComparisonBaseline(
  dataTable: DataTable,
  row: Row | undefined,
  measure: StyledMeasureColumn,
): number | undefined {
  if (!row) {
    return undefined;
  }
  const column = getColumnByName(dataTable, measure.column.name);
  return column ? readMeasureValue(row, column) : undefined;
}

/**
 * Builds the resolved comparison payload for the headline, or `undefined` when any input
 * it depends on is missing (null-rule 3: a missing baseline means no comparison, not a
 * comparison against a fabricated zero).
 *
 * `color` is deliberately left unset for `'delta'`/`'target'` -- it rides on
 * `designOptions.comparison.color`, which this data-layer function has no access to
 * (`getChartData` has no `styleOptions`). The renderer resolves it later via
 * `resolveComparisonColor(designOptions.comparison.color, metric)`. Only the `'value'`
 * variant's color is resolved here, because it's measure-driven (`resolveValueColor`), same
 * mechanism as the headline's own `valueColor`.
 *
 * @param dataOptions - Internal KPI data options; their `comparison` selects the variant.
 * @param dataTable - Table to read the comparison measures from.
 * @param currentRow - The row the headline value was read from, which also holds the comparison
 * measures.
 * @param value - The headline value, which `'delta'` and `'target'` compare.
 * @param headlineBucketValue - The headline bucket's value (the last bucket, or the last highlighted
 * one while a highlight is active), which `'previous-period'` compares.
 * @param priorBucketValue - The value of the bucket before it, the `'previous-period'` baseline.
 * @returns The comparison payload, or `undefined` when no comparison is configured or one of its
 * inputs is missing.
 */
function buildComparison(
  dataOptions: KpiChartDataOptionsInternal,
  dataTable: DataTable,
  currentRow: Row | undefined,
  value: number | undefined,
  headlineBucketValue: number | undefined,
  priorBucketValue: number | undefined,
): KpiComparisonData | undefined {
  const comparison = dataOptions.comparison;
  if (!comparison) {
    return undefined;
  }

  switch (comparison.type) {
    case 'previous-period': {
      if (headlineBucketValue === undefined || priorBucketValue === undefined) {
        return undefined;
      }
      const { deltaValue, deltaPercent } = calcDeltaComparison(
        headlineBucketValue,
        priorBucketValue,
      );
      return {
        type: 'previous-period',
        baseline: priorBucketValue,
        deltaValue,
        deltaPercent,
        // Only a date category may name a granularity: `getDataOptionGranularity` defaults every
        // non-level column to 'Years', which would label e.g. a Gender-bucketed card "vs prior
        // year". Without one, the granularity-agnostic "vs prior period" is the honest label.
        labelKey: inferPeriodLabelKey(
          isDateCategory(dataOptions.category)
            ? getDataOptionGranularity(dataOptions.category)
            : undefined,
        ),
      };
    }

    case 'delta': {
      const baseline = readComparisonBaseline(dataTable, currentRow, comparison.value);
      if (value === undefined || baseline === undefined) {
        return undefined;
      }
      const { deltaValue, deltaPercent } = calcDeltaComparison(value, baseline);
      return {
        type: 'delta',
        baseline,
        deltaValue,
        deltaPercent,
        label: displayedComparisonLabel(comparison.value),
      };
    }

    case 'target': {
      const rawTarget = comparison.target;
      const target = isFixedTarget(rawTarget)
        ? rawTarget
        : readComparisonBaseline(dataTable, currentRow, rawTarget);
      if (value === undefined || target === undefined) {
        return undefined;
      }
      const { percentOfTarget, toGo } = calcTargetComparison(value, target);
      return {
        type: 'target',
        target,
        percentOfTarget,
        toGo,
        label: isFixedTarget(rawTarget) ? formatNumber(rawTarget) : measureLabel(rawTarget),
      };
    }

    case 'value': {
      const secondaryValue = readComparisonBaseline(dataTable, currentRow, comparison.value);
      if (secondaryValue === undefined) {
        return undefined;
      }
      return {
        type: 'value',
        value: secondaryValue,
        label: displayedComparisonLabel(comparison.value),
        color: resolveValueColor(comparison.value, secondaryValue),
        numberFormatConfig: comparison.value.numberFormatConfig,
      };
    }

    default:
      return undefined;
  }
}

/**
 * Applies the value's `treatNullDataAsZeros` flag to the sparkline: when it is set, a `null`
 * value is drawn as `0`, and for a date category so is every bucket the query returned no row
 * for. Only the sparkline is affected: the headline and its comparison keep reading the rows
 * the query returned, so a missing baseline still means no comparison.
 *
 * @param dataOptions - Internal KPI data options.
 * @param dateCategory - Whether the category holds dates, so `x` is an epoch.
 * @param points - Sparkline points read from the bucket rows.
 * @returns The points to draw.
 */
function toSparklinePoints(
  dataOptions: KpiChartDataOptionsInternal,
  dateCategory: boolean,
  points: SparklinePoint[],
): SparklinePoint[] {
  if (!dataOptions.value.treatNullDataAsZeros) {
    return points;
  }
  if (!dateCategory || !dataOptions.category) {
    return withNullValuesAsZeros(points);
  }
  return flow(
    withNullValuesAsZeros,
    withMissingDateBucketsAsZeros(getDataOptionGranularity(dataOptions.category)),
  )(points);
}

/**
 * Blurs, while a highlight is active, every sparkline point no bucket row backs (a bucket that
 * zero-filling added). The query returned no row for it, so it carries no `blur` of its own, and it
 * stays blurred even when the selection names it (a click on that zero point): the highlight then
 * leaves out every row, so the card has no headline either.
 *
 * @param isHighlightActive - Whether a highlight is active (see {@link isActiveHighlight}).
 * @param points - Sparkline points, row-backed ones carrying their row's `blur`.
 * @returns The points, each one without a `blur` blurred while a highlight is active.
 */
function withAddedBucketsBlurred(
  isHighlightActive: boolean,
  points: SparklinePoint[],
): SparklinePoint[] {
  return isHighlightActive
    ? points.map((point) => (point.blur === undefined ? { ...point, blur: true } : point))
    : points;
}

/**
 * Checks whether a highlight is active over the bucket rows: at least one bucket is blurred. A
 * highlight blurring none selects all of them, so the card reads it as no highlight at all. One
 * blurring every bucket is still active: it selects nothing this card shows, so the card has no
 * headline bucket, the same empty result a `'total'` headline gets from the same highlight.
 *
 * @param blurs - Whether each bucket row is blurred, in query order.
 * @returns Whether a highlight is active.
 */
function isActiveHighlight(blurs: readonly boolean[]): boolean {
  return blurs.some((blur) => blur);
}

/**
 * Converts a data table to KPI chart data.
 *
 * Without `category`: a single-row query -- the headline is read straight from the first row.
 *
 * With `category`: one row per time bucket. When the result was produced by the dual-query
 * merge in `load-data.ts` (`valueMode: 'total'` with a `category`), rows carry a
 * {@link KPI_ROW_TYPE_COLUMN} marker; rows are split into per-bucket rows and the single
 * ungrouped total row by that marker **before** any date-based processing runs, because the
 * merged total row's date cell is a blank placeholder that parses to `NaN` -- letting it
 * anywhere near bucket iteration, sparkline building, or prior-bucket lookups would corrupt
 * them. When the marker column is absent (the single-query path), every row is a bucket.
 *
 * Because the marker column is what makes the total row readable, `valueMode: 'total'`
 * falls back to `'last'` semantics whenever that column is missing -- the result never went
 * through the merge, so there is no whole-period aggregate to read. That covers explicit
 * `Data` datasets (no query runs, so no merge) and an `onDataReady` handler that rebuilt
 * `columns` instead of spreading them. A blank headline is the worse answer in both cases:
 * the last bucket is a real number drawn from the rows actually supplied.
 *
 * The headline follows a highlight: while one is active (see {@link isActiveHighlight}), the
 * headline bucket is the last highlighted bucket rather than the last bucket. A `'last'` headline,
 * its caption, its category value, its color conditions and its row-based comparisons all read
 * that bucket's row, and `'previous-period'` compares it with the bucket right before it in query
 * order, highlighted or not. A `'total'` headline is already an aggregate over the highlighted
 * buckets (`load-data.ts` moves the highlights into the total query's filters), and its
 * `'previous-period'` comparison anchors on the same headline bucket, or is left out while the
 * highlight spans several buckets, whose sum it would misrepresent. Each sparkline point carries
 * its bucket's `blur` while a highlight is active, and none otherwise.
 *
 * @param dataOptions - Internal KPI data options.
 * @param dataTable - The query result as a data table.
 * @returns The chart data. `hasRows` is `false`, with only the title and number format set, when
 * the table has no rows or no column for the value measure.
 */
export function getKpiChartData(
  dataOptions: KpiChartDataOptionsInternal,
  dataTable: DataTable,
): KpiChartData {
  const valueTitle = measureLabel(dataOptions.value);

  const base: KpiChartData = {
    type: 'kpi',
    hasRows: false,
    valueTitle,
    numberFormatConfig: dataOptions.value.numberFormatConfig,
  };

  const valueColumn = getColumnByName(dataTable, dataOptions.value.column.name);
  if (!valueColumn || dataTable.rows.length === 0) {
    return base;
  }

  // Split bucket rows from the (optional) merged total row via the marker column --
  // see the KPI_ROW_TYPE_COLUMN contract in load-data.ts.
  const rowTypeColumn = getColumnByName(dataTable, KPI_ROW_TYPE_COLUMN);
  const totalRow = rowTypeColumn
    ? dataTable.rows.find((row) => getValue(row, rowTypeColumn) === 'total')
    : undefined;
  const bucketRows = rowTypeColumn
    ? dataTable.rows.filter((row) => getValue(row, rowTypeColumn) !== 'total')
    : dataTable.rows;

  const categoryColumn = dataOptions.category
    ? getColumnByName(dataTable, dataOptions.category.column.name)
    : undefined;

  let value: number | undefined;
  let valuePeriodMs: number | undefined;
  let categoryValue: string | number | undefined;
  let categoryDisplayValue: string | undefined;
  let sparklinePoints: KpiChartData['sparklinePoints'];
  let headlineBucketValue: number | undefined;
  let priorBucketValue: number | undefined;
  let currentRow: Row | undefined;

  if (dataOptions.category) {
    // A date category's buckets are placed by their own epoch; every other category's are placed
    // by bucket order and identified by their display text instead. Ordinal placement is what
    // keeps one series on one scale: a category whose cells parse to numbers would otherwise mix
    // real values with the row-index fallback its blank cells take, yielding non-monotonic x.
    const dateCategory = isDateCategory(dataOptions.category);
    const blurs = bucketRows.map((row) => isBlurred(row, valueColumn) === true);
    const isHighlightActive = isActiveHighlight(blurs);
    const points = bucketRows.map((row, index): SparklinePoint => {
      const rawX = dateCategory && categoryColumn ? getValue(row, categoryColumn) : undefined;
      const x = typeof rawX === 'number' && Number.isFinite(rawX) ? rawX : index;
      const y = readMeasureValue(row, valueColumn) ?? null;
      const label =
        !dateCategory && categoryColumn ? readDisplayValue(row, categoryColumn) : undefined;
      // The unparsed cell, the same form `categoryValue` takes for the headline: what filter
      // builders (cross-filtering, JTD) parse when a point event reports this bucket.
      const categoryValue = categoryColumn ? readRawValue(row, categoryColumn) : undefined;
      return {
        x,
        y,
        ...(label !== undefined && { categoryDisplayValue: label }),
        ...(categoryValue !== undefined && { categoryValue }),
        ...(isHighlightActive && { blur: blurs[index] }),
      };
    });
    sparklinePoints = withAddedBucketsBlurred(
      isHighlightActive,
      toSparklinePoints(dataOptions, dateCategory, points),
    );

    // The bucket the headline describes: the last highlighted one while a highlight is active,
    // else the last one. `-1` when there are no bucket rows.
    const headlineIndex = isHighlightActive ? blurs.lastIndexOf(false) : bucketRows.length - 1;
    const headlineBucketRow = headlineIndex >= 0 ? bucketRows[headlineIndex] : undefined;
    const priorBucketRow = headlineIndex > 0 ? bucketRows[headlineIndex - 1] : undefined;
    headlineBucketValue = headlineBucketRow
      ? readMeasureValue(headlineBucketRow, valueColumn)
      : undefined;
    priorBucketValue = priorBucketRow ? readMeasureValue(priorBucketRow, valueColumn) : undefined;

    // A `'total'` headline is the ungrouped total row produced by the dual-query merge in
    // `load-data.ts`. Absent the marker column, the result never went through that merge --
    // explicit `Data` (no query runs at all), or an `onDataReady` handler that rebuilt
    // `columns` -- so no whole-period aggregate exists to read, and every row here is a
    // plain bucket. Fall back to last-bucket semantics rather than render a blank headline.
    // (Marker column present but no `'total'` row is a different case: the ungrouped query
    // legitimately returned nothing, so `undefined` is the honest answer and stands.)
    if (dataOptions.valueMode === 'total' && rowTypeColumn) {
      // The headline is the whole-period aggregate -- it isn't tied to a single bucket,
      // so there's no "current period" epoch to caption the header with.
      currentRow = totalRow;
      value = totalRow ? readMeasureValue(totalRow, valueColumn) : undefined;
      // Under a highlight spanning several buckets the headline sums them all, while a
      // `'previous-period'` comparison would weigh only the last of them against its prior
      // bucket, and read as a change of the whole sum. Without a prior value it is left out. With no
      // highlight every bucket is unblurred, and the comparison keeps its usual meaning.
      if (isHighlightActive && blurs.filter((blur) => !blur).length > 1) {
        priorBucketValue = undefined;
      }
    } else {
      currentRow = headlineBucketRow;
      value = headlineBucketValue;
      if (headlineBucketRow && categoryColumn) {
        const rawPeriod = dateCategory ? getValue(headlineBucketRow, categoryColumn) : undefined;
        valuePeriodMs =
          typeof rawPeriod === 'number' && Number.isFinite(rawPeriod) ? rawPeriod : undefined;
        // The caption's stand-in for the epoch: what a non-date bucket is called. Set only when
        // there is no epoch, since a date bucket is identified by `valuePeriodMs` and captioned
        // through the category's own `dateFormat`.
        categoryDisplayValue = dateCategory
          ? undefined
          : readDisplayValue(headlineBucketRow, categoryColumn);
        // Unlike the epoch above, this is kept for every category type (a non-datetime category
        // has no period to caption the header with, but still identifies the bucket).
        categoryValue = readRawValue(headlineBucketRow, categoryColumn);
      }
    }
  } else {
    currentRow = dataTable.rows[0];
    value = readMeasureValue(currentRow, valueColumn);
  }

  const comparison = buildComparison(
    dataOptions,
    dataTable,
    currentRow,
    value,
    headlineBucketValue,
    priorBucketValue,
  );

  return {
    ...base,
    hasRows: true,
    value,
    valueColor: resolveValueColor(
      dataOptions.value,
      value,
      readColorConditionValues(currentRow, dataTable, dataOptions.colorConditionMeasures),
    ),
    valuePeriodMs,
    categoryValue,
    categoryDisplayValue,
    sparklinePoints,
    comparison,
  };
}
