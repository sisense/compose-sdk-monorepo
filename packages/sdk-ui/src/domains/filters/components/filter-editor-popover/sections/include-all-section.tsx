import React, { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import styled from '@emotion/styled';
import type { Filter } from '@sisense/sdk-data';
import { filterFactory } from '@sisense/sdk-data';

import { SelectableSection } from '../common/selectable-section.js';

const IncludeAllLabel = styled.span`
  cursor: pointer;
`;

type IncludeAllSectionProps = {
  filter: Filter;
  selected: boolean;
  onChange: (newFilter: Filter) => void;
};

/**
 * Filter editor section for including all values.
 *
 * @param props - The edited `filter`, whether the section is `selected`, and `onChange`, called
 *   on select with a members filter that has no members and keeps the filter's config.
 * @returns The selectable section with the "Include all" label.
 */
export const IncludeAllSection = (props: IncludeAllSectionProps) => {
  const { filter, selected, onChange } = props;
  const { t } = useTranslation();
  const handleSelect = useCallback(() => {
    const includeAllFilter = filterFactory.members(filter.attribute, [], filter?.config);
    onChange(includeAllFilter);
  }, [onChange, filter]);

  return (
    <SelectableSection selected={selected} onSelect={handleSelect} aria-label="Include all section">
      {(select) => (
        <IncludeAllLabel onClick={select}>{t('filterEditor.labels.includeAll')}</IncludeAllLabel>
      )}
    </SelectableSection>
  );
};
