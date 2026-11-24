import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import type {
  Attribute,
  CompleteMembersFilterConfig,
  DimensionalLevelAttribute,
  Filter,
  FilterConfig,
} from '@sisense/sdk-data';
import { DateLevels, filterFactory, Sort } from '@sisense/sdk-data';

import { useGetFilterMembersInternal } from '@/domains/filters/hooks/use-get-filter-members';
import { getDefaultDateMask } from '@/domains/query-execution/core/date-formats/apply-date-format';
import { usePrevious } from '@/shared/hooks/use-previous';
import { createLevelAttribute } from '@/shared/utils/create-level-attribute';
import { isSameAttribute } from '@/shared/utils/filters';
import { parseISOWithTimezoneCheck } from '@/shared/utils/parseISOWithTimezoneCheck';

import { SingleSelect } from '../common';
import type { ScrollWrapperOnScrollEvent } from '../common/scroll-wrapper';
import { CalendarSelect } from '../common/select/calendar-select';
import { SearchableMultiSelect } from '../common/select/searchable-multi-select';
import { SearchableSingleSelect } from '../common/select/searchable-single-select';
import { SelectableSection } from '../common/selectable-section';
import { LIST_SCROLL_LOAD_MORE_THRESHOLD, QUERY_MEMBERS_COUNT } from '../constants';
import { useFilterEditorContext } from '../filter-editor-context';
import { useDatetimeFormatter } from '../hooks/use-datetime-formatter';
import { isIncludeMembersFilter } from '../utils';
import { getDaysCalendarProps } from './common/days-calendar-props';
import { granularities } from './common/granularities';
import type { DatetimeLimits } from './types';
import {
  getConfigWithUpdatedDeactivated,
  getMembersWithDeactivated,
  getMembersWithoutDeactivated,
  getRestrictedGranularities,
  withMembersLimitedToSelectionMode,
} from './utils';

function createMembersFilter(attribute: Attribute, members: string[], config?: FilterConfig) {
  return members.length || (config as CompleteMembersFilterConfig)?.deactivatedMembers?.length
    ? filterFactory.members(attribute, members, { ...config, excludeMembers: false })
    : null;
}

type MembersFilterData = {
  selectedMembers: string[];
  multiSelectEnabled: boolean;
  attribute: DimensionalLevelAttribute;
};

type DatetimeMembersSectionProps = {
  filter: Filter;
  selected: boolean;
  multiSelectEnabled: boolean;
  limits?: DatetimeLimits;
  onChange: (filter: Filter | null) => void;
};

/** Filter editor section for selecting datetime members. */
export const DatetimeMembersSection = (props: DatetimeMembersSectionProps) => {
  const { filter, selected, multiSelectEnabled, limits, onChange } = props;
  const { t } = useTranslation();
  const { defaultDataSource, parentFilters } = useFilterEditorContext();
  const isIncludeFilter = isIncludeMembersFilter(filter);

  const [attribute, setAttribute] = useState<DimensionalLevelAttribute>(
    isIncludeFilter
      ? (filter.attribute as DimensionalLevelAttribute)
      : createLevelAttribute(filter.attribute as DimensionalLevelAttribute, DateLevels.Years, t),
  );

  const members = useMemo(
    () => (isIncludeFilter ? getMembersWithDeactivated(filter) : []),
    [isIncludeFilter, filter],
  );
  const [selectedMembers, setSelectedMembers] = useState(members);
  const prevMultiSelectEnabled = usePrevious(multiSelectEnabled);
  const formatter = useDatetimeFormatter();
  const isDaysLevel = attribute.granularity === DateLevels.Days;
  const filterToQueryMembers = useMemo(
    () => filterFactory.members(attribute.sort(Sort.Descending), []),
    [attribute],
  );
  const {
    data: membersData,
    isLoading: membersLoading,
    loadMore: loadMoreMembers,
  } = useGetFilterMembersInternal({
    filter: filterToQueryMembers,
    count: QUERY_MEMBERS_COUNT,
    parentFilters,
    ...(defaultDataSource && { defaultDataSource }),
  });

  const handleMembersListScroll = useCallback(
    ({ top, direction }: ScrollWrapperOnScrollEvent) => {
      if (!membersLoading && top > LIST_SCROLL_LOAD_MORE_THRESHOLD && direction === 'down') {
        loadMoreMembers(QUERY_MEMBERS_COUNT);
      }
    },
    [loadMoreMembers, membersLoading],
  );

  const selectItems = useMemo(() => {
    let allMembers = (membersData?.allMembers || []).map(({ key, title }) => ({
      value: key,
      displayValue: title,
    }));
    if (
      isIncludeMembersFilter(filter) &&
      isSameAttribute(filter.attribute, attribute) &&
      members.length
    ) {
      const selectedMembers = multiSelectEnabled ? members : [members[0]];
      allMembers = [
        ...selectedMembers.map((member) => ({
          value: member,
          displayValue: formatter(member, getDefaultDateMask(attribute.granularity)),
        })),
        ...allMembers.filter((member) => !selectedMembers.includes(member.value)),
      ];
    }
    return allMembers;
  }, [multiSelectEnabled, membersData, filter, attribute, formatter, members]);
  const isMultiSelectChanged =
    typeof prevMultiSelectEnabled !== 'undefined' && prevMultiSelectEnabled !== multiSelectEnabled;

  const translatedGranularities = useMemo(() => {
    const restrictedGranularities = getRestrictedGranularities(filter.attribute, parentFilters);

    return granularities
      .filter((granularity) => !restrictedGranularities.includes(granularity.value))
      .map((granularity) => ({
        value: granularity.value,
        displayValue: t(granularity.displayValue),
      }));
  }, [parentFilters, filter.attribute, t]);

  const prepareAndChangeFilter = useCallback(
    ({ selectedMembers, multiSelectEnabled, attribute }: MembersFilterData) => {
      const permittedMembers = withMembersLimitedToSelectionMode(
        selectedMembers,
        multiSelectEnabled,
      );
      const config = getConfigWithUpdatedDeactivated(filter, permittedMembers);
      const members = getMembersWithoutDeactivated(filter, permittedMembers);
      const newFilter = createMembersFilter(attribute, members, {
        ...config,
        enableMultiSelection: multiSelectEnabled,
      });
      onChange(newFilter);
    },
    [filter, onChange],
  );

  useEffect(() => {
    if (isMultiSelectChanged && selected) {
      let newSelectedMembers = selectedMembers;
      if (!multiSelectEnabled) {
        newSelectedMembers = withMembersLimitedToSelectionMode(selectedMembers, multiSelectEnabled);
        setSelectedMembers(newSelectedMembers);
      }

      prepareAndChangeFilter({
        selectedMembers: newSelectedMembers,
        multiSelectEnabled,
        attribute,
      });
    }
  }, [
    isMultiSelectChanged,
    multiSelectEnabled,
    selectedMembers,
    attribute,
    selected,
    prepareAndChangeFilter,
  ]);

  const handleSectionSelect = useCallback(() => {
    prepareAndChangeFilter({ selectedMembers, multiSelectEnabled, attribute });
  }, [selectedMembers, multiSelectEnabled, attribute, prepareAndChangeFilter]);

  const handleMembersChange = useCallback(
    (members: string[] | string) => {
      const newMembers = Array.isArray(members) ? members : [members];
      setSelectedMembers(newMembers);
      prepareAndChangeFilter({ selectedMembers: newMembers, multiSelectEnabled, attribute });
    },
    [multiSelectEnabled, attribute, prepareAndChangeFilter],
  );

  const handleGranularityChange = useCallback(
    (granularity: string) => {
      const newAttribute = createLevelAttribute(attribute, granularity, t);
      setAttribute(newAttribute);
      setSelectedMembers([]);
      prepareAndChangeFilter({ selectedMembers: [], multiSelectEnabled, attribute: newAttribute });
    },
    [multiSelectEnabled, attribute, prepareAndChangeFilter, t],
  );

  const normalizedLimits = useMemo(() => {
    return limits
      ? {
          minDate: limits.minDate ? parseISOWithTimezoneCheck(limits.minDate) : undefined,
          maxDate: limits.maxDate ? parseISOWithTimezoneCheck(limits.maxDate) : undefined,
        }
      : undefined;
  }, [limits]);

  const daysCalendarProps = useMemo(
    () =>
      getDaysCalendarProps({
        members: selectedMembers,
        multiSelectEnabled,
        onChange: handleMembersChange,
      }),
    [selectedMembers, multiSelectEnabled, handleMembersChange],
  );

  return (
    <SelectableSection
      selected={selected}
      onSelect={handleSectionSelect}
      aria-label="Members section"
    >
      {() => (
        <>
          <SingleSelect
            style={{ width: '168px', marginRight: '8px' }}
            value={attribute.granularity}
            items={translatedGranularities}
            onChange={handleGranularityChange}
            aria-label="Condition select"
          />
          <>
            {multiSelectEnabled && !isDaysLevel && (
              <SearchableMultiSelect<string>
                width={150}
                values={selectedMembers}
                placeholder={t('filterEditor.placeholders.selectFromList')}
                items={selectItems}
                onChange={handleMembersChange}
                onListScroll={handleMembersListScroll}
                showListLoader={membersLoading}
                showSearch={false}
              />
            )}
            {!multiSelectEnabled && !isDaysLevel && (
              <SearchableSingleSelect<string>
                width={150}
                value={selectedMembers[0]}
                placeholder={t('filterEditor.placeholders.selectFromList')}
                items={selectItems}
                onChange={handleMembersChange}
                onListScroll={handleMembersListScroll}
                showListLoader={membersLoading}
                showSearch={false}
              />
            )}
            {isDaysLevel && (
              <CalendarSelect
                width={152}
                limits={normalizedLimits}
                placeholder={t('filterEditor.placeholders.select')}
                {...daysCalendarProps}
                aria-label={multiSelectEnabled ? 'Calendar multi-select' : 'Calendar single-select'}
              />
            )}
          </>
        </>
      )}
    </SelectableSection>
  );
};
