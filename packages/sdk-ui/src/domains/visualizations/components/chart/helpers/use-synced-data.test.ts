import type { DataSource, Filter } from '@sisense/sdk-data';
import { filterFactory } from '@sisense/sdk-data';
import { renderHook, waitFor } from '@testing-library/react';

import * as DM from '@/__test-helpers__/sample-ecommerce';
import { cloneFilterAndSetCollapsed } from '@/domains/filters/shared/filter-tile-collapsed';

import type { ChartDataOptionsInternal } from '../../../core/chart-data-options/types';
import { useSyncedData } from './use-synced-data';

vi.mock('@/infra/contexts/sisense-context/sisense-context', () => {
  // one app for every render, as the real context gives
  const app = { settings: { queryLimit: 100 } };
  return { useSisenseContext: () => ({ app }) };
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
      chartDataOptions: {} as ChartDataOptionsInternal,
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
});
