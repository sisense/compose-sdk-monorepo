import { attributeFactory, createAttribute, Sort } from '@sisense/sdk-data';
import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useFormulaValues, VALUES_PER_QUERY } from './use-formula-values';

// What the query answers, as the tests set it.
const query: { state: Record<string, unknown> } = vi.hoisted(() => ({ state: {} }));
const useExecuteQuery = vi.hoisted(() => vi.fn((_params: unknown) => query.state));
vi.mock('@/domains/query-execution', () => ({ useExecuteQuery }));

const cost = createAttribute({
  name: 'Cost',
  type: 'numeric-attribute',
  expression: '[Commerce.Cost]',
  dataSource: { title: 'Sample ECommerce', live: false },
});
const buckets = attributeFactory.customFormula('Buckets', "IF([Cost] < 50, 'Low', 'High')", {
  Cost: cost,
});
const rowsOf = (...texts: string[]) => texts.map((text) => [{ data: text, text }]);

describe('useFormulaValues', () => {
  beforeEach(() => {
    useExecuteQuery.mockClear();
  });

  it('asks for the values A→Z, 50 at a time, with their total', () => {
    query.state = {
      isSuccess: true,
      isLoading: false,
      isError: false,
      isAllItemsLoaded: false,
      data: { rows: rowsOf('High', 'Low') },
      rowCount: 112,
      loadMore: vi.fn(),
    };
    const { result } = renderHook(() => useFormulaValues('Sample ECommerce', buckets, true));

    const params = useExecuteQuery.mock.calls[0][0] as {
      dimensions: { getSort(): Sort }[];
      count: number;
      includeRowCount: boolean;
      enabled: boolean;
    };
    expect(params.dimensions[0].getSort()).toBe(Sort.Ascending);
    expect(params.count).toBe(VALUES_PER_QUERY);
    expect(params.includeRowCount).toBe(true);
    expect(params.enabled).toBe(true);
    expect(result.current).toMatchObject({ values: ['High', 'Low'], total: 112, complete: false });
  });

  it('counts the values itself once the last query came back short, with no row count', () => {
    query.state = {
      isSuccess: true,
      isLoading: false,
      isError: false,
      isAllItemsLoaded: true,
      data: { rows: rowsOf('High', 'Low') },
      rowCount: undefined,
      loadMore: vi.fn(),
    };
    const { result } = renderHook(() => useFormulaValues('Sample ECommerce', buckets, true));

    expect(result.current).toMatchObject({ total: 2, complete: true });
  });

  it('queries nothing without a formula', () => {
    query.state = { isSuccess: false, isLoading: false, isError: false, loadMore: vi.fn() };
    renderHook(() => useFormulaValues('Sample ECommerce', null, true));

    expect((useExecuteQuery.mock.calls[0][0] as { enabled: boolean }).enabled).toBe(false);
  });
});
