/**
 * The aggregation menu offered per column — Fusion's sets, transcribed from the design's `AggMenu`
 * component so the order, glyphs and grouping match it exactly.
 *
 * The same menu serves the column list below the editor and the card on a token in the formula,
 * which is why it lives here rather than in either component.
 *
 * An option can carry a JAQL function, a date LEVEL, or both: `Years` inserts the column at its
 * years level, `# of years` counts the distinct values of that level.
 *
 * What the menus show is translated; what an option does — its function, level, glyph and the label
 * it gives a generated token name — is not.
 */
import type { TFunction } from '@sisense/sdk-common';

import { i18nextInstance } from '@/infra/translation/initialize-i18n';

import type { FormulaColumn } from '../types';

/** Calendar levels a date column can be inserted at, matching `DateDimension`'s level attributes. */
export const DATE_LEVELS = ['Years', 'Quarters', 'Months', 'Weeks', 'Days'] as const;

/** Sub-day levels, offered through the `Time` submenu. */
export const TIME_LEVELS = ['Minutes', 'MinutesRoundTo15', 'MinutesRoundTo30', 'Hours'] as const;

/** Date or time level a column can be aggregated by. */
export type DateLevel = (typeof DATE_LEVELS)[number] | (typeof TIME_LEVELS)[number];

/**
 * One entry in the aggregation menu.
 */
export interface AggregationOption {
  /** What the menus and the token's card call it. */
  name: string;
  /**
   * Monospaced mark shown in the menu's gutter. Submenu entries carry none — the parent row has
   * already said what they are. Tokens in the formula carry none either: only a shared formula is
   * marked, with `fx`.
   */
  glyph?: string;
  /** JAQL function the token aggregates with; `null` is *All items* — the column as raw data. */
  fn: string | null;
  /** Date level the token reads the column at. */
  level?: DateLevel;
  /**
   * How the level reads inside a generated token name, when the menu label is not what belongs
   * there — `Round to 30 min` is a menu instruction, `30 Minutes in Date` is a name.
   */
  tokenLabel?: string;
  /** Nested options, opened to the side. Only `Time` has them. */
  submenu?: AggregationOption[];
}

/**
 * A run of options, preceded by a label or a divider.
 */
export interface AggregationGroup {
  label?: string;
  divider?: boolean;
  options: AggregationOption[];
}

/**
 * An option of the editor's own, its name read from the dictionary each time it is shown: a token
 * keeps the option it is bound under, and its card says it in the language in force.
 *
 * @param key - The name's key under `formulaEditor.columns.aggregation`.
 * @param option - What the option does.
 * @returns The option.
 */
function named(key: string, option: Omit<AggregationOption, 'name'>): AggregationOption {
  return {
    ...option,
    get name() {
      return i18nextInstance.t(`formulaEditor.columns.aggregation.${key}`);
    },
  };
}

/**
 * The *All items* option — the column as raw data. The one aggregation every column offers, and
 * the only one that can carry a filter.
 */
export const ALL_ITEMS: AggregationOption = named('allItems', { glyph: '#', fn: null });

/** *All items* for a text column, glyphed `T`. */
const ALL_TEXT_ITEMS: AggregationOption = named('allItems', { glyph: 'T', fn: null });

/**
 * The *All items* option for one column — the glyph follows the data type, so the entry reads as
 * the kind of raw data it produces.
 *
 * @param column - The column the option is for; only its data type is read.
 * @returns The shared {@link ALL_ITEMS} entry, or its twin glyphed `T` when the column holds text.
 */
export function allItemsFor(column: Pick<FormulaColumn, 'type'>): AggregationOption {
  return column.type === 'text' ? ALL_TEXT_ITEMS : ALL_ITEMS;
}

/** The nine numeric aggregations, in the design's order (Variance before Standard deviation). */
const NUMERIC: AggregationOption[] = [
  named('sum', { glyph: 'Σ', fn: 'SUM' }),
  named('countAll', { glyph: '#', fn: 'COUNTALL' }),
  named('countUnique', { glyph: '|#|', fn: 'COUNTDISTINCT' }),
  named('min', { glyph: '↓', fn: 'MIN' }),
  named('max', { glyph: '↑', fn: 'MAX' }),
  named('average', { glyph: '⌀', fn: 'AVG' }),
  named('median', { glyph: '~', fn: 'MEDIAN' }),
  named('variance', { glyph: 'σ²', fn: 'VAR' }),
  named('standardDeviation', { glyph: 'σ', fn: 'STDEV' }),
];

/** Count unique is the one aggregation a text or merged column offers. */
const COUNT_UNIQUE = NUMERIC[2];

const LEVEL_GLYPHS: Readonly<Record<(typeof DATE_LEVELS)[number], string>> = {
  Years: 'Y',
  Quarters: 'Q',
  Months: 'M',
  Weeks: 'W',
  Days: 'D',
};

/** Continuous levels — read the column AT that level: `Years`, its name under `years`. */
const DATE_CONTINUOUS: AggregationOption[] = DATE_LEVELS.map((level) =>
  named(level.toLowerCase(), { glyph: LEVEL_GLYPHS[level], fn: null, level }),
);

/** "# of years" etc. — the distinct count of that level, its name under `countOfYears`. */
const DATE_COUNTS: AggregationOption[] = DATE_LEVELS.map((level) =>
  named(`countOf${level}`, { glyph: '|#|', fn: 'COUNTDISTINCT', level }),
);

/** The `Time` submenu: sub-day levels, each rounded differently. */
const TIME_SUBMENU: AggregationOption[] = [
  named('everyMinute', { fn: null, level: 'Minutes', tokenLabel: 'Minutes' }),
  named('roundTo15Min', { fn: null, level: 'MinutesRoundTo15', tokenLabel: '15 Minutes' }),
  named('roundTo30Min', { fn: null, level: 'MinutesRoundTo30', tokenLabel: '30 Minutes' }),
  named('hours', { fn: null, level: 'Hours', tokenLabel: 'Hours' }),
];

const TIME: AggregationOption = named('time', { glyph: 'T', fn: null, submenu: TIME_SUBMENU });

/**
 * Whether a column enters a formula as a value by default. Only an unmerged numeric column does:
 * a merged column (an ID, a join key) is raw data whatever its dimtype says, which is why summing
 * one is never the default.
 *
 * @param column - The column to classify, by its data type and its `merged` flag.
 * @returns Whether the column is numeric (or a measure) and not merged.
 */
function isAggregatable(column: Pick<FormulaColumn, 'type' | 'merged'>): boolean {
  return (column.type === 'numeric' || column.type === 'measure') && !column.merged;
}

/**
 * Fills in `merged` from the element the host supplied, so the rule works against a real data model
 * without every host having to restate a flag sdk-data already carries.
 *
 * @param column - A column as the host supplied it.
 * @returns The column itself when it already states `merged` or its element carries no such flag;
 * otherwise a copy with `merged` taken from the element.
 */
export function withMergedFlag(column: FormulaColumn): FormulaColumn {
  if (column.merged !== undefined) return column;
  const merged = (column.element as { merged?: boolean } | undefined)?.merged;
  return merged === undefined ? column : { ...column, merged };
}

/**
 * The aggregation menu for a column. A date offers its continuous levels, then the `Time` submenu
 * and the distinct count of each level; an unmerged numeric column offers raw data plus the nine
 * numeric aggregations; anything else (text, or a merged key) offers raw data plus a unique count.
 *
 * @param column - The column the menu is for, by its data type and its `merged` flag.
 * @param t - Translates the group labels; the editor's own by default.
 * @returns The menu's option groups, in display order.
 */
export function aggregationsForColumn(
  column: Pick<FormulaColumn, 'type' | 'merged'>,
  t: TFunction = i18nextInstance.t,
): AggregationGroup[] {
  if (column.type === 'datetime') {
    return [
      { label: t('formulaEditor.columns.aggregationGroup.continuous'), options: DATE_CONTINUOUS },
      {
        divider: true,
        label: t('formulaEditor.columns.aggregationGroup.aggregated'),
        options: [TIME, ...DATE_COUNTS],
      },
    ];
  }
  if (isAggregatable(column)) {
    return [{ options: [allItemsFor(column)] }, { divider: true, options: NUMERIC }];
  }
  // Text, and any merged column — a key, and summing keys is meaningless: raw data, plus the one
  // count it can still answer.
  return [{ options: [allItemsFor(column), COUNT_UNIQUE] }];
}

/**
 * What a column lands as when it is added to a formula — the default the design's table sets:
 * an unmerged numeric column arrives as a value (`Sum`), everything else as raw data, and a date
 * carries a level with it.
 *
 * @param column - The column being added, by its data type and its `merged` flag.
 * @returns The `Years` level for a date, `Sum` for an unmerged numeric column, and the column's
 * raw-data option for anything else.
 */
export function defaultAggregationFor(
  column: Pick<FormulaColumn, 'type' | 'merged'>,
): AggregationOption {
  if (column.type === 'datetime') return DATE_CONTINUOUS[0]; // Years
  if (isAggregatable(column)) return NUMERIC[0]; // Sum
  return allItemsFor(column);
}

/**
 * Identifies an option by what it does, so a token's binding survives a re-render.
 *
 * @param fn - The option's JAQL function, or `null` for raw data.
 * @param level - The date level the option reads the column at, if any.
 * @returns A `FUNCTION:LEVEL` key, such as `SUM:` or `COUNTDISTINCT:Years`; raw data reads as
 * `ALL`.
 */
export function optionKey(fn: string | null, level?: DateLevel): string {
  return `${fn ?? 'ALL'}:${level ?? ''}`;
}

/** Every option the menus can offer, submenu entries included, indexed by {@link optionKey}. */
const OPTION_INDEX: ReadonlyMap<string, AggregationOption> = new Map(
  [...NUMERIC, ...DATE_CONTINUOUS, ...DATE_COUNTS, ...TIME_SUBMENU].map(
    (option) => [optionKey(option.fn, option.level), option] as const,
  ),
);

/**
 * Looks an option back up from what it does — see {@link optionKey}. Plain *All items* is absent
 * (its key collides with a levelled one); callers fall back to {@link ALL_ITEMS}.
 *
 * @param key - A key built by {@link optionKey}.
 * @returns The option with that key, or `undefined` when there is none.
 */
export function optionByKey(key: string): AggregationOption | undefined {
  return OPTION_INDEX.get(key);
}

/**
 * Whether two options mean the same thing (same function, same level).
 *
 * @param a - The option a token is currently bound to, if any.
 * @param b - The menu option to compare it with.
 * @returns Whether `a` is set and matches `b` in both function and level.
 */
export function sameOption(a: AggregationOption | undefined, b: AggregationOption): boolean {
  return a !== undefined && a.fn === b.fn && a.level === b.level;
}

/**
 * The label the aggregation control shows for the current binding — the menu entry's own name, and
 * for a date that is the level, which is why the design puts the level in this one control rather
 * than adding a second.
 *
 * @param option - The option the token is bound to; `undefined` means raw data.
 * @returns The option's name, or `All items` when there is no option.
 */
export function aggregationLabel(option: AggregationOption | undefined): string {
  return option?.name ?? ALL_ITEMS.name;
}
