import type { ReactElement } from 'react';
import React, { useEffect, useRef } from 'react';

import styled from '@emotion/styled';
import ListItemButton from '@mui/material/ListItemButton';
import Tooltip from '@mui/material/Tooltip';

import { useThemeContext } from '@/infra/contexts/theme-provider';
import type { Themable } from '@/infra/contexts/theme-provider/types';

import type { Item, ItemActionConfig, ItemSecondaryActionConfig } from './types.js';

/**
 * Props for the item row component.
 */
type ItemRowProps = {
  /** The item to display. */
  item: Item;
  /** The action to perform when the item is clicked. */
  itemActionConfig?: ItemActionConfig;
  /** The secondary action of the item. */
  itemSecondaryActionConfig?: ItemSecondaryActionConfig;
};

/** The test id on each row's content, which is also how a host of the browser finds a row on screen. */
export const ITEM_ROW_TEST_ID = 'csdk-databrowser-group-list-item';

const ItemRowContent = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  min-width: 0;
`;

const ItemRowTitle = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-style: normal;
  font-weight: 400;
  line-height: 16px;
  letter-spacing: 0.1px;
  min-width: 0;
`;

const ItemRowTitleText = styled.span`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const ItemRowActionLabel = styled.span<Themable>`
  font-size: 12px;
  color: ${({ theme }) => theme.general.popover.content.clickableList.item.textColor};
  opacity: 0.85;
  flex-shrink: 0;
`;

// What was picked on the selected item, ticked, at the end of its row.
const ItemRowSelectedLabel = styled.span<Themable>`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
  font-size: 12px;
  font-weight: 600;
  line-height: 16px;
  color: ${({ theme }) => theme.general.popover.content.clickableList.item.hover.textColor};
`;

/**
 * Brings a row into view by scrolling its nearest scrolling ancestor alone, not the dialog or the
 * page around it, as `scrollIntoView` would.
 *
 * @param row - The row to show.
 */
export function scrollRowIntoList(row: HTMLElement): void {
  let list = row.parentElement;
  while (list && !/(auto|scroll)/.test(getComputedStyle(list).overflowY)) list = list.parentElement;
  if (!list) return;
  const rowBox = row.getBoundingClientRect();
  const listBox = list.getBoundingClientRect();
  if (rowBox.top < listBox.top) list.scrollTop -= listBox.top - rowBox.top;
  else if (rowBox.bottom > listBox.bottom) list.scrollTop += rowBox.bottom - listBox.bottom;
}

/**
 * A row of the grouped items browser: the item, and the actions it offers.
 *
 * @param props - The item and its actions.
 * @returns The row.
 */
export const ItemRow: React.FC<ItemRowProps> = (props) => {
  const { item, itemActionConfig, itemSecondaryActionConfig } = props;
  const { themeSettings } = useThemeContext();
  const [isHovered, setIsHovered] = React.useState(false);
  const [isFocused, setIsFocused] = React.useState(false);
  const isEffectiveHover = isHovered || isFocused;
  const actionLabel = (itemActionConfig?.getLabel?.(item) ?? '').trim();
  const rowRef = useRef<HTMLDivElement>(null);
  // The pick a list reopens on is in view, without moving anything else.
  useEffect(() => {
    if (item.isSelected && rowRef.current) scrollRowIntoList(rowRef.current);
  }, [item.isSelected]);

  const handleSecondaryClick = (e: React.MouseEvent) => {
    if (!itemSecondaryActionConfig) {
      return;
    }
    e.stopPropagation();
    if (itemSecondaryActionConfig.keepFocusedOnClick) {
      setIsFocused(true);
    }
    itemSecondaryActionConfig.onClick(
      item,
      e,
      () => itemSecondaryActionConfig.keepFocusedOnClick && setIsFocused(false),
    );
  };

  return (
    <ItemRowTooltip isDisabled={item.isDisabled} hoverTooltip={item.hoverTooltip}>
      <ItemRowButton
        ref={rowRef}
        isActivated={isEffectiveHover}
        isSelected={item.isSelected}
        aria-current={item.isSelected || undefined}
        onClick={() => itemActionConfig?.onClick(item)}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        theme={themeSettings}
        disabled={item.isDisabled}
      >
        <ItemRowContent data-testid={ITEM_ROW_TEST_ID}>
          <ItemRowTitle>
            {item.Icon && <item.Icon />}
            <ItemRowTitleText>{item.title}</ItemRowTitleText>
            {isEffectiveHover && actionLabel && (
              <ItemRowActionLabel theme={themeSettings}>{actionLabel}</ItemRowActionLabel>
            )}
          </ItemRowTitle>
          {itemSecondaryActionConfig && isEffectiveHover && (
            <div onClick={handleSecondaryClick}>
              <itemSecondaryActionConfig.SecondaryActionButtonIcon item={item} />
            </div>
          )}
          {item.isSelected && item.selectedLabel && !isEffectiveHover && (
            <ItemRowSelectedLabel theme={themeSettings}>
              <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M8.354 11.646l-.708.708 3.418 3.417 5.343-7.48-.814-.582-4.657 6.52z" />
              </svg>
              {item.selectedLabel}
            </ItemRowSelectedLabel>
          )}
        </ItemRowContent>
      </ItemRowButton>
    </ItemRowTooltip>
  );
};

type Activatable = { isActivated: boolean; isSelected?: boolean };
const ItemRowButton = styled(ListItemButton, {
  // Sisense theme must not be forwarded: MUI ListItemButton uses `theme` for the MUI theme API (e.g. transitions.create).
  shouldForwardProp: (prop) => prop !== 'isActivated' && prop !== 'isSelected' && prop !== 'theme',
})<Themable & Activatable>`
  display: flex;
  padding: 0px 8px 0px 40px;
  justify-content: space-between;
  align-items: center;
  align-self: stretch;
  height: 28px;

  color: ${({ theme }) => theme.general.popover.content.clickableList.item.textColor};
  background: ${({ theme, isActivated, isSelected }) =>
    isActivated || isSelected
      ? theme.general.popover.content.clickableList.item.hover.backgroundColor
      : theme.general.popover.content.clickableList.item.backgroundColor};
  /* The pick a list reopens on carries the brand's bar on its leading edge. */
  box-shadow: ${({ theme, isSelected }) =>
    isSelected ? `inset 2px 0 0 ${theme.general.brandColor}` : 'none'};

  &:hover {
    background: ${({ theme }) =>
      theme.general.popover.content.clickableList.item.hover.backgroundColor};
    color: ${({ theme }) => theme.general.popover.content.clickableList.item.hover.textColor};
  }

  svg path {
    fill: ${({ theme, isActivated }) =>
      isActivated
        ? theme.general.popover.content.clickableList.item.hover.textColor
        : theme.general.popover.content.clickableList.item.textColor};
  }
  &:hover svg path {
    fill: ${({ theme }) => theme.general.popover.content.clickableList.item.hover.textColor};
  }
`;

const ItemRowTooltip = ({
  isDisabled,
  hoverTooltip,
  children,
}: {
  isDisabled?: boolean;
  hoverTooltip?: string;
  children: ReactElement;
}) => {
  if (hoverTooltip) {
    if (isDisabled) {
      return (
        <Tooltip title={hoverTooltip} placement="top" arrow>
          <span>{children}</span>
        </Tooltip>
      );
    }
    return (
      <Tooltip title={hoverTooltip} placement="top" arrow>
        {children}
      </Tooltip>
    );
  }
  return children;
};
