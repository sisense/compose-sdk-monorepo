import type { DataSource, Filter } from '@sisense/sdk-data';
import { filterFactory, measureFactory } from '@sisense/sdk-data';
import { renderHook, waitFor } from '@testing-library/react';

import * as DM from '@/__test-helpers__/sample-ecommerce';
import { cloneFilterAndSetCollapsed } from '@/domains/filters/shared/filter-tile-collapsed';
import { columnChartBuilder } from '@/domains/visualizations/components/chart/restructured-charts/highchart-based-charts/cartesians/stackable/column-chart/column-chart-builder';
import type { ChartBuilder } from '@/domains/visualizations/components/chart/restructured-charts/types';

import type {
  CartesianChartDataOptions,
  ChartDataOptionsInternal,
} from '../../../core/chart-data-options/types';
import { useTranslatedDataOptions } from './translate-data-options';
import { useSyncedData } from './use-synced-data';

vi.mock('@/infra/contexts/sisense-context/sisense-context', async (importOriginal) => {
  const actual = await importOriginal<
    typeof import('@/infra/contexts/sisense-context/sisense-context')
  >();
  // one app for every render, as the real context gives
  const app = { settings: { queryLimit: 100 } };
  return { ...actual, useSisenseContext: () => ({ app }) };
});

type HookProps = {
  filters: Filter[];
  dataSet: DataSource;
  chartDataOptions: ChartDataOptionsInternal;
};

describe('useSyncedData', () => {
  const genderFilter = filterFactory.members(DM.Commerce.Gender, ['Female'], { guid: 'gender' });
  const dataSource = { title: 'Sample ECommerce', type: 'elasticube' } as const;

  it('reloads the data only when the query changes', async () => {
    const loadData = vi.fn().mockResolvedValue({ columns: [], rows: [] });
    const initialProps: HookProps = {
      filters: [genderFilter],
      dataSet: dataSource,
      chartDataOptions: {},
    };
    const { rerender } = renderHook(
      ({ filters, dataSet, chartDataOptions }: HookProps) =>
        useSyncedData({
          dataSet,
          chartDataOptions,
          chartType: 'column',
          attributes: [],
          measures: [],
          dataColumnNamesMapping: {},
          filters,
          loadData,
        }),
      { initialProps },
    );
    await waitFor(() => expect(loadData).toHaveBeenCalledTimes(1));

    // a host that rebuilds its props, the filter tile expand state and the guid don't reach the query
    rerender({
      filters: [cloneFilterAndSetCollapsed(genderFilter, false)],
      dataSet: { ...dataSource },
      chartDataOptions: {} as ChartDataOptionsInternal,
    });
    rerender({
      ...initialProps,
      filters: [filterFactory.members(DM.Commerce.Gender, ['Female'], { guid: 'other' })],
    });
    expect(loadData).toHaveBeenCalledTimes(1);

    rerender({
      ...initialProps,
      filters: [filterFactory.members(DM.Commerce.Gender, ['Male'], { guid: 'gender' })],
    });
    await waitFor(() => expect(loadData).toHaveBeenCalledTimes(2));
    expect(loadData).toHaveBeenLastCalledWith(
      expect.objectContaining({
        queryDescription: expect.objectContaining({
          filters: [expect.objectContaining({ members: ['Male'] })],
        }),
      }),
    );
  });

  describe('with data options', () => {
    const totalRevenue = () =>
      measureFactory.customFormula('Total Revenue', 'SUM([Revenue])', {
        Revenue: DM.Commerce.Revenue,
      });
    const revenueOf = (gender: string) =>
      measureFactory.measuredValue(
        measureFactory.sum(DM.Commerce.Revenue),
        // a new random guid on every call, which doesn't reach the query
        [filterFactory.members(DM.Commerce.Gender, [gender])],
        'Revenue',
      );
    const dataOptions = (): CartesianChartDataOptions => ({
      category: [DM.Commerce.Date.Years],
      value: [totalRevenue(), revenueOf('Female')],
      breakBy: [],
    });

    // as a chart does: each rerender with new options translates them again, with the
    // translation of the column chart's builder, as the chart body hands it on
    const columnBuilder: ChartBuilder = columnChartBuilder;
    const renderSyncedData = () => {
      const loadData = vi.fn().mockResolvedValue({ columns: [], rows: [] });
      const { rerender } = renderHook(
        (options: CartesianChartDataOptions) => {
          const translated = useTranslatedDataOptions(columnBuilder.dataOptions, options, 'column');
          return useSyncedData({
            dataSet: dataSource,
            chartDataOptions: translated.dataOptions,
            chartType: 'column',
            attributes: translated.attributes,
            measures: translated.measures,
            dataColumnNamesMapping: translated.dataColumnNamesMapping,
            loadData,
          });
        },
        { initialProps: dataOptions() },
      );
      return { loadData, rerender };
    };

    it('does not reload the data for rebuilt but equivalent options', async () => {
      const { loadData, rerender } = renderSyncedData();
      await waitFor(() => expect(loadData).toHaveBeenCalledTimes(1));

      rerender(dataOptions());
      expect(loadData).toHaveBeenCalledTimes(1);
    });

    it.each<[string, Partial<CartesianChartDataOptions>, object]>([
      [
        'formula of a measure, with the same title',
        {
          value: [
            measureFactory.customFormula('Total Revenue', 'SUM([Cost])', {
              Cost: DM.Commerce.Cost,
            }),
            revenueOf('Female'),
          ],
        },
        { measures: [expect.objectContaining({ expression: 'SUM([Cost])' }), expect.anything()] },
      ],
      [
        'filter of a measured value, with the same title',
        { value: [totalRevenue(), revenueOf('Male')] },
        {
          measures: [
            expect.anything(),
            expect.objectContaining({ expression: revenueOf('Male').expression }),
          ],
        },
      ],
      [
        'level of a category',
        { category: [DM.Commerce.Date.Months] },
        { dimensions: [DM.Commerce.Date.Months] },
      ],
    ])('reloads the data when the %s changes', async (_, change, query) => {
      const { loadData, rerender } = renderSyncedData();
      await waitFor(() => expect(loadData).toHaveBeenCalledTimes(1));

      rerender({ ...dataOptions(), ...change });
      await waitFor(() => expect(loadData).toHaveBeenCalledTimes(2));
      expect(loadData).toHaveBeenLastCalledWith(
        expect.objectContaining({ queryDescription: expect.objectContaining(query) }),
      );
    });
  });
});
