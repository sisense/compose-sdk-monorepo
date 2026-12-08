import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { Attribute, Sort } from '@sisense/sdk-data';
import { filterFactory } from '@sisense/sdk-data';
import debounce from 'lodash-es/debounce';

import { useGetFilterMembers } from '@/domains/filters';
import {
  SearchableMultiSelect,
  SearchableSingleSelect,
} from '@/domains/filters/components/filter-editor-popover/common';
import type { ScrollWrapperOnScrollEvent } from '@/domains/filters/components/filter-editor-popover/common/scroll-wrapper';

import { useFilterEditorContext } from '../../filter-editor-context';
import { withInactiveItems } from './utils';

type MembersListSelectProps = {
  attribute: Attribute;
  selectedMembers: string[];
  onChange: (values: string[]) => void;
  multiSelect?: boolean;
  showSearch?: boolean;
  width?: number | string;
  /**
   * Deactivated members. Those also in `selectedMembers` render checked with a dimmed label;
   * the rest render as ordinary unselected members.
   */
  inactiveMembers?: string[];
  /** Sort direction of the queried members; the attribute's own sort when omitted. */
  sort?: Sort;
  /**
   * Formats the display value of an initially selected member, which is shown before the
   * query loads it. Queried members display their own title. Defaults to the raw member.
   */
  formatMember?: (member: string) => string;
};

const identity = (member: string) => member;

const QUERY_MEMBERS_COUNT = 50;
const SEARCH_VALUE_UPDATE_DELAY = 300;
const LIST_SCROLL_LOAD_MORE_THRESHOLD = 0.75;

/**
 * Searchable single or multi select of an attribute's members, queried page by page with the
 * filter editor's parent filters.
 *
 * @param props - Component props.
 * @returns The members select.
 */
export const MembersListSelect = (props: MembersListSelectProps) => {
  const {
    attribute,
    multiSelect = true,
    onChange,
    selectedMembers,
    showSearch = true,
    width = '100%',
    sort,
    formatMember = identity,
    inactiveMembers,
  } = props;
  const { t } = useTranslation();
  const { defaultDataSource, parentFilters } = useFilterEditorContext();
  const [searchValue, setSearchValue] = useState('');
  const debouncedSetSearchValue = useMemo(
    () => debounce(setSearchValue, SEARCH_VALUE_UPDATE_DELAY),
    [setSearchValue],
  );
  /* A pending debounce outlives the component otherwise and fires `setSearchValue` into a
     tree that is gone — a leaked timer in the app, and in tests a state update after the
     environment is torn down, which surfaces as `ReferenceError: window is not defined`
     from React's `dispatchSetState`. */
  useEffect(() => () => debouncedSetSearchValue.cancel(), [debouncedSetSearchValue]);
  const [initialSelectedMembers, setInitialSelectedMembers] = useState<string[]>(selectedMembers);

  const {
    data: membersData,
    isLoading: membersLoading,
    loadMore: loadMoreMembers,
    isAllItemsLoaded: allMembersLoaded,
  } = useGetFilterMembers({
    // Without search there is no text to match, and a text condition does not apply to
    // every attribute type (e.g. datetime levels), so the parent filters pass through as is.
    parentFilters: useMemo(
      () =>
        showSearch
          ? [...parentFilters, filterFactory.contains(attribute, searchValue)]
          : parentFilters,
      [attribute, searchValue, parentFilters, showSearch],
    ),
    filter: useMemo(
      () => filterFactory.members(sort === undefined ? attribute : attribute.sort(sort), []),
      [attribute, sort],
    ),
    count: QUERY_MEMBERS_COUNT,
    ...(defaultDataSource && { defaultDataSource }),
  });

  const selectItems = useMemo(() => {
    const allMembers =
      membersData?.allMembers.map((member) => ({
        value: member.key,
        displayValue: member.title,
      })) || [];
    const items = [
      ...initialSelectedMembers
        .filter((member) => member.toLowerCase().includes(searchValue.toLowerCase()))
        .map((member) => ({ value: member, displayValue: formatMember(member) })),
      ...allMembers.filter((member) => !initialSelectedMembers.includes(member.value)),
    ];
    // Only a selected member can be inactive (checked but turned off); a single select shows
    // just the first selected member, so the rest stay ordinary.
    const effectiveSelectedMembers = multiSelect ? selectedMembers : selectedMembers.slice(0, 1);
    const selectedInactiveMembers =
      inactiveMembers?.filter((member) => effectiveSelectedMembers.includes(member)) ?? [];
    return selectedInactiveMembers.length
      ? withInactiveItems(items, selectedInactiveMembers)
      : items;
  }, [
    initialSelectedMembers,
    membersData,
    searchValue,
    formatMember,
    inactiveMembers,
    selectedMembers,
    multiSelect,
  ]);

  const handleMembersListScroll = useCallback(
    ({ top, direction }: ScrollWrapperOnScrollEvent) => {
      if (!membersLoading && top > LIST_SCROLL_LOAD_MORE_THRESHOLD && direction === 'down') {
        loadMoreMembers(QUERY_MEMBERS_COUNT);
      }
    },
    [loadMoreMembers, membersLoading],
  );

  const prevAttributeRef = useRef(attribute);
  useEffect(() => {
    if (prevAttributeRef.current !== attribute) {
      prevAttributeRef.current = attribute;
      setInitialSelectedMembers(selectedMembers);
    }
  }, [attribute, selectedMembers]);

  return multiSelect ? (
    <SearchableMultiSelect<string>
      width={width}
      values={selectedMembers}
      placeholder={t('filterEditor.placeholders.selectFromList')}
      items={selectItems}
      onChange={onChange}
      onListScroll={handleMembersListScroll}
      showListLoader={membersLoading}
      showSearch={showSearch}
      onSearchUpdate={debouncedSetSearchValue}
      allItemsLoaded={allMembersLoaded}
    />
  ) : (
    <SearchableSingleSelect<string>
      width={width}
      value={selectedMembers[0]}
      placeholder={t('filterEditor.placeholders.selectFromList')}
      items={selectItems}
      onChange={(value) => onChange([value])}
      onListScroll={handleMembersListScroll}
      showListLoader={membersLoading}
      showSearch={showSearch}
      onSearchUpdate={debouncedSetSearchValue}
    />
  );
};
