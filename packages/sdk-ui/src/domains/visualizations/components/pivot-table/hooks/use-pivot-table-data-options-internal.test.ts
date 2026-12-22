import { act, renderHook, waitFor } from '@testing-library/react';

import * as DM from '@/__test-helpers__/sample-ecommerce';
import type { PivotTableDataOptions } from '@/domains/visualizations/core/chart-data-options/types';

import { mockPivotTableProps } from '../__mocks__/mocks';
import type { PivotSortCriteria } from '../sorting-utils';
import { usePivotTableDataOptionsInternal } from './use-pivot-table-data-options-internal';

describe('usePivotTableDataOptionsInternal', () => {
  it('should correctly translate dataOptions into internalDataOptions', async () => {
    const { result } = renderHook(() =>
      usePivotTableDataOptionsInternal({ dataOptions: mockPivotTableProps.dataOptions }),
    );

    await waitFor(() => {
      expect(result.current.dataOptionsInternal).toBeDefined();
    });
    expect(result.current.dataOptionsInternal).toMatchSnapshot();
  });

  it('should udpate row (first) with new sorting', async () => {
    const sortCriteria = {
      rows: [
        {
          rowIndex: 0,
          sort: {
            direction: 'sortAsc',
            by: {
              valuesIndex: 0,
              columnsMembersPath: ['Female'],
            },
          },
        },
      ],
    } as PivotSortCriteria;
    const { result } = renderHook(() =>
      usePivotTableDataOptionsInternal({ dataOptions: mockPivotTableProps.dataOptions }),
    );

    result.current.updateSort(sortCriteria);

    await waitFor(() => {
      expect(result.current.dataOptionsInternal.rows?.[0].sortType).toBe(sortCriteria.rows[0].sort);
    });
  });

  it('should disable existing row (second) sorting', async () => {
    const sortCriteria = {
      rows: [
        {
          rowIndex: 1,
          sort: null,
        },
      ],
    };
    const { result } = renderHook(() =>
      usePivotTableDataOptionsInternal({ dataOptions: mockPivotTableProps.dataOptions }),
    );

    result.current.updateSort(sortCriteria);

    await waitFor(() => {
      const secondRow = result.current.dataOptionsInternal.rows?.[1];
      if (!secondRow) throw new Error('second row is missing');
      expect(secondRow.sortType).toBeUndefined();
    });
  });
});

describe('usePivotTableDataOptionsInternal on a change of the data options', () => {
  const sortFirstRow: PivotSortCriteria = {
    rows: [{ rowIndex: 0, sort: { direction: 'sortDesc' } }],
  };
  const renderWithDataOptions = (dataOptions: PivotTableDataOptions) =>
    renderHook(
      (props: { dataOptions: PivotTableDataOptions }) => usePivotTableDataOptionsInternal(props),
      { initialProps: { dataOptions } },
    );

  it('translates the new data options', () => {
    const { result, rerender } = renderWithDataOptions(mockPivotTableProps.dataOptions);

    rerender({ dataOptions: { ...mockPivotTableProps.dataOptions, rows: [DM.Commerce.Gender] } });

    expect(result.current.dataOptionsInternal.rows).toHaveLength(1);
    expect(result.current.dataOptionsInternal.rows?.[0].column.name).toBe(DM.Commerce.Gender.name);
  });

  it('drops a sort made in the pivot UI when the data options change', () => {
    const { result, rerender } = renderWithDataOptions(mockPivotTableProps.dataOptions);
    act(() => result.current.updateSort(sortFirstRow));
    expect(result.current.dataOptionsInternal.rows?.[0].sortType).toEqual({
      direction: 'sortDesc',
    });

    rerender({ dataOptions: { ...mockPivotTableProps.dataOptions } });

    expect(result.current.dataOptionsInternal.rows?.[0].sortType).toBe('sortAsc');
  });

  it('keeps a sort made in the pivot UI while the data options stay the same object', () => {
    const { result, rerender } = renderWithDataOptions(mockPivotTableProps.dataOptions);
    act(() => result.current.updateSort(sortFirstRow));

    rerender({ dataOptions: mockPivotTableProps.dataOptions });

    expect(result.current.dataOptionsInternal.rows?.[0].sortType).toEqual({
      direction: 'sortDesc',
    });
  });
});
