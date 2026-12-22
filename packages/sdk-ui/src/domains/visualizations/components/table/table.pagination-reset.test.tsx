/** @vitest-environment jsdom */
import { createAttribute, filterFactory } from '@sisense/sdk-data';
import { fireEvent, render, waitFor } from '@testing-library/react';

import { setupI18nMock } from '@/__test-helpers__';
import {
  executeQueryMock,
  executeQueryWithRowCountMock,
} from '@/domains/query-execution/core/__mocks__/execute-query';
import { type ClientApplication } from '@/infra/app/types';
import { useSisenseContextMock } from '@/infra/contexts/sisense-context/__mocks__/sisense-context';
import type { SisenseContextPayload } from '@/infra/contexts/sisense-context/sisense-context';

import { Table } from './table';
import { DEFAULT_TABLE_ROWS_PER_PAGE, PAGES_BATCH_SIZE } from './table-component';

setupI18nMock();

vi.mock('@/domains/query-execution/core/execute-query');
vi.mock('@/infra/contexts/sisense-context/sisense-context');

const col1 = { name: 'AgeRange', type: 'string' };
const col2 = { name: 'Cost', type: 'number' };
const dataOptions = { columns: [col1, col2] };
/** Wide enough for the pagination footer to show the row range. */
const styleOptions = { width: 900 };
const TOTAL_ROW_COUNT = 3200;
const TOTAL_PAGES = Math.ceil(TOTAL_ROW_COUNT / DEFAULT_TABLE_ROWS_PER_PAGE); // 128
const LAST_PAGE_OFFSET =
  Math.floor((TOTAL_PAGES - 1) / PAGES_BATCH_SIZE) * PAGES_BATCH_SIZE * DEFAULT_TABLE_ROWS_PER_PAGE; // 3000
const ageRange = createAttribute({ name: 'AgeRange', type: 'text-attribute', expression: '[a]' });

const makeRows = (count: number, offset: number) =>
  Array.from({ length: count }, (_, i) => [{ data: `row-${offset + i}` }, { data: offset + i }]);

type QueryDescription = { offset: number; count: number; filters?: unknown[] };

describe('Table pagination reset', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    const contextMock: SisenseContextPayload = {
      app: {
        httpClient: {},
        settings: { queryLimit: 20000, queryCacheConfig: { enabled: false } },
      } as ClientApplication,
      isInitialized: true,
      tracking: { enabled: false, packageName: 'sdk-ui' },
      errorBoundary: { showErrorBox: true },
    };
    useSisenseContextMock.mockReturnValue(contextMock);
    const buildQueryResult = ({ offset, count }: QueryDescription) => ({
      columns: [col1, col2],
      rows: makeRows(Math.min(count, Math.max(0, TOTAL_ROW_COUNT - offset)), offset),
    });
    executeQueryMock.mockImplementation((query: QueryDescription) =>
      Promise.resolve(buildQueryResult(query)),
    );
    executeQueryWithRowCountMock.mockImplementation((query: QueryDescription) =>
      Promise.resolve({ data: buildQueryResult(query), rowCount: TOTAL_ROW_COUNT }),
    );
  });

  const lastQuery = () => executeQueryWithRowCountMock.mock.calls.at(-1)?.[0] as QueryDescription;

  /** Jumps to the last page, so the table queries from a non-zero offset. */
  const goToLastPage = async (findByRole: ReturnType<typeof render>['findByRole']) => {
    fireEvent.click(await findByRole('button', { name: `Go to page ${TOTAL_PAGES}` }));
    await waitFor(() => expect(lastQuery().offset).toBe(LAST_PAGE_OFFSET));
  };

  it('goes back to the first page and offset when the filters change', async () => {
    const filters = [filterFactory.members(ageRange, ['0-18'])];
    const { findByRole, findByTestId, rerender } = render(
      <Table
        dataSet="Sample ECommerce"
        dataOptions={dataOptions}
        styleOptions={styleOptions}
        includeTotalRows
        filters={filters}
      />,
    );
    await goToLastPage(findByRole);
    expect((await findByTestId('table-pagination-rows-range')).textContent).toBe('Rows 3176-3200');

    const newFilters = [filterFactory.members(ageRange, ['19-24'])];
    rerender(
      <Table
        dataSet="Sample ECommerce"
        dataOptions={dataOptions}
        styleOptions={styleOptions}
        includeTotalRows
        filters={newFilters}
      />,
    );

    await waitFor(() => {
      expect(lastQuery().offset).toBe(0);
      expect(lastQuery().filters).toHaveLength(1);
    });
    expect((await findByTestId('table-pagination-rows-range')).textContent).toBe('Rows 1-25');
    expect((await findByRole('button', { name: 'page 1' })).getAttribute('aria-current')).toBe(
      'page',
    );
  });

  it('goes back to the first page and offset when the data source changes', async () => {
    const { findByRole, findByTestId, rerender } = render(
      <Table
        dataSet="Sample ECommerce"
        dataOptions={dataOptions}
        styleOptions={styleOptions}
        includeTotalRows
      />,
    );
    await goToLastPage(findByRole);

    rerender(
      <Table
        dataSet="Sample Healthcare"
        dataOptions={dataOptions}
        styleOptions={styleOptions}
        includeTotalRows
      />,
    );

    await waitFor(() => {
      expect(lastQuery()).toEqual(
        expect.objectContaining({ dataSource: 'Sample Healthcare', offset: 0 }),
      );
    });
    expect((await findByTestId('table-pagination-rows-range')).textContent).toBe('Rows 1-25');
    // Every query of the new data source starts at the first row.
    const healthcareOffsets = executeQueryWithRowCountMock.mock.calls
      .map(([query]) => query as QueryDescription & { dataSource: string })
      .filter((query) => query.dataSource === 'Sample Healthcare')
      .map((query) => query.offset);
    expect(healthcareOffsets).toEqual([0]);
  });

  it('shows static data after switching from a data source together with new filters', async () => {
    const { findByText, rerender } = render(
      <Table
        dataSet="Sample ECommerce"
        dataOptions={dataOptions}
        styleOptions={styleOptions}
        filters={[filterFactory.members(ageRange, ['0-18'])]}
      />,
    );
    await findByText('row-0');

    const staticData = { columns: [col1, col2], rows: [[{ data: 'static-row' }, { data: 1 }]] };
    rerender(
      <Table
        dataSet={staticData}
        dataOptions={dataOptions}
        styleOptions={styleOptions}
        filters={[filterFactory.members(ageRange, ['0-18'])]}
      />,
    );

    expect(await findByText('static-row')).toBeTruthy();
  });
});
