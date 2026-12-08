import { useCallback, useRef, useState } from 'react';

import styled from '@emotion/styled';
import ClickAwayListener from '@mui/material/ClickAwayListener';

import { useThemeContext } from '@/infra/contexts/theme-provider';
import type { Themable } from '@/infra/contexts/theme-provider/types';
import { Popper } from '@/shared/components/popper';
import { DEFAULT_TEXT_COLOR } from '@/shared/const';

import type { Styleable } from '../types.js';
import {
  anchorWidthStyles,
  SelectArrowIcon,
  SelectField,
  SelectIconContainer,
  SelectLabel,
} from './base.js';
import { SingleSelectItem } from './single-select-item.js';
import type { SelectItem } from './types.js';

const SelectContainer = styled.div`
  box-sizing: border-box;
  display: inline-flex;
`;
const Content = styled('div', {
  shouldForwardProp: (prop) => prop !== 'anchorWidth',
})<Themable & { anchorWidth?: number }>`
  background: ${({ theme }) => theme.general.popover.input.dropdownList.backgroundColor};
  ${({ anchorWidth }) => anchorWidthStyles(anchorWidth)}
`;

const SingleSelectLabel = styled(SelectLabel)<Themable>`
  color: ${({ theme }) => theme.general.popover.input.textColor || DEFAULT_TEXT_COLOR};
`;

type SingleSelectProps<Value> = Styleable & {
  value?: Value;
  multiple?: boolean;
  items: SelectItem<Value>[];
  onChange?: (value: Value) => void;
  /** Color of the check icon on the selected item. */
  primaryColor?: string;
};

/**
 * Renders a compact single-value dropdown used by the filter editor.
 *
 * @param props - Single-select properties, including items, value, and the check icon color.
 * @returns Single-select dropdown element.
 */
export function SingleSelect<Value = unknown>(props: SingleSelectProps<Value>) {
  const { value, items, className, onChange, primaryColor, ...rest } = props;

  const { themeSettings } = useThemeContext();
  const [open, setOpen] = useState(false);
  const selectElementRef = useRef<HTMLDivElement | null>(null);
  const selectedItem = items.find((item) => item.value === value);
  const textColor = themeSettings.general.popover.input.textColor || DEFAULT_TEXT_COLOR;

  const handleItemSelect = useCallback(
    (newValue: Value) => {
      if (newValue !== value) {
        onChange?.(newValue);
      }
      setOpen(false);
    },
    [value, onChange],
  );

  return (
    <ClickAwayListener onClickAway={() => setOpen(false)}>
      <SelectContainer className={className}>
        <SelectField
          theme={themeSettings}
          ref={selectElementRef}
          focus={open}
          onClick={() => setOpen((isOpen) => !isOpen)}
          {...rest}
        >
          {selectedItem?.icon && <SelectIconContainer>{selectedItem?.icon}</SelectIconContainer>}
          <SingleSelectLabel theme={themeSettings} aria-label="Value">
            <>{selectedItem?.displayValue ?? selectedItem?.value}</>
          </SingleSelectLabel>
          <SelectArrowIcon aria-label="Select icon" fill={textColor} open={open} />
        </SelectField>
        <Popper
          open={open}
          anchorEl={selectElementRef.current}
          onClose={() => setOpen(false)}
          preventClickPropagation={true}
        >
          <Content
            theme={themeSettings}
            anchorWidth={selectElementRef.current?.clientWidth}
            aria-label="Single-select content"
            data-testid="filter-widget-date-level-select-content"
          >
            {items.map((item, index) => (
              <SingleSelectItem
                key={index}
                {...item}
                selected={item.value === value}
                onSelect={handleItemSelect}
                checkColor={primaryColor}
              />
            ))}
          </Content>
        </Popper>
      </SelectContainer>
    </ClickAwayListener>
  );
}
