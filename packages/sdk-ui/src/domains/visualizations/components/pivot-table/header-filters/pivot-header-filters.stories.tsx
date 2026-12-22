import { useState } from 'react';

import { type Filter, filterFactory, measureFactory } from '@sisense/sdk-data';
import type { Meta, StoryObj } from '@storybook/react-vite';

import * as DM from '@/__test-helpers__/sample-ecommerce';
import { SisenseContextProvider } from '@/infra/contexts/sisense-context/sisense-context-provider';
import type { SisenseContextProviderProps } from '@/props';

import { PivotTable } from '../pivot-table';

/**
 * Filtering a pivot from its Rows and Columns headers. The story renders against a live Sisense
 * instance (`VITE_APP_SISENSE_URL`, `VITE_APP_SISENSE_TOKEN`).
 */
const sisenseContextProps: SisenseContextProviderProps = {
  url: import.meta.env.VITE_APP_SISENSE_URL ?? '',
  token: import.meta.env.VITE_APP_SISENSE_TOKEN,
  showRuntimeErrors: true,
};

const meta: Meta = {
  title: 'Visualizations/PivotTable/Header filters',
  parameters: { layout: 'padded' },
};
export default meta;

const dataOptions = {
  rows: [DM.Category.Category],
  columns: [DM.Commerce.Gender],
  values: [measureFactory.sum(DM.Commerce.Revenue, 'Total Revenue')],
};

const INITIAL_FILTERS: Filter[] = [
  filterFactory.members(DM.Category.Category, ['Cell Phones', 'Cameras'], { guid: 'story-cat' }),
  filterFactory.contains(DM.Commerce.Gender, 'ale', { guid: 'story-gender' }),
];

/**
 * A pivot whose widget filters the story owns: a header filter icon opens the filter editor
 * popover on its field, Apply replaces the field's filter and "Include all" clears it. Category
 * starts with a members filter and Gender with a text condition, which opens in its own tab; the
 * icon of a filtered field is filled. The Rows title (Category) has its icon; each member header of
 * the Columns dimension (Gender) has one, shown on hover of the header row while Gender is not
 * filtered, and each opens Gender's editor.
 *
 * @returns The pivot
 */
const PivotWithHeaderFilters = () => {
  const [filters, setFilters] = useState<Filter[]>(INITIAL_FILTERS);
  return (
    <SisenseContextProvider {...sisenseContextProps}>
      <div style={{ width: 720, height: 420 }}>
        <PivotTable
          dataSet={DM.DataSource}
          dataOptions={dataOptions}
          filters={filters}
          widgetFilters={filters}
          allowHeaderFilters
          onFiltersChange={setFilters}
        />
      </div>
    </SisenseContextProvider>
  );
};

export const WithHeaderFilters: StoryObj = {
  render: () => <PivotWithHeaderFilters />,
};
