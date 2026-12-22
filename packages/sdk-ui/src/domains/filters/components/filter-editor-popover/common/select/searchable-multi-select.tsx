import React, { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import styled from '@emotion/styled';
import ClickAwayListener from '@mui/material/ClickAwayListener';

import type { ScrollWrapperOnScrollEvent } from '@/domains/filters/components/filter-editor-popover/common/scroll-wrapper';
import { ScrollWrapper } from '@/domains/filters/components/filter-editor-popover/common/scroll-wrapper';
import { StyledSearchInput } from '@/domains/filters/components/filter-editor-popover/common/select/searchable-single-select';
import { SmallLoader } from '@/domains/filters/components/filter-editor-popover/common/small-loader';
import { useThemeContext } from '@/infra/contexts/theme-provider';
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
import { MultiSelectItem } from './multi-select-item';
import {
  SearchableSelectContent,
  SearchableSelectContentList,
  SearchableSelectContentToolbar,
  SearchableSelectContentToolbarButton,
  SearchableSelectContentToolbarButtonWithTooltip,
} from './searchable-select-content';
import type { SelectItem } from './types';
import { getSelectedItemsDisplayValue } from './utils';

const AnchoredSearchableSelectContent = styled(SearchableSelectContent, {
  shouldForwardProp: (prop) => prop !== 'anchorWidth',
})<{ anchorWidth?: number }>`
  ${({ anchorWidth }) => anchorWidthStyles(anchorWidth)}
`;

// Forwards every prop: by default `styled` keeps `theme` from a component, and this one needs it.
const SelectAllButton = styled(SearchableSelectContentToolbarButtonWithTooltip, {
  shouldForwardProp: () => true,
})`
  margin-right: 8px;
`;

type SearchableMultiSelectProps<Value> = Styleable & {
  values?: Value[];
  items: SelectItem<Value>[];
  width?: number | string;
  placeholder?: string;
  onChange?: (values: Value[]) => void;
  onListScroll?: (event: ScrollWrapperOnScrollEvent) => void;
  showListLoader?: boolean;
  showSearch?: boolean;
  onSearchUpdate?: (searchValue: string) => void;
  /**
   * Whether every item of the underlying list has been loaded. While `false`, `Select All`
   * is disabled, since it could only reach the items paged in so far. Defaults to `true`.
   */
  allItemsLoaded?: boolean;
};

/**
 * Multi-select dropdown with search.
 *
 * @param props - The items and selected values, `onChange` with the new selection, the
 *   field's width, placeholder and `className`, the search toggle and its `onSearchUpdate`,
 *   and the list's scroll callback, loader and `allItemsLoaded` flag.
 * @returns The select field, with its search input and the dropdown of checkable items.
 */
export function SearchableMultiSelect<Value = unknown>(props: SearchableMultiSelectProps<Value>) {
  const {
    items,
    placeholder,
    onChange,
    onListScroll,
    showListLoader = false,
    showSearch = true,
    onSearchUpdate,
    width,
    className,
    allItemsLoaded = true,
  } = props;
  const { t } = useTranslation();
  const { themeSettings } = useThemeContext();
  const [open, setOpen] = useState(false);
  const [selectElement, setSelectElement] = useState<HTMLDivElement | null>(null);
  const values = useMemo(() => props.values || [], [props.values]);

  const handleItemSelect = useCallback(
    (newValue: Value) => {
      const isAlreadySelected = values.includes(newValue);

      if (isAlreadySelected) {
        onChange?.(values.filter((value) => value !== newValue));
      } else {
        onChange?.([...values, newValue]);
      }
    },
    [values, onChange],
  );

  const handleSelectAll = useCallback(() => {
    onChange?.(items.map(({ value }) => value));
  }, [items, onChange]);

  const handleClearAll = useCallback(() => {
    onChange?.([]);
  }, [onChange]);

  const isSelectAllBlockedByPaging = !allItemsLoaded;
  const isSelectAllDisabled = isSelectAllBlockedByPaging || items.length === values.length;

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

  const triggerTitle = useMemo(
    () =>
      values.length > 0
        ? items
            .filter((item) => values.includes(item.value))
            .map((item) => String(item.displayValue ?? item.value))
            .join(', ')
        : undefined,
    [items, values],
  );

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
            aria-label="Searchable multi-select"
          >
            <SelectValueLabel
              theme={themeSettings}
              isPlaceholder={!values.length}
              aria-label="Value"
            >
              {getSelectedItemsDisplayValue(items, values) ?? placeholder}
            </SelectValueLabel>
            <SelectArrowIcon
              fill={themeSettings.general.popover.input.textColor || DEFAULT_TEXT_COLOR}
              aria-label="Open icon"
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
          style={{ maxHeight: 300 }}
          preventClickPropagation={true}
        >
          <AnchoredSearchableSelectContent
            theme={themeSettings}
            anchorWidth={selectElement?.clientWidth}
            data-testid="csdk-searchable-multi-select-content"
            aria-label="Searchable multi-select content"
          >
            <SearchableSelectContentToolbar>
              <SelectAllButton
                disabled={isSelectAllDisabled}
                onClick={handleSelectAll}
                theme={themeSettings}
                tooltipTitle={t('filterEditor.tooltips.selectAllPartiallyLoaded')}
                disableTooltip={!isSelectAllBlockedByPaging}
              >
                {t('filterEditor.buttons.selectAll')}
              </SelectAllButton>
              <SearchableSelectContentToolbarButton
                disabled={!values.length}
                onClick={handleClearAll}
                theme={themeSettings}
              >
                {t('filterEditor.buttons.clearAll')}
              </SearchableSelectContentToolbarButton>
            </SearchableSelectContentToolbar>
            <ScrollWrapper onScroll={onListScroll}>
              <SearchableSelectContentList aria-label="List" theme={themeSettings}>
                {items.map((item, index) => (
                  <MultiSelectItem
                    key={index}
                    {...item}
                    selected={!!values?.includes(item.value)}
                    onSelect={handleItemSelect}
                  />
                ))}
                {showListLoader && <SmallLoader />}
              </SearchableSelectContentList>
            </ScrollWrapper>
          </AnchoredSearchableSelectContent>
        </Popper>
      </SelectRoot>
    </ClickAwayListener>
  );
}
