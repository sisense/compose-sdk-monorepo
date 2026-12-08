import { useTranslation } from 'react-i18next';

import styled from '@emotion/styled';
import type { Filter } from '@sisense/sdk-data';

import type { FilterEditorDescription } from './filter-editor-description.js';
import { formatRangeBound, getFilterEditorDescription } from './filter-editor-description.js';

const DescriptionText = styled.span`
  display: flex;
  align-items: center;
  column-gap: 8px;
  font-size: 13px;
  color: inherit;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const DescriptionLabel = styled.span`
  opacity: 0.7;
`;

type FilterEditorFooterDescriptionProps = {
  /** The filter as currently edited, or `null` while the editor holds no valid filter. */
  filter: Filter | null;
};

/**
 * Footer text of the filter editor that says what the edited filter does, e.g. `4 selected`.
 *
 * @param props - Component props with the filter being edited.
 * @returns The description, or nothing when the filter has none.
 */
export const FilterEditorFooterDescription = (props: FilterEditorFooterDescriptionProps) => {
  const { t, i18n } = useTranslation();
  const description = getFilterEditorDescription(props.filter);

  if (!description) {
    return null;
  }

  const text = formatDescription(description, t, i18n.language);

  return (
    <DescriptionText data-testid="csdk-filter-editor-description">
      {description.kind === 'condition' && description.isDatetime && (
        <DescriptionLabel>{t('filterEditor.description.showing')}</DescriptionLabel>
      )}
      <span title={text}>{text}</span>
    </DescriptionText>
  );
};

function formatDescription(
  description: FilterEditorDescription,
  t: ReturnType<typeof useTranslation>['t'],
  locale: string | undefined,
): string {
  switch (description.kind) {
    case 'selected':
      return t('filterEditor.description.selectedCount', { count: description.count });
    case 'range':
      return t('filterEditor.description.range', {
        from: formatRangeBound(description.from, locale),
        to: formatRangeBound(description.to, locale),
      });
    case 'condition':
      return t('filterEditor.description.accordingToCondition');
  }
}
