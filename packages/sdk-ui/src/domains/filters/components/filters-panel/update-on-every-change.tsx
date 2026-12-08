import { useTranslation } from 'react-i18next';

import styled from '@emotion/styled';

import { useThemeContext } from '@/infra/contexts/theme-provider';
import type { Themable } from '@/infra/contexts/theme-provider/types';

import { SisenseSwitchButton } from '../common/switch';
import { BORDER_COLOR, BORDER_THICKNESS } from './constants';

const Block = styled.div<Themable>`
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 44px;
  margin: 0 9px;
  padding: 6px 8px;
  box-sizing: border-box;
  border-top: ${BORDER_THICKNESS} solid ${BORDER_COLOR};
  color: ${({ theme }) => theme.filter.panel.titleColor};
  font-size: 13px;
`;

/** Props of the {@link UpdateOnEveryChange} component. */
export type UpdateOnEveryChangeProps = {
  /** Whether filter changes are applied as soon as they are made. */
  updateOnEveryChange: boolean;
  /** Called with the new value when the user flips the switch. */
  onUpdateOnEveryChangeChange: (updateOnEveryChange: boolean) => void;
};

/**
 * The "Update on Every Change" control of the filters panel: the switch between applying filter changes
 * as they are made and applying them together.
 *
 * @param props - See {@link UpdateOnEveryChangeProps}.
 * @returns The control.
 */
export const UpdateOnEveryChange = (props: UpdateOnEveryChangeProps) => {
  const { updateOnEveryChange, onUpdateOnEveryChangeChange } = props;
  const { t } = useTranslation();
  const { themeSettings } = useThemeContext();
  const label = t('dashboard.filtersPanel.updateOnEveryChange');

  return (
    <Block theme={themeSettings} data-testid="filters-panel-update-on-every-change">
      <span>{label}</span>
      <SisenseSwitchButton
        theme={themeSettings}
        checked={updateOnEveryChange}
        size="small"
        onChange={(_event, checked) => onUpdateOnEveryChangeChange(checked)}
        slotProps={{ input: { role: 'switch', 'aria-label': label } }}
        data-testid="filters-panel-update-on-every-change-switch"
      />
    </Block>
  );
};
