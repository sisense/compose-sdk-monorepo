import React, { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';

import styled from '@emotion/styled';
import ClickAwayListener from '@mui/material/ClickAwayListener';

import { SearchInput } from '@/domains/filters/components/filter-editor-popover/common';
import type { ScrollWrapperOnScrollEvent } from '@/domains/filters/components/filter-editor-popover/common/scroll-wrapper';
import { ScrollWrapper } from '@/domains/filters/components/filter-editor-popover/common/scroll-wrapper';
import { SmallLoader } from '@/domains/filters/components/filter-editor-popover/common/small-loader';
import { useThemeContext } from '@/infra/contexts/theme-provider';
import type { Themable } from '@/infra/contexts/theme-provider/types';
import { Popper } from '@/shared/components/popper';
import { DEFAULT_TEXT_COLOR } from '@/shared/const';

import type { Styleable } from '../types';
import {
  anchorWidthStyles,
  SelectAnchor,
  SelectArrowIcon,
  SelectField,
  SelectRoot,
  SelectValueLabel,
} from './base';
import { SingleSelectItem } from './single-select-item';
import type { SelectItem } from './types';
import { getSelectedItemsDisplayValue } from './utils';

const Content = styled('div', {
  shouldForwardProp: (prop) => prop !== 'anchorWidth',
})<Themable & { anchorWidth?: number }>`
  max-height: 294px;
  color: ${({ theme }) => theme.general.popover.input.dropdownList.textColor};
  background-color: ${({ theme }) => theme.general.popover.input.dropdownList.backgroundColor};
  border-radius: ${({ theme }) => theme.general.popover.input.dropdownList.cornerRadius};
  box-shadow: ${({ theme }) => theme.general.popover.input.dropdownList.shadow};
  ${({ anchorWidth }) => anchorWidthStyles(anchorWidth)}
`;

type SearchableSingleSelectProps<Value> = Styleable & {
  value?: Value;
  items: SelectItem<Value>[];
  width?: number | string;
  placeholder?: string;
  onChange?: (value: Value) => void;
  onListScroll?: (event: ScrollWrapperOnScrollEvent) => void;
  showListLoader?: boolean;
  showSearch?: boolean;
  onSearchUpdate?: (searchValue: string) => void;
};

export const StyledSearchInput = styled(SearchInput)<Themable>`
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  color: ${({ theme }) => theme.general.popover.input.textColor};
  background-color: ${({ theme }) => theme.general.popover.input.backgroundColor};
  border-radius: ${({ theme }) => theme.general.popover.input.cornerRadius};

  svg path {
    fill: ${({ theme }) => theme.general.popover.input.textColor};
  }
`;

/**
 * Single-select dropdown with search.
 *
 * @param props - The items and selected value, `onChange` with the picked value, the field's
 *   width, placeholder and `className`, the search toggle and its `onSearchUpdate`, and the
 *   list's scroll callback and loader.
 * @returns The select field, with its search input and the dropdown of items.
 */
export function SearchableSingleSelect<Value = unknown>(props: SearchableSingleSelectProps<Value>) {
  const {
    value,
    items,
    placeholder,
    onChange,
    onListScroll,
    showListLoader,
    showSearch = true,
    onSearchUpdate,
    width,
    className,
  } = props;
  const { t } = useTranslation();
  const { themeSettings } = useThemeContext();
  const [open, setOpen] = useState(false);
  const [selectElement, setSelectElement] = useState<HTMLDivElement | null>(null);

  const handleItemSelect = useCallback(
    (newValue: Value) => {
      onChange?.(newValue);
    },
    [onChange],
  );

  const onClose = useCallback(() => {
    setOpen(false);
    onSearchUpdate?.('');
  }, [onSearchUpdate]);

  const onContainerClick = useCallback(() => {
    if (open) {
      onClose();
    } else {
      setOpen(true);
    }
  }, [open, onClose]);

  // Reuse the same selected-item lookup as the visible label below, so the tooltip
  // title cannot drift from what is rendered. `|| undefined` keeps the title attribute
  // absent (rather than empty) when there is no selection.
  const triggerTitle =
    getSelectedItemsDisplayValue(items, value !== undefined ? [value] : []) || undefined;

  return (
    <ClickAwayListener onClickAway={onClose}>
      <SelectRoot width={width} className={className}>
        <SelectAnchor>
          <SelectField
            ref={setSelectElement}
            focus={open}
            onClick={onContainerClick}
            theme={themeSettings}
            title={triggerTitle}
            aria-label="Searchable single-select"
          >
            <SelectValueLabel
              theme={themeSettings}
              isPlaceholder={value === undefined}
              aria-label="Value"
            >
              {`${getSelectedItemsDisplayValue(items, [value]) || placeholder}`}
            </SelectValueLabel>
            <SelectArrowIcon
              aria-label="select-icon"
              fill={themeSettings.general.popover.input.textColor || DEFAULT_TEXT_COLOR}
              open={open}
            />
          </SelectField>
          {showSearch && open && (
            <StyledSearchInput
              inputRef={(input) => input?.focus()}
              theme={themeSettings}
              placeholder={t('filterEditor.placeholders.enterValue')}
              onChange={(e) => {
                onSearchUpdate?.(e.target.value);
              }}
              aria-label="Value input"
            />
          )}
        </SelectAnchor>
        <Popper
          open={open}
          anchorEl={selectElement}
          onClose={onClose}
          preventClickPropagation={true}
        >
          <ScrollWrapper onScroll={onListScroll}>
            <Content
              theme={themeSettings}
              anchorWidth={selectElement?.clientWidth}
              aria-label="Searchable single-select content"
            >
              {items.map((item, index) => (
                <SingleSelectItem
                  key={index}
                  {...item}
                  selected={value === item.value}
                  onSelect={handleItemSelect}
                />
              ))}
              {showListLoader && <SmallLoader />}
            </Content>
          </ScrollWrapper>
        </Popper>
      </SelectRoot>
    </ClickAwayListener>
  );
}
