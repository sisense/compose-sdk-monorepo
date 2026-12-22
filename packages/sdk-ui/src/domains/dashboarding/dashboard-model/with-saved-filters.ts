import isEqual from 'lodash-es/isEqual';

import { extractWidgetFilters } from '@/domains/widgets/components/widget-by-id/translate-widget-filters.js';
import type { Panel, PanelItem } from '@/domains/widgets/components/widget-by-id/types';

const FILTERS_PANEL_NAME = 'filters';

type WidgetJaql = PanelItem['jaql'];

/**
 * Returns the filter items a saved widget filter item is written as once loaded: the JAQL of the
 * filters loading reads from it. A disabled item loads as none; an item with a background filter
 * loads as two, the filter and its background.
 *
 * @param item - A saved item of the `filters` panel.
 * @returns The written items, or `undefined` when the item does not load.
 */
const loadedAsWritten = (item: PanelItem): PanelItem[] | undefined => {
  try {
    return extractWidgetFilters([{ name: FILTERS_PANEL_NAME, items: [item] }]).map(
      (filter) => filter.jaql() as PanelItem,
    );
  } catch {
    return undefined;
  }
};

/**
 * Returns a filter item without its JAQL's data source.
 *
 * @param item - A filter item.
 * @returns The item, its JAQL without `datasource`.
 */
const withoutDataSource = (item: PanelItem): PanelItem => {
  if (!('datasource' in item.jaql)) return item;
  const { datasource, ...jaql } = item.jaql;
  void datasource;
  return { ...item, jaql };
};

/**
 * Whether a written filter item is one a saved item loads as. The data source is left out: the
 * model's filters carry the widget's, which a saved item read on its own does not.
 *
 * @param written - A written filter item.
 * @param loaded - An item a saved item is written as once loaded.
 * @returns `true` when they are the same filter.
 */
const isSameFilterItem = (written: PanelItem, loaded: PanelItem): boolean =>
  isEqual(withoutDataSource(written), withoutDataSource(loaded));

/**
 * Returns the field a filter item filters, as the Fusion widget editor matches a filter to a field
 * when it adds one: its dimension, aggregation and formula, whatever its date level.
 *
 * @param item - A filter item.
 * @returns A key equal for the items of one field.
 */
const filterFieldOf = (item: PanelItem): string => {
  const { dim, agg, formula } = item.jaql as { dim?: string; agg?: string; formula?: string };
  return JSON.stringify([dim ?? null, agg ?? null, formula ?? null]);
};

type FilterObject = { [key: string]: unknown };
type FilterJaql = { [key: string]: unknown; filter?: FilterObject };

/** The members filter the Fusion member editor writes when every member is included. */
const INCLUDE_ALL_FILTER = { explicit: false, multiSelection: true, all: true };

/**
 * Returns the filter of a written members filter item that includes every member, as the Fusion
 * member editor writes it, and any other filter as written.
 *
 * @param filter - The filter of a written item.
 * @returns The filter.
 */
const asFusionMembersFilter = (filter: FilterObject): FilterObject =>
  Array.isArray(filter.members) && filter.members.length === 0 && !filter.filter
    ? INCLUDE_ALL_FILTER
    : filter;

/**
 * Returns an edited filter nested over a saved background filter, as the Fusion member editor
 * writes it: the members it turns off nest under the background filter.
 *
 * @param savedFilter - The saved filter: the filter, its background filter nested in it.
 * @param writtenFilter - The edited filter, or none when only the background filter is left.
 * @returns The edited filter, the background filter nested in it.
 */
const withSavedBackground = (
  savedFilter: FilterObject,
  writtenFilter: FilterObject | undefined,
): FilterObject => {
  // the members the saved filter turned off go: the edit turns off its own
  const { filter: savedTurnedOff, ...background } = savedFilter.filter as FilterObject;
  void savedTurnedOff;
  const { filter: turnedOff, ...filter } = writtenFilter ?? { members: [] };
  return {
    ...asFusionMembersFilter(filter),
    filter: { ...background, ...(turnedOff !== undefined && { filter: turnedOff }) },
  };
};

/**
 * Returns a saved filter item edited to a written one, as the Fusion widget editor edits an item
 * (or replaces it when a filter is added on its field): the item keeps its keys (`instanceid`) and
 * is enabled, its JAQL takes the written one's keys, with no data source the saved one lacked.
 *
 * @param savedItem - The saved item.
 * @param writtenItem - The written item that edits it.
 * @returns The edited item.
 */
const asEditedItem = (savedItem: PanelItem, writtenItem: PanelItem): PanelItem => {
  const jaql: FilterJaql = {
    ...savedItem.jaql,
    ...('datasource' in savedItem.jaql ? writtenItem : withoutDataSource(writtenItem)).jaql,
  };
  return {
    ...savedItem,
    jaql: jaql as WidgetJaql,
    ...('disabled' in savedItem && { disabled: false }),
  };
};

/**
 * Returns a saved filter item with a background filter edited to a written one: as
 * {@link asEditedItem}, its background filter kept nested under the edited filter, as the Fusion
 * member editor keeps it.
 *
 * @param savedItem - The saved item.
 * @param writtenItem - The written item that edits it, or none when only its background is left.
 * @returns The edited item.
 */
const asEditedItemOnBackground = (
  savedItem: PanelItem,
  writtenItem: PanelItem | undefined,
): PanelItem => {
  const edited = writtenItem ? asEditedItem(savedItem, writtenItem) : savedItem;
  const savedFilter = (savedItem.jaql as FilterJaql).filter ?? {};
  const writtenFilter = writtenItem && (writtenItem.jaql as FilterJaql).filter;
  const jaql: FilterJaql = {
    ...edited.jaql,
    filter: withSavedBackground(savedFilter, writtenFilter),
  };
  return { ...edited, jaql: jaql as WidgetJaql };
};

/** A written filter item, or a saved one written as saved or edited, with its saved index. */
type Entry = { item: PanelItem; savedIndex?: number };

/**
 * Overlays the saved items of a widget's `filters` panel (the `partialDtoOptions.filters`
 * snapshot) onto the filter items a writer rebuilt from the widget model's filters, so writing a
 * widget's filters leaves them as the Fusion widget editor's filters panel would:
 *
 * - A saved item the model still holds unchanged (every filter loading read from it is written,
 *   as loading would write it) is written as saved: a filter with a background filter keeps its
 *   nested form and the item keeps its Fusion keys (`instanceid`).
 * - A saved item the model changed is edited in its place (see {@link asEditedItem}) to the
 *   written item on its field: it keeps its keys, and its background filter, nested under the
 *   edited members, while the model still holds that background.
 * - A saved item loading read nothing from (a disabled one, or one it cannot read) is written as
 *   saved, unless the model holds a filter on its field that no other saved item explains: as the
 *   Fusion editor does when a filter is added on a field with a disabled one, the item is replaced
 *   in its place by that filter, enabled, keeping its keys.
 * - A saved item the model no longer holds anything of on its field is dropped.
 *
 * Every other written item is a filter the model added, written as the writer wrote it, in the
 * writer's order.
 *
 * @param saved - The saved items of the `filters` panel.
 * @returns A function from the written filter items to the overlaid ones.
 */
export function withSavedFilters(
  saved: readonly PanelItem[],
): (written: PanelItem[]) => PanelItem[] {
  return (written) => {
    const used = new Set<number>();
    // claims the first written item not yet claimed that matches
    const claim = (isMatch: (item: PanelItem) => boolean): number => {
      const index = written.findIndex((item, at) => !used.has(at) && isMatch(item));
      if (index !== -1) used.add(index);
      return index;
    };
    const loadedOf = saved.map(loadedAsWritten);
    // the first written index of each saved item the model holds unchanged
    const unchangedAt = new Map<number, number>();

    loadedOf.forEach((loaded, savedIndex) => {
      if (!loaded || loaded.length === 0) return;
      const indexes = loaded.map((item) =>
        written.findIndex(
          (writtenItem, index) => !used.has(index) && isSameFilterItem(writtenItem, item),
        ),
      );
      if (indexes.every((index) => index !== -1) && new Set(indexes).size === indexes.length) {
        indexes.forEach((index) => used.add(index));
        unchangedAt.set(Math.min(...indexes), savedIndex);
      }
    });

    const unchanged = new Set(unchangedAt.values());
    const changed = saved.map((_, index) => index).filter((index) => !unchanged.has(index));
    const isLoaded = (savedIndex: number) => (loadedOf[savedIndex]?.length ?? 0) > 0;

    // the items the model holds, before the disabled ones, which only take what is left
    const edited = [
      ...changed.filter(isLoaded).flatMap<Entry>((savedIndex) => {
        const savedItem = saved[savedIndex];
        const loaded = loadedOf[savedIndex] ?? [];
        const isOnField = (item: PanelItem) => filterFieldOf(item) === filterFieldOf(savedItem);
        if (loaded.length > 1 && claim((item) => isSameFilterItem(item, loaded[1])) !== -1) {
          const index = claim(isOnField);
          const item = asEditedItemOnBackground(
            savedItem,
            index === -1 ? undefined : written[index],
          );
          return [{ item, savedIndex }];
        }
        const index = claim(isOnField);
        return index === -1 ? [] : [{ item: asEditedItem(savedItem, written[index]), savedIndex }];
      }),
      ...changed
        .filter((savedIndex) => !isLoaded(savedIndex))
        .map<Entry>((savedIndex) => {
          const savedItem = saved[savedIndex];
          const index = claim((item) => filterFieldOf(item) === filterFieldOf(savedItem));
          return {
            item: index === -1 ? savedItem : asEditedItem(savedItem, written[index]),
            savedIndex,
          };
        }),
    ];

    const entries = written.flatMap<Entry>((item, index) => {
      const savedIndex = unchangedAt.get(index);
      if (savedIndex !== undefined) return [{ item: saved[savedIndex], savedIndex }];
      return used.has(index) ? [] : [{ item }];
    });

    return edited
      .reduce<Entry[]>((result, entry) => {
        // before the first saved item that follows it, else last
        const at = result.findIndex(
          (other) => other.savedIndex !== undefined && other.savedIndex > (entry.savedIndex ?? 0),
        );
        return at === -1
          ? [...result, entry]
          : [...result.slice(0, at), entry, ...result.slice(at)];
      }, entries)
      .map(({ item }) => item);
  };
}

/**
 * Overlays the saved `filters` panel items onto the written panels' `filters` panel (see
 * {@link withSavedFilters}), adding the panel when the writer wrote none and items remain.
 *
 * @param saved - The saved items of the `filters` panel.
 * @returns A function from the written panels to the panels with the overlaid `filters` panel.
 */
export function withSavedFiltersPanel(saved: readonly PanelItem[]): (panels: Panel[]) => Panel[] {
  return (panels) => {
    const index = panels.findIndex((panel) => panel.name === FILTERS_PANEL_NAME);
    const items = withSavedFilters(saved)(index === -1 ? [] : panels[index].items);
    if (index !== -1) {
      return panels.map((panel, panelIndex) =>
        panelIndex === index ? { ...panel, items } : panel,
      );
    }
    return items.length > 0 ? [...panels, { name: FILTERS_PANEL_NAME, items }] : panels;
  };
}
