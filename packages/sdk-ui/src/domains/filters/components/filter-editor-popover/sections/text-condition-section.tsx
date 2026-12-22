import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import styled from '@emotion/styled';
import type { Filter, Measure } from '@sisense/sdk-data';

import { usePrevious } from '@/shared/hooks/use-previous.js';

import {
  CRITERIA_FILTER_MAP,
  FilterOption,
  filterToDefaultValues,
  filterToOption,
} from '../../criteria-filter-tile/criteria-filter-operations.js';
import { Input, SingleSelect } from '../common/index.js';
import type { ScrollWrapperOnScrollEvent } from '../common/scroll-wrapper.js';
import { MembersListSelect } from '../common/select/members-list-select.js';
import { SelectableSection } from '../common/selectable-section.js';
import { useFilterEditorContext } from '../filter-editor-context.js';
import {
  isConditionalFilter,
  isExcludeMembersFilter,
  isSupportedByFilterEditor,
} from '../utils.js';
import {
  createRankingFilter,
  DEFAULT_RANKING_COUNT,
  getRankingStateFromFilter,
  isRankingCondition,
  RankingConditionControls,
  withoutRankingConditions,
} from './ranking-condition/index.js';
import {
  createExcludeMembersFilter,
  getConfigWithUpdatedDeactivated,
  getDeactivatedMembers,
  getMembersWithDeactivated,
  getMembersWithoutDeactivated,
  withMembersLimitedToSelectionMode,
} from './utils.js';

const TextCondition = {
  EXCLUDE: 'exclude',
  CONTAINS: FilterOption.CONTAINS,
  NOT_CONTAIN: FilterOption.NOT_CONTAIN,
  STARTS_WITH: FilterOption.STARTS_WITH,
  NOT_STARTS_WITH: FilterOption.NOT_STARTS_WITH,
  ENDS_WITH: FilterOption.ENDS_WITH,
  NOT_ENDS_WITH: FilterOption.NOT_ENDS_WITH,
  EQUALS: FilterOption.EQUALS_TEXT,
  NOT_EQUALS: FilterOption.NOT_EQUALS_TEXT,
  IS_EMPTY: 'isEmpty',
  IS_NOT_EMPTY: 'isNotEmpty',
  TOP: FilterOption.TOP,
  BOTTOM: FilterOption.BOTTOM,
} as const;

type TextConditionType = (typeof TextCondition)[keyof typeof TextCondition];

const ConditionSelect = styled(SingleSelect<TextConditionType>, {
  shouldForwardProp: (prop) => prop !== 'hasRankingControls',
})<{ hasRankingControls: boolean }>`
  width: 168px;
  margin-right: ${({ hasRankingControls }) => (hasRankingControls ? '0' : '8px')};
`;

const ValueInput = styled(Input)`
  width: 300px;
`;

const onlyMembersConditionItems = [
  { value: TextCondition.EXCLUDE, displayValue: 'filterEditor.conditions.exclude' },
];

const conditionItems = [
  { value: TextCondition.EXCLUDE, displayValue: 'filterEditor.conditions.exclude' },
  { value: TextCondition.CONTAINS, displayValue: 'filterEditor.conditions.contains' },
  { value: TextCondition.NOT_CONTAIN, displayValue: 'filterEditor.conditions.notContain' },
  { value: TextCondition.STARTS_WITH, displayValue: 'filterEditor.conditions.startsWith' },
  { value: TextCondition.NOT_STARTS_WITH, displayValue: 'filterEditor.conditions.notStartsWith' },
  { value: TextCondition.ENDS_WITH, displayValue: 'filterEditor.conditions.endsWith' },
  { value: TextCondition.NOT_ENDS_WITH, displayValue: 'filterEditor.conditions.notEndsWith' },
  { value: TextCondition.EQUALS, displayValue: 'filterEditor.conditions.equals' },
  { value: TextCondition.NOT_EQUALS, displayValue: 'filterEditor.conditions.notEquals' },
  { value: TextCondition.IS_EMPTY, displayValue: 'filterEditor.conditions.isEmpty' },
  { value: TextCondition.IS_NOT_EMPTY, displayValue: 'filterEditor.conditions.isNotEmpty' },
  { value: TextCondition.TOP, displayValue: 'filterEditor.conditions.top' },
  { value: TextCondition.BOTTOM, displayValue: 'filterEditor.conditions.bottom' },
];

const getTextFilterCondition = (filter: Filter): TextConditionType => {
  if (!isConditionalFilter(filter) || !isSupportedByFilterEditor(filter)) {
    // returns first condition by default
    return conditionItems[0].value;
  }

  if (isExcludeMembersFilter(filter)) {
    return TextCondition.EXCLUDE;
  }

  const condition = filterToOption(filter) as TextConditionType;
  const value = getTextFilterValue(filter);

  if (condition === TextCondition.EQUALS && value === '') {
    return TextCondition.IS_EMPTY;
  }

  if (condition === TextCondition.NOT_EQUALS && value === '') {
    return TextCondition.IS_NOT_EMPTY;
  }

  return condition;
};

const getTextFilterValue = (filter: Filter) => {
  if (!isConditionalFilter(filter)) {
    return '';
  }
  return filterToDefaultValues(filter)[0] || '';
};

const getCriteriaFilterBuilder = (condition: string) => {
  if (condition === TextCondition.IS_EMPTY) {
    return CRITERIA_FILTER_MAP[TextCondition.EQUALS];
  }
  if (condition === TextCondition.IS_NOT_EMPTY) {
    return CRITERIA_FILTER_MAP[TextCondition.NOT_EQUALS];
  }
  return CRITERIA_FILTER_MAP[condition];
};

function createConditionalFilter(baseFilter: Filter, data: TextConditionFilterData) {
  const { attribute } = baseFilter;
  const { condition, value, selectedMembers, multiSelectEnabled, rankingCount, rankingMeasure } =
    data;
  if (condition === TextCondition.EXCLUDE) {
    const config = getConfigWithUpdatedDeactivated(baseFilter, selectedMembers);
    const members = getMembersWithoutDeactivated(baseFilter, selectedMembers);
    return createExcludeMembersFilter(attribute, members, {
      ...config,
      enableMultiSelection: multiSelectEnabled,
    });
  }

  if (isRankingCondition(condition)) {
    const count = rankingCount ?? DEFAULT_RANKING_COUNT;
    return createRankingFilter(baseFilter, condition, count, rankingMeasure ?? null);
  }

  const builder = getCriteriaFilterBuilder(condition);
  return builder.fn(attribute, value, baseFilter.config);
}

type TextConditionFilterData = {
  condition: string;
  value: string;
  selectedMembers: string[];
  multiSelectEnabled: boolean;
  rankingCount?: number;
  rankingMeasure?: Measure | null;
};

type TextConditionSectionProps = {
  filter: Filter;
  selected: boolean;
  multiSelectEnabled: boolean;
  onChange: (filter: Filter | null) => void;
  onListScroll?: (event: ScrollWrapperOnScrollEvent) => void;
  showListLoader?: boolean;
};

/**
 * Filter editor section for text conditions.
 *
 * @param props - The edited `filter`, whether the section is `selected`, whether
 *   multi-selection is enabled, and `onChange`, called with the filter the section now
 *   describes, or `null` while it is incomplete.
 * @returns The selectable section with the condition select and the selected condition's
 *   members select, value input or ranking controls.
 */
export const TextConditionSection = (props: TextConditionSectionProps) => {
  const { filter, selected, multiSelectEnabled, onChange } = props;
  const { t } = useTranslation();
  const { membersOnlyMode, rankingVisible } = useFilterEditorContext();
  const [condition, setCondition] = useState<TextConditionType>(getTextFilterCondition(filter));
  const [value, setValue] = useState(getTextFilterValue(filter) as string);
  const [selectedMembers, setSelectedMembers] = useState(
    isExcludeMembersFilter(filter) ? getMembersWithDeactivated(filter) : [],
  );
  const inactiveMembers = useMemo(() => getDeactivatedMembers(filter), [filter]);
  const initialRankingState = getRankingStateFromFilter(filter);
  const [rankingCount, setRankingCount] = useState(initialRankingState.count);
  const [rankingMeasure, setRankingMeasure] = useState<Measure | null>(initialRankingState.measure);
  const prevMultiSelectEnabled = usePrevious(multiSelectEnabled);
  const multiSelectChanged =
    typeof prevMultiSelectEnabled !== 'undefined' && prevMultiSelectEnabled !== multiSelectEnabled;

  const conditionItemsToUse = useMemo(() => {
    if (membersOnlyMode) {
      return onlyMembersConditionItems;
    }
    return rankingVisible ? conditionItems : withoutRankingConditions(filter)(conditionItems);
  }, [membersOnlyMode, rankingVisible, filter]);
  const translatedConditionItems = useMemo(
    () => conditionItemsToUse.map((item) => ({ ...item, displayValue: t(item.displayValue) })),
    [t, conditionItemsToUse],
  );

  const showInput = useMemo(
    () =>
      (
        [
          TextCondition.CONTAINS,
          TextCondition.ENDS_WITH,
          TextCondition.EQUALS,
          TextCondition.NOT_CONTAIN,
          TextCondition.NOT_ENDS_WITH,
          TextCondition.NOT_EQUALS,
          TextCondition.NOT_STARTS_WITH,
          TextCondition.STARTS_WITH,
        ] as TextConditionType[]
      ).includes(condition),
    [condition],
  );

  const showRankingControls = isRankingCondition(condition);

  const prepareAndChangeFilter = useCallback(
    (data: TextConditionFilterData) => {
      const newFilter = createConditionalFilter(filter, data);
      onChange(newFilter);
    },
    [filter, onChange],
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
    if (multiSelectChanged && selected) {
      prepareAndChangeFilter({
        condition,
        value,
        selectedMembers,
        multiSelectEnabled,
        rankingCount,
        rankingMeasure,
      });
    }
  }, [
    condition,
    value,
    selectedMembers,
    multiSelectEnabled,
    rankingCount,
    rankingMeasure,
    multiSelectChanged,
    selected,
    prepareAndChangeFilter,
  ]);

  const handleSectionSelect = useCallback(() => {
    prepareAndChangeFilter({
      condition,
      value,
      selectedMembers,
      multiSelectEnabled,
      rankingCount,
      rankingMeasure,
    });
  }, [
    condition,
    value,
    selectedMembers,
    multiSelectEnabled,
    rankingCount,
    rankingMeasure,
    prepareAndChangeFilter,
  ]);

  const handleMembersChange = useCallback(
    (members: string[] | string) => {
      const newMembers = Array.isArray(members) ? members : [members];
      setSelectedMembers(newMembers);
      prepareAndChangeFilter({
        condition,
        value,
        selectedMembers: newMembers,
        multiSelectEnabled,
        rankingCount,
        rankingMeasure,
      });
    },
    [condition, value, multiSelectEnabled, rankingCount, rankingMeasure, prepareAndChangeFilter],
  );

  const handleConditionChange = useCallback(
    (newCondition: TextConditionType) => {
      let currentValue = value;

      setCondition(newCondition);

      if (newCondition === TextCondition.IS_EMPTY || newCondition === TextCondition.IS_NOT_EMPTY) {
        setValue('');
        currentValue = '';
      }

      let nextRankingCount = rankingCount;
      let nextRankingMeasure = rankingMeasure;
      if (isRankingCondition(newCondition) && !isRankingCondition(condition)) {
        nextRankingCount = DEFAULT_RANKING_COUNT;
        nextRankingMeasure = null;
        setRankingCount(nextRankingCount);
        setRankingMeasure(nextRankingMeasure);
      }

      prepareAndChangeFilter({
        condition: newCondition,
        value: currentValue,
        selectedMembers,
        multiSelectEnabled,
        rankingCount: nextRankingCount,
        rankingMeasure: nextRankingMeasure,
      });
    },
    [
      value,
      selectedMembers,
      multiSelectEnabled,
      rankingCount,
      rankingMeasure,
      condition,
      prepareAndChangeFilter,
    ],
  );

  const handleValueChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const newValue = e.target.value;
      setValue(newValue);

      prepareAndChangeFilter({
        condition,
        value: newValue,
        selectedMembers,
        multiSelectEnabled,
        rankingCount,
        rankingMeasure,
      });
    },
    [
      condition,
      selectedMembers,
      multiSelectEnabled,
      rankingCount,
      rankingMeasure,
      prepareAndChangeFilter,
    ],
  );

  const handleRankingCountChange = useCallback(
    (count: number) => {
      setRankingCount(count);
      prepareAndChangeFilter({
        condition,
        value,
        selectedMembers,
        multiSelectEnabled,
        rankingCount: count,
        rankingMeasure,
      });
    },
    [condition, value, selectedMembers, multiSelectEnabled, rankingMeasure, prepareAndChangeFilter],
  );

  const handleRankingMeasureChange = useCallback(
    (measure: Measure) => {
      setRankingMeasure(measure);
      prepareAndChangeFilter({
        condition,
        value,
        selectedMembers,
        multiSelectEnabled,
        rankingCount,
        rankingMeasure: measure,
      });
    },
    [condition, value, selectedMembers, multiSelectEnabled, rankingCount, prepareAndChangeFilter],
  );

  return (
    <SelectableSection
      selected={selected}
      onSelect={handleSectionSelect}
      aria-label="Text condition section"
    >
      <ConditionSelect
        hasRankingControls={showRankingControls}
        value={condition}
        items={translatedConditionItems}
        onChange={handleConditionChange}
        aria-label="Condition select"
      />
      {showInput && (
        <ValueInput
          placeholder={t('filterEditor.placeholders.enterEntry')}
          value={value}
          onChange={handleValueChange}
          aria-label="Value input"
        />
      )}
      {showRankingControls && (
        <RankingConditionControls
          count={rankingCount}
          measure={rankingMeasure}
          onCountChange={handleRankingCountChange}
          onMeasureChange={handleRankingMeasureChange}
          active={selected}
        />
      )}
      {condition === TextCondition.EXCLUDE && (
        <MembersListSelect
          width={300}
          attribute={filter.attribute}
          multiSelect={multiSelectEnabled}
          selectedMembers={selectedMembers}
          inactiveMembers={inactiveMembers}
          onChange={handleMembersChange}
        />
      )}
    </SelectableSection>
  );
};
