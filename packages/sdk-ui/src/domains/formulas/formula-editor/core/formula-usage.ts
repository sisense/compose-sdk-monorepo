/**
 * What references a shared formula — the model behind Manage's "Used in" list, the delete dialog's
 * note, and the reach line in the footer of both edit flows.
 *
 * `GET api/v1/formulas/usage?oids=…` is the source. It answers with an ARRAY of per-formula
 * records, each tagged by `formulaId`.
 *
 * ```json
 * [{ "formulaId": "4da3461c…", "usedByWidgets": [
 *      { "title": "Category Distribution Overview", "oid": "6a9d866c…",
 *        "dashboardid": "6a9d8604…", "dashboardTitle": "Sample - Ecommerce" }],
 *    "usedByDashboards": [{ "dashboardid": "6a9d8604…", "dashboardTitle": "Sample - Ecommerce" }],
 *    "usedByFormulas": [], "usedByAlerts": [] }]
 * ```
 *
 * {@link normalizeUsage} stays tolerant around that: the array may also arrive keyed by id or as a
 * bare record, and items as strings or objects. Anything it cannot recognize degrades to
 * {@link UNKNOWN_USAGE} — never to "no references", because a wrong guess must not tell the user
 * that nothing uses a formula that something does.
 */
import type { TFunction } from '@sisense/sdk-common';

import { i18nextInstance } from '@/infra/translation/initialize-i18n';

/** The kinds of thing that can reference a shared formula, in the order the design lists them. */
export const USAGE_GROUPS = ['dashboards', 'widgets', 'formulas', 'alerts'] as const;

/** Key of a group of places where a formula is used. */
export type UsageGroupKey = (typeof USAGE_GROUPS)[number];

/**
 * One thing that references the formula.
 */
export interface UsageItem {
  /** Empty when the instance names none: a list shows it as Untitled, in its language. */
  name: string;
  /** The dashboard it sits in — widgets and alerts have no address of their own. */
  where?: string;
  /** Dashboard id, when this item (or its host) can be linked to. */
  dashboardOid?: string;
}

/** The items of one kind that reference a formula. */
export interface UsageGroup {
  key: UsageGroupKey;
  items: UsageItem[];
}

/** Summary of everything that references a formula. */
export interface FormulaUsage {
  total: number;
  groups: UsageGroup[];
  /**
   * True when the usage could not be determined (request failed / shape unrecognized). Callers must
   * treat this as "might be in use", never as "not used".
   */
  unknown: boolean;
}

/** A group as the prose lines count it — "2 widgets" — by its plural key. */
const GROUP_PHRASES: Record<UsageGroupKey, string> = {
  dashboards: 'formulaEditor.usage.dashboards',
  widgets: 'formulaEditor.usage.widgets',
  formulas: 'formulaEditor.usage.formulas',
  alerts: 'formulaEditor.usage.alerts',
};

/** Values that go into a sentence as they are: the sentence is React text, which escapes them. */
const RAW = { interpolation: { escapeValue: false } };

/** Response keys Fusion uses, per group. */
const RESPONSE_KEYS: Record<UsageGroupKey, string[]> = {
  dashboards: ['usedByDashboards', 'dashboards'],
  widgets: ['usedByWidgets', 'widgets'],
  formulas: ['usedByFormulas', 'formulas'],
  alerts: ['usedByAlerts', 'alerts'],
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

/**
 * Reads the first present key from a record.
 *
 * @param source - The record to read.
 * @param keys - Candidate keys, in order of preference.
 * @returns The value under the first of `keys` that `source` has, or `undefined` when it has none
 * of them.
 */
function pick(source: Record<string, unknown>, keys: string[]): unknown {
  for (const key of keys) {
    if (key in source) return source[key];
  }
  return undefined;
}

/**
 * Coerces one raw entry — a bare string, or an object under any of the usual name keys.
 *
 * @param raw - One element of a `usedBy*` array, as the server sent it.
 * @returns The usage item; an entry with no usable name keeps an empty one, and is still counted,
 *   so a formula that only untitled widgets use does not look unused.
 */
function toItem(raw: unknown): UsageItem {
  if (typeof raw === 'string') return { name: raw.trim() ? raw : '' };
  if (!isRecord(raw)) return { name: '' };

  const name =
    [raw.title, raw.name, raw.dashboardTitle, raw.widgetTitle].find(
      (candidate): candidate is string => typeof candidate === 'string' && candidate.trim() !== '',
    ) ?? '';

  const where = [raw.dashboardTitle, raw.dashboard, raw.parentTitle].find(
    (candidate): candidate is string =>
      typeof candidate === 'string' && candidate.trim() !== '' && candidate !== name,
  );
  // The DASHBOARD's id, never the item's own `oid` — a widget's oid does not address a dashboard.
  // The API spells it `dashboardid`; accept the camelCase variants too.
  const dashboardOid = [raw.dashboardid, raw.dashboardOid, raw.dashboardId].find(
    (candidate): candidate is string => typeof candidate === 'string' && candidate.trim() !== '',
  );

  return { name, ...(where ? { where } : {}), ...(dashboardOid ? { dashboardOid } : {}) };
}

/**
 * An empty, *known* usage — nothing references the formula.
 */
export const EMPTY_USAGE: FormulaUsage = { total: 0, groups: [], unknown: false };

/**
 * Usage that could not be determined.
 */
export const UNKNOWN_USAGE: FormulaUsage = { total: 0, groups: [], unknown: true };

/**
 * Normalizes a raw `/formulas/usage` payload into groups. `oid` selects this formula's entry when
 * the response is keyed by formula id; a bare object is taken as that formula's own usage.
 *
 * @param raw - The response body, in any of the shapes described at the top of this module.
 * @param oid - The formula whose usage is wanted; picks its entry out of a multi-formula response.
 * @returns The formula's usage, or {@link UNKNOWN_USAGE} when the payload is not recognized.
 */
export function normalizeUsage(raw: unknown, oid?: string): FormulaUsage {
  // The documented shape: an array of per-formula records. Pick this formula's by `formulaId`,
  // falling back to the only entry when the server answered for a single oid without tagging it.
  // An entry tagged for another formula is never taken: its usage could make this one look unused.
  if (Array.isArray(raw)) {
    const entries = raw.filter(isRecord);
    const tagOf = (entry: Record<string, unknown>) => entry.formulaId ?? entry.oid;
    const match =
      (oid ? entries.find((entry) => tagOf(entry) === oid) : undefined) ??
      (entries.length === 1 && (!oid || tagOf(entries[0]) === undefined) ? entries[0] : undefined);
    return match ? fromRecord(match) : UNKNOWN_USAGE;
  }

  if (!isRecord(raw)) return UNKNOWN_USAGE;

  // Also accept a record keyed by formula id, or one formula's record on its own.
  const byId = oid ? raw[oid] : undefined;
  return fromRecord(isRecord(byId) ? byId : raw);
}

/**
 * Reads the `usedBy*` groups out of one formula's usage record.
 *
 * @param source - One formula's usage record.
 * @returns The non-empty groups and their total, or {@link UNKNOWN_USAGE} when the record has none
 * of the known group keys.
 */
function fromRecord(source: Record<string, unknown>): FormulaUsage {
  const groups: UsageGroup[] = [];
  let total = 0;
  let recognized = false;

  for (const key of USAGE_GROUPS) {
    const value = pick(source, RESPONSE_KEYS[key]);
    if (value === undefined) continue;
    recognized = true;
    // A known key holding something else is not "no references": it must not read as unused.
    if (!Array.isArray(value)) return UNKNOWN_USAGE;
    const items = value.map(toItem);
    total += items.length;
    if (items.length > 0) groups.push({ key, items });
  }

  return recognized ? { total, groups, unknown: false } : UNKNOWN_USAGE;
}

/**
 * "6 widgets, 4 dashboards and 2 other shared formulas" — the groups in descending size.
 *
 * @param usage - The usage whose groups to list.
 * @param t - Translates the groups and the words that join them.
 * @returns The groups as one list, or an empty string when there are none.
 */
function listGroups(usage: FormulaUsage, t: TFunction): string {
  const parts = [...usage.groups]
    .sort((a, b) => b.items.length - a.items.length)
    .map(({ key, items }) => t(GROUP_PHRASES[key], { count: items.length }));
  if (parts.length === 0) return '';
  // Each group joins the list with a comma, the last one with "and".
  const [first, ...rest] = parts;
  return rest.reduce((list, item, index) => {
    const key =
      index === rest.length - 1 ? 'formulaEditor.usage.listLast' : 'formulaEditor.usage.listNext';
    return t(key, { list, item, ...RAW });
  }, first);
}

/**
 * The delete dialog's note on a formula in use — "It is used in 6 widgets, 4 dashboards and 2 other
 * shared formulas. Each of them will keep a copy…" — with the groups in descending size: a delete
 * leaves each place that uses the formula a copy of its definition.
 *
 * @param usage - The formula's usage.
 * @param t - Translates the note.
 * @returns That note, or an empty string when the usage lists no references.
 */
export function describeReferences(usage: FormulaUsage, t: TFunction = i18nextInstance.t): string {
  const groups = listGroups(usage, t);
  return groups ? t('formulaEditor.usage.usedInKeepsCopy', { groups, ...RAW }) : '';
}

/**
 * "Changes apply to all 12 places that use it" — how far an edit reaches, read in the footer of both
 * edit flows. References that could not be read reach everywhere the formula is used.
 *
 * @param usage - The formula's usage.
 * @param t - Translates the line.
 * @returns The line, or an empty string when nothing references the formula.
 */
export function describeReach(usage: FormulaUsage, t: TFunction = i18nextInstance.t): string {
  if (usage.unknown) return t('formulaEditor.usage.reachUnknown');
  if (usage.total === 0) return '';
  return t('formulaEditor.usage.reach', { count: usage.total });
}
