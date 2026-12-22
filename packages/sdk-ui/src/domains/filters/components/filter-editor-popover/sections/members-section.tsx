import { useCallback, useEffect, useMemo, useState } from 'react';

import type { Filter } from '@sisense/sdk-data';

import { MembersListSelect } from '@/domains/filters/components/filter-editor-popover/common/select/members-list-select';
import { usePrevious } from '@/shared/hooks/use-previous';

import { SelectableSection } from '../common/selectable-section';
import { useFilterEditorContext } from '../filter-editor-context';
import { isIncludeMembersFilter } from '../utils';
import {
  createIncludeMembersFilter,
  getConfigWithUpdatedDeactivated,
  getDeactivatedMembers,
  getMembersWithDeactivated,
  getMembersWithoutDeactivated,
  withMembersLimitedToSelectionMode,
} from './utils';

type MembersFilterData = {
  selectedMembers: string[];
  multiSelectEnabled: boolean;
};

type MembersSectionProps = {
  filter: Filter;
  selected: boolean;
  multiSelectEnabled: boolean;
  onChange: (filter: Filter | null) => void;
};

/**
 * Filter editor section for selecting attribute members.
 *
 * @param props - The edited `filter`, whether the section is `selected`, whether
 *   multi-selection is enabled, and `onChange`, called with the new members filter. With no
 *   member, active or deactivated, selected, it gets `null`, or an "Include all" filter when the
 *   editor context sets `emptyMembersIncludeAll`.
 * @returns The selectable section with the members select.
 */
export const MembersSection = (props: MembersSectionProps) => {
  const { filter, selected, multiSelectEnabled, onChange } = props;
  const { emptyMembersIncludeAll } = useFilterEditorContext();
  const [selectedMembers, setSelectedMembers] = useState(
    isIncludeMembersFilter(filter) ? getMembersWithDeactivated(filter) : [],
  );

  const inactiveMembers = useMemo(() => getDeactivatedMembers(filter), [filter]);

  const prevMultiSelectEnabled = usePrevious(multiSelectEnabled);
  const isMultiSelectChanged =
    typeof prevMultiSelectEnabled !== 'undefined' && prevMultiSelectEnabled !== multiSelectEnabled;

  const prepareAndChangeFilter = useCallback(
    ({ selectedMembers, multiSelectEnabled }: MembersFilterData) => {
      const config = getConfigWithUpdatedDeactivated(filter, selectedMembers);
      const members = getMembersWithoutDeactivated(filter, selectedMembers);
      const newFilter = createIncludeMembersFilter(
        filter.attribute,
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
      prepareAndChangeFilter({ selectedMembers, multiSelectEnabled });
    }
  }, [isMultiSelectChanged, multiSelectEnabled, selectedMembers, selected, prepareAndChangeFilter]);

  const handleSectionSelect = useCallback(() => {
    prepareAndChangeFilter({ selectedMembers, multiSelectEnabled });
  }, [selectedMembers, multiSelectEnabled, prepareAndChangeFilter]);

  const handleMembersChange = useCallback(
    (members: string[] | string) => {
      const newMembers = Array.isArray(members) ? members : [members];
      setSelectedMembers(newMembers);
      prepareAndChangeFilter({ selectedMembers: newMembers, multiSelectEnabled });
    },
    [multiSelectEnabled, prepareAndChangeFilter],
  );

  return (
    <SelectableSection
      selected={selected}
      onSelect={handleSectionSelect}
      aria-label="Members section"
    >
      {() => (
        <MembersListSelect
          width={320}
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
