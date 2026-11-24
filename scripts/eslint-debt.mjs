// Pure helpers over parsed `eslint-suppressions.json` baselines, used by eslint-debt-report.mjs.
// A tree is a `Map<baselinePath, { [file]: { [rule]: { count } } }>`.

/**
 * Flattens baselines into one row per suppressed (file, rule).
 *
 * @param {Map<string, Record<string, Record<string, { count: number }>>>} tree - Parsed baselines keyed by path.
 * @returns {Array<{ baseline: string, file: string, rule: string, count: number }>} One row per suppressed (file, rule).
 */
export const flatten = (tree) =>
  [...tree].flatMap(([baseline, files]) =>
    Object.entries(files).flatMap(([file, rules]) =>
      Object.entries(rules).map(([rule, { count }]) => ({ baseline, file, rule, count })),
    ),
  );

/**
 * Sums row counts per grouping key.
 *
 * @param {Array<{ count: number }>} rows - Rows from `flatten`.
 * @param {(row: object) => string} keyFn - Returns the grouping key of a row.
 * @returns {Map<string, number>} Summed counts per key, in first-seen order.
 */
export const totalsBy = (rows, keyFn) =>
  rows.reduce((acc, row) => acc.set(keyFn(row), (acc.get(keyFn(row)) ?? 0) + row.count), new Map());

const SEPARATOR = '\u0000';
const baselineRuleKey = (row) => `${row.baseline}${SEPARATOR}${row.rule}`;

/**
 * Lists every (baseline, rule) whose total suppressed count grew. Totals rather than per-file
 * counts are compared so that moving a file that carries debt is not reported.
 *
 * @param {Map<string, object>} baseTree - Baselines at the comparison ref.
 * @param {Map<string, object>} headTree - Baselines being checked.
 * @returns {Array<{ baseline: string, rule: string, before: number, after: number }>} The grown totals.
 */
export const findRegressions = (baseTree, headTree) => {
  const before = totalsBy(flatten(baseTree), baselineRuleKey);
  return [...totalsBy(flatten(headTree), baselineRuleKey)]
    .filter(([key, after]) => after > (before.get(key) ?? 0))
    .map(([key, after]) => {
      const [baseline, rule] = key.split(SEPARATOR);
      return { baseline, rule, before: before.get(key) ?? 0, after };
    });
};

/**
 * Sums one baseline's counts per directory prefix, to cut debt into MR-sized chunks.
 *
 * @param {Array<{ baseline: string, file: string, count: number }>} rows - Rows from `flatten`.
 * @param {string} baseline - Baseline path to restrict to.
 * @param {number} depth - Number of leading path segments to group by.
 * @returns {Map<string, number>} Summed counts per directory prefix.
 */
export const byDirectory = (rows, baseline, depth) =>
  totalsBy(
    rows.filter((row) => row.baseline === baseline),
    (row) => row.file.split('/').slice(0, depth).join('/'),
  );
