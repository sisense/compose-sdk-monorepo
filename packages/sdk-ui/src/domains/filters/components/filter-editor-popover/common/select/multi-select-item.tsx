import styled from '@emotion/styled';

import { useThemeContext } from '@/infra/contexts/theme-provider';

import { Checkbox } from '../../../common/index.js';
import { DropdownSelectLabel, SelectItemContainer } from './base.js';
import type { SelectItem } from './types.js';

const MultiSelectItemContainer = styled(SelectItemContainer)`
  height: 36px;
  padding-left: 8px;
`;

/* `Checkbox` puts the class name on its label, so the box itself is reached as a descendant. */
const MultiSelectItemCheckbox = styled(Checkbox)`
  & input {
    width: 13px;
    height: 13px;
    margin-right: 12px;
  }
`;

type MultiSelectItemProps<Value> = SelectItem<Value> & {
  selected: boolean;
  onSelect?: (value: Value) => void;
};

/**
 * Renders a checkbox row in a multi-select dropdown list.
 *
 * @param props - Row properties, including value and selection state.
 * @returns Multi-select list item element.
 */
export function MultiSelectItem<Value = unknown>(props: MultiSelectItemProps<Value>) {
  const { themeSettings } = useThemeContext();
  const { value, displayValue, selected, inactive, onSelect } = props;

  const handleToggle = () => onSelect?.(value);

  return (
    <MultiSelectItemContainer theme={themeSettings} onClick={handleToggle}>
      <MultiSelectItemCheckbox
        checked={selected}
        onChange={handleToggle}
        labelProps={{ onClick: (e) => e.stopPropagation() }}
      />
      <DropdownSelectLabel theme={themeSettings} data-inactive={inactive || undefined}>
        {displayValue ?? `${value}`}
      </DropdownSelectLabel>
    </MultiSelectItemContainer>
  );
}
