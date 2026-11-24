import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { TFunction } from '@sisense/sdk-common';
import type { DimensionalLevelAttribute, Filter } from '@sisense/sdk-data';
import { DateLevels, filterFactory, Sort } from '@sisense/sdk-data';

import { useGetFilterMembersInternal } from '@/domains/filters/hooks/use-get-filter-members.js';
import { getDefaultDateMask } from '@/domains/query-execution/core/date-formats/apply-date-format.js';
import { usePrevious } from '@/shared/hooks/use-previous.js';
import { createLevelAttribute } from '@/shared/utils/create-level-attribute.js';
import { isSameAttribute } from '@/shared/utils/filters';
import { parseISOWithTimezoneCheck } from '@/shared/utils/parseISOWithTimezoneCheck';

import { SingleSelect } from '../../../common/index.js';
import type { ScrollWrapperOnScrollEvent } from '../../../common/scroll-wrapper.js';
import { CalendarSelect } from '../../../common/select/calendar-select/index.js';
import { SearchableMultiSelect } from '../../../common/select/searchable-multi-select.js';
import { SearchableSingleSelect } from '../../../common/select/searchable-single-select.js';
import { LIST_SCROLL_LOAD_MORE_THRESHOLD, QUERY_MEMBERS_COUNT } from '../../../constants.js';
import { useFilterEditorContext } from '../../../filter-editor-context.js';
import { useDatetimeFormatter } from '../../../hooks/use-datetime-formatter.js';
import { isExcludeMembersFilter, isIncludeMembersFilter } from '../../../utils.js';
import { getDaysCalendarProps } from '../../common/days-calendar-props.js';
import { granularities } from '../../common/granularities.js';
import type { DatetimeLimits } from '../../types.js';
import {
  createExcludeMembersFilter,
  getConfigWithUpdatedDeactivated,
  getMembersWithDeactivated,
  getRestrictedGranularities,
  withMembersLimitedToSelectionMode,
} from '../../utils.js';

function createExcludeConditionFilter(baseFilter: Filter, data: DatetimeConditionFilterData) {
  const { selectedMembers, multiSelectEnabled, attribute } = data;
  const permittedMembers = withMembersLimitedToSelectionMode(selectedMembers, multiSelectEnabled);
  const config = getConfigWithUpdatedDeactivated(baseFilter, permittedMembers);
  if (permittedMembers.length) {
    return createExcludeMembersFilter(attribute, permittedMembers, {
      ...config,
      enableMultiSelection: multiSelectEnabled,
    });
  }

  return null;
}

type DatetimeConditionFilterData = {
  selectedMembers: string[];
  attribute: DimensionalLevelAttribute;
  multiSelectEnabled: boolean;
};

function getDatetimeExcludeConditionFilterData(
  filter: Filter,
  t: TFunction,
  shouldMatchFilterGranularity = false,
): Omit<DatetimeConditionFilterData, 'multiSelectEnabled'> {
  const defaultData = {
    selectedMembers: [],
    attribute: shouldMatchFilterGranularity
      ? (filter.attribute as DimensionalLevelAttribute)
      : createLevelAttribute(filter.attribute as DimensionalLevelAttribute, DateLevels.Years, t),
  };

  if (isExcludeMembersFilter(filter)) {
    return {
      ...defaultData,
      selectedMembers: getMembersWithDeactivated(filter),
      attribute: filter.attribute as DimensionalLevelAttribute,
    };
  }

  return defaultData;
}

type DatetimeConditionSectionFormProps = {
  filter: Filter;
  selected: boolean;
  multiSelectEnabled: boolean;
  limits?: DatetimeLimits;
  onChange: (filter: Filter | null) => void;
  /**
   * Same as `onChange`, but does not select the section.
   * Used when the filter is rebuilt by something outside this form, such as the multiselect toggle.
   */
  onSilentChange: (filter: Filter | null) => void;
};

/** Form for the datetime exclude condition. */
export const DatetimeExcludeConditionForm = ({
  filter,
  selected,
  multiSelectEnabled,
  limits,
  onChange,
  onSilentChange,
}: DatetimeConditionSectionFormProps) => {
  const { t } = useTranslation();
  const { defaultDataSource, parentFilters } = useFilterEditorContext();
  const initialFilterData = useMemo(
    () => getDatetimeExcludeConditionFilterData(filter, t, !!parentFilters?.length),
    [filter, parentFilters, t],
  );
  const [attribute, setAttribute] = useState<DimensionalLevelAttribute>(
    initialFilterData.attribute,
  );
  const members = initialFilterData.selectedMembers;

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
    parentFilters,
    count: QUERY_MEMBERS_COUNT,
    enabled: !isDaysLevel,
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

  const multiSelectChanged =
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
    (data: DatetimeConditionFilterData) => {
      const newFilter = createExcludeConditionFilter(filter, data);
      onChange(newFilter);
    },
    [filter, onChange],
  );

  useEffect(() => {
    if (multiSelectChanged) {
      let newSelectedMembers = selectedMembers;

      if (!multiSelectEnabled) {
        newSelectedMembers = withMembersLimitedToSelectionMode(selectedMembers, multiSelectEnabled);
        setSelectedMembers(newSelectedMembers);
      }

      const newFilter = createExcludeConditionFilter(filter, {
        selectedMembers: newSelectedMembers,
        multiSelectEnabled,
        attribute,
      });

      if (selected) {
        onChange(newFilter);
      } else {
        onSilentChange(newFilter);
      }
    }
  }, [
    filter,
    selectedMembers,
    multiSelectEnabled,
    multiSelectChanged,
    attribute,
    selected,
    onChange,
    onSilentChange,
  ]);

  const handleMembersChange = useCallback(
    (members: string[] | string) => {
      const newMembers = Array.isArray(members) ? members : [members];
      setSelectedMembers(newMembers);
      prepareAndChangeFilter({
        selectedMembers: newMembers,
        multiSelectEnabled,
        attribute,
      });
    },
    [multiSelectEnabled, attribute, prepareAndChangeFilter],
  );

  const handleGranularityChange = useCallback(
    (granularity: string) => {
      const newAttribute = createLevelAttribute(attribute, granularity, t);
      setAttribute(newAttribute);
      setSelectedMembers([]);
      prepareAndChangeFilter({
        selectedMembers: [],
        multiSelectEnabled,
        attribute: newAttribute,
      });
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
    <>
      <SingleSelect
        style={{ width: '176px', marginRight: '8px' }}
        value={attribute.granularity}
        items={translatedGranularities}
        onChange={handleGranularityChange}
        aria-label="Condition select"
      />
      <>
        {multiSelectEnabled && !isDaysLevel && (
          <SearchableMultiSelect<string>
            width={152}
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
            width={152}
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
  );
};
