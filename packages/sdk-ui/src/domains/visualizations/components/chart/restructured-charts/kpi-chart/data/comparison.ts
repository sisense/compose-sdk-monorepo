/**
 * Computes a delta comparison (absolute and percent change) between `value` and `baseline`.
 *
 * @param value - The number being compared: the headline value, or the last bucket's value.
 * @param baseline - The number it is compared against.
 * @returns `deltaValue`, the signed change `value - baseline`, and `deltaPercent`, that change as
 * a percentage of the baseline's magnitude (so its sign follows the direction of change even for
 * a negative baseline), or `undefined` when the baseline is `0`.
 */
export function calcDeltaComparison(value: number, baseline: number) {
  return {
    deltaValue: value - baseline,
    deltaPercent: baseline === 0 ? undefined : ((value - baseline) / Math.abs(baseline)) * 100,
  };
}

/**
 * Computes a target comparison (percent of goal and remaining amount) between `value` and `target`.
 *
 * @param value - The number measured against the goal.
 * @param target - The goal.
 * @returns `percentOfTarget`, `value` as a percentage of `target` (`undefined` when the target is
 * `0`), and `toGo`, the amount still missing to reach it (`target - value`, negative once the goal
 * is exceeded).
 */
export function calcTargetComparison(value: number, target: number) {
  return {
    percentOfTarget: target === 0 ? undefined : (value / target) * 100,
    toGo: target - value,
  };
}

/** Maps a `category` column's date granularity to its `'previous-period'` translation key. */
const GRANULARITY_TO_LABEL_KEY: Record<string, string> = {
  years: 'kpi.comparison.vsPriorYear',
  quarters: 'kpi.comparison.vsPriorQuarter',
  months: 'kpi.comparison.vsPriorMonth',
  weeks: 'kpi.comparison.vsPriorWeek',
  days: 'kpi.comparison.vsPriorDay',
};

/**
 * Resolves the `'previous-period'` comparison's translation key for the given `category` granularity,
 * falling back to a granularity-agnostic key when `granularity` is missing or unrecognized.
 *
 * @param granularity - The category's date granularity (for example `'Months'`), matched
 * case-insensitively, or `undefined` for a non-date category.
 * @returns A `kpi.comparison.vsPrior*` translation key.
 */
export function inferPeriodLabelKey(granularity: string | undefined): string {
  return (
    GRANULARITY_TO_LABEL_KEY[granularity?.toLowerCase() ?? ''] ?? 'kpi.comparison.vsPriorPeriod'
  );
}
