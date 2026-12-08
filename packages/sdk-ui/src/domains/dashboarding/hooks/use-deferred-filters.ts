import { useCallback, useEffect, useRef, useState } from 'react';

import type { Filter, FilterRelations } from '@sisense/sdk-data';
import isEqual from 'lodash-es/isEqual';

import { splitFiltersAndRelations } from '@/shared/utils/filter-relations';
import { cloneFilter } from '@/shared/utils/filters';

type Filters = Filter[] | FilterRelations;

/** A change held back from the dashboard, with the applied filters it was made on. */
type Draft = { base: Filters; filters: Filters };

/**
 * Whether `next` has other filters than `applied`: one added or one removed, not one changed.
 *
 * @param applied - The filters the dashboard applies now.
 * @param next - The filters a change would give.
 * @returns True when the set of filters differs, by their guids.
 */
export function changesFilterSet(applied: Filters, next: Filters): boolean {
  const guidsOf = (filters: Filters) =>
    new Set(splitFiltersAndRelations(filters).filters.map((filter) => filter.config.guid));
  const before = guidsOf(applied);
  const after = guidsOf(next);
  return before.size !== after.size || [...after].some((guid) => !before.has(guid));
}

/**
 * The filters without the expand state of their tiles, to compare what the dashboard queries with.
 * Expanding or collapsing a tile changes how it looks, not what the dashboard shows.
 *
 * @param filters - The filters to compare.
 * @returns The filters and relations with the tiles' expand state cleared.
 */
function withoutTileExpandState(filters: Filters) {
  const { filters: plainFilters, relations } = splitFiltersAndRelations(filters);
  return {
    relations,
    filters: plainFilters.map((filter) => {
      const clone = cloneFilter(filter);
      clone.config.collapsed = undefined;
      return clone;
    }),
  };
}

/** Options of {@link useDeferredFilters}. */
export type UseDeferredFiltersOptions = {
  /** The filters the dashboard applies now. */
  appliedFilters: Filters;
  /** Applies filters to the dashboard. */
  applyFilters: (filters: Filters) => void;
  /**
   * Whether a change is applied as soon as it is made. The host's value; the user can override it
   * until the host's value changes.
   */
  updateOnEveryChange: boolean;
  /** Receives whether there are unapplied changes, whenever that changes. */
  onPendingChange?: (hasPendingChanges: boolean) => void;
  /** Receives the value the user switched "update on every change" to. */
  onUpdateOnEveryChangeChange?: (updateOnEveryChange: boolean) => void;
};

/** Result of {@link useDeferredFilters}. */
export type UseDeferredFiltersResult = {
  /** Whether a change is applied as soon as it is made. */
  updateOnEveryChange: boolean;
  /** Switches {@link UseDeferredFiltersResult.updateOnEveryChange}; turning it on applies pending changes. */
  setUpdateOnEveryChange: (updateOnEveryChange: boolean) => void;
  /** The filters the user sees: the unapplied changes on top of the applied filters. */
  viewFilters: Filters;
  /** Whether there are changes the user has not applied yet. */
  hasPendingChanges: boolean;
  /** Takes a change: applies it, or holds it back while "update on every change" is off. */
  setFilters: (filters: Filters) => void;
  /**
   * Takes the change a selection in a widget makes, as a Fusion dashboard does: while "update on
   * every change" is off, a selection that adds or removes a filter is held back like any other
   * change, and one that only changes a filter's selection applies at once. While changes are
   * held back the widgets are blocked, and a selection that reaches this anyway is ignored.
   */
  setFiltersFromSelection: (filters: Filters) => void;
  /** Applies the held-back changes. */
  apply: () => void;
};

/**
 * Holds filter changes back from the dashboard until the user applies them, while
 * "update on every change" is off. Widgets keep the applied filters; the filters panel and the
 * filter widgets show the changes.
 *
 * Changes are kept per the applied filters they were made on: when the dashboard's filters change
 * by any other route — a selection in a chart, the host — the held-back changes no longer fit
 * them and are dropped.
 *
 * @param options - The applied filters, how to apply filters, the host's setting and the callbacks;
 * see {@link UseDeferredFiltersOptions}.
 * @returns See {@link UseDeferredFiltersResult}.
 */
export function useDeferredFilters(options: UseDeferredFiltersOptions): UseDeferredFiltersResult {
  const {
    appliedFilters,
    applyFilters,
    updateOnEveryChange: hostUpdateOnEveryChange,
    onPendingChange,
    onUpdateOnEveryChangeChange,
  } = options;
  const [draft, setDraft] = useState<Draft | undefined>();
  const [override, setOverride] = useState<{ host: boolean; value: boolean } | undefined>();

  // A choice made against an earlier host value is forgotten once the host speaks again.
  if (override && override.host !== hostUpdateOnEveryChange) setOverride(undefined);

  // The user's choice stands until the host says something else.
  const updateOnEveryChange =
    override && override.host === hostUpdateOnEveryChange
      ? override.value
      : hostUpdateOnEveryChange;

  // Nothing is held while the dashboard updates on every change: a draft left over from before the
  // host turned it on goes with the setting, and does not come back when it is turned off again.
  if (draft && updateOnEveryChange) setDraft(undefined);

  // A draft only fits the applied filters it was made on. Once they change it is dropped, not just
  // hidden: it must not come back if the host later hands over those earlier filters again.
  if (draft && draft.base !== appliedFilters) setDraft(undefined);

  const pendingDraft = draft && draft.base === appliedFilters ? draft : undefined;
  const hasPendingChanges = !updateOnEveryChange && pendingDraft !== undefined;
  const viewFilters = hasPendingChanges ? pendingDraft.filters : appliedFilters;

  // Announced on change only: a dashboard that never held anything back says nothing.
  const announcedPendingRef = useRef(false);
  useEffect(() => {
    if (announcedPendingRef.current === hasPendingChanges) return;
    announcedPendingRef.current = hasPendingChanges;
    onPendingChange?.(hasPendingChanges);
  }, [hasPendingChanges, onPendingChange]);

  // Holds `filters` back, or nothing when they are what the dashboard applies already. A tile that
  // is only expanded or collapsed changes nothing the dashboard shows: that applies at once.
  const hold = useCallback(
    (filters: Filters) => {
      if (isEqual(filters, appliedFilters)) {
        setDraft(undefined);
      } else if (isEqual(withoutTileExpandState(filters), withoutTileExpandState(appliedFilters))) {
        setDraft(undefined);
        applyFilters(filters);
      } else {
        setDraft({ base: appliedFilters, filters });
      }
    },
    [appliedFilters, applyFilters],
  );

  const setFilters = useCallback(
    (filters: Filters) => {
      if (updateOnEveryChange) {
        setDraft(undefined);
        applyFilters(filters);
      } else {
        hold(filters);
      }
    },
    [updateOnEveryChange, applyFilters, hold],
  );

  const setFiltersFromSelection = useCallback(
    (filters: Filters) => {
      // The widgets are blocked while changes wait; a selection that still gets through is
      // built on the applied filters and would silently replace them.
      if (hasPendingChanges) return;
      if (updateOnEveryChange || !changesFilterSet(appliedFilters, filters)) {
        setDraft(undefined);
        applyFilters(filters);
      } else {
        hold(filters);
      }
    },
    [hasPendingChanges, updateOnEveryChange, applyFilters, appliedFilters, hold],
  );

  const apply = useCallback(() => {
    if (!pendingDraft) return;
    setDraft(undefined);
    applyFilters(pendingDraft.filters);
  }, [pendingDraft, applyFilters]);

  const setUpdateOnEveryChange = useCallback(
    (value: boolean) => {
      if (value) apply();
      setOverride({ host: hostUpdateOnEveryChange, value });
      onUpdateOnEveryChangeChange?.(value);
    },
    [apply, hostUpdateOnEveryChange, onUpdateOnEveryChangeChange],
  );

  return {
    updateOnEveryChange,
    setUpdateOnEveryChange,
    viewFilters,
    hasPendingChanges,
    setFilters,
    setFiltersFromSelection,
    apply,
  };
}
