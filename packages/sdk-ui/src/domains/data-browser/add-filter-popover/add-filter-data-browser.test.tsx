import { render } from '@testing-library/react';
import type { Mock } from 'vitest';

import { sampleEcommerceFields } from '@/__mocks__/sample-ecommerce-fields';
import { defined } from '@/__test-helpers__/defined';
import * as DM from '@/__test-helpers__/sample-ecommerce';
import { AddFilterDataBrowser } from '@/domains/data-browser/add-filter-popover/add-filter-data-browser';
import { useGetDataSourceFields } from '@/domains/data-browser/data-source-dimensional-model/hooks/use-get-data-source-fields';

// Mock only the useGetDataSourceFields hook.
vi.mock(
  '@/domains/data-browser/data-source-dimensional-model/hooks/use-get-data-source-fields',
  () => {
    return {
      useGetDataSourceFields: vi.fn(),
    };
  },
);

// Resolve data source labels to their titles without fetching display names.
vi.mock('@/shared/hooks/use-data-source-label-resolver', async () => {
  const { getDataSourceLabel } = await import('@/shared/utils/data-sources-utils');
  return { useDataSourceLabelResolver: () => getDataSourceLabel };
});

const mockUseGetDataSourceFields = useGetDataSourceFields as Mock;

const sampleECommerceDataSource = 'Sample ECommerce';
const allDataSources = [sampleECommerceDataSource];

const handleAttributeClick = vi.fn();

describe('AddFilterDataBrowser component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render DataSourceSelector and DimensionsBrowser when fields are returned', () => {
    // simulate the hook has returned fields
    mockUseGetDataSourceFields.mockReturnValue({
      dataSourceFields: sampleEcommerceFields,
      isLoading: false,
      isError: false,
      isSuccess: true,
      error: undefined,
      status: 'success',
    });

    const { container } = render(
      <AddFilterDataBrowser
        dataSources={allDataSources}
        initialDataSource={sampleECommerceDataSource}
        onAttributeClick={handleAttributeClick}
      />,
    );

    expect(container.firstChild).toBeTruthy();
    // [DataSource selector, Search input, dimensions list]
    const dataBrowser = defined(container.firstChild, 'data browser');
    expect(dataBrowser.childNodes.length).toBe(3);
    // find the data source selector
    expect(dataBrowser.childNodes[0].textContent).toBe('Sample ECommerce');
    // find elements with text of the each field in sampleEcommerceFields
    sampleEcommerceFields.forEach((field) => {
      expect(container.firstChild).toHaveTextContent(field.title);
    });
  });

  it('should render DimensionsBrowser with empty dimensions when no fields are returned', () => {
    // simulate the hook is loading (i.e. no fields yet)
    mockUseGetDataSourceFields.mockReturnValue({
      dataSourceFields: undefined,
      isLoading: true,
      isError: false,
      isSuccess: false,
      error: undefined,
      status: 'loading',
    });

    const { container } = render(
      <AddFilterDataBrowser
        dataSources={allDataSources}
        initialDataSource={sampleECommerceDataSource}
        onAttributeClick={handleAttributeClick}
      />,
    );

    const dataBrowser = defined(container.firstChild, 'data browser');
    expect(dataBrowser).toBeTruthy();

    //[DataSource selector, Search input, loading-spinner]
    expect(dataBrowser.childNodes.length).toBe(3);

    // still have the data source selector
    expect(dataBrowser.childNodes[0].textContent).toBe('Sample ECommerce');

    // loading spinner is shown (1 container with 4 children - 3 dots and separate <style> element)
    const loadingSpinner = dataBrowser.childNodes[2];
    expect(loadingSpinner.childNodes.length).toBe(1);
    expect(defined(loadingSpinner.firstChild, 'loading spinner content').childNodes.length).toBe(4);
  });
  it('should render DimensionsBrowser with disabled items for disabled attributes', () => {
    // simulate the hook has returned fields
    mockUseGetDataSourceFields.mockReturnValue({
      dataSourceFields: sampleEcommerceFields,
      isLoading: false,
      isError: false,
      isSuccess: true,
      error: undefined,
      status: 'success',
    });

    const { getByText, queryByText } = render(
      <AddFilterDataBrowser
        dataSources={allDataSources}
        initialDataSource={sampleECommerceDataSource}
        onAttributeClick={handleAttributeClick}
        disabledAttributes={[DM.Commerce.AgeRange, DM.Commerce.Condition]}
      />,
    );
    // other attributes should be shown
    expect(getByText(DM.Commerce.Gender.name)).toBeInTheDocument();
    expect(getByText(DM.Commerce.Quantity.name)).toBeInTheDocument();
    // restricted attributes should be disabled (ListItemButton is 3 levels up from the text span)
    expect(
      queryByText(DM.Commerce.AgeRange.name)?.parentElement?.parentElement?.parentElement,
    ).toHaveAttribute('aria-disabled', 'true');
    expect(
      queryByText(DM.Commerce.Condition.name)?.parentElement?.parentElement?.parentElement,
    ).toHaveAttribute('aria-disabled', 'true');
  });
});
