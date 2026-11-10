import React from 'react';
import { useTranslation } from 'react-i18next';

import { SelectableSection } from '../common/selectable-section.js';

type NotSupportedSectionProps = {
  selected: boolean;
};

/** Filter editor section shown when the filter is not supported. */
export const NotSupportedSection = ({ selected }: NotSupportedSectionProps) => {
  const { t } = useTranslation();
  return (
    <SelectableSection
      disabled={true}
      selected={selected}
      onSelect={() => {}}
      aria-label="Not supported section"
    >
      {() => <span>{t('unsupportedFilter', { filter: '' })}</span>}
    </SelectableSection>
  );
};
