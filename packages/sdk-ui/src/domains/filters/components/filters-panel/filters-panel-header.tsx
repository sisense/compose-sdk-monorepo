import { useTranslation } from 'react-i18next';

import styled from '@emotion/styled';
import Button from '@mui/material/Button';

import { useThemeContext } from '@/infra/contexts/theme-provider';
import type { Themable } from '@/infra/contexts/theme-provider/types';
import { PlusIcon } from '@/shared/icons/plus-icon';

const PanelHeader = styled.div<Themable>`
  background-color: transparent;
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: ${({ theme }) => theme.filter.panel.titleColor};
  margin: 0 9px;
  height: 48px;
  border-bottom: 1px solid #dadada;
  box-sizing: border-box;
`;
const PanelTitle = styled.div`
  font-size: 13px;
  font-weight: bold;
  display: flex;
  align-items: center;
  height: 100%;
  margin-left: 8px;
`;

const RoundButton = styled(Button)<Themable>`
  border-radius: 50%;
  min-width: 0;
  padding: 0;
  width: 28px;
  height: 28px;
  color: ${({ theme }) => theme.filter.panel.titleColor};

  svg path {
    fill: ${({ theme }) => theme.filter.panel.titleColor};
  }
`;

type FiltersPanelHeaderProps = {
  /** Called when the "add filter" button is clicked. */
  onAddFilterButtonClick: () => void;
  /** Whether to show the "add filter" button. */
  shouldShowAddFilterButton?: boolean;
};

/**
 * Header of the filters panel: the "Filters" title and, optionally, the "add filter" button.
 *
 * @param props - {@link FiltersPanelHeaderProps}.
 * @returns The panel header.
 */
export const FiltersPanelHeader = (props: FiltersPanelHeaderProps) => {
  const { onAddFilterButtonClick, shouldShowAddFilterButton } = props;
  const { t } = useTranslation();
  const { themeSettings } = useThemeContext();

  return (
    <PanelHeader theme={themeSettings} data-testid="filters-panel-header">
      <PanelTitle>{t('filters')}</PanelTitle>
      {shouldShowAddFilterButton && <AddFilterButton onClick={onAddFilterButtonClick} />}
    </PanelHeader>
  );
};

const AddFilterButton = ({ onClick }: { onClick: () => void }) => {
  const { themeSettings } = useThemeContext();
  return (
    <RoundButton onClick={onClick} data-testid="add-filter-button" theme={themeSettings}>
      <PlusIcon />
    </RoundButton>
  );
};
