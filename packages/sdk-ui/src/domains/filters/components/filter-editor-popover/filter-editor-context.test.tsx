/** @vitest-environment jsdom */
import type { DataSource } from '@sisense/sdk-data';
import { render, screen } from '@testing-library/react';

import { FilterEditorContextProvider, useFilterEditorContext } from './filter-editor-context.js';

function DefaultDataSourceReader() {
  const { defaultDataSource } = useFilterEditorContext();
  const title =
    typeof defaultDataSource === 'string' ? defaultDataSource : defaultDataSource?.title;
  return <output aria-label="Default data source">{title ?? 'none'}</output>;
}

const providerTree = (defaultDataSource: DataSource | null) => (
  <FilterEditorContextProvider
    value={{
      defaultDataSource,
      dataSources: [],
      parentFilters: [],
      membersOnlyMode: false,
      rankingVisible: true,
    }}
  >
    <DefaultDataSourceReader />
  </FilterEditorContextProvider>
);

const readDefaultDataSource = () => screen.getByLabelText('Default data source').textContent;

describe('FilterEditorContextProvider', () => {
  it('should provide the default data source it is given', () => {
    render(providerTree('Sample ECommerce'));

    expect(readDefaultDataSource()).toBe('Sample ECommerce');
  });

  it('should provide the new default data source when the value changes', () => {
    const { rerender } = render(providerTree('Sample ECommerce'));

    rerender(providerTree({ title: 'Sample Healthcare', type: 'elasticube' }));
    expect(readDefaultDataSource()).toBe('Sample Healthcare');

    rerender(providerTree(null));
    expect(readDefaultDataSource()).toBe('none');
  });
});
