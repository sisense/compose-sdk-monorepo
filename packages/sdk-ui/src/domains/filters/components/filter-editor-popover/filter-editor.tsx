import React, { useMemo } from 'react';

import type { DataSource, Filter } from '@sisense/sdk-data';

import { getFilterAttributeValueType } from '@/domains/filters/shared/filter-attribute-value-type.js';

import { FilterEditorContextProvider } from './filter-editor-context.js';
import { FilterEditorDatetime } from './filter-editor-datetime.js';
import { FilterEditorNumerical } from './filter-editor-numerical.js';
import { FilterEditorTextual } from './filter-editor-textual.js';
import type { FilterEditorConfig, RankingMeasureHost } from './types.js';

function toDataSourceFromAttribute(
  dataSource: NonNullable<Filter['attribute']['dataSource']>,
): DataSource {
  return {
    title: dataSource.title,
    type: dataSource.type ?? (dataSource.live ? 'live' : 'elasticube'),
    ...(dataSource.id ? { id: dataSource.id } : {}),
    ...(dataSource.address ? { address: dataSource.address } : {}),
  };
}

type FilterEditorProps = {
  filter: Filter;
  parentFilters?: Filter[];
  onChange?: (filter: Filter | null) => void;
  /** Default data source used for filter attribute. */
  defaultDataSource?: DataSource;
  dataSources?: DataSource[];
  config?: FilterEditorConfig;
  /** Picks what a ranking ranks by in place of the Add Measure popover (see {@link RankingMeasureHost}). */
  rankingMeasureHost?: RankingMeasureHost;
  /**
   * Makes an empty member selection, as after Clear all, an "Include all" filter that keeps the
   * edited filter's config, rather than no filter. Off by default.
   */
  emptyMembersIncludeAll?: boolean;
};

/**
 * Filter editor that picks the editor matching the filter attribute type.
 *
 * @param props - The filter, its data sources, its config and the change handler.
 * @returns The editor for the filter's attribute type.
 */
export const FilterEditor = (props: FilterEditorProps) => {
  const {
    filter,
    parentFilters,
    config,
    onChange,
    defaultDataSource,
    dataSources,
    rankingMeasureHost,
    emptyMembersIncludeAll,
  } = props;
  const showMultiselectToggle = config?.multiSelect?.visible;
  const valueType = getFilterAttributeValueType(filter.attribute);
  const parentFiltersInternal = useMemo(() => parentFilters ?? [], [parentFilters]);
  const dataSourcesInternal = useMemo(() => {
    if (dataSources !== undefined) {
      return dataSources;
    }
    if (defaultDataSource) {
      return [defaultDataSource];
    }
    if (filter.attribute.dataSource) {
      return [toDataSourceFromAttribute(filter.attribute.dataSource)];
    }
    return [];
  }, [dataSources, defaultDataSource, filter.attribute.dataSource]);

  return (
    <FilterEditorContextProvider
      value={{
        defaultDataSource: defaultDataSource ?? null,
        dataSources: dataSourcesInternal,
        parentFilters: parentFiltersInternal,
        membersOnlyMode: config?.membersOnlyMode ?? false,
        rankingVisible: config?.ranking?.visible ?? true,
        emptyMembersIncludeAll,
        rankingMeasureHost,
      }}
    >
      {valueType === 'text' && (
        <FilterEditorTextual
          filter={filter}
          onChange={onChange}
          showMultiselectToggle={showMultiselectToggle}
        />
      )}
      {valueType === 'numeric' && (
        <FilterEditorNumerical
          filter={filter}
          onChange={onChange}
          showMultiselectToggle={showMultiselectToggle}
        />
      )}
      {valueType === 'datetime' && (
        <FilterEditorDatetime
          filter={filter}
          onChange={onChange}
          showMultiselectToggle={showMultiselectToggle}
        />
      )}
    </FilterEditorContextProvider>
  );
};
