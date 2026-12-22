import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import styled from '@emotion/styled';

import { WIDGET_HEADER_MIN_HEIGHT } from '@/domains/widgets/shared/widget-header/constants';
import type { AlignmentTypes } from '@/types';

import { isInteractiveDescendantClick } from './browser-activation';
import { BrowserSelectionControl } from './browser-selection-control';
import { useBrowserTheme } from './hooks/use-browser-theme';
import type { BrowserItemProps } from './types';

const ITEM_DATA_ATTR = 'data-browser-item-id';

// Marks a card's preview, so the grid can give it the shape its layout wants (see `Browser`).
const ITEM_CONTENT_DATA_ATTR = 'data-browser-item-content';

/** State the parent `Browser` hands each of its items; callers do not set it. */
export type BrowserItemStateProps = {
  /** Whether the item is selected. */
  isSelected?: boolean;
  /** Whether the visible checkbox is rendered. Defaults to `true`. */
  isSelectionCheckboxVisible?: boolean;
  /** Called with the item id when the item is clicked or its checkbox is toggled. */
  onToggle?: (id: string) => void;
};

/**
 * Single entry inside a `Browser`. Renders `children` with a selectable chrome.
 *
 * Callers pass {@link BrowserItemProps}; the selection state and the toggle handler are injected
 * by the parent `Browser` based on each child's `id`.
 *
 * @param props - Browser item props, with the state injected by the browser.
 * @returns The browser item card.
 */
export const BrowserItem = (props: BrowserItemProps & BrowserItemStateProps) => {
  const {
    id,
    title,
    isSelected = false,
    isDisabled = false,
    isSelectionCheckboxVisible = true,
    toolbar,
    footer,
    onToggle,
    children,
  } = props;
  const { t } = useTranslation();
  const theme = useBrowserTheme();

  const handleClick = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (isDisabled || isInteractiveDescendantClick(event)) return;
      onToggle?.(id);
    },
    [isDisabled, id, onToggle],
  );

  const handleToggle = useCallback(() => onToggle?.(id), [id, onToggle]);

  const { card } = theme;
  const hasFooter = footer !== undefined && footer !== null;
  const hasToolbar = toolbar !== undefined && toolbar !== null;
  const hasHeader = isSelectionCheckboxVisible || title !== undefined;
  const selectionControl = (
    <BrowserSelectionControl
      label={title?.trim() ? title : t('browser.selectItem')}
      isSelected={isSelected}
      isDisabled={isDisabled}
      isIndicatorVisible={isSelectionCheckboxVisible}
      color={card.checkboxColor}
      hoverColor={theme.hoverSurfaceColor}
      onToggle={handleToggle}
    />
  );

  return (
    <ItemRoot
      isDisabled={isDisabled}
      backgroundColor={card.backgroundColor}
      borderColor={isSelected ? card.selectedBorderColor : card.borderColor}
      cornerRadius={card.cornerRadius}
      shadow={card.shadow}
      // A card without a checkbox lifts under the pointer; a picking card leaves the hover to its
      // checkbox, since a click ticks it.
      hoverShadow={isSelectionCheckboxVisible || isDisabled ? undefined : card.hoverShadow}
      {...{ [ITEM_DATA_ATTR]: id }}
    >
      <SelectableRegion
        isDisabled={isDisabled}
        hasFocusRing={!isSelectionCheckboxVisible}
        focusOutlineColor={theme.itemFocusOutlineColor}
        onClick={handleClick}
      >
        {hasHeader ? (
          <ItemHeader backgroundColor={card.headerBackgroundColor} dividerColor={card.dividerColor}>
            {selectionControl}
            {title !== undefined && (
              <ItemTitle
                title={title}
                titleColor={card.titleColor}
                fontFamily={theme.fontFamily}
                fontSize={card.titleFontSize}
                alignment={card.titleAlignment}
              >
                {title}
              </ItemTitle>
            )}
          </ItemHeader>
        ) : (
          selectionControl
        )}
        <ItemContent {...{ [ITEM_CONTENT_DATA_ATTR]: '' }}>{children}</ItemContent>
        {hasFooter && <ItemFooter dividerColor={card.dividerColor}>{footer}</ItemFooter>}
      </SelectableRegion>
      {hasToolbar && <ItemToolbar dividerColor={card.dividerColor}>{toolbar}</ItemToolbar>}
    </ItemRoot>
  );
};

// The title bar of a real dashboard widget (see `WidgetHeader`): a 32px row, 8px in from each side.
const ITEM_HEADER_HEIGHT = WIDGET_HEADER_MIN_HEIGHT;
const ITEM_HEADER_INSET = 8;

// Inset of the details from the card's sides.
const ITEM_INSET = 12;

/**
 * @param color - The card's divider colour.
 * @returns The 1px line under the title or over the details.
 */
const dividerLine = (color: string): string => `1px solid ${color}`;

// The card frame, as the theme draws a dashboard widget's. The line is always 1px, transparent when
// the theme has no widget border, so a picked card shows its line without moving its content.
const ItemRoot = styled.div<{
  isDisabled: boolean;
  backgroundColor: string;
  borderColor: string;
  cornerRadius: string;
  shadow: string;
  hoverShadow: string | undefined;
}>`
  position: relative;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  border: 1px solid ${({ borderColor }) => borderColor};
  border-radius: ${({ cornerRadius }) => cornerRadius};
  box-shadow: ${({ shadow }) => shadow};
  background-color: ${({ backgroundColor }) => backgroundColor};
  opacity: ${({ isDisabled }) => (isDisabled ? 0.5 : 1)};
  transition: border-color 150ms ease, box-shadow 200ms ease;
  overflow: hidden;

  ${({ hoverShadow }) => (hoverShadow ? `&:hover { box-shadow: ${hoverShadow}; }` : '')}
`;

const SelectableRegion = styled.div<{
  isDisabled: boolean;
  hasFocusRing: boolean;
  focusOutlineColor: string;
}>`
  position: relative;
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  cursor: ${({ isDisabled }) => (isDisabled ? 'not-allowed' : 'pointer')};

  /* The ring shows where the card's own checkbox, which rings itself, is hidden; a click on a
     visible checkbox leaves no ring round the card. */
  ${({ hasFocusRing, focusOutlineColor }) =>
    hasFocusRing
      ? `&:focus-within {
    outline: 2px solid ${focusOutlineColor};
    /* Inset so ItemRoot's overflow clipping does not hide the ring. */
    outline-offset: -2px;
  }`
      : ''}
`;

const ItemHeader = styled.div<{ backgroundColor: string; dividerColor: string }>`
  /* 32px under the divider, as the design's card head. */
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 4px;
  min-height: ${ITEM_HEADER_HEIGHT}px;
  padding: 0 ${ITEM_HEADER_INSET}px;
  background-color: ${({ backgroundColor }) => backgroundColor};
  border-bottom: ${({ dividerColor }) => dividerLine(dividerColor)};
`;

const TITLE_TEXT_ALIGN: Record<AlignmentTypes, 'left' | 'center' | 'right'> = {
  Left: 'left',
  Center: 'center',
  Right: 'right',
};

// The widget title as the theme sets it: its colour, size and alignment.
const ItemTitle = styled.div<{
  titleColor: string;
  fontFamily: string;
  fontSize: string;
  alignment: AlignmentTypes;
}>`
  flex: 1;
  min-width: 0;
  font-family: ${({ fontFamily }) => fontFamily};
  font-size: ${({ fontSize }) => fontSize};
  font-weight: 400;
  line-height: 1.3;
  text-align: ${({ alignment }) => TITLE_TEXT_ALIGN[alignment] ?? 'left'};
  color: ${({ titleColor }) => titleColor};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

// The preview, edge to edge: the widget draws its own body, as on a dashboard.
const ItemContent = styled.div`
  flex: 1;
  min-height: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
`;

// Details under the preview, set off by the widget divider. Collapses when its content renders nothing.
const ItemFooter = styled.div<{ dividerColor: string }>`
  flex: 0 0 auto;
  /* 12 above and at the sides; 8 below, since the last 24px line already leaves 4 under its text. */
  padding: ${ITEM_INSET}px ${ITEM_INSET}px 8px;
  border-top: ${({ dividerColor }) => dividerLine(dividerColor)};

  &:empty {
    display: none;
  }
`;

const ItemToolbar = styled.div<{ dividerColor: string }>`
  flex-shrink: 0;
  border-top: ${({ dividerColor }) => dividerLine(dividerColor)};
  padding: 4px 8px;
`;

export { ITEM_CONTENT_DATA_ATTR, ITEM_DATA_ATTR };
