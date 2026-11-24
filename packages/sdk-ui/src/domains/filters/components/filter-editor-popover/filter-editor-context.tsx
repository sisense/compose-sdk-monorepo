import type { ReactNode } from 'react';
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

import type { DataSource, Filter } from '@sisense/sdk-data';

import type { RankingMeasureHost } from './types.js';

type FilterEditorContextValue = {
  defaultDataSource: DataSource | null;
  dataSources: DataSource[];
  parentFilters: Filter[];
  membersOnlyMode: boolean;
  rankingVisible: boolean;
  /** Picks what a ranking ranks by in place of the Add Measure popover, when a host sets it. */
  rankingMeasureHost?: RankingMeasureHost;
};

const FilterEditorContext = createContext<FilterEditorContextValue>({
  defaultDataSource: null,
  dataSources: [],
  parentFilters: [],
  membersOnlyMode: false,
  rankingVisible: true,
});

/** Returns the filter editor context value. */
export const useFilterEditorContext = () => {
  return useContext(FilterEditorContext);
};

/** Provides the filter editor context to its children. */
export const FilterEditorContextProvider = ({
  value,
  children,
}: {
  value: FilterEditorContextValue;
  children: ReactNode;
}) => {
  const [defaultDataSource, setDefaultDataSource] = useState<DataSource | null>(
    value.defaultDataSource,
  );
  const parentFilters = useMemo(() => value.parentFilters ?? [], [value.parentFilters]);
  const membersOnlyMode = useMemo(() => value.membersOnlyMode ?? false, [value.membersOnlyMode]);
  const rankingVisible = useMemo(() => value.rankingVisible ?? true, [value.rankingVisible]);
  const dataSources = useMemo(() => value.dataSources ?? [], [value.dataSources]);

  useEffect(() => {
    if (defaultDataSource !== value.defaultDataSource) {
      setDefaultDataSource(value.defaultDataSource);
    }
  }, [defaultDataSource, value.defaultDataSource]);

  return (
    <FilterEditorContext.Provider
      value={{
        defaultDataSource,
        dataSources,
        parentFilters,
        membersOnlyMode,
        rankingVisible,
        rankingMeasureHost: value.rankingMeasureHost,
      }}
    >
      {children}
    </FilterEditorContext.Provider>
  );
};
