import { useState } from 'react';

import { type Filter, filterFactory } from '@sisense/sdk-data';
import type { Meta, StoryObj } from '@storybook/react-vite';

import * as DM from '@/__test-helpers__/sample-ecommerce';
import { SisenseContextProvider } from '@/infra/contexts/sisense-context/sisense-context-provider';
import type { SisenseContextProviderProps } from '@/props';
import { cloneFilterAndToggleDisabled } from '@/shared/utils/filters';

import { FilterWidget } from '../../filter-widget';

/**
 * The on/off switch at the end of each filter's label line, shown when the host passes
 * `toggleVisible`. The members come from a live Sisense instance (`VITE_APP_SISENSE_URL`,
 * `VITE_APP_SISENSE_TOKEN`), as the dropdown queries them.
 *
 * One filter is on (its switch shows on hover or keyboard focus), one is off (its switch stays
 * shown, the label greys and the control takes the disabled look with its value kept) and one
 * is locked (no switch). The story owns the filters, so the switch can be flipped for real.
 */
const sisenseContextProps: SisenseContextProviderProps = {
  url: import.meta.env.VITE_APP_SISENSE_URL ?? '',
  token: import.meta.env.VITE_APP_SISENSE_TOKEN,
  showRuntimeErrors: true,
};

const meta: Meta<typeof FilterWidget> = {
  title: 'Widgets/FilterWidget/Switch',
  component: FilterWidget,
  parameters: { layout: 'padded' },
  decorators: [
    (Story) => (
      <SisenseContextProvider {...sisenseContextProps}>
        <Story />
      </SisenseContextProvider>
    ),
  ],
};
export default meta;

const INITIAL: Filter[] = [
  filterFactory.members(DM.Country.Country, ['France'], { guid: 'story-switch-on' }),
  filterFactory.members(DM.Commerce.Gender, ['Male'], { guid: 'story-switch-off', disabled: true }),
  filterFactory.members(DM.Category.Category, ['Cell Phones'], {
    guid: 'story-switch-locked',
    locked: true,
  }),
];

/**
 * A row of three dimensions whose filters the story owns: the switch flips a filter's
 * `config.disabled`, keeping its selection.
 *
 * @returns The widget
 */
const SwitchRow = () => {
  const [filters, setFilters] = useState<Filter[]>(INITIAL);
  return (
    <div style={{ width: 720 }}>
      <FilterWidget
        attribute={DM.Country.Country}
        title="On, off and locked"
        toggleVisible
        dimensions={filters.map((filter) => ({ attribute: filter.attribute, filter }))}
        onChange={(event) => {
          if (event.type !== 'filterDisabled/changed') return;
          const { index } = event.payload;
          setFilters((current) =>
            current.map((filter, i) =>
              i === index ? cloneFilterAndToggleDisabled(filter) : filter,
            ),
          );
        }}
      />
    </div>
  );
};

/** On, off and locked side by side. Hover the first filter, or Tab to it, to see its switch. */
export const OnOffAndLocked: StoryObj = {
  name: 'On, off and locked',
  render: () => <SwitchRow />,
};
