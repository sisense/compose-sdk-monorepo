/** @vitest-environment jsdom */
import { render, screen } from '@testing-library/react';

import { setupI18nMock } from '@/__test-helpers__';
import { executeQueryMock } from '@/domains/query-execution/core/__mocks__/execute-query';
import { type ClientApplication } from '@/infra/app/types';
import { useSisenseContextMock } from '@/infra/contexts/sisense-context/__mocks__/sisense-context';
import type { SisenseContextPayload } from '@/infra/contexts/sisense-context/sisense-context';

import { Table } from './table';

setupI18nMock();

vi.mock('@/domains/query-execution/core/execute-query');
vi.mock('@/infra/contexts/sisense-context/sisense-context');

const col1 = { name: 'AgeRange', type: 'string' };
const col2 = { name: 'Cost', type: 'number' };
const dataOptions = { columns: [col1, col2] };
const queryResult = { columns: [col1, col2], rows: [[{ data: '0-18' }, { data: 1 }]] };

describe('Table loading indicator', () => {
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
  });

  it('shows the first-load skeleton, then the reload loader once data has loaded', async () => {
    executeQueryMock.mockResolvedValueOnce(queryResult);
    const { rerender } = render(<Table dataSet="Sample ECommerce" dataOptions={dataOptions} />);

    expect(screen.getByTestId('csdk-loading-overlay')).toHaveAttribute('data-variant', 'table');
    expect(await screen.findByText('0-18')).toBeInTheDocument();

    // The next query never settles, so the table stays reloading.
    executeQueryMock.mockReturnValueOnce(new Promise(() => {}));
    rerender(<Table dataSet="Other ECommerce" dataOptions={dataOptions} />);

    // The default reload loader is the dots, which carry no skeleton variant.
    expect(await screen.findByTestId('csdk-loading-overlay')).not.toHaveAttribute('data-variant');
  });
});
