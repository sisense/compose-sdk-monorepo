/**
 * What references a shared formula — the model behind "Where used", the delete rule, and the
 * blast-radius line the edit session shows before an update.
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
 * {@link UNKNOWN_USAGE} — never to "no references", because a wrong guess must not make a formula
 * look deletable when it is not (see {@link isDeletable}).
 */

/** The kinds of thing that can reference a shared formula, in the order the design lists them. */
export const USAGE_GROUPS = ['dashboards', 'widgets', 'formulas', 'alerts'] as const;

/** Key of a group of places where a formula is used. */
export type UsageGroupKey = (typeof USAGE_GROUPS)[number];

/**
 * One thing that references the formula.
 */
export interface UsageItem {
  name: string;
  /** The dashboard it sits in — widgets and alerts have no address of their own. */
  where?: string;
  /** Dashboard id, when this item (or its host) can be linked to. */
  dashboardOid?: string;
}

/** A labelled group of items that reference a formula. */
export interface UsageGroup {
  key: UsageGroupKey;
  label: string;
  items: UsageItem[];
}

/** Summary of everything that references a formula. */
export interface FormulaUsage {
  total: number;
  groups: UsageGroup[];
  /**
   * True when the usage could not be determined (request failed / shape unrecognized). Callers must
   * treat this as "might be in use" and block deletion, rather than as "not used".
   */
  unknown: boolean;
}

const GROUP_LABELS: Record<UsageGroupKey, string> = {
  dashboards: 'Dashboards',
  widgets: 'Widgets',
  formulas: 'Shared formulas',
  alerts: 'Alerts',
};

/** Singular/plural noun per group, for the prose lines. */
const GROUP_NOUNS: Record<UsageGroupKey, [string, string]> = {
  dashboards: ['dashboard', 'dashboards'],
  widgets: ['widget', 'widgets'],
  formulas: ['other shared formula', 'other shared formulas'],
  alerts: ['alert', 'alerts'],
};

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
 * @returns The usage item, or `null` when the entry carries no usable name.
 */
function toItem(raw: unknown): UsageItem | null {
  if (typeof raw === 'string') return raw.trim() ? { name: raw } : null;
  if (!isRecord(raw)) return null;

  const name = [raw.title, raw.name, raw.dashboardTitle, raw.widgetTitle].find(
    (candidate): candidate is string => typeof candidate === 'string' && candidate.trim() !== '',
  );
  if (!name) return null;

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
    // A known key holding something else is not "no references": the delete rule must stay safe.
    if (!Array.isArray(value)) return UNKNOWN_USAGE;
    const items = value.map(toItem).filter((item): item is UsageItem => item !== null);
    total += items.length;
    if (items.length > 0) groups.push({ key, label: GROUP_LABELS[key], items });
  }

  return recognized ? { total, groups, unknown: false } : UNKNOWN_USAGE;
}

/**
 * Whether the formula may be deleted. Fusion's rule: a referenced formula cannot be. Unknown usage
 * counts as "in use" — refusing a safe delete is recoverable, breaking live dashboards is not.
 *
 * @param usage - The formula's usage, as {@link normalizeUsage} reports it.
 * @returns Whether the usage is known and nothing references the formula.
 */
export function isDeletable(usage: FormulaUsage): boolean {
  return !usage.unknown && usage.total === 0;
}

/**
 * "6 widgets, 4 dashboards and 2 other shared formulas" — the groups in descending size.
 *
 * @param usage - The usage whose groups to list.
 * @returns The groups as one English list, or an empty string when there are none.
 */
function listGroups(usage: FormulaUsage): string {
  const parts = [...usage.groups]
    .sort((a, b) => b.items.length - a.items.length)
    .map(({ key, items }) => `${items.length} ${GROUP_NOUNS[key][items.length === 1 ? 0 : 1]}`);
  if (parts.length === 0) return '';
  if (parts.length === 1) return parts[0];
  return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
}

/**
 * The sentence the delete dialog gives for refusing — "It is referenced in 6 widgets, 4 dashboards
 * and 2 other shared formulas." — with the groups in descending size.
 *
 * @param usage - The formula's usage.
 * @returns That sentence, or an empty string when the usage lists no references.
 */
export function describeReferences(usage: FormulaUsage): string {
  const groups = listGroups(usage);
  return groups ? `It is referenced in ${groups}.` : '';
}

/**
 * "This formula is used in 12 places — 4 dashboards and 6 widgets. They all pick up the new
 * definition." — the blast radius stated before an update is applied.
 *
 * @param usage - The formula's usage.
 * @returns The statement, or an empty string when the usage is unknown or nothing references the
 * formula.
 */
export function describeBlastRadius(usage: FormulaUsage): string {
  if (usage.unknown || usage.total === 0) return '';
  const places = usage.total === 1 ? '1 place' : `${usage.total} places`;
  return `This formula is used in ${places} — ${listGroups(
    usage,
  )}. They all pick up the new definition.`;
}
