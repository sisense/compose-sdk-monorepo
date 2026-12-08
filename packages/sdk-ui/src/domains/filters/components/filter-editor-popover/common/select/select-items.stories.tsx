import type { Meta, StoryObj } from '@storybook/react-vite';

import { useThemeContext } from '@/infra/contexts/theme-provider';

import { MultiSelectItem } from './multi-select-item';
import { SearchableSelectContent } from './searchable-select-content';
import { SingleSelectItem } from './single-select-item';
import type { SelectItem } from './types';

/**
 * Rows of the filter editor's member dropdowns, rendered open so every item state is
 * reviewable side by side: unselected, selected, and selected but inactive (a deactivated
 * filter member, which keeps its check and dims its label).
 */
const meta: Meta<typeof MultiSelectItem> = {
  title: 'filters/FilterEditor/SelectItems',
  component: MultiSelectItem,
  parameters: { layout: 'padded' },
};
export default meta;

const ITEMS: (SelectItem<string> & { selected: boolean })[] = [
  { value: '2013', selected: true, inactive: true },
  { value: '2012', selected: true },
  { value: '2011', selected: false },
  { value: '2010', selected: false },
];

/**
 * Wraps rows in the dropdown's own content box, so they render as they do in the editor.
 * @param props - The rows to frame
 * @returns The framed rows
 */
const DropdownFrame = ({ children }: { children: React.ReactNode }) => {
  const { themeSettings } = useThemeContext();
  return (
    <SearchableSelectContent theme={themeSettings} style={{ width: 240 }}>
      {children}
    </SearchableSelectContent>
  );
};

/** Multi-select rows: `2013` is selected but inactive, `2012` is selected and active. */
export const MultiSelect: StoryObj = {
  render: () => (
    <DropdownFrame>
      {ITEMS.map((item) => (
        <MultiSelectItem<string> key={item.value} {...item} />
      ))}
    </DropdownFrame>
  ),
};

/** Single-select rows: the selected member is inactive. */
export const SingleSelect: StoryObj = {
  render: () => (
    <DropdownFrame>
      {ITEMS.map((item, index) => (
        <SingleSelectItem<string> key={item.value} {...item} selected={index === 0} />
      ))}
    </DropdownFrame>
  ),
};
