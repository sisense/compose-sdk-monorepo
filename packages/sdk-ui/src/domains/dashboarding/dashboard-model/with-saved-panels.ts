import camelCase from 'lodash-es/camelCase';
import omit from 'lodash-es/omit';

import { decodeMemberKey } from '@/domains/widgets/components/widget-by-id/translate-panel-color-format.js';
import {
  datetimeLevelKey,
  hasOwnDatetimeLevel,
  readDatetimeMaskFormat,
} from '@/domains/widgets/components/widget-by-id/translate-widget-data-options.js';
import type {
  DatetimeMask,
  Panel,
  PanelItem,
  PanelMembersFormat,
  WidgetDto,
} from '@/domains/widgets/components/widget-by-id/types';
import { getRootPanelItem } from '@/domains/widgets/components/widget-by-id/utils';

import type { SpecificWidgetOptions } from './types.js';

/**
 * Item keys the SDK does not model. A matched saved item lends them to the written item,
 * unless the writer writes that key on any item of the widget: such a key is a widget-wide
 * value the writer owns (the pivot writer numbers `field` across its rows, columns and values,
 * and `sortDetails.field` refers to that numbering), so it is carried onto no item. A pivot's
 * numbering is redone over the merged panels, disabled items included, once this overlay has
 * put them back (`withPivotFieldNumbering`).
 */
const CARRIED_ITEM_KEYS = ['instanceid', 'field', 'handlers'] as const;

type CarriedItemKey = (typeof CARRIED_ITEM_KEYS)[number];

const FILTERS_PANEL_NAME = 'filters';

/**
 * Returns the identity of a panel item: the `dim`, the `formula` (or `agg`) and the `level` of
 * its drill root. The widget model holds only the root of a drilled item, so a saved item is
 * compared with a written one through its root.
 *
 * @param item - The panel item.
 * @returns A string that is equal for two items with the same identity.
 */
export function panelItemIdentity(item: PanelItem): string {
  const jaql = getRootPanelItem(item).jaql as {
    dim?: string;
    agg?: string;
    formula?: string;
    level?: string;
  };
  return JSON.stringify([jaql.dim ?? null, jaql.formula ?? jaql.agg ?? null, jaql.level ?? null]);
}

const isSameColor = (left: unknown, right: unknown): boolean =>
  typeof left === 'string' &&
  typeof right === 'string' &&
  left.trim().toLowerCase() === right.trim().toLowerCase();

/**
 * Merges the member colours a writer produced with the saved ones.
 *
 * Saved members come first and stay as saved. A written member whose colour equals the saved
 * one keeps the saved entry, flag included. A member the model changed or added gets the
 * model's colour and `isHandPickedColor: true`.
 *
 * @param written - The members the writer produced (decoded keys).
 * @param saved - The saved members (Fusion-encoded keys).
 * @returns The merged members.
 */
const mergeMembers = (
  written: PanelMembersFormat,
  saved: PanelMembersFormat = {},
): PanelMembersFormat => {
  const savedKeyByMember = new Map(Object.keys(saved).map((key) => [decodeMemberKey(key), key]));
  return Object.entries(written).reduce<PanelMembersFormat>(
    (members, [member, writtenEntry]) => {
      const savedKey = savedKeyByMember.get(member);
      const savedEntry = savedKey === undefined ? undefined : saved[savedKey];
      if (
        savedKey !== undefined &&
        savedEntry &&
        isSameColor(savedEntry.color, writtenEntry.color)
      ) {
        return members;
      }
      return {
        ...members,
        [savedKey ?? member]: { ...savedEntry, ...writtenEntry, isHandPickedColor: true },
      };
    },
    { ...saved },
  );
};

const pickKeys = (item: PanelItem, keys: readonly CarriedItemKey[]): Partial<PanelItem> =>
  keys.reduce<Partial<PanelItem>>(
    (carried, key) => (item[key] === undefined ? carried : { ...carried, [key]: item[key] }),
    {},
  );

const withoutKeys = (item: PanelItem, keys: readonly CarriedItemKey[]): PanelItem =>
  keys.some((key) => key in item) ? omit(item, keys) : item;

const withoutMembers = (item: PanelItem): PanelItem => {
  if (!item.format || !('members' in item.format)) return item;
  const { members, ...format } = item.format;
  void members;
  return { ...item, format };
};

/**
 * Drops the given keys from a saved item and from every drill level under it.
 *
 * @param item - The saved item.
 * @param keys - The keys to drop.
 * @returns The item without those keys on any level.
 */
const withoutKeysDeep = (item: PanelItem, keys: readonly CarriedItemKey[]): PanelItem => {
  const stripped = withoutKeys(item, keys);
  return item.parent ? { ...stripped, parent: withoutKeysDeep(item.parent, keys) } : stripped;
};

/**
 * Rebuilds a drill chain with its root replaced; the levels above the root stay as saved,
 * without the keys the writer owns.
 *
 * @param item - The saved item, top of the chain.
 * @param root - The new root.
 * @param ownedKeys - The carried keys the writer owns.
 * @returns The rebuilt chain.
 */
const withReplacedRoot = (
  item: PanelItem,
  root: PanelItem,
  ownedKeys: readonly CarriedItemKey[],
): PanelItem =>
  item.parent
    ? { ...withoutKeys(item, ownedKeys), parent: withReplacedRoot(item.parent, root, ownedKeys) }
    : root;

/**
 * Whether an item's mask is a date mask, by the rule the reader applies.
 *
 * A formula is dated only when its own jaql says so. A plain item is dated unless it aggregates:
 * `count`/`sum`/`avg` over a date answer with a number and carry a numeric mask the writer owns,
 * while `min`/`max` keep the operand's type — the same split as the reader's `isDateMeasure`.
 *
 * @param jaql - The panel item's jaql.
 * @returns Whether the item carries a date mask.
 */
const isDatedItem = (jaql: PanelItem['jaql']): boolean => {
  if ('context' in jaql) {
    return (jaql as { datatype?: string }).datatype === 'datetime';
  }
  const { agg } = jaql as { agg?: string };
  return !agg || agg === 'min' || agg === 'max';
};

/**
 * Carries the saved date mask of a matched item and overlays the level the model holds.
 *
 * A saved date mask holds an entry for every level (`years`, `quarters`, `months`, …) and an
 * `isdefault` flag that says no user ever changed it; the widget model holds one date format,
 * the current level's, so every other level and the flag can only come from the saved mask.
 * The saved mask is therefore carried whole and only the current level's entry is the model's:
 * an entry equal to the saved one keeps the saved mask untouched, flag included; a changed one
 * replaces that entry and writes `isdefault: false`, the same shape as the member-colour rule —
 * a changed value is marked as the user's. Clearing the flag is what makes the change stick: a
 * reader that sees `isdefault: true` formats with its own defaults and ignores the entries.
 *
 * An item with no level (every non-date item) and a saved item with no mask are left alone, so
 * a numeric mask stays the writer's. What counts as dated is `isDatedItem`, the reader's own rule:
 * a formula only when its own jaql says so, since `count([Date])` takes a level from its single
 * datetime operand while answering with a number, and an aggregated item only under `min`/`max`,
 * since a `count` over a date at `months` carries that level and answers with a number too. Both
 * carry a numeric mask the writer owns.
 *
 * "Equal to the saved one" is measured against the format the **reader** exposes for the item,
 * `readDatetimeMaskFormat` (`dateAndTime` first on a Days & Time item, the level key first on
 * every other item, the other key as the fallback), so an item whose saved format reaches the
 * model through either key comes back unchanged instead of looking edited. A changed entry is
 * written under the level key and, on an item whose own jaql carries `dateTimeLevel`, under
 * `dateAndTime` too: that is the key Fusion draws such an item with (see `createPanelItem`), so
 * overlaying the level key alone would hand the saved `dateAndTime` back and Fusion would draw
 * the format the user replaced. An unedited item's `dateAndTime` is left as saved, so a widget
 * nobody edited keeps rendering as it did.
 *
 * @param item - The written item.
 * @param saved - The matched saved item it takes the mask from.
 * @returns The item with the merged mask.
 */
const withMergedDatetimeMask = (item: PanelItem, saved: PanelItem): PanelItem => {
  // a mask is read by level key, which neither mask type declares as an index
  const savedMask: Record<string, unknown> | undefined = saved.format?.mask;
  const writtenMask: Record<string, unknown> | undefined = item.format?.mask;
  const levelKey = datetimeLevelKey(item.jaql);
  if (!levelKey || !savedMask || !isDatedItem(item.jaql)) return item;
  const writtenEntry = writtenMask?.[levelKey];
  // the reader's own resolution, so an unedited item compares equal
  const savedFormat = readDatetimeMaskFormat(item.jaql, savedMask);
  const mask =
    writtenEntry === undefined || writtenEntry === savedFormat
      ? savedMask
      : {
          ...savedMask,
          [levelKey]: writtenEntry,
          ...(hasOwnDatetimeLevel(item.jaql) && { dateAndTime: writtenEntry }),
          isdefault: false,
        };
  return { ...item, format: { ...item.format, mask: mask as DatetimeMask } };
};

const withMergedMembers = (
  item: PanelItem,
  written: PanelMembersFormat | undefined,
  saved: PanelMembersFormat | undefined,
): PanelItem =>
  written === undefined && saved === undefined
    ? item
    : { ...item, format: { ...item.format, members: mergeMembers(written ?? {}, saved) } };

/**
 * Merges a written item with the saved item it matched.
 *
 * The written item replaces the root of the saved drill chain, on top of the root's carried
 * keys and its date mask (see {@link withMergedDatetimeMask}); the drilled levels (`jaql`,
 * `through`, `parent`) stay as saved. Member colours follow
 * {@link mergeMembers} on every level: the written members are merged where loading read them,
 * the top item (the readers take colours from the panel's top items), and a drilled root keeps
 * its saved members, which loading did not read.
 *
 * @param written - The written item.
 * @param saved - The matched saved item.
 * @param ownedKeys - The carried keys the writer owns.
 * @returns The merged item.
 */
const mergeMatchedItem = (
  written: PanelItem,
  saved: PanelItem,
  ownedKeys: readonly CarriedItemKey[],
): PanelItem => {
  const carriedKeys = CARRIED_ITEM_KEYS.filter((key) => !ownedKeys.includes(key));
  const savedRoot = getRootPanelItem(saved);
  const writtenMembers = written.format?.members;
  const rootBase: PanelItem = withMergedDatetimeMask(
    { ...pickKeys(savedRoot, carriedKeys), ...withoutMembers(written) },
    savedRoot,
  );
  if (!saved.parent) {
    return withMergedMembers(rootBase, writtenMembers, saved.format?.members);
  }
  const root = withMergedMembers(rootBase, undefined, savedRoot.format?.members);
  const top = withReplacedRoot(saved, root, ownedKeys);
  return withMergedMembers(withoutMembers(top), writtenMembers, saved.format?.members);
};

/**
 * Merges the items of one written panel with those of its saved panel.
 *
 * The set and order of enabled items come from the writer. Each written item is matched to a
 * saved enabled item by `instanceid`, else by {@link panelItemIdentity}; the first unused
 * match wins. A saved disabled item keeps its place, as a copy made by Fusion keeps it: it goes
 * right after the written item matched to the nearest saved item before it, or first when no
 * saved item before it was matched. Disabled items that share a place keep their saved order,
 * and are written without the keys the writer owns.
 *
 * @param writtenItems - The written panel's items.
 * @param savedItems - The saved panel's items.
 * @param ownedKeys - The carried keys the writer owns.
 * @returns The merged items.
 */
const mergePanelItems = (
  writtenItems: readonly PanelItem[],
  savedItems: readonly PanelItem[],
  ownedKeys: readonly CarriedItemKey[],
): PanelItem[] => {
  // Saved item index -> index of the written item it was matched to.
  const writtenIndexBySaved = new Map<number, number>();
  const findUnused = (predicate: (item: PanelItem) => boolean): number =>
    savedItems.findIndex(
      (item, index) => !item.disabled && !writtenIndexBySaved.has(index) && predicate(item),
    );

  const merged = writtenItems.map((written, writtenIndex) => {
    const byInstanceId =
      written.instanceid === undefined
        ? -1
        : findUnused((saved) => saved.instanceid === written.instanceid);
    const identity = panelItemIdentity(written);
    const index =
      byInstanceId === -1
        ? findUnused((saved) => panelItemIdentity(saved) === identity)
        : byInstanceId;
    if (index === -1) return written;
    writtenIndexBySaved.set(index, writtenIndex);
    return mergeMatchedItem(written, savedItems[index], ownedKeys);
  });

  // Each saved disabled item, paired with the written index it follows (-1: first).
  const { placed } = savedItems.reduce<{
    after: number;
    placed: ReadonlyArray<readonly [number, PanelItem]>;
  }>(
    ({ after, placed }, item, index) =>
      item.disabled
        ? { after, placed: [...placed, [after, withoutKeysDeep(item, ownedKeys)] as const] }
        : { after: writtenIndexBySaved.get(index) ?? after, placed },
    { after: -1, placed: [] },
  );
  const disabledAfter = (writtenIndex: number): PanelItem[] =>
    placed.filter(([after]) => after === writtenIndex).map(([, item]) => item);

  return [
    ...disabledAfter(-1),
    ...merged.flatMap((item, writtenIndex) => [item, ...disabledAfter(writtenIndex)]),
  ];
};

/**
 * Finds the unused saved panel that loading read into a written panel: the first saved panel
 * with exactly its name (a built-in reader finds a panel by name), else the last one whose
 * `camelCase(name)` equals it (plugin loading writes every panel under its camelCase key, so the
 * last of several panels that share a key wins).
 *
 * @param written - The written panel.
 * @param saved - The saved panels.
 * @param matched - Indexes of the saved panels already matched.
 * @returns The index of the saved panel, or `-1`.
 */
const findSavedPanel = (
  written: Panel,
  saved: readonly Panel[],
  matched: ReadonlySet<number>,
): number => {
  const byName = saved.findIndex(
    (panel, index) => !matched.has(index) && panel.name === written.name,
  );
  if (byName !== -1) return byName;
  return saved.reduce(
    (found, panel, index) =>
      !matched.has(index) && camelCase(panel.name) === written.name ? index : found,
    -1,
  );
};

/**
 * Overlays the panels saved with a widget (the `partialDtoOptions.panels` snapshot, without
 * `filters`) onto the panels a writer rebuilt from the widget model, so a rebuilt widget keeps
 * what the model does not hold: disabled items, Fusion item keys (`instanceid`, `field`,
 * `handlers`), the drill chain, member colour flags, the other levels of a date mask and saved
 * panel names.
 *
 * One rule for every widget type. The panel list and order come from the writer. Each written
 * panel is matched to the saved panel loading read into it (see {@link findSavedPanel}: the
 * first with the same name, else the last whose camelCase key is that name) and is written
 * under the saved name. Saved panels the writer did not emit follow, in saved order, whole:
 * loading never read them, so the snapshot owns them. The exception is a panel with an enabled
 * item among the written items (same `instanceid` or {@link panelItemIdentity}): loading read
 * it into another slot (for example a pie `size` panel into the value), so the model owns those
 * items and only the panel's disabled items follow. A panel that lost a camelCase collision is
 * one of these unemitted panels, with a `console.warn`. The writer's `filters` panel stays last.
 *
 * Within a matched panel, a saved disabled item keeps its place among the written items (see
 * {@link mergePanelItems}).
 *
 * The snapshot never owns what the model owns: the model decides the panel list, the enabled
 * items, their order and every key the writer sets; a carried key the writer writes on any item
 * is carried onto no item, and is dropped from the saved items written as saved (disabled items,
 * unemitted panels), so the widget keeps one numbering.
 *
 * @param saved - The saved panels, without `filters`.
 * @returns A function from the written panels to the overlaid panels.
 */
export function withSavedPanels(saved: readonly Panel[]): (written: Panel[]) => Panel[] {
  return (written) => {
    const writtenData = written.filter((panel) => panel.name !== FILTERS_PANEL_NAME);
    const writtenFilters = written.filter((panel) => panel.name === FILTERS_PANEL_NAME);
    const writtenItems = writtenData.flatMap((panel) => panel.items);
    const ownedKeys = CARRIED_ITEM_KEYS.filter((key) =>
      writtenItems.some((item) => item[key] !== undefined),
    );
    const matched = new Set<number>();

    const overlaid = writtenData.map((panel) => {
      const index = findSavedPanel(panel, saved, matched);
      if (index === -1) return panel;
      matched.add(index);
      return {
        name: saved[index].name,
        items: mergePanelItems(panel.items, saved[index].items, ownedKeys),
      };
    });

    const writtenIdentities = new Set(writtenItems.map(panelItemIdentity));
    const writtenInstanceIds = new Set(writtenItems.map((item) => item.instanceid));
    const wasReadElsewhere = (item: PanelItem): boolean =>
      (item.instanceid !== undefined && writtenInstanceIds.has(item.instanceid)) ||
      writtenIdentities.has(panelItemIdentity(item));

    const unmatched = saved
      .filter((_, index) => !matched.has(index))
      .map((savedPanel) => {
        const winner = saved.find(
          (other, index) =>
            matched.has(index) && camelCase(other.name) === camelCase(savedPanel.name),
        );
        if (winner) {
          console.warn(
            `[withSavedPanels] Saved panels "${savedPanel.name}" and "${winner.name}" load as one data options key; "${winner.name}" gets the model's items.`,
          );
        }
        const enabled = savedPanel.items.filter((item) => !item.disabled);
        return enabled.some(wasReadElsewhere)
          ? {
              name: savedPanel.name,
              items: savedPanel.items
                .filter((item) => item.disabled)
                .map((item) => withoutKeysDeep(item, ownedKeys)),
            }
          : {
              name: savedPanel.name,
              items: savedPanel.items.map((item) => withoutKeysDeep(item, ownedKeys)),
            };
      });

    return [...overlaid, ...unmatched, ...writtenFilters];
  };
}

/**
 * Takes the saved panels snapshot of a widget DTO: its panels without `filters`, the DTO
 * `type` they belong to and, when it has any, the items of its `filters` panel and the rest of
 * its `metadata` but `ignore`, as stored in `partialDtoOptions`.
 *
 * @param widgetDto - The widget DTO, as loaded or as written.
 * @returns The `panels`, `type`, `filters` and `metadata` of the snapshot.
 */
export function panelsSnapshotOf(
  widgetDto: Pick<WidgetDto, 'type' | 'metadata'>,
): Required<Pick<NonNullable<SpecificWidgetOptions['partialDtoOptions']>, 'panels' | 'type'>> &
  Pick<NonNullable<SpecificWidgetOptions['partialDtoOptions']>, 'metadata' | 'filters'> {
  const { panels = [], ignore, ...metadata } = widgetDto.metadata;
  void ignore;
  const filters = panels
    .filter((panel) => panel.name === FILTERS_PANEL_NAME)
    .flatMap((panel) => panel.items);
  return {
    panels: panels.filter((panel) => panel.name !== FILTERS_PANEL_NAME),
    type: widgetDto.type,
    ...(filters.length > 0 && { filters }),
    ...(Object.keys(metadata).length > 0 && { metadata }),
  };
}

/**
 * Replaces the saved panels snapshot in a widget's options with the one of a written DTO, so
 * the next rebuild of that widget (for example a copy of a copy) overlays its own panels.
 *
 * @param widgetDto - The widget DTO as written.
 * @returns A function from the widget's options to the options with the new snapshot.
 */
export function withPanelsSnapshotOf(
  widgetDto: Pick<WidgetDto, 'type' | 'metadata'>,
): (options?: SpecificWidgetOptions) => SpecificWidgetOptions {
  return (options) => {
    // a written DTO without saved filters or metadata leaves none from the previous snapshot
    const { filters, metadata, ...kept } = options?.partialDtoOptions ?? {};
    void filters;
    void metadata;
    return { ...options, partialDtoOptions: { ...kept, ...panelsSnapshotOf(widgetDto) } };
  };
}
