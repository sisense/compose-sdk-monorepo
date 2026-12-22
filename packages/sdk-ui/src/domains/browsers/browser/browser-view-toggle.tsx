import { useTranslation } from 'react-i18next';

import styled from '@emotion/styled';

import { GridViewGlyph, ListViewGlyph } from './browser-icons';
import { useBrowserTheme } from './hooks/use-browser-theme';
import type { BrowserView } from './types';

const VIEWS: readonly BrowserView[] = ['grid', 'list'];

/**
 * Props of the grid/list toggle.
 */
export type BrowserViewToggleProps = {
  /** Currently active view. */
  view: BrowserView;
  /** Called with the picked view. */
  onChange: (view: BrowserView) => void;
};

const ICONS: Record<BrowserView, () => JSX.Element> = { grid: GridViewGlyph, list: ListViewGlyph };

/**
 * Two-button segmented control that switches a `Browser` between its grid and list views.
 *
 * @param props - Toggle props.
 * @returns The toggle group.
 */
export const BrowserViewToggle = (props: BrowserViewToggleProps) => {
  const { view, onChange } = props;
  const { t } = useTranslation();
  const theme = useBrowserTheme();

  return (
    <Group
      role="group"
      aria-label={t('browser.view.label')}
      trackColor={theme.toggleTrackColor}
      lineColor={theme.fieldBorderColor}
    >
      {VIEWS.map((option) => {
        const Icon = ICONS[option];
        const isActive = option === view;
        return (
          <ToggleButton
            key={option}
            type="button"
            aria-pressed={isActive}
            aria-label={t(`browser.view.${option}`)}
            title={t(`browser.view.${option}`)}
            isActive={isActive}
            activeBackgroundColor={theme.backgroundColor}
            hoverBackgroundColor={theme.toggleHoverColor}
            lineColor={theme.fieldBorderColor}
            textColor={theme.primaryTextColor}
            focusColor={theme.brandColor}
            onClick={() => onChange(option)}
          >
            <Icon />
          </ToggleButton>
        );
      })}
    </Group>
  );
};

// The design's segmented toggle: the options edge to edge on a grey track in the field line, the
// picked one in the page colour in a line of its own.
const Group = styled.div<{ trackColor: string; lineColor: string }>`
  position: relative;
  display: inline-flex;
  flex-shrink: 0;
  overflow: hidden;
  border-radius: 4px;
  background: ${({ trackColor }) => trackColor};

  /* The track's line, drawn over the options so an option's hover fill cannot cover it. */
  &::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: inherit;
    box-shadow: inset 0 0 0 1px ${({ lineColor }) => lineColor};
    pointer-events: none;
  }
`;

const ToggleButton = styled.button<{
  isActive: boolean;
  activeBackgroundColor: string;
  hoverBackgroundColor: string;
  lineColor: string;
  textColor: string;
  focusColor: string;
}>`
  position: relative;
  z-index: ${({ isActive }) => (isActive ? 1 : 'auto')};
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  /* A 28px square round its 16px glyph. */
  width: 28px;
  height: 28px;
  padding: 0;
  border: none;
  border-radius: 4px;
  background: ${({ isActive, activeBackgroundColor }) =>
    isActive ? activeBackgroundColor : 'transparent'};
  box-shadow: ${({ isActive, lineColor }) => (isActive ? `inset 0 0 0 1px ${lineColor}` : 'none')};
  color: ${({ textColor }) => textColor};
  cursor: pointer;

  &:hover {
    background: ${({ isActive, activeBackgroundColor, hoverBackgroundColor }) =>
      isActive ? activeBackgroundColor : hoverBackgroundColor};
  }

  &:focus-visible {
    outline: none;
    box-shadow: inset 0 0 0 2px ${({ focusColor }) => focusColor};
  }
`;
