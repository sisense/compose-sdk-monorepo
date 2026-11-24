/** @vitest-environment jsdom */
// The header's refresh action reaches the pivot body: the host's refresh counter is a body prop,
// and a frozen counter would silently stop the pivot re-querying. Written against the host, so it
// holds whether the body comes from an import or from the widget definition.
import type { ReactNode } from 'react';

import { act, render } from '@testing-library/react';

import { setupI18nMock } from '@/__test-helpers__';
import * as DM from '@/__test-helpers__/sample-ecommerce';
import { pivotDefinition } from '@/domains/widgets/built-in-widgets/pivot/definition';
import {
  eraseWidgetDefinition,
  type InternalWidgetDefinitions,
  WidgetDefinitionRegistryProvider,
} from '@/domains/widgets/widget-definitions';
import type { ClientApplication } from '@/infra/app/types';
import { useSisenseContextMock } from '@/infra/contexts/sisense-context/__mocks__/sisense-context';
import type { SisenseContextPayload } from '@/infra/contexts/sisense-context/sisense-context';

import { PivotTableWidget } from './pivot-table-widget';

setupI18nMock();

const { pivotTableMock, capturedRefresh } = vi.hoisted(() => ({
  pivotTableMock: vi.fn((_props: Record<string, unknown>) => null),
  capturedRefresh: { run: undefined as (() => void) | undefined },
}));

vi.mock('@/infra/contexts/sisense-context/sisense-context');
vi.mock('@/domains/visualizations/components/pivot-table', () => ({
  PivotTable: pivotTableMock,
}));
vi.mock('@/domains/visualizations/components/pivot-table/pivot-table', () => ({
  PivotTable: pivotTableMock,
}));
// The refresh action is contributed through the info button; capture it instead of opening the menu.
vi.mock('@/domains/widgets/shared/widget-header/features/use-widget-header-info-button', () => ({
  useWidgetHeaderInfoButton: (
    headerConfig: unknown,
    options: { onRefresh?: () => void },
  ): unknown => {
    capturedRefresh.run = options.onRefresh;
    return headerConfig;
  },
}));
vi.mock('./use-with-pivot-table-widget-drilldown', () => ({
  useWithPivotTableWidgetDrilldown: ({ propsToExtend }: { propsToExtend: object }) => ({
    propsWithDrilldown: propsToExtend,
    breadcrumbs: null,
  }),
}));

const internalDefinitions: InternalWidgetDefinitions = new Map([
  ['pivot', eraseWidgetDefinition(pivotDefinition)],
]);

const RegistryWrapper = ({ children }: { children: ReactNode }) => (
  <WidgetDefinitionRegistryProvider internalDefinitions={internalDefinitions}>
    {children}
  </WidgetDefinitionRegistryProvider>
);

const lastRefreshCounter = () => {
  const calls = pivotTableMock.mock.calls;
  return calls[calls.length - 1]?.[0].refreshCounter;
};

const dataOptions = { rows: [DM.Commerce.Gender], values: [] };

describe('PivotTableWidget refresh', () => {
  beforeEach(() => {
    // The body mock is shared across cases, and `toHaveBeenCalledWith` matches any recorded
    // call, so a stale call from an earlier case could satisfy a later assertion.
    vi.clearAllMocks();
    capturedRefresh.run = undefined;
    useSisenseContextMock.mockReturnValue({
      app: {
        defaultDataSource: DM.DataSource,
        settings: { trackingConfig: { enabled: false } },
      } as unknown as ClientApplication,
      tracking: { packageName: 'test', enabled: false },
      isInitialized: true,
      errorBoundary: { showErrorBox: true },
    } satisfies SisenseContextPayload);
  });

  it('raises the body refresh counter each time the header refresh runs', () => {
    render(<PivotTableWidget dataOptions={dataOptions} />, { wrapper: RegistryWrapper });

    expect(lastRefreshCounter()).toBe(0);
    const refresh = capturedRefresh.run;
    if (!refresh) throw new Error('The host contributed no refresh action');

    act(() => refresh());
    expect(lastRefreshCounter()).toBe(1);

    act(() => refresh());
    expect(lastRefreshCounter()).toBe(2);
  });
});
