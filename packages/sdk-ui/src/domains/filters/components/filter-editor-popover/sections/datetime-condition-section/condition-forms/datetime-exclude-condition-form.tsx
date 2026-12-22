import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import styled from '@emotion/styled';
import type { TFunction } from '@sisense/sdk-common';
import type { DimensionalLevelAttribute, Filter } from '@sisense/sdk-data';
import { DateLevels, Sort } from '@sisense/sdk-data';

import { getDefaultDateMask } from '@/domains/query-execution/core/date-formats/apply-date-format.js';
import { usePrevious } from '@/shared/hooks/use-previous.js';
import { createLevelAttribute } from '@/shared/utils/create-level-attribute.js';
import { parseISOWithTimezoneCheck } from '@/shared/utils/parseISOWithTimezoneCheck';

import { SingleSelect } from '../../../common/index.js';
import { CalendarSelect } from '../../../common/select/calendar-select/index.js';
import { MembersListSelect } from '../../../common/select/members-list-select.js';
import { useFilterEditorContext } from '../../../filter-editor-context.js';
import { useDatetimeFormatter } from '../../../hooks/use-datetime-formatter.js';
import { isExcludeMembersFilter } from '../../../utils.js';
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

const GranularitySelect = styled(SingleSelect<string>)`
  width: 176px;
  margin-right: 8px;
`;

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

/**
 * Form for the datetime exclude condition.
 *
 * @param props - The edited `filter`, whether the condition section is `selected`, whether
 *   multi-selection is enabled, the date `limits` of the days calendar, and the `onChange` and
 *   `onSilentChange` callbacks, called with the new exclude filter, or `null` when no member is
 *   selected.
 * @returns A granularity select, then a members select, or a calendar at the days level.
 */
export const DatetimeExcludeConditionForm = (props: DatetimeConditionSectionFormProps) => {
  const { filter, selected, multiSelectEnabled, limits, onChange, onSilentChange } = props;
  const { t } = useTranslation();
  const { parentFilters } = useFilterEditorContext();
  const initialFilterData = useMemo(
    () => getDatetimeExcludeConditionFilterData(filter, t, !!parentFilters?.length),
    [filter, parentFilters, t],
  );
  const [attribute, setAttribute] = useState<DimensionalLevelAttribute>(
    initialFilterData.attribute,
  );
  const [selectedMembers, setSelectedMembers] = useState(initialFilterData.selectedMembers);
  const prevMultiSelectEnabled = usePrevious(multiSelectEnabled);
  const formatter = useDatetimeFormatter();
  const isDaysLevel = attribute.granularity === DateLevels.Days;
  const formatMember = useCallback(
    (member: string) => formatter(member, getDefaultDateMask(attribute.granularity)),
    [formatter, attribute.granularity],
  );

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

  // Turning multiselect off keeps one member, the first in sort order, of the form.
  const [lastMultiSelectEnabled, setLastMultiSelectEnabled] = useState(multiSelectEnabled);
  if (lastMultiSelectEnabled !== multiSelectEnabled) {
    setLastMultiSelectEnabled(multiSelectEnabled);
    if (!multiSelectEnabled) {
      setSelectedMembers(withMembersLimitedToSelectionMode(selectedMembers, multiSelectEnabled));
    }
  }

  useEffect(() => {
    if (multiSelectChanged) {
      const newFilter = createExcludeConditionFilter(filter, {
        selectedMembers,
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
      <GranularitySelect
        value={attribute.granularity}
        items={translatedGranularities}
        onChange={handleGranularityChange}
        aria-label="Condition select"
      />
      <>
        {!isDaysLevel && (
          <MembersListSelect
            width={152}
            attribute={attribute}
            sort={Sort.Descending}
            formatMember={formatMember}
            multiSelect={multiSelectEnabled}
            showSearch={false}
            selectedMembers={selectedMembers}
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
  );
};
