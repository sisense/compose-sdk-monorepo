/**
 * Grouping, searching and popover placement for the Columns browser.
 *
 * Pure: the caller supplies the columns, the query and the measured rects.
 */
import type { FormulaColumn } from '../types';

/** Fallback group name for columns the host did not attribute to a table. */
export const UNGROUPED_TABLE = 'Columns';

/**
 * The mark of a column's type, in the right panel and the autocomplete alike. A date has none: both
 * draw a calendar instead.
 *
 * @param type - The column's type.
 * @returns The glyph.
 */
export const columnGlyph = (type: FormulaColumn['type']): string =>
  type === 'text' ? 'T' : type === 'measure' ? 'Σ' : '#';

/**
 * A run of characters matched by the query, for highlighting.
 */
export interface MatchRange {
  from: number;
  to: number;
}

/** Column entry shown in the column browser. */
export interface BrowserColumn {
  column: FormulaColumn;
  /** Where the query matched the column's name, if it did. */
  match: MatchRange | null;
}

/** Table group of columns shown in the column browser. */
export interface BrowserGroup {
  table: string;
  /** Columns to show — every column when the table name itself matched, else only the hits. */
  columns: BrowserColumn[];
  /** How many columns the table has in total, for the "matches of total" line. */
  total: number;
  /** True when the query matched the TABLE name, so all of its columns are shown. */
  tableMatched: boolean;
}

/**
 * Finds the matched run of `query` in `text`, case-insensitively.
 *
 * @param text - The text to search, such as a column name.
 * @param query - The search text, already trimmed and lower-cased.
 * @returns Where the first match sits in `text`, or `null` when the query is empty or not found.
 */
function findMatch(text: string, query: string): MatchRange | null {
  if (!query) return null;
  const at = text.toLowerCase().indexOf(query);
  return at === -1 ? null : { from: at, to: at + query.length };
}

/**
 * Groups columns by table and applies the query.
 *
 * Search matches column AND table names: a table whose own name matches keeps all of its columns,
 * so searching for a table is a way to browse it. Groups with no hit at all drop out.
 *
 * @param columns - Every column the browser can list.
 * @param query - The search text as typed; trimmed and matched case-insensitively.
 * @returns One group per table, in the order the tables first appear in `columns`.
 */
export function buildColumnGroups(columns: FormulaColumn[], query: string): BrowserGroup[] {
  const q = query.trim().toLowerCase();
  const byTable = new Map<string, FormulaColumn[]>();
  for (const column of columns) {
    const table = column.table || UNGROUPED_TABLE;
    const list = byTable.get(table);
    if (list) list.push(column);
    else byTable.set(table, [column]);
  }

  const groups: BrowserGroup[] = [];
  for (const [table, all] of byTable) {
    const tableMatched = !!q && table.toLowerCase().includes(q);
    const matched = all
      .map((column) => ({ column, match: findMatch(column.name, q) }))
      .filter((entry) => !q || tableMatched || entry.match !== null);

    if (q && !tableMatched && matched.length === 0) continue;
    groups.push({ table, columns: matched, total: all.length, tableMatched });
  }
  return groups;
}

/**
 * Whether a group is open: while a query is live every group with a hit is expanded, including ones
 * the user had collapsed — the result is useless if it is hidden behind a chevron.
 *
 * @param table - The group's table name.
 * @param query - The current search text.
 * @param collapsed - The tables the user has collapsed.
 * @returns Whether the group's columns are shown.
 */
export function isGroupOpen(table: string, query: string, collapsed: ReadonlySet<string>): boolean {
  return query.trim() !== '' || !collapsed.has(table);
}
