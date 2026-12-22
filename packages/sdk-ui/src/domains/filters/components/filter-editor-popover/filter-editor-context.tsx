import type { ReactNode } from 'react';
import React, { createContext, useContext, useMemo } from 'react';

import type { DataSource, Filter } from '@sisense/sdk-data';

import type { RankingMeasureHost } from './types.js';

type FilterEditorContextValue = {
  defaultDataSource: DataSource | null;
  dataSources: DataSource[];
  parentFilters: Filter[];
  membersOnlyMode: boolean;
  rankingVisible: boolean;
  /** Whether an empty member selection makes an "Include all" filter rather than no filter. */
  emptyMembersIncludeAll?: boolean;
  /** Picks what a ranking ranks by in place of the Add Measure popover, when a host sets it. */
  rankingMeasureHost?: RankingMeasureHost;
};

const FilterEditorContext = createContext<FilterEditorContextValue>({
  defaultDataSource: null,
  dataSources: [],
  parentFilters: [],
  membersOnlyMode: false,
  rankingVisible: true,
  emptyMembersIncludeAll: false,
});

/**
 * Returns the filter editor context value.
 *
 * @returns The value of the nearest {@link FilterEditorContextProvider}, or the defaults (no
 *   data sources, no parent filters, ranking visible, not members-only, an empty member
 *   selection makes no filter) outside one.
 */
export const useFilterEditorContext = () => {
  return useContext(FilterEditorContext);
};

type FilterEditorContextProviderProps = {
  value: FilterEditorContextValue;
  children: ReactNode;
};

/**
 * Provides the filter editor context to its children.
 *
 * @param props - The context `value` and the children that read it. A missing list or flag in
 *   `value` falls back to the context default.
 * @returns The children wrapped in the context provider.
 */
export const FilterEditorContextProvider = (props: FilterEditorContextProviderProps) => {
  const { value, children } = props;
  const { defaultDataSource } = value;
  const parentFilters = useMemo(() => value.parentFilters ?? [], [value.parentFilters]);
  const membersOnlyMode = useMemo(() => value.membersOnlyMode ?? false, [value.membersOnlyMode]);
  const rankingVisible = useMemo(() => value.rankingVisible ?? true, [value.rankingVisible]);
  const dataSources = useMemo(() => value.dataSources ?? [], [value.dataSources]);

  return (
    <FilterEditorContext.Provider
      value={{
        defaultDataSource,
        dataSources,
        parentFilters,
        membersOnlyMode,
        rankingVisible,
        emptyMembersIncludeAll: value.emptyMembersIncludeAll ?? false,
        rankingMeasureHost: value.rankingMeasureHost,
      }}
    >
      {children}
    </FilterEditorContext.Provider>
  );
};
