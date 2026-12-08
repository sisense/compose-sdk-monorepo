import { type ComponentPropsWithoutRef, forwardRef } from 'react';

import styled from '@emotion/styled';

import type { Themable } from '@/infra/contexts/theme-provider/types';
import { getElementStateColor } from '@/infra/contexts/theme-provider/utils';
import { DEFAULT_TEXT_COLOR } from '@/shared/const';
import { ElementStates } from '@/types';

import { ArrowDownIcon } from '../../../icons/index.js';
import type { Focusable } from './types.js';

const StyledSelectField = styled.div<Focusable & Themable>`
  width: 100%;
  box-sizing: border-box;
  display: inline-flex;
  flex-direction: row;
  align-items: center;
  cursor: pointer;
  background: ${({ theme }) => theme.general.popover.input.backgroundColor};
  color: ${({ theme }) => theme.general.popover.input.textColor};
  height: 28px;
  border-radius: 4px;
  padding-left: 12px;
  border: 1px solid ${({ focus }) => (focus ? DEFAULT_TEXT_COLOR : 'transparent')};
  border-radius: ${({ theme }) => theme.general.popover.input.cornerRadius};
`;

/**
 * Renders the select trigger field used by filter-editor select controls.
 * @param props - Select field props, including focus state and theme settings.
 * @returns Select trigger element with a stable test id.
 */
export const SelectField = forwardRef<
  HTMLDivElement,
  ComponentPropsWithoutRef<typeof StyledSelectField>
>(function SelectField(props, ref) {
  return <StyledSelectField ref={ref} {...props} data-testid="csdk-select-field" />;
});

export const SelectItemContainer = styled.div<Themable>`
  box-sizing: border-box;
  display: flex;
  flex-direction: row;
  align-items: center;
  cursor: pointer;
  height: 28px;
  padding-left: 14px;
  padding-right: 14px;
  color: ${({ theme }) =>
    getElementStateColor(
      theme.general.popover.input.dropdownList.item.textColor,
      ElementStates.DEFAULT,
    )};
  transition: color 0.2s ease;
  background-color: ${({ theme }) =>
    getElementStateColor(
      theme.general.popover.input.dropdownList.item.backgroundColor,
      ElementStates.DEFAULT,
    )};
  &:hover {
    background-color: ${({ theme }) =>
      getElementStateColor(
        theme.general.popover.input.dropdownList.item.backgroundColor,
        ElementStates.HOVER,
      )};
  }
`;

export const SelectLabel = styled.span<Themable>`
  display: inline-block;
  flex-grow: 1;
  font-size: 13px;
  font-family: inherit;
  white-space: nowrap;
  text-overflow: ellipsis;
  overflow: hidden;
  color: ${({ theme }) => theme.general.popover.input.textColor};
`;

/* A label marked `data-inactive` (a selected but deactivated filter member) is dimmed, as the
   member filter tile dims its inactive members. */
export const DropdownSelectLabel = styled(SelectLabel)<Themable>`
  color: ${({ theme }) => theme.general.popover.input.dropdownList.textColor};
  font-family: ${({ theme }) => theme.typography.fontFamily};

  &[data-inactive] {
    opacity: 0.5;
  }
`;

export const SelectIconContainer = styled.span`
  margin-right: 10px;
  margin-left: -4px;
  display: inline-flex;
`;

/**
 * Root box of a select, `width` wide when given.
 * `width` sizes the box rather than reaching the DOM as an attribute.
 */
export const SelectRoot = styled('div', {
  shouldForwardProp: (prop) => prop !== 'width',
})<{ width?: number | string }>(({ width }) => ({ width }));

/** Containing block for the search overlay placed over a select trigger. */
export const SelectAnchor = styled.div`
  position: relative;
`;

/** Trigger label of a select whose placeholder is dimmed while nothing is selected. */
export const SelectValueLabel = styled(SelectLabel, {
  shouldForwardProp: (prop) => prop !== 'isPlaceholder',
})<{ isPlaceholder: boolean }>(({ isPlaceholder }) => (isPlaceholder ? { opacity: '50%' } : {}));

/** Chevron of a select trigger, turned upside down while the select is open. */
export const SelectArrowIcon = styled(ArrowDownIcon, {
  shouldForwardProp: (prop) => prop !== 'open',
})<{ open: boolean }>(({ open }) => ({
  minWidth: '24px',
  transform: `rotate(${open ? 180 : 0}deg)`,
}));

/**
 * Sizes a dropdown list against the width of the trigger it opens from: at least as wide as the
 * trigger, and at most twice as wide.
 *
 * @param anchorWidth - Width of the trigger in px, or `undefined` before the trigger is mounted.
 * @returns The CSS declarations, or an empty string before the trigger is mounted.
 */
export const anchorWidthStyles = (anchorWidth: number | undefined): string =>
  anchorWidth === undefined ? '' : `min-width: ${anchorWidth}px; max-width: ${anchorWidth * 2}px;`;
