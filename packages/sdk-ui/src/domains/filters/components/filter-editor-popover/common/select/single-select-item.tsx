import styled from '@emotion/styled';

import { CheckIcon } from '@/domains/filters/components/icons';
import { useThemeContext } from '@/infra/contexts/theme-provider';
import { DEFAULT_TEXT_COLOR } from '@/shared/const';

import { DropdownSelectLabel, SelectIconContainer, SelectItemContainer } from './base';
import type { SelectItem } from './types';

const SingleSelectItemContainer = styled(SelectItemContainer)`
  padding-right: 6px;
`;

const SingleSelectItemLabel = styled(DropdownSelectLabel, {
  shouldForwardProp: (prop) => prop !== 'selected',
})<{ selected: boolean }>`
  /* Keeps the room the check icon takes on the selected row. */
  padding-right: ${({ selected }) => (selected ? '0' : '24px')};
`;

type SingleSelectItemProps<Value> = SelectItem<Value> & {
  selected: boolean;
  onSelect?: (value: Value) => void;
  /** Color of the check icon on the selected row. */
  checkColor?: string;
};

/**
 * Row of a single-select dropdown: optional icon, label, and a check icon when selected.
 *
 * @param props - The item (value, display value, icon, inactive flag), whether it is selected,
 *   `onSelect`, called with its value on click, and the check icon color.
 * @returns The item row.
 */
export function SingleSelectItem<Value = unknown>(props: SingleSelectItemProps<Value>) {
  const { value, displayValue, icon, selected, inactive, onSelect, checkColor } = props;
  const { themeSettings } = useThemeContext();
  return (
    <SingleSelectItemContainer theme={themeSettings} onClick={() => onSelect?.(value)}>
      {icon && <SelectIconContainer>{icon}</SelectIconContainer>}
      <SingleSelectItemLabel
        theme={themeSettings}
        selected={selected}
        data-inactive={inactive || undefined}
      >
        {displayValue ?? `${value}`}
      </SingleSelectItemLabel>
      {selected && <CheckIcon aria-label="check-icon" color={checkColor || DEFAULT_TEXT_COLOR} />}
    </SingleSelectItemContainer>
  );
}
