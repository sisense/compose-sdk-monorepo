/** @vitest-environment jsdom */
// The pivot host takes its body from the widget definition registry, like every family host, and
// shows the unsupported widget box when the registry holds no definition for its key.
import { type ReactElement, type ReactNode, useEffect } from 'react';

import { render, screen } from '@testing-library/react';

import { setupI18nMock } from '@/__test-helpers__';
import * as DM from '@/__test-helpers__/sample-ecommerce';
import { pivotDefinition } from '@/domains/widgets/built-in-widgets/pivot/definition';
import {
  type ErasedWidgetDefinition,
  eraseWidgetDefinition,
  type InternalWidgetDefinitions,
  WidgetDefinitionRegistryProvider,
} from '@/domains/widgets/widget-definitions';
import type { ClientApplication } from '@/infra/app/types';
import { useSisenseContextMock } from '@/infra/contexts/sisense-context/__mocks__/sisense-context';
import type { SisenseContextPayload } from '@/infra/contexts/sisense-context/sisense-context';

import { PivotTableWidget } from './pivot-table-widget';

setupI18nMock();

vi.mock('@/infra/contexts/sisense-context/sisense-context');
vi.mock('./use-with-pivot-table-widget-drilldown', () => ({
  useWithPivotTableWidgetDrilldown: ({ propsToExtend }: { propsToExtend: object }) => ({
    propsWithDrilldown: propsToExtend,
    breadcrumbs: null,
  }),
}));

const STUB_BODY_TESTID = 'registered-pivot-body';

const bodyMounts = vi.fn();

const stubBody = vi.fn((props: Record<string, unknown>) => {
  // Counts mounts, not renders: the host reads the body out of the definition on every render,
  // so a body that is not the same component each time would remount here and re-run its query.
  useEffect(() => bodyMounts(), []);
  return <div data-testid={STUB_BODY_TESTID}>{String(props.dataSet)}</div>;
});

/** The pivot definition with a body no module imports, so only the registry can supply it. */
const definitionWithStubBody: ErasedWidgetDefinition = {
  ...eraseWidgetDefinition(pivotDefinition),
  visualization: { Component: stubBody },
};

const renderWithDefinitions = (ui: ReactElement, definitions: InternalWidgetDefinitions) => {
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <WidgetDefinitionRegistryProvider internalDefinitions={definitions}>
      {children}
    </WidgetDefinitionRegistryProvider>
  );
  return render(ui, { wrapper: Wrapper });
};

const dataOptions = { rows: [DM.Commerce.Gender], values: [] };

describe('PivotTableWidget body resolution', () => {
  beforeEach(() => {
    // The body mock is shared across cases, and `toHaveBeenCalledWith` matches any recorded
    // call, so a stale call from an earlier case could satisfy a later assertion.
    vi.clearAllMocks();
    useSisenseContextMock.mockReturnValue({
      app: {
        defaultDataSource: DM.DataSource,
        // Shows the error text without hovering, so the box's message can be asserted.
        settings: {
          trackingConfig: { enabled: false },
          errorBoundaryConfig: { alwaysShowErrorText: true },
        },
      } as unknown as ClientApplication,
      tracking: { packageName: 'test', enabled: false },
      isInitialized: true,
      errorBoundary: { showErrorBox: true },
    } satisfies SisenseContextPayload);
  });

  it('renders the body the registry holds under the pivot key, with the body props', () => {
    renderWithDefinitions(
      <PivotTableWidget dataOptions={dataOptions} dataSource="Some data source" />,
      new Map([['pivot', definitionWithStubBody]]),
    );

    expect(screen.getByTestId(STUB_BODY_TESTID)).toBeInTheDocument();
    expect(stubBody).toHaveBeenCalled();
    expect(stubBody.mock.calls[0][0]).toMatchObject({
      dataSet: 'Some data source',
      dataOptions,
      refreshCounter: 0,
    });
  });

  it('keeps the same body mounted when the host re-renders with the same definition', () => {
    const props = { dataOptions, dataSource: 'Some data source' } as const;
    const { rerender } = renderWithDefinitions(
      <PivotTableWidget {...props} />,
      new Map([['pivot', definitionWithStubBody]]),
    );

    rerender(<PivotTableWidget {...props} title="Renamed" />);

    expect(stubBody.mock.calls.length).toBeGreaterThan(1);
    expect(bodyMounts).toHaveBeenCalledTimes(1);
  });

  it('shows the unsupported widget box when the registry holds no pivot definition', () => {
    renderWithDefinitions(<PivotTableWidget dataOptions={dataOptions} />, new Map());

    expect(screen.queryByTestId(STUB_BODY_TESTID)).not.toBeInTheDocument();
    const box = screen.getByLabelText('error-box');
    expect(box).toBeInTheDocument();
    expect(box).toHaveTextContent('Unsupported widget type: pivot');
  });

  it('keeps the chrome around the unsupported widget box, in the body position', () => {
    const { container } = renderWithDefinitions(
      <PivotTableWidget dataOptions={dataOptions} title="Pivot" />,
      new Map(),
    );

    // The box replaces the body only: the widget keeps its container, its header and its sizing.
    const widgetContainer = container.querySelector('[data-component="widget-container-root"]');
    const header = container.querySelector('[data-component="widget-header"]');
    const bodyPosition = container.querySelector('[data-component="widget-container-content"]');
    expect(widgetContainer).not.toBeNull();
    expect(header).not.toBeNull();
    expect(bodyPosition).not.toBeNull();
    expect(bodyPosition).toContainElement(screen.getByLabelText('error-box'));
    expect(header).toHaveTextContent('Pivot');
  });
});
