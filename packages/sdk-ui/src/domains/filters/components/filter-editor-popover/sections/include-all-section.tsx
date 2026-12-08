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

/** Filter editor section for including all values. */
export const IncludeAllSection = ({ filter, selected, onChange }: IncludeAllSectionProps) => {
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
