import { AggregationTypes, measureFactory } from '@sisense/sdk-data';
import { fireEvent, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Mock } from 'vitest';

import { sampleEcommerceFields } from '@/__mocks__/sample-ecommerce-fields';
import * as DM from '@/__test-helpers__/sample-ecommerce';
import { AddMeasureDataBrowser } from '@/domains/data-browser/add-measure-popover/add-measure-data-browser';
import { useGetDataSourceFields } from '@/domains/data-browser/data-source-dimensional-model/hooks/use-get-data-source-fields';
import { useMenu } from '@/infra/contexts/menu-provider/hooks/use-menu';
import type { MenuItemSection } from '@/types';

vi.mock(
  '@/domains/data-browser/data-source-dimensional-model/hooks/use-get-data-source-fields',
  () => ({
    useGetDataSourceFields: vi.fn(),
  }),
);

vi.mock('@/infra/contexts/menu-provider/hooks/use-menu', () => ({
  useMenu: vi.fn(),
}));

// Resolve data source labels to their titles without fetching display names.
vi.mock('@/shared/hooks/use-data-source-label-resolver', async () => {
  const { getDataSourceLabel } = await import('@/shared/utils/data-sources-utils');
  return { useDataSourceLabelResolver: () => getDataSourceLabel };
});

const mockUseGetDataSourceFields = useGetDataSourceFields as Mock;
const mockUseMenu = useMenu as Mock;

const sampleECommerceDataSource = 'Sample ECommerce';
const allDataSources = [sampleECommerceDataSource];

const handleMeasureCreated = vi.fn();

describe('AddMeasureDataBrowser component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseMenu.mockReturnValue({ openMenu: vi.fn() });
  });

  it('should render DataSourceSelector and DimensionsBrowser when fields are returned', () => {
    mockUseGetDataSourceFields.mockReturnValue({
      dataSourceFields: sampleEcommerceFields,
      isLoading: false,
      isError: false,
      isSuccess: true,
      error: undefined,
      status: 'success',
    });

    const { container } = render(
      <AddMeasureDataBrowser
        dataSources={allDataSources}
        initialDataSource={sampleECommerceDataSource}
        onMeasureCreated={handleMeasureCreated}
      />,
    );

    expect(container.firstChild).toBeTruthy();
    expect(container.firstChild?.childNodes.length).toBe(3);
    expect(container.firstChild?.childNodes[0].textContent).toBe('Sample ECommerce');
    sampleEcommerceFields.forEach((field) => {
      expect(container.firstChild).toHaveTextContent(field.title);
    });
  });

  it('should render DimensionsBrowser with loading spinner when no fields are returned', () => {
    mockUseGetDataSourceFields.mockReturnValue({
      dataSourceFields: undefined,
      isLoading: true,
      isError: false,
      isSuccess: false,
      error: undefined,
      status: 'loading',
    });

    const { container } = render(
      <AddMeasureDataBrowser
        dataSources={allDataSources}
        initialDataSource={sampleECommerceDataSource}
        onMeasureCreated={handleMeasureCreated}
      />,
    );

    const dataBrowser = container.firstChild;
    expect(dataBrowser).toBeTruthy();
    expect(dataBrowser?.childNodes.length).toBe(3);
    expect(dataBrowser?.childNodes[0].textContent).toBe('Sample ECommerce');
    const loadingSpinner = dataBrowser?.childNodes[2];
    expect(loadingSpinner?.childNodes.length).toBe(1);
    expect(loadingSpinner?.firstChild?.childNodes.length).toBe(4);
  });

  it('should call onMeasureCreated when attribute is clicked', () => {
    mockUseGetDataSourceFields.mockReturnValue({
      dataSourceFields: sampleEcommerceFields,
      isLoading: false,
      isError: false,
      isSuccess: true,
      error: undefined,
      status: 'success',
    });

    const { getByText } = render(
      <AddMeasureDataBrowser
        dataSources={allDataSources}
        initialDataSource={sampleECommerceDataSource}
        onMeasureCreated={handleMeasureCreated}
      />,
    );

    fireEvent.click(getByText(DM.Commerce.Quantity.name));

    expect(handleMeasureCreated).toHaveBeenCalledTimes(1);
    const createdMeasure = handleMeasureCreated.mock.calls[0][0];
    expect(createdMeasure).toBeDefined();
    expect(createdMeasure).toHaveProperty('aggregation');
  });

  it('should call openMenu when secondary action (more) is clicked', () => {
    mockUseGetDataSourceFields.mockReturnValue({
      dataSourceFields: sampleEcommerceFields,
      isLoading: false,
      isError: false,
      isSuccess: true,
      error: undefined,
      status: 'success',
    });

    const mockOpenMenu = vi.fn();
    mockUseMenu.mockReturnValue({ openMenu: mockOpenMenu });

    const { getByText } = render(
      <AddMeasureDataBrowser
        dataSources={allDataSources}
        initialDataSource={sampleECommerceDataSource}
        onMeasureCreated={handleMeasureCreated}
      />,
    );

    const quantityRow = getByText(DM.Commerce.Quantity.name);
    fireEvent.mouseEnter(quantityRow);
    const moreLink = getByText('dataBrowser.more');
    fireEvent.click(moreLink);

    expect(mockOpenMenu).toHaveBeenCalledTimes(1);
    expect(mockOpenMenu).toHaveBeenCalledWith(
      expect.objectContaining({
        position: expect.objectContaining({ left: expect.any(Number), top: expect.any(Number) }),
        alignment: { horizontal: 'left', vertical: 'top' },
        itemSections: expect.any(Array),
        onClose: expect.any(Function),
      }),
    );
  });

  it('names the aggregation of each item in More…, for a host that draws the menu itself', () => {
    mockUseGetDataSourceFields.mockReturnValue({
      dataSourceFields: sampleEcommerceFields,
      isLoading: false,
      isError: false,
      isSuccess: true,
      error: undefined,
      status: 'success',
    });
    const mockOpenMenu = vi.fn();
    mockUseMenu.mockReturnValue({ openMenu: mockOpenMenu });
    const { getByText } = render(
      <AddMeasureDataBrowser
        dataSources={allDataSources}
        initialDataSource={sampleECommerceDataSource}
        onMeasureCreated={handleMeasureCreated}
      />,
    );

    fireEvent.mouseEnter(getByText(DM.Commerce.Quantity.name));
    fireEvent.click(getByText('dataBrowser.more'));

    const [[{ itemSections }]] = mockOpenMenu.mock.calls as [[{ itemSections: MenuItemSection[] }]];
    expect(itemSections.flatMap(({ items = [] }) => items.map((item) => item.key))).toEqual([
      AggregationTypes.Sum,
      AggregationTypes.CountDistinct,
      AggregationTypes.Count,
      AggregationTypes.Min,
      AggregationTypes.Max,
      AggregationTypes.Average,
      AggregationTypes.Median,
      AggregationTypes.Variance,
      AggregationTypes.StandardDeviation,
    ]);
  });

  describe('for a formula editor', () => {
    beforeEach(() => {
      mockUseGetDataSourceFields.mockReturnValue({
        dataSourceFields: sampleEcommerceFields,
        isLoading: false,
        isError: false,
        isSuccess: true,
        error: undefined,
        status: 'success',
      });
    });

    it('offers fx left of the search only with formula editor support', async () => {
      const onCreateFormula = vi.fn();
      const { queryByRole, getByRole, rerender } = render(
        <AddMeasureDataBrowser
          dataSources={allDataSources}
          initialDataSource={sampleECommerceDataSource}
          onMeasureCreated={handleMeasureCreated}
        />,
      );
      expect(queryByRole('button', { name: 'dataBrowser.formula' })).toBeNull();

      rerender(
        <AddMeasureDataBrowser
          dataSources={allDataSources}
          initialDataSource={sampleECommerceDataSource}
          onMeasureCreated={handleMeasureCreated}
          onCreateFormula={onCreateFormula}
        />,
      );
      const fx = getByRole('button', { name: 'dataBrowser.formula' });
      // Before the search, as in Fusion's picker.
      expect(fx.nextElementSibling).toContainElement(getByRole('textbox'));
      // The icon's 24px variant, the size of the search icon beside it.
      expect(fx.querySelector('svg')).toHaveAttribute('viewBox', '0 0 24 24');
      // Lines only: the browser's rule that fills every svg path in it must not fill the open f.
      expect(fx.querySelector('path')).toHaveStyle({ fill: 'none' });
      await userEvent.setup().click(fx);
      expect(onCreateFormula).toHaveBeenCalledTimes(1);
      expect(handleMeasureCreated).not.toHaveBeenCalled();
    });

    it('marks the field picked before, with the aggregation it was picked under', () => {
      const { getByText } = render(
        <AddMeasureDataBrowser
          dataSources={allDataSources}
          initialDataSource={sampleECommerceDataSource}
          onMeasureCreated={handleMeasureCreated}
          selectedMeasure={measureFactory.sum(DM.Commerce.Cost)}
        />,
      );

      const row = getByText(DM.Commerce.Cost.name).closest('[role="button"]');
      expect(row).toHaveAttribute('aria-current', 'true');
      expect(row).toHaveTextContent('measures.sum');
      expect(getByText(DM.Commerce.Quantity.name).closest('[role="button"]')).not.toHaveAttribute(
        'aria-current',
      );
    });
  });
});
