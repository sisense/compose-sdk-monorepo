/** @vitest-environment jsdom */
import type { PropsWithChildren } from 'react';
import { I18nextProvider } from 'react-i18next';

import { measureFactory } from '@sisense/sdk-data';
import { renderHook } from '@testing-library/react';

import * as DM from '@/__test-helpers__/sample-ecommerce';
import { i18nextInstance, initializeI18n } from '@/infra/translation/initialize-i18n';

import { usePivotHeaderFilters } from './use-pivot-header-filters';

describe('usePivotHeaderFilters labels', () => {
  // the real translations: i18next escapes interpolated values unless told not to
  beforeAll(() => initializeI18n().initPromise);

  it('names a field with special characters as it is, without HTML entities', () => {
    const { result } = renderHook(
      () =>
        usePivotHeaderFilters({
          dataOptions: {
            rows: [{ column: DM.Commerce.Condition, name: 'Sales & Profit <"net">' }],
            columns: [],
            values: [{ column: measureFactory.sum(DM.Commerce.Revenue) }],
          },
          queryFilters: [],
          widgetFilters: [],
          allowHeaderFilters: true,
          onFiltersChange: vi.fn(),
          dataSource: DM.DataSource,
        }),
      {
        wrapper: ({ children }: PropsWithChildren) => (
          <I18nextProvider i18n={i18nextInstance}>{children}</I18nextProvider>
        ),
      },
    );

    expect(result.current.headerFilterOptions?.getState(0)?.label).toBe(
      'Filter Sales & Profit <"net">',
    );
  });
});
