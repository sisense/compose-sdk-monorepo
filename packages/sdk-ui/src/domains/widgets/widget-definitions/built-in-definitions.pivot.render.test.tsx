/** @vitest-environment jsdom */
import { createElement } from 'react';

import { EMPTY_PIVOT_QUERY_RESULT_DATA } from '@sisense/sdk-data';
import { render } from '@testing-library/react';

import { setupI18nMock } from '@/__test-helpers__';
import { executePivotQueryMock } from '@/domains/query-execution/core/__mocks__/execute-query';
import { mockPivotTableProps } from '@/domains/visualizations/components/pivot-table/__mocks__/mocks';
import {
  usePivotBuilderMock,
  usePivotClientMock,
} from '@/domains/visualizations/components/pivot-table/__mocks__/pivot-hooks';
import { createMockPivotQueryClient } from '@/domains/visualizations/components/pivot-table/__mocks__/pivot-query-client-mock';
import { usePivotBuilder } from '@/domains/visualizations/components/pivot-table/hooks/use-pivot-builder';
import { usePivotClient } from '@/domains/visualizations/components/pivot-table/hooks/use-pivot-client';
import type { ClientApplication } from '@/infra/app/types';
import { useSisenseContextMock } from '@/infra/contexts/sisense-context/__mocks__/sisense-context';

import { BUILT_IN_WIDGETS } from '../built-in-widgets';
import { getDataOptionsMapping } from '../widget-metadata/data-options-mapping';
import { BUILT_IN_WIDGET_DEFINITIONS } from './built-in-definitions';

// The pivot body takes its data only as a DataSource, so it always queries: the query, the pivot
// client and the Sisense context are mocked as in the PivotTable tests. Kept apart from the other
// bodies, which render inline data without a Sisense context.
setupI18nMock();

vi.mock('@/domains/query-execution/core/execute-query');
vi.mock('@/infra/contexts/sisense-context/sisense-context');
vi.mock('@/domains/visualizations/components/pivot-table/hooks/use-pivot-client');
vi.mock('@/domains/visualizations/components/pivot-table/hooks/use-pivot-builder');

describe('built-in pivot definition body', () => {
  beforeEach(() => {
    useSisenseContextMock.mockReturnValue({
      app: {
        pivotQueryClient: createMockPivotQueryClient(),
        settings: {
          trackingConfig: { enabled: false },
          loadingIndicatorConfig: { enabled: true, delay: 0 },
        },
      } as ClientApplication,
      isInitialized: true,
      tracking: { enabled: false, packageName: '' },
      errorBoundary: { showErrorBox: true },
    });
    vi.mocked(usePivotClient).mockImplementation(usePivotClientMock);
    vi.mocked(usePivotBuilder).mockImplementation(usePivotBuilderMock);
    executePivotQueryMock.mockResolvedValue(EMPTY_PIVOT_QUERY_RESULT_DATA);
  });

  it('renders pivot as a pivot table', async () => {
    const definition = BUILT_IN_WIDGET_DEFINITIONS.get('pivot');
    if (!definition) {
      throw new Error('No pivot definition');
    }

    const { findByRole } = render(
      createElement(definition.visualization.Component, {
        dataSet: mockPivotTableProps.dataSet,
        dataOptions: mockPivotTableProps.dataOptions,
      }),
    );

    expect(await findByRole('region', { name: 'Pivot table' })).toBeInTheDocument();
    expect(executePivotQueryMock).toHaveBeenCalled();
  });

  it('renders pivot with every slot cleared', async () => {
    const definition = BUILT_IN_WIDGET_DEFINITIONS.get('pivot');
    if (!definition) {
      throw new Error('No pivot definition');
    }
    // Every pivot slot is optional, so clearing them all leaves an empty table. The data options
    // are built through the type's own mapping, as the editor builds them.
    const mapping = getDataOptionsMapping(BUILT_IN_WIDGETS.pivot);
    const dataOptions = mapping.toDataOptions({ slots: {}, settings: {} });

    const { findByRole, queryByLabelText } = render(
      createElement(definition.visualization.Component, {
        dataSet: mockPivotTableProps.dataSet,
        dataOptions,
      }),
    );

    expect(await findByRole('region', { name: 'Pivot table' })).toBeInTheDocument();
    expect(queryByLabelText('error-box')).toBeNull();
  });
});
