import { useCallback, useEffect, useState } from 'react';

import Stack from '@mui/material/Stack';
import type { Filter } from '@sisense/sdk-data';

import {
  type NumericAttributeStats,
  useGetAttributeStats,
} from '@/domains/filters/components/filter-editor-popover/hooks/use-get-attribute-stats';
import { NotSupportedSection } from '@/domains/filters/components/filter-editor-popover/sections/not-supported-section';
import { useThemeContext } from '@/infra/contexts/theme-provider';

import { FilterEditorContainer } from './filter-editor-container';
import { useFilterEditorContext } from './filter-editor-context';
import { MultiSelectControl } from './multi-select-control';
import { IncludeAllSection } from './sections/include-all-section';
import { MembersSection } from './sections/members-section';
import { NumericConditionSection } from './sections/numeric-condition-section';
import { NumericRangeSection } from './sections/numeric-range-section';
import {
  isIncludeAllFilter,
  isIncludeMembersFilter,
  isNumericBetweenFilter,
  isSupportedByFilterEditor,
} from './utils';

enum FilterSections {
  NOT_SUPPORTED = 'not-supported',
  ALL = 'all',
  MEMBERS = 'members',
  RANGE = 'range',
  CONDITION = 'condition',
}

const getSelectedSection = (filter: Filter | null) => {
  if (!filter) {
    return null;
  }

  if (!isSupportedByFilterEditor(filter)) {
    return FilterSections.NOT_SUPPORTED;
  }

  if (isIncludeAllFilter(filter)) {
    return FilterSections.ALL;
  }

  if (isIncludeMembersFilter(filter)) {
    return FilterSections.MEMBERS;
  }

  if (isNumericBetweenFilter(filter)) {
    return FilterSections.RANGE;
  }

  return FilterSections.CONDITION;
};

/**
 * Whether the section picks from the list of members ("All" or a members list).
 * The multi-select toggle applies only there, so other sections hide it.
 *
 * @param section - The selected section, `null` before one is chosen.
 * @returns `true` if the multi-select toggle should be shown for the section.
 */
const isListSection = (section: FilterSections | null) =>
  section === null || section === FilterSections.ALL || section === FilterSections.MEMBERS;

type FilterEditorNumericalProps = {
  filter: Filter;
  onChange?: (filter: Filter | null) => void;
  showMultiselectToggle?: boolean;
};

/**
 * Filter editor for numeric attributes.
 *
 * @param props - Filter editor props: the `filter` to edit, the `onChange` callback and whether to show the multi-selection toggle.
 * @returns The numeric filter editor element.
 */
export const FilterEditorNumerical = (props: FilterEditorNumericalProps) => {
  const { filter, onChange, showMultiselectToggle = true } = props;
  const { defaultDataSource, parentFilters, membersOnlyMode } = useFilterEditorContext();
  const { themeSettings } = useThemeContext();
  const [editedFilter, setEditedFilter] = useState<Filter | null>(filter ?? null);
  const [selectedSection, setSelectedSection] = useState<FilterSections | null>(
    getSelectedSection(editedFilter),
  );
  const [multiSelectEnabled, setMultiSelectEnabled] = useState<boolean>(
    'enableMultiSelection' in filter.config ? filter.config.enableMultiSelection : true,
  );

  const { data: attributeStats } = useGetAttributeStats<NumericAttributeStats>({
    attribute: filter.attribute,
    enabled: !!filter,
    ...(defaultDataSource && { defaultDataSource }),
    filters: parentFilters,
  });

  useEffect(() => {
    onChange?.(editedFilter);
  }, [editedFilter, onChange]);

  const handleIncludeAllSectionChange = useCallback((newFilter: Filter) => {
    setEditedFilter(newFilter);
    setSelectedSection(FilterSections.ALL);
  }, []);

  const handleMembersSectionChange = useCallback((newFilter: Filter | null) => {
    setEditedFilter(newFilter);
    setSelectedSection(FilterSections.MEMBERS);
  }, []);

  const handleRangeSectionChange = useCallback((newFilter: Filter | null) => {
    setEditedFilter(newFilter);
    setSelectedSection(FilterSections.RANGE);
  }, []);

  const handleConditionSectionChange = useCallback((newFilter: Filter | null) => {
    setEditedFilter(newFilter);
    setSelectedSection(FilterSections.CONDITION);
  }, []);

  return (
    <FilterEditorContainer theme={themeSettings} aria-label="Filter editor numerical">
      {!isSupportedByFilterEditor(filter) && (
        <NotSupportedSection selected={selectedSection === FilterSections.NOT_SUPPORTED} />
      )}
      <Stack
        data-row="include-all"
        direction="row"
        spacing={2}
        sx={{
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '42px',
        }}
      >
        <IncludeAllSection
          filter={filter}
          selected={selectedSection === FilterSections.ALL}
          onChange={handleIncludeAllSectionChange}
        />

        {showMultiselectToggle && isListSection(selectedSection) && (
          <MultiSelectControl enabled={multiSelectEnabled} onChange={setMultiSelectEnabled} />
        )}
      </Stack>
      <MembersSection
        filter={filter}
        selected={selectedSection === FilterSections.MEMBERS}
        multiSelectEnabled={multiSelectEnabled}
        onChange={handleMembersSectionChange}
      />
      {!membersOnlyMode && (
        <NumericRangeSection
          filter={filter}
          selected={selectedSection === FilterSections.RANGE}
          defaultFrom={attributeStats?.min}
          defaultTo={attributeStats?.max}
          onChange={handleRangeSectionChange}
        />
      )}
      <NumericConditionSection
        filter={filter}
        selected={selectedSection === FilterSections.CONDITION}
        multiSelectEnabled={multiSelectEnabled}
        onChange={handleConditionSectionChange}
      />
    </FilterEditorContainer>
  );
};
