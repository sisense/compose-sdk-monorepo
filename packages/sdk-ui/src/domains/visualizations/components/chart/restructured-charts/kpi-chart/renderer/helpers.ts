import { isDatetime } from '@sisense/sdk-data';

import type {
  KpiChartDataOptionsInternal,
  KpiComparisonInternal,
  StyledMeasureColumn,
} from '@/domains/visualizations/core/chart-data-options/types.js';
import {
  createFormatter,
  getDataPointMetadata,
} from '@/domains/visualizations/core/chart-options-processor/data-points.js';
import {
  applyFormat,
  getCompleteNumberFormatConfig,
} from '@/domains/visualizations/core/chart-options-processor/translations/number-format-config.js';
import type {
  DataPointEntry,
  KpiComparisonInfo,
  KpiDataPoint,
  KpiIconCondition,
  KpiRenderOptions,
  KpiTextTransform,
  NumberFormatConfig,
} from '@/types.js';

import type { KpiChartData, KpiComparisonData } from '../types.js';
import type { SparklinePoint } from './sparkline-options.js';

/**
 * Caps the displayed percent difference so a near-zero baseline doesn't blow up the readout.
 */
export const MAX_DISPLAY_PERCENT_DIFF = 999.99;

/** The `'previous-period'` comparison type discriminant, factored out to avoid repeating the literal. */
const PREVIOUS_PERIOD = 'previous-period';

/**
 * Minimal translate signature the KPI formatters need -- structurally compatible with
 * react-i18next's `t`, but narrow enough for tests to stub with a plain function.
 */
export type KpiTranslateFn = (key: string, options?: Record<string, unknown>) => string;

/**
 * Interpolates `{{name}}` placeholders in a consumer-supplied template (e.g.
 * `KpiComparisonStyleOptions.ofGoalText`). Uses i18next's `{{...}}` placeholder syntax so
 * override templates read the same as the built-in locale strings, but interpolates directly --
 * an override is a literal string, not a translation key. Unknown placeholders are left as-is.
 *
 * @param template - Consumer-supplied template text containing `{{name}}` placeholders.
 * @param vars - Already-formatted replacement text, keyed by placeholder name.
 * @returns The template with each known placeholder replaced by its value.
 */
export function interpolateTemplate(template: string, vars: Record<string, string>): string {
  return template.replace(/\{\{\s*(\w+)\s*\}\}/g, (match, name: string) => vars[name] ?? match);
}

/**
 * Mirrors a CSS `text-transform` on a plain string, so the auto-fit measurement sees the same
 * glyphs the browser will paint (an uppercased string is wider than its source). `capitalize`
 * approximates the CSS rule: it uppercases the first letter of each word, where a word starts at
 * the beginning of the string or after any character that is neither a letter, a digit, nor an
 * apostrophe -- so `(prior)` becomes `(Prior)`, `it's` stays `It's`, and `1.2k` is unchanged
 * (its first unit is a digit, not a letter), matching what CSS paints. CSS's Unicode word
 * boundaries differ in rare edge cases; that gap only affects measurement, never rendering, since
 * the painted `capitalize` always comes from CSS, not from this function's output.
 *
 * @param text - Source text, before any transform.
 * @param transform - The `text-transform` value the element is styled with.
 * @returns The text as the browser will paint it; `'none'` returns it unchanged.
 */
export function applyTextTransform(text: string, transform: KpiTextTransform): string {
  switch (transform) {
    case 'uppercase':
      return text.toLocaleUpperCase();
    case 'lowercase':
      return text.toLocaleLowerCase();
    case 'capitalize':
      return text.replace(
        /(^|[^\p{L}\p{N}'\u2019])(\p{L})/gu,
        (_, boundary: string, letter: string) => `${boundary}${letter.toLocaleUpperCase()}`,
      );
    default:
      return text;
  }
}

/**
 * Formats a KPI number through the shared number-format pipeline (plain text, no markup).
 *
 * @param value - Number to format.
 * @param config - Number format to apply; missing fields take the pipeline's defaults.
 * @returns The formatted number, e.g. `'1.2K'` or `'$35.34M'`.
 */
export function formatKpiValue(value: number, config?: NumberFormatConfig): string {
  return applyFormat(getCompleteNumberFormatConfig(config), value);
}

/**
 * Number format for the derived percent-of-target metric: the shared pipeline's defaults
 * ('auto' decimal scale — up to 2 decimals, trailing zeros trimmed), minus unit abbreviations —
 * an extreme ratio must render as '500,000%', never '500K%'. Deliberately NOT the measure's own
 * config: the percent is a derived ratio, and inheriting a currency prefix would corrupt it
 * ('$83.33%').
 */
const PERCENT_OF_TARGET_FORMAT: NumberFormatConfig = {
  decimalScale: 'auto',
  trillion: false,
  billion: false,
  million: false,
  kilo: false,
};

/**
 * Renders an already-formatted percent magnitude through the locale's `kpi.percentFormat`
 * template, which owns the percent sign's placement (suffix in English `82%`, prefix in Turkish
 * `%82`, spaced in French `82 %`) instead of a `%` hardcoded in TS.
 *
 * @param t - Translate function that resolves the `kpi.percentFormat` template.
 * @param value - The formatted percent magnitude, without a sign or a percent sign.
 * @param sign - Sign to show in front of the magnitude; empty (the default) shows none.
 * @returns The localized percent text, e.g. `'+20.00%'`.
 */
export function formatPercentText(
  t: KpiTranslateFn,
  value: string,
  sign: '' | '+' | '-' = '',
): string {
  return t('kpi.percentFormat', { sign, value });
}

/**
 * Formats a `'target'` comparison's percent-of-goal metric for display (e.g. `'83.33%'`) through
 * the shared number-format pipeline — the same formatting path the indicator chart uses — instead
 * of hardcoded integer rounding. The percent sign's placement is locale-driven (see
 * {@link formatPercentText}).
 *
 * @param percentOfTarget - The headline as a percentage of the target (`100` means on target).
 * @param t - Translate function that resolves the locale's percent template.
 * @returns The localized percent text, e.g. `'83.33%'`.
 */
export function formatPercentOfTarget(percentOfTarget: number, t: KpiTranslateFn): string {
  return formatPercentText(t, formatKpiValue(percentOfTarget, PERCENT_OF_TARGET_FORMAT));
}

/**
 * Reads the number-format config carried by a `'delta'`/`'target'` comparison's own measure, or
 * `undefined` when there is no measure-backed config to honor (fixed-number target,
 * `'previous-period'`, or no comparison at all). `'value'`-type comparisons intentionally return
 * `undefined` here — their config is resolved in the data layer
 * (`KpiComparisonData.numberFormatConfig`) alongside their measure-driven color.
 *
 * @param comparison - Internal comparison config, if the card has a comparison.
 * @returns The comparison measure's number format, or `undefined` when there is none to honor.
 */
export function comparisonMeasureNumberFormatConfig(
  comparison: KpiComparisonInternal | undefined,
): NumberFormatConfig | undefined {
  if (!comparison) {
    return undefined;
  }
  switch (comparison.type) {
    case 'delta':
      return comparison.value.numberFormatConfig;
    case 'target':
      return typeof comparison.target === 'number'
        ? undefined
        : comparison.target.numberFormatConfig;
    default:
      return undefined;
  }
}

/**
 * Computes the non-circular height budget for whichever of value/comparison plays the
 * "headline" (auto-fit) role in `BodyArea`: its `flex: 0 0 auto` sibling's own box is
 * content-sized, so subtracting the *sibling's* measured height (plus the gap between them) from
 * `BodyArea`'s own (grid-derived, safe-to-self-measure) height gives the headline element's real
 * available height -- see `use-auto-fit-font-size.ts`'s `maxHeightPxOverride` TSDoc for why this
 * indirection is needed at all. Clamped to 0 so a not-yet-measured (0-height) `BodyArea` -- or a
 * compact sibling briefly taller than `BodyArea` mid-resize -- never yields a negative budget.
 *
 * @param bodyHeightPx - Measured height of `BodyArea`, in CSS pixels.
 * @param compactSiblingHeightPx - Measured height of the content-sized sibling, in CSS pixels.
 * @param gapPx - Gap between the headline element and its sibling, in CSS pixels.
 * @returns The height available to the headline element, in CSS pixels, never below 0.
 */
export function computeHeadlineMaxHeightPx(
  bodyHeightPx: number,
  compactSiblingHeightPx: number,
  gapPx: number,
): number {
  return Math.max(0, bodyHeightPx - compactSiblingHeightPx - gapPx);
}

/**
 * Formats a percent difference with an explicit sign, capped at {@link MAX_DISPLAY_PERCENT_DIFF}.
 * The sign rides through the locale's `kpi.percentFormat` template as its own placeholder, so a
 * percent-sign-prefix locale renders `+%20` rather than `%+20`.
 *
 * @param percentDiff - Percent difference, where `20` means 20%.
 * @param t - Translate function that resolves the locale's percent template.
 * @returns The signed percent with two decimals, e.g. `'+20.00%'` or `'-3.50%'`.
 */
export function formatPercentDiff(percentDiff: number, t: KpiTranslateFn): string {
  const capped = Math.max(
    -MAX_DISPLAY_PERCENT_DIFF,
    Math.min(MAX_DISPLAY_PERCENT_DIFF, percentDiff),
  );
  return formatPercentText(t, Math.abs(capped).toFixed(2), capped >= 0 ? '+' : '-');
}

/**
 * A percent diff is only worth displaying when it's a finite, non-extreme number.
 *
 * @param percentDiff - Percent difference, or `undefined` when it couldn't be computed.
 * @returns Whether it is finite and within {@link MAX_DISPLAY_PERCENT_DIFF} of zero.
 */
export function isMeaningfulPercentDiff(percentDiff: number | undefined): percentDiff is number {
  return (
    percentDiff !== undefined &&
    Number.isFinite(percentDiff) &&
    Math.abs(percentDiff) <= MAX_DISPLAY_PERCENT_DIFF
  );
}

/**
 * Formats a delta value with an explicit sign, e.g. `+$1.2K` / `-$3.4K`.
 *
 * @param deltaValue - Absolute difference from the baseline.
 * @param config - Number format to apply.
 * @returns The formatted delta; zero gets a `+`, and a negative keeps the formatter's own `-`.
 */
export function formatDeltaValue(deltaValue: number, config?: NumberFormatConfig): string {
  const sign = deltaValue >= 0 ? '+' : '';
  return `${sign}${formatKpiValue(deltaValue, config)}`;
}

/**
 * Resolves the first icon condition matching `value` (first-match-wins), or `undefined` when
 * nothing matches or an input is missing.
 *
 * @param conditions - Icon conditions in priority order; a non-numeric threshold never matches.
 * @param value - The number the conditions are tested against.
 * @returns The first matching condition, or `undefined`.
 */
export function resolveConditionalIcon(
  conditions: KpiIconCondition[] | undefined,
  value: number | undefined,
): KpiIconCondition | undefined {
  if (!conditions || value === undefined) {
    return undefined;
  }
  return conditions.find((condition) =>
    matchesCondition(value, condition.operator, condition.expression),
  );
}

function matchesCondition(
  value: number,
  operator: KpiIconCondition['operator'],
  expression: string,
): boolean {
  const threshold = Number(expression);
  // A malformed/empty expression parses to NaN, which every comparison (including `!=`/`≠`,
  // since NaN never equals anything -- not even itself) would otherwise treat as "always
  // matches"; reject it outright instead of letting an invalid threshold match every value.
  if (Number.isNaN(threshold)) {
    return false;
  }
  switch (operator) {
    case '<':
      return value < threshold;
    case '>':
      return value > threshold;
    case '≤':
    case '<=':
      return value <= threshold;
    case '≥':
    case '>=':
      return value >= threshold;
    case '=':
      return value === threshold;
    case '≠':
    case '!=':
      return value !== threshold;
    default:
      return false;
  }
}

/** The delta figures {@link formatDelta} reads from a comparison. */
type DeltaFigures = {
  /** The absolute difference from the baseline, in the value's units. */
  deltaValue: number;
  /** The difference as a percentage of the baseline (`20` means 20%), when it can be computed. */
  deltaPercent?: number;
};

/**
 * Builds the readout text for a delta-shaped comparison (`'previous-period'`/`'delta'`),
 * honoring `display`. `deltaValue` is guaranteed on this shape, so every branch always resolves
 * to a string (falling back to the formatted absolute delta when the percent isn't meaningful).
 *
 * @param comparison - The delta to show: its absolute `deltaValue` and, when the baseline was
 *   non-zero, its `deltaPercent` (where `20` means 20%).
 * @param display - Which form to show: the percent, the absolute value, or both.
 * @param t - Translate function that resolves the locale's percent template.
 * @param numberFormatConfig - Number format for the absolute delta.
 * @returns The readout text, e.g. `'+20.00% (+$1.2K)'`; never `null` in practice.
 */
export function formatDelta(
  comparison: DeltaFigures,
  display: 'percent' | 'value' | 'both',
  t: KpiTranslateFn,
  numberFormatConfig?: NumberFormatConfig,
): string | null {
  const percentText = isMeaningfulPercentDiff(comparison.deltaPercent)
    ? formatPercentDiff(comparison.deltaPercent, t)
    : null;
  const valueText = formatDeltaValue(comparison.deltaValue, numberFormatConfig);

  switch (display) {
    case 'percent':
      return percentText ?? valueText;
    case 'value':
      return valueText;
    case 'both':
      return percentText ? `${percentText} (${valueText})` : valueText;
    default:
      return valueText;
  }
}

/** The comparison fields {@link buildDeltaCaption} reads. */
type DeltaCaptionComparison = {
  /** The comparison type. */
  type: 'previous-period' | 'delta';
  /** The value the headline is compared with. */
  baseline: number;
  /** The comparison's display label. */
  label: string;
};

/**
 * Builds the caption line of a delta-shaped comparison (`'previous-period'` / `'delta'`): the
 * relation to the baseline plus the baseline's own formatted value, e.g.
 * `'vs prior month (35.34M)'` or `'vs Total Cost (107.27M)'`.
 *
 * - `labelOverride` (`KpiComparisonStyleOptions.label`) replaces the whole caption verbatim --
 *   the consumer owns the text, so no baseline is appended.
 * - A `'delta'` label arrives as the bare measure title (`'Total Cost'`) and gets the localized
 *   `vs` relation; a `'previous-period'` label is already a localized relation (`'vs prior month'`).
 * - An empty label (a measure titled with a bare number, dropped by the data layer, or cleared in
 *   `onBeforeRender`) falls back to the relation against the value alone (`'vs 107.27M'`), so the
 *   delta never renders with nothing to anchor it to.
 *
 * Shared by the visible readout (`kpi-comparison.tsx`) and the aria summary
 * ({@link summarizeComparisonForAria}) so assistive tech hears exactly the displayed caption.
 *
 * @param comparison - The delta-shaped comparison: its `type`, the `baseline` value it is
 *   measured against, and its display `label`.
 * @param numberFormatConfig - Number format for the baseline value.
 * @param t - Translate function that resolves the `kpi.comparison.*` templates.
 * @param labelOverride - Consumer caption that replaces the built one verbatim, when set.
 * @returns The caption text.
 */
export function buildDeltaCaption(
  comparison: DeltaCaptionComparison,
  numberFormatConfig: NumberFormatConfig | undefined,
  t: KpiTranslateFn,
  labelOverride?: string,
): string {
  if (labelOverride !== undefined) {
    return labelOverride;
  }
  const baselineText = formatKpiValue(comparison.baseline, numberFormatConfig);
  if (!comparison.label) {
    return t('kpi.comparison.vsBaseline', { label: baselineText });
  }
  const relation =
    comparison.type === 'delta'
      ? t('kpi.comparison.vsBaseline', { label: comparison.label })
      : comparison.label;
  return t('kpi.comparison.withBaseline', { label: relation, baseline: baselineText });
}

/** The comparison fields {@link metricFor} reads. */
type ComparisonMetrics = {
  /** The comparison type. */
  type: string;
  /** The absolute difference from the baseline, for delta comparisons. */
  deltaValue?: number;
  /** The difference as a percentage of the baseline, for delta comparisons. */
  deltaPercent?: number;
  /** The headline as a percentage of the target, for target comparisons. */
  percentOfTarget?: number;
};

/**
 * Picks the metric a comparison's color (and conditional icon) should be evaluated against, per
 * the contract documented on {@link KpiComparisonInfo} / `KpiComparisonStyleOptions.color`:
 * delta-shaped comparisons compare on `deltaPercent`, `'target'` compares on `percentOfTarget`,
 * and `'value'` has no applicable metric here -- it's colored by its own measure instead.
 *
 * A zero baseline leaves `deltaPercent` undefined (division by zero); this deliberately does
 * NOT fall back to `deltaValue` -- an absolute delta isn't the same unit as a user's percent
 * condition (e.g. `> 5` meaning 5%), and sign-based default coloring would misapply too.
 * `undefined` means "no metric to evaluate against", which `resolveComparisonColor` /
 * `resolveConditionalIcon` both already treat as no color / no icon.
 *
 * @param comparison - The comparison, read by its `type`; only its `deltaPercent` and
 *   `percentOfTarget` can be returned (`deltaValue` is deliberately never used).
 * @returns The metric as a percentage, or `undefined` when there is none to evaluate.
 */
export function metricFor(comparison: ComparisonMetrics): number | undefined {
  switch (comparison.type) {
    case PREVIOUS_PERIOD:
    case 'delta':
      return comparison.deltaPercent;
    case 'target':
      return comparison.percentOfTarget;
    default:
      return undefined;
  }
}

/**
 * Translates the internal {@link KpiComparisonData} into the public {@link KpiComparisonInfo}
 * shape exposed to `onBeforeRender`/`onDataPointClick` consumers, resolving `'previous-period'`'s
 * `labelKey` to display text via `t()`. Internal-only rendering metadata (`color`,
 * `numberFormatConfig`) is intentionally dropped -- it's not part of the public contract.
 *
 * @param comparison - Internal comparison data computed from the query result.
 * @param t - Translate function that resolves a `'previous-period'` `labelKey`.
 * @returns The public comparison info.
 */
export function toKpiComparisonInfo(
  comparison: KpiComparisonData,
  t: (key: string) => string,
): KpiComparisonInfo {
  switch (comparison.type) {
    case PREVIOUS_PERIOD:
      return {
        type: PREVIOUS_PERIOD,
        baseline: comparison.baseline,
        deltaValue: comparison.deltaValue,
        deltaPercent: comparison.deltaPercent,
        label: t(comparison.labelKey),
      };
    case 'delta':
      return {
        type: 'delta',
        baseline: comparison.baseline,
        deltaValue: comparison.deltaValue,
        deltaPercent: comparison.deltaPercent,
        label: comparison.label,
      };
    case 'target':
      return {
        type: 'target',
        target: comparison.target,
        percentOfTarget: comparison.percentOfTarget,
        toGo: comparison.toGo,
        label: comparison.label,
      };
    case 'value':
      return {
        type: 'value',
        value: comparison.value,
        label: comparison.label,
      };
  }
}

/**
 * Builds the public {@link KpiRenderOptions} passed to `onBeforeRender`, translating the
 * comparison's `labelKey` (when present) to display text up front -- this always runs, whether
 * or not a consumer supplied `onBeforeRender`, so the label is resolved exactly once per render.
 *
 * @param chartData - Internal KPI chart data computed from the query result.
 * @param t - Translate function that resolves the comparison's `labelKey`.
 * @returns The render options a consumer's `onBeforeRender` receives.
 */
export function toKpiRenderOptions(
  chartData: KpiChartData,
  t: (key: string) => string,
): KpiRenderOptions {
  return {
    value: chartData.value,
    valueTitle: chartData.valueTitle,
    valueColor: chartData.valueColor,
    valuePeriodMs: chartData.valuePeriodMs,
    categoryDisplayValue: chartData.categoryDisplayValue,
    comparison: chartData.comparison ? toKpiComparisonInfo(chartData.comparison, t) : undefined,
    sparklinePoints: chartData.sparklinePoints,
  };
}

/**
 * Reads the comparison's own measure column -- the one queried alongside the headline -- or
 * `undefined` when the comparison has none (`'previous-period'`, or a fixed-number `'target'`).
 *
 * @param comparison - Internal comparison config to read the measure from.
 * @returns The comparison's measure column, or `undefined` when it has none.
 */
export function comparisonMeasureColumn(
  comparison: KpiComparisonInternal | undefined,
): StyledMeasureColumn | undefined {
  if (!comparison) {
    return undefined;
  }
  switch (comparison.type) {
    case 'delta':
    case 'value':
      return comparison.value;
    case 'target':
      return typeof comparison.target === 'number' ? undefined : comparison.target;
    default:
      return undefined;
  }
}

/**
 * Picks the figure that IS the comparison measure's queried value, as opposed to the figures
 * derived from it (`deltaValue`, `deltaPercent`, `toGo`, ...) which belong to no data option.
 * `'previous-period'`'s `baseline` is deliberately excluded: it's a prior bucket of the headline
 * measure, not a measure of its own, and has no data option to hang an entry off.
 *
 * @param comparison - Public comparison info to read the queried value from.
 * @returns The comparison measure's queried value, or `undefined` when it has no measure.
 */
function comparisonMeasureValue(comparison: KpiComparisonInfo): number | undefined {
  switch (comparison.type) {
    case 'delta':
      return comparison.baseline;
    case 'target':
      return comparison.target;
    case 'value':
      return comparison.value;
    default:
      return undefined;
  }
}

/**
 * Builds a measure-backed entry, formatted with that measure's own config.
 *
 * @param measure - Measure column the entry describes.
 * @param value - Queried value of that measure.
 * @returns The data point entry for the measure.
 */
function toMeasureEntry(measure: StyledMeasureColumn, value: number): DataPointEntry {
  return {
    ...getDataPointMetadata(measure),
    value,
    displayValue: formatKpiValue(value, measure.numberFormatConfig),
  };
}

/**
 * Builds the `entries.category` of a KPI data point: the category column's metadata, the raw
 * category value, and that value formatted the way the category formats it.
 *
 * A date category formats a numeric value as an epoch: the datetime formatter parses only ISO
 * strings and dates, and throws on a number, which would escape the click handler with no event
 * reported. Query results carry dates as strings, but `categoryValue` is typed `string | number`,
 * so an `onBeforeRender` consumer can supply one.
 *
 * @param category - The category data option.
 * @param value - The raw category value of the bucket.
 * @returns The category entry.
 */
function toCategoryEntry(
  category: NonNullable<KpiChartDataOptionsInternal['category']>,
  value: string | number,
): DataPointEntry {
  const formattable =
    typeof value === 'number' && isDatetime(category.column.type) ? new Date(value) : value;
  return {
    ...getDataPointMetadata(category),
    value,
    displayValue: createFormatter(category)(formattable),
  };
}

/**
 * Builds the click/context-menu payload: the standard `entries` structure, keyed by the
 * `KpiChartDataOptions` field each zone comes from, plus the resolved `comparison` math.
 *
 * Numbers come from the (possibly `onBeforeRender`-adjusted) render options, so entries always
 * describe what the card actually shows. `categoryValue` is the exception -- it's the raw
 * category cell of the bucket the query resolved (`KpiChartData.categoryValue`), since
 * `onBeforeRender` can only restate the period as an epoch, not as the attribute's own value.
 *
 * @param renderOptions - Render options the card was painted from.
 * @param dataOptions - Internal KPI data options supplying each entry's column metadata.
 * @param categoryValue - Raw category value of the bucket the headline was read from.
 * @returns The public data point passed to click/context-menu handlers.
 */
export function toKpiDataPoint(
  renderOptions: KpiRenderOptions,
  dataOptions: KpiChartDataOptionsInternal,
  categoryValue?: string | number,
): KpiDataPoint {
  const entries: NonNullable<KpiDataPoint['entries']> = {};

  if (renderOptions.value !== undefined) {
    entries.value = toMeasureEntry(dataOptions.value, renderOptions.value);
  }

  if (dataOptions.category && categoryValue !== undefined) {
    entries.category = toCategoryEntry(dataOptions.category, categoryValue);
  }

  // Guarded on the type still matching, same rule as `toComparisonDisplay`: an `onBeforeRender`
  // consumer can swap the comparison's type outright, and the configured measure then describes
  // a different quantity than the one on display -- attaching it would mislabel the entry.
  const comparisonMeasure = comparisonMeasureColumn(dataOptions.comparison);
  const comparisonValue =
    renderOptions.comparison?.type === dataOptions.comparison?.type && renderOptions.comparison
      ? comparisonMeasureValue(renderOptions.comparison)
      : undefined;
  if (comparisonMeasure && comparisonValue !== undefined) {
    entries.comparison = toMeasureEntry(comparisonMeasure, comparisonValue);
  }

  return {
    origin: 'card',
    comparison: renderOptions.comparison,
    entries,
  };
}

/**
 * Builds the public {@link KpiDataPoint} reported when one sparkline point is clicked or
 * right-clicked: that bucket's value and category, marked `origin: 'sparkline'`.
 *
 * Carries no comparison. A comparison describes the headline (its baseline, target or secondary
 * value), not an individual bucket. A gap (`null` `y`) has no value entry. A zero-filled bucket
 * has a category entry like any other, its date written as its neighbors write theirs; a point
 * without a `categoryValue` has none, and is not reported at all when the card has a category (see
 * {@link isReportableSparklinePoint}).
 *
 * @param point - The sparkline point the event landed on, as drawn.
 * @param dataOptions - Internal KPI data options supplying each entry's column metadata.
 * @returns The public data point passed to click/context-menu handlers.
 */
export function toKpiSparklineDataPoint(
  point: SparklinePoint,
  dataOptions: KpiChartDataOptionsInternal,
): KpiDataPoint {
  const entries: NonNullable<KpiDataPoint['entries']> = {};

  if (point.y !== null) {
    entries.value = toMeasureEntry(dataOptions.value, point.y);
  }

  if (dataOptions.category && point.categoryValue !== undefined) {
    entries.category = toCategoryEntry(dataOptions.category, point.categoryValue);
  }

  return { origin: 'sparkline', entries };
}

/**
 * Checks whether a sparkline point event may report the point. With a category configured, a
 * point must carry its `categoryValue`: without one it names no bucket, and a filter builder
 * (cross-filtering, Jump to Dashboard) would read it as a point with no category at all, i.e. one
 * that filters nothing. Such a point is not clickable: its click and right-click are consumed and
 * no event fires. That covers a zero-filled bucket whose date form the card cannot reproduce (see
 * `withMissingDateBucketsAsZeros`) and any point a consumer's `onBeforeRender` rebuilt without it.
 *
 * @param point - The sparkline point an event landed on.
 * @param dataOptions - Internal KPI data options.
 * @returns Whether the point may be reported.
 */
export function isReportableSparklinePoint(
  point: SparklinePoint,
  dataOptions: KpiChartDataOptionsInternal,
): boolean {
  return !dataOptions.category || point.categoryValue !== undefined;
}

/**
 * Comparison data shaped for display: same as {@link KpiComparisonData}, but with
 * `'previous-period'`'s `labelKey` already resolved to `label` (matching `'delta'`'s shape), so
 * `kpi-comparison.tsx` only ever needs to read `label`.
 */
export type KpiComparisonDisplay =
  | {
      type: 'previous-period' | 'delta';
      baseline: number;
      deltaValue: number;
      deltaPercent?: number;
      label: string;
      color?: string;
    }
  | {
      type: 'target';
      target: number;
      percentOfTarget?: number;
      toGo: number;
      label: string;
      color?: string;
    }
  | {
      type: 'value';
      value: number;
      label: string;
      color?: string;
      numberFormatConfig?: NumberFormatConfig;
    };

/**
 * Combines the (possibly `onBeforeRender`-modified) public comparison info with the internal-only
 * metadata (`color`, `numberFormatConfig`) that never left `original` in the first place, so the
 * card can display a consumer's numeric/label override without losing its coloring/formatting.
 * The metadata is only carried over when the type is unchanged -- if a consumer's callback swaps
 * the comparison type entirely, there's no matching original metadata to reuse.
 *
 * @param original - Internal comparison data from before `onBeforeRender`, if any.
 * @param publicInfo - The comparison info to display, possibly changed by `onBeforeRender`.
 * @returns The comparison to display, uncolored and with the default format when the type changed.
 */
export function toComparisonDisplay(
  original: KpiComparisonData | undefined,
  publicInfo: KpiComparisonInfo,
): KpiComparisonDisplay {
  const matchingOriginal = original && original.type === publicInfo.type ? original : undefined;
  const color =
    matchingOriginal && 'color' in matchingOriginal ? matchingOriginal.color : undefined;

  switch (publicInfo.type) {
    case PREVIOUS_PERIOD:
    case 'delta':
      return {
        type: publicInfo.type,
        baseline: publicInfo.baseline,
        deltaValue: publicInfo.deltaValue,
        deltaPercent: publicInfo.deltaPercent,
        label: publicInfo.label,
        color,
      };
    case 'target':
      return {
        type: 'target',
        target: publicInfo.target,
        percentOfTarget: publicInfo.percentOfTarget,
        toGo: publicInfo.toGo,
        label: publicInfo.label,
        color,
      };
    case 'value':
      return {
        type: 'value',
        value: publicInfo.value,
        label: publicInfo.label,
        color,
        numberFormatConfig:
          matchingOriginal?.type === 'value' ? matchingOriginal.numberFormatConfig : undefined,
      };
  }
}

/**
 * Consumer overrides for the `'target'` comparison's built-in strings
 * (`KpiComparisonStyleOptions.ofGoalText` / `.toGoText`), already threaded through design
 * options. When set, each replaces its localized `kpi.target.*` template.
 */
export type KpiTargetTextOverrides = {
  ofGoalText?: string;
  toGoText?: string;
};

/** The target comparison fields {@link buildTargetReadout} reads. */
type TargetFigures = {
  /** The target value. */
  target: number;
  /** The headline as a percentage of the target, when it can be computed. */
  percentOfTarget?: number;
  /** How much is left to reach the target. */
  toGo: number;
  /** The target's display label. */
  label: string;
};

/**
 * Builds the two display strings of a `'target'` comparison -- the percent-of-goal line (e.g.
 * `'82% of goal ($1M)'`, absent when the percent isn't computable) and the amount-to-go line (e.g.
 * `'$250K to go'`) -- from the localized `kpi.target.*` templates, or the consumer's per-instance
 * override templates when set. Template variables: `{{percent}}`, `{{goal}}` (the target's display
 * label), `{{goalValue}}` (the target formatted with `numberFormatConfig`) and `{{value}}` (the
 * amount to go). Shared by the visible readout (`kpi-comparison.tsx`) and the aria summary
 * ({@link summarizeComparisonForAria}) so assistive tech always hears exactly the displayed wording.
 *
 * @param comparison - The target comparison: the `target` value, the headline's
 *   `percentOfTarget` (absent when the target is zero), the `toGo` amount (only its magnitude is
 *   shown) and the target's display `label`.
 * @param numberFormatConfig - Number format for the target and the amount to go.
 * @param t - Translate function that resolves the `kpi.target.*` and percent templates.
 * @param overrides - Consumer templates that replace the localized ones, when set.
 * @returns The percent-of-goal text (absent without a percent) and the amount-to-go text.
 */
export function buildTargetReadout(
  comparison: TargetFigures,
  numberFormatConfig: NumberFormatConfig | undefined,
  t: KpiTranslateFn,
  overrides?: KpiTargetTextOverrides,
): { ofGoalText?: string; toGoText: string } {
  // The '{{percent}} of goal' template carries no unit of its own, so the percent sign must be
  // baked into the interpolated value; `{{goal}}` (the target's display label) and `{{goalValue}}`
  // (its formatted number) are offered to templates that want to name or quantify the goal.
  const percentText =
    comparison.percentOfTarget !== undefined
      ? formatPercentOfTarget(comparison.percentOfTarget, t)
      : undefined;
  const ofGoalVars = {
    percent: percentText ?? '',
    goal: comparison.label,
    goalValue: formatKpiValue(comparison.target, numberFormatConfig),
  };
  const ofGoalText =
    percentText !== undefined
      ? overrides?.ofGoalText !== undefined
        ? interpolateTemplate(overrides.ofGoalText, ofGoalVars)
        : t('kpi.target.ofGoal', ofGoalVars)
      : undefined;

  const toGoVars = { value: formatKpiValue(Math.abs(comparison.toGo), numberFormatConfig) };
  const toGoText =
    overrides?.toGoText !== undefined
      ? interpolateTemplate(overrides.toGoText, toGoVars)
      : t('kpi.target.toGo', toGoVars);

  return { ofGoalText, toGoText };
}

/**
 * Builds the comparison segment of the card's `aria-label`, e.g.
 * `'+20.00% vs prior month (35.34M)'` -- always exactly the text the visible readout shows.
 *
 * Delta-shaped comparisons voice the delta text plus the caption from {@link buildDeltaCaption}.
 * `'target'` comparisons read the same localized (or consumer-overridden) strings as the visible
 * readout ({@link buildTargetReadout}) and follow the same `display` semantics (see
 * `kpi-comparison.tsx`): `'percent'` reads the percent-of-goal line, `'value'` the amount-to-go
 * line, `'both'` reads both; an unavailable percent falls back to the amount-to-go line.
 * `labelOverride` (`KpiComparisonStyleOptions.label`) applies exactly as in the readout: it is the
 * whole delta caption, the `{{goal}}` name of a target, or the label of a `'value'` comparison.
 *
 * @param comparison - The comparison as displayed.
 * @param numberFormatConfig - Number format for the delta, baseline, target and amount to go; a
 *   `'value'` comparison uses its own format instead.
 * @param t - Translate function that resolves the comparison templates.
 * @param display - Which form the readout shows; defaults to `'percent'`.
 * @param targetTextOverrides - Consumer templates for the `'target'` strings, when set.
 * @param labelOverride - Consumer label (`KpiComparisonStyleOptions.label`), when set.
 * @returns The spoken comparison text.
 */
export function summarizeComparisonForAria(
  comparison: KpiComparisonDisplay,
  numberFormatConfig: NumberFormatConfig | undefined,
  t: KpiTranslateFn,
  display: 'percent' | 'value' | 'both' = 'percent',
  targetTextOverrides?: KpiTargetTextOverrides,
  labelOverride?: string,
): string {
  const label = labelOverride ?? comparison.label;
  switch (comparison.type) {
    case PREVIOUS_PERIOD:
    case 'delta': {
      const deltaText = formatDelta(comparison, display, t, numberFormatConfig) ?? '';
      const caption = buildDeltaCaption(comparison, numberFormatConfig, t, labelOverride);
      return caption ? `${deltaText} ${caption}` : deltaText;
    }
    case 'target': {
      const { ofGoalText, toGoText } = buildTargetReadout(
        { ...comparison, label },
        numberFormatConfig,
        t,
        targetTextOverrides,
      );
      if (display === 'value' || !ofGoalText) {
        return toGoText;
      }
      return display === 'both' ? `${ofGoalText}, ${toGoText}` : ofGoalText;
    }
    case 'value': {
      const valueText = formatKpiValue(comparison.value, comparison.numberFormatConfig);
      // A comparison measure that is just a fixed number has no label of its own, and prefixing
      // an empty one would leave a stray space in the summary.
      return label ? `${label} ${valueText}` : valueText;
    }
  }
}

/** A sparkline point, as far as {@link resolvePeriodCaption} reads it. */
type CaptionedPoint = Pick<SparklinePoint, 'x' | 'blur' | 'categoryDisplayValue'>;

/** What {@link resolvePeriodCaption} captions the card from. */
export type PeriodCaptionInput = {
  /** Epoch of the headline bucket, when the headline is one date bucket. */
  valuePeriodMs?: number;
  /** Label of the headline bucket, when the headline is one bucket of a dateless category. */
  categoryDisplayValue?: string;
  /** The sparkline points, carrying their `blur` while a highlight is active. */
  sparklinePoints?: readonly CaptionedPoint[];
  /** Whether each point's `x` is an epoch; otherwise a point is named by its own label. */
  isDateCategory: boolean;
  /** Formats an epoch the way the caption shows a period. */
  formatPeriod: (epochMs: number) => string;
  t: KpiTranslateFn;
};

/**
 * Builds the card's period caption: what the headline covers.
 *
 * A headline that is one bucket (`valuePeriodMs` or `categoryDisplayValue` set) is captioned with
 * that bucket, as `'Jul 2024 · latest of 3'` while a highlight selects several buckets. An
 * aggregate headline (`valueMode: 'total'`) has no caption of its own, but under a highlight it
 * covers only the highlighted buckets, so it is captioned with them: the bucket itself for one, the
 * `'Jan 2024 – Mar 2024'` range for an unbroken run, and `'3 selected'` otherwise.
 *
 * @param input - The headline bucket, the sparkline points and the formatting the caption needs.
 * @returns The caption, or `undefined` for an aggregate headline no highlight narrows.
 */
export function resolvePeriodCaption(input: PeriodCaptionInput): string | undefined {
  const { valuePeriodMs, categoryDisplayValue, sparklinePoints = [], isDateCategory, t } = input;
  const nameOf = (point: CaptionedPoint): string | undefined =>
    isDateCategory ? input.formatPeriod(point.x) : point.categoryDisplayValue;

  const highlighted = sparklinePoints.flatMap((point, index) =>
    point.blur === false ? [index] : [],
  );
  const count = highlighted.length;

  const headlineBucket =
    valuePeriodMs !== undefined && !isNaN(valuePeriodMs)
      ? input.formatPeriod(valuePeriodMs)
      : categoryDisplayValue;
  if (headlineBucket !== undefined) {
    return count > 1
      ? t('kpi.caption.latestOfSelected', { period: headlineBucket, count })
      : headlineBucket;
  }

  if (count === 0) {
    return undefined;
  }
  const first = nameOf(sparklinePoints[highlighted[0]]);
  if (count === 1) {
    return first;
  }
  const last = nameOf(sparklinePoints[highlighted[count - 1]]);
  const isUnbrokenRun = highlighted[count - 1] - highlighted[0] === count - 1;
  return isUnbrokenRun && first !== undefined && last !== undefined
    ? t('kpi.caption.periodRange', { from: first, to: last })
    : t('kpi.caption.selectedCount', { count });
}
