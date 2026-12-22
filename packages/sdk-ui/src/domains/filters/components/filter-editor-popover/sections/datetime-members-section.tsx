import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import styled from '@emotion/styled';
import type { DimensionalLevelAttribute, Filter } from '@sisense/sdk-data';
import { DateLevels, Sort } from '@sisense/sdk-data';

import { getDefaultDateMask } from '@/domains/query-execution/core/date-formats/apply-date-format';
import { usePrevious } from '@/shared/hooks/use-previous';
import { createLevelAttribute } from '@/shared/utils/create-level-attribute';
import { parseISOWithTimezoneCheck } from '@/shared/utils/parseISOWithTimezoneCheck';

import { SingleSelect } from '../common';
import { CalendarSelect } from '../common/select/calendar-select';
import { MembersListSelect } from '../common/select/members-list-select';
import { SelectableSection } from '../common/selectable-section';
import { useFilterEditorContext } from '../filter-editor-context';
import { useDatetimeFormatter } from '../hooks/use-datetime-formatter';
import { isIncludeMembersFilter } from '../utils';
import { getDaysCalendarProps } from './common/days-calendar-props';
import { granularities } from './common/granularities';
import type { DatetimeLimits } from './types';
import {
  createIncludeMembersFilter,
  getConfigWithUpdatedDeactivated,
  getDeactivatedMembers,
  getMembersWithDeactivated,
  getMembersWithoutDeactivated,
  getRestrictedGranularities,
  withMembersLimitedToSelectionMode,
} from './utils';

const GranularitySelect = styled(SingleSelect<string>)`
  width: 168px;
  margin-right: 8px;
`;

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

/**
 * Filter editor section for selecting datetime members.
 *
 * @param props - Component props.
 * @returns The datetime members section.
 */
export const DatetimeMembersSection = (props: DatetimeMembersSectionProps) => {
  const { filter, selected, multiSelectEnabled, limits, onChange } = props;
  const { t } = useTranslation();
  const { parentFilters, emptyMembersIncludeAll } = useFilterEditorContext();
  const isIncludeFilter = isIncludeMembersFilter(filter);

  const [attribute, setAttribute] = useState<DimensionalLevelAttribute>(
    isIncludeFilter
      ? (filter.attribute as DimensionalLevelAttribute)
      : createLevelAttribute(filter.attribute as DimensionalLevelAttribute, DateLevels.Years, t),
  );

  const [selectedMembers, setSelectedMembers] = useState(() =>
    isIncludeFilter ? getMembersWithDeactivated(filter) : [],
  );
  const prevMultiSelectEnabled = usePrevious(multiSelectEnabled);
  const formatter = useDatetimeFormatter();
  const isDaysLevel = attribute.granularity === DateLevels.Days;
  const formatMember = useCallback(
    (member: string) => formatter(member, getDefaultDateMask(attribute.granularity)),
    [formatter, attribute.granularity],
  );
  const inactiveMembers = useMemo(() => getDeactivatedMembers(filter), [filter]);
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
      const newFilter = createIncludeMembersFilter(
        attribute,
        members,
        { ...config, enableMultiSelection: multiSelectEnabled },
        emptyMembersIncludeAll,
      );
      onChange(newFilter);
    },
    [filter, onChange, emptyMembersIncludeAll],
  );

  // Turning multiselect off keeps one member, the first in sort order, of the section being edited.
  const [lastMultiSelectEnabled, setLastMultiSelectEnabled] = useState(multiSelectEnabled);
  if (lastMultiSelectEnabled !== multiSelectEnabled) {
    setLastMultiSelectEnabled(multiSelectEnabled);
    if (selected && !multiSelectEnabled) {
      setSelectedMembers(withMembersLimitedToSelectionMode(selectedMembers, multiSelectEnabled));
    }
  }

  useEffect(() => {
    if (isMultiSelectChanged && selected) {
      prepareAndChangeFilter({
        selectedMembers,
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
          <GranularitySelect
            value={attribute.granularity}
            items={translatedGranularities}
            onChange={handleGranularityChange}
            aria-label="Condition select"
          />
          <>
            {!isDaysLevel && (
              <MembersListSelect
                width={150}
                attribute={attribute}
                sort={Sort.Descending}
                formatMember={formatMember}
                multiSelect={multiSelectEnabled}
                showSearch={false}
                selectedMembers={selectedMembers}
                inactiveMembers={inactiveMembers}
                onChange={handleMembersChange}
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
