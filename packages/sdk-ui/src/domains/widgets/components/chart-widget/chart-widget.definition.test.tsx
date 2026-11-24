/** @vitest-environment jsdom */
// The chart host takes its body from the widget definition registry, like every family host, and
// shows the unsupported widget box when the registry holds no chart-family definition for the
// widget's chart type.
import { type ReactElement, type ReactNode, useEffect } from 'react';

import { render, screen } from '@testing-library/react';

import { setupI18nMock } from '@/__test-helpers__';
import * as DM from '@/__test-helpers__/sample-ecommerce';
import {
  type ErasedWidgetDefinition,
  eraseWidgetDefinition,
  type InternalWidgetDefinitions,
  type VisualizationLikeProps,
  WidgetDefinitionRegistryProvider,
} from '@/domains/widgets/widget-definitions';
import { UNKNOWN_WIDGET_ABILITIES } from '@/domains/widgets/widget-identity';
import type { ClientApplication } from '@/infra/app/types';
import { MenuProvider } from '@/infra/contexts/menu-provider/menu-provider';
import { useSisenseContextMock } from '@/infra/contexts/sisense-context/__mocks__/sisense-context';
import type { SisenseContextPayload } from '@/infra/contexts/sisense-context/sisense-context';
import type { ChartType } from '@/types';

import { ChartWidget } from './chart-widget';
import type { ChartWidgetProps } from './types';

setupI18nMock();

vi.mock('@/infra/contexts/sisense-context/sisense-context');
// The download hooks translate the data options eagerly, which fails for a chart type that has no
// body; they contribute header items only and no body prop.
vi.mock('./use-chart-widget-csv-download.js', () => ({
  useChartWidgetCsvDownload: ({ baseHeaderConfig }: { baseHeaderConfig: unknown }) => ({
    headerConfig: baseHeaderConfig,
  }),
}));
vi.mock('./use-chart-widget-excel-download.js', () => ({
  useChartWidgetExcelDownload: ({ baseHeaderConfig }: { baseHeaderConfig: unknown }) => ({
    headerConfig: baseHeaderConfig,
  }),
}));

const COLUMN_BODY_TESTID = 'registered-column-body';
const LINE_BODY_TESTID = 'registered-line-body';

const bodyMounts = vi.fn();

/** A body no module imports, so only the registry can supply it. */
const stubBody = (testId: string) =>
  vi.fn((props: VisualizationLikeProps & Record<string, unknown>) => {
    // Counts mounts, not renders: the host reads the body out of the definition on every render,
    // so a body that is not the same component each time would remount here and re-run its query.
    useEffect(() => bodyMounts(testId), []);
    return <div data-testid={testId}>{String(props.dataSet)}</div>;
  });

const columnBody = stubBody(COLUMN_BODY_TESTID);
const lineBody = stubBody(LINE_BODY_TESTID);

const definitionOf = (key: ChartType, Body: typeof columnBody): ErasedWidgetDefinition =>
  eraseWidgetDefinition({
    key,
    displayName: key,
    abilities: UNKNOWN_WIDGET_ABILITIES,
    visualization: { Component: Body },
  });

const chartDefinitions = (): InternalWidgetDefinitions =>
  new Map([
    ['column', definitionOf('column', columnBody)],
    ['line', definitionOf('line', lineBody)],
  ]);

const renderWithDefinitions = (ui: ReactElement, definitions: InternalWidgetDefinitions) => {
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <WidgetDefinitionRegistryProvider internalDefinitions={definitions}>
      <MenuProvider>{children}</MenuProvider>
    </WidgetDefinitionRegistryProvider>
  );
  return render(ui, { wrapper: Wrapper });
};

const dataOptions = {
  category: [DM.Commerce.Gender],
  value: [DM.Commerce.Revenue],
  breakBy: [],
};

describe('ChartWidget body resolution', () => {
  beforeEach(() => {
    // The body mocks are shared across cases, and the assertions read their recorded calls.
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

  it('renders the body the registry holds under the widget chart type, with the body props', () => {
    renderWithDefinitions(
      <ChartWidget chartType="column" dataOptions={dataOptions} dataSource="Some data source" />,
      chartDefinitions(),
    );

    expect(screen.getByTestId(COLUMN_BODY_TESTID)).toBeInTheDocument();
    expect(screen.queryByTestId(LINE_BODY_TESTID)).not.toBeInTheDocument();
    expect(columnBody.mock.calls[0][0]).toMatchObject({
      chartType: 'column',
      dataSet: 'Some data source',
      dataOptions,
      refreshCounter: 0,
    });
  });

  it('looks the body up under the widget chart type, not under a fixed key', () => {
    renderWithDefinitions(
      <ChartWidget chartType="line" dataOptions={dataOptions} />,
      chartDefinitions(),
    );

    expect(screen.getByTestId(LINE_BODY_TESTID)).toBeInTheDocument();
    expect(screen.queryByTestId(COLUMN_BODY_TESTID)).not.toBeInTheDocument();
  });

  it('keeps the same body mounted when the host re-renders with the same definition', () => {
    const props: ChartWidgetProps = { chartType: 'column', dataOptions };
    const { rerender } = renderWithDefinitions(<ChartWidget {...props} />, chartDefinitions());

    rerender(<ChartWidget {...props} title="Renamed" />);

    expect(columnBody.mock.calls.length).toBeGreaterThan(1);
    expect(bodyMounts).toHaveBeenCalledTimes(1);
  });

  it('shows the unsupported widget box when the registry holds no definition for the chart type', () => {
    renderWithDefinitions(
      <ChartWidget chartType="column" dataOptions={dataOptions} />,
      new Map([['line', definitionOf('line', lineBody)]]),
    );

    expect(screen.queryByTestId(COLUMN_BODY_TESTID)).not.toBeInTheDocument();
    const box = screen.getByLabelText('error-box');
    expect(box).toHaveTextContent('Unsupported widget type: column');
  });

  // An untyped caller (JavaScript, Angular, Vue) can pass any string as the chart type.
  it('shows the unsupported widget box for a chart type that is no widget key', () => {
    renderWithDefinitions(
      <ChartWidget
        chartType={'no-such-chart' as ChartType}
        dataOptions={dataOptions}
        dataSource={DM.DataSource}
      />,
      chartDefinitions(),
    );

    expect(screen.getByLabelText('error-box')).toHaveTextContent(
      'Unsupported widget type: no-such-chart',
    );
  });

  // `pivot` has a definition, but its body takes the pivot family's props, not a chart's.
  it('shows the unsupported widget box for a built-in key of another family', () => {
    const pivotBody = stubBody('registered-pivot-body');
    renderWithDefinitions(
      <ChartWidget chartType={'pivot' as ChartType} dataOptions={dataOptions} />,
      new Map([...chartDefinitions(), ['pivot', definitionOf('pivot' as ChartType, pivotBody)]]),
    );

    expect(pivotBody).not.toHaveBeenCalled();
    expect(screen.getByLabelText('error-box')).toHaveTextContent('Unsupported widget type: pivot');
  });

  it('keeps the chrome around the unsupported widget box, in the body position', () => {
    const { container } = renderWithDefinitions(
      <ChartWidget chartType="column" dataOptions={dataOptions} title="A chart" />,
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
    expect(header).toHaveTextContent('A chart');
  });
});
