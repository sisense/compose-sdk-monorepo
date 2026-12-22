import React from 'react';
import { useTranslation } from 'react-i18next';

import { SelectableSection } from '../common/selectable-section.js';

type NotSupportedSectionProps = {
  selected: boolean;
};

/**
 * Filter editor section shown when the filter is not supported.
 *
 * @param props - Whether the section is `selected`.
 * @returns A disabled selectable section with the "unsupported filter" message.
 */
export const NotSupportedSection = (props: NotSupportedSectionProps) => {
  const { selected } = props;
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
