/** @vitest-environment jsdom */
// Pins what the public `Chart` became: a facade that resolves its body in the widget definition
// registry, mounting the default registry when it renders outside every provider. A chart type the
// registry holds no chart definition for still throws `errors.unexpectedChartType` under the name
// `Chart`, as before. The one deliberate difference is a table `Chart`, which draws the `table`
// definition's body `Table` and so fails as `Table` fails.
import type { ReactElement, ReactNode } from 'react';

import type { Data } from '@sisense/sdk-data';
import { trackProductEvent } from '@sisense/sdk-tracking';
import { render, screen, waitFor } from '@testing-library/react';

import { MockedSisenseContextProvider, setupI18nMock } from '@/__test-helpers__';
import { LineChart } from '@/domains/visualizations/components/line-chart';
import { Table } from '@/domains/visualizations/components/table/table';
import {
  type InternalWidgetDefinitions,
  WidgetDefinitionRegistryProvider,
} from '@/domains/widgets/widget-definitions';
import { BUILT_IN_WIDGET_DEFINITIONS } from '@/domains/widgets/widget-definitions/built-in-definitions';
import type { ClientApplication } from '@/infra/app/types';
import {
  SisenseContext,
  type SisenseContextPayload,
} from '@/infra/contexts/sisense-context/sisense-context';
import { TranslatableError } from '@/infra/translation/translatable-error';
import type { ChartProps, TableProps } from '@/props';
import type { ChartType } from '@/types';

import { Chart } from './chart';

setupI18nMock();
vi.mock('@sisense/sdk-tracking');
vi.stubGlobal('__PACKAGE_VERSION__', 'unit-test-version');

// The real context, not a mocked `useSisenseContext`, as the host's own box suite does: it shows
// the error text without hovering, so the box's message can be read. It mounts **no** registry,
// so a `Chart` under it still resolves its body through the default mount.
const contextValue: SisenseContextPayload = {
  app: {
    settings: {
      trackingConfig: { enabled: false },
      errorBoundaryConfig: { alwaysShowErrorText: true },
    },
  } as unknown as ClientApplication,
  tracking: { packageName: 'test', enabled: false },
  isInitialized: true,
  errorBoundary: { showErrorBox: true },
};

const withVisibleErrorText = ({ children }: { children: ReactNode }) => (
  <SisenseContext.Provider value={contextValue}>{children}</SisenseContext.Provider>
);

/** A complete data set, so no path waits for the Sisense context. */
const dataSet: Data = {
  columns: [
    { name: 'Years', type: 'date' },
    { name: 'Quantity', type: 'number' },
  ],
  rows: [['2009', 6781]],
};

const chartDataOptions = {
  category: [{ name: 'Years', type: 'date' }],
  value: [{ column: { name: 'Quantity', aggregation: 'sum' } }],
  breakBy: [],
};

/** Chart props of a chart type, on explicit data and with chart data options. */
const chartPropsOf = (chartType: ChartType): ChartProps => ({
  chartType,
  dataSet,
  dataOptions: chartDataOptions,
});

/** Renders `ui` under a context whose `onError` records what it was handed. */
const renderWithErrorBoundary = (ui: ReactElement, isInitialized = true) => {
  const onError = vi.fn();
  render(
    <MockedSisenseContextProvider
      isInitialized={isInitialized}
      errorBoundary={{ onError, showErrorBox: true }}
    >
      {ui}
    </MockedSisenseContextProvider>,
  );
  return onError;
};

/** The `sdkError` tracking events fired so far, by the component they name. */
const sdkErrorComponents = () =>
  vi
    .mocked(trackProductEvent)
    .mock.calls.filter((args) => args[0] === 'sdkError')
    .map((args) => (args[1] as { component?: string }).component);

// A chart type the registry holds no chart definition for is a caller error, so `Chart` throws it
// and does not render the unsupported widget box. That is the named exception to the rule the
// widget hosts follow: a host's contract is "render what you can", so `ChartWidget` shows the box
// for a key it cannot resolve; a typed public component's contract is "a wrong `chartType` is a
// caller error", so `Chart` throws, as it did before it resolved its body in the registry — with
// the same key, `errors.unexpectedChartType`, under the same name `Chart`, so the host's `onError`
// and the `sdkError` event both still see it.
//
// An untyped caller (JavaScript, Angular, Vue) can pass any string, and a typed one can pass any
// `ChartType`; `'pivot'` is a built-in key of another family, `'not-a-chart'` is no key at all.
describe('the body the public Chart resolves', () => {
  beforeEach(() => {
    vi.mocked(trackProductEvent).mockClear();
  });

  it.each([
    ['names no built-in widget at all', 'not-a-chart'],
    ['names a built-in widget of another family', 'pivot'],
  ])(
    'throws errors.unexpectedChartType to onError and sdkError under the name Chart for a chart type that %s',
    async (_case, chartType) => {
      const onError = renderWithErrorBoundary(<Chart {...chartPropsOf(chartType as ChartType)} />);

      await waitFor(() => expect(onError).toHaveBeenCalledTimes(1));
      const [error, details] = onError.mock.calls[0];
      expect((error as Error).message).toBe(`Unexpected chart type: ${chartType}`);
      expect(details).toMatchObject({ componentName: 'Chart' });
      expect(sdkErrorComponents()).toEqual(['Chart']);
    },
  );

  it('shows the thrown error in the error box, not the unsupported widget box', () => {
    render(<Chart {...chartPropsOf('not-a-chart' as ChartType)} />, {
      wrapper: withVisibleErrorText,
    });

    expect(screen.getByLabelText('error-box')).toHaveTextContent(
      'Unexpected chart type: not-a-chart',
    );
    expect(screen.queryByText(/Unsupported widget type/)).toBeNull();
  });

  it('is the chart of its type, rendered with no provider ancestor at all', async () => {
    render(<Chart {...chartPropsOf('line')} />);

    expect(await screen.findByTestId('chart-root')).toBeTruthy();
  });
});

describe('the registry the public Chart resolves its body in', () => {
  /** The built-in definitions without the one for `key`, as an app that narrows them would hold. */
  const definitionsWithout = (key: string): InternalWidgetDefinitions =>
    new Map([...BUILT_IN_WIDGET_DEFINITIONS].filter(([definitionKey]) => definitionKey !== key));

  const renderWithoutLineDefinition = (chartType: ChartType) =>
    render(<Chart {...chartPropsOf(chartType)} />, {
      wrapper: ({ children }) =>
        withVisibleErrorText({
          children: (
            <WidgetDefinitionRegistryProvider internalDefinitions={definitionsWithout('line')}>
              {children}
            </WidgetDefinitionRegistryProvider>
          ),
        }),
    });

  it('is the registry of the provider it renders under, which the default mount never shadows', () => {
    renderWithoutLineDefinition('line');

    expect(screen.getByLabelText('error-box')).toHaveTextContent('Unexpected chart type: line');
  });

  it('serves the chart types that provider does hold', async () => {
    renderWithoutLineDefinition('column');

    expect(await screen.findByTestId('chart-root')).toBeTruthy();
  });
});

// A typed chart is bound to its chart type statically, so it renders that type's body directly and
// asks no registry; `Chart` is bound at runtime and resolves its body in the nearest one. The pair
// is what tells the two bindings apart.
describe('a typed chart under a registry whose definitions omit its chart type', () => {
  const renderUnderPivotOnlyRegistry = (ui: ReactElement) =>
    render(ui, {
      wrapper: ({ children }) =>
        withVisibleErrorText({
          children: (
            <WidgetDefinitionRegistryProvider
              internalDefinitions={
                new Map([...BUILT_IN_WIDGET_DEFINITIONS].filter(([key]) => key === 'pivot'))
              }
            >
              {children}
            </WidgetDefinitionRegistryProvider>
          ),
        }),
    });

  it('renders its chart, since it never asks the registry', async () => {
    renderUnderPivotOnlyRegistry(<LineChart dataSet={dataSet} dataOptions={chartDataOptions} />);

    expect(await screen.findByTestId('chart-root')).toBeTruthy();
  });

  it('throws errors.unexpectedChartType for a Chart of the same chart type', () => {
    renderUnderPivotOnlyRegistry(<Chart {...chartPropsOf('line')} />);

    expect(screen.getByLabelText('error-box')).toHaveTextContent('Unexpected chart type: line');
  });
});

describe('a Chart of the table chart type', () => {
  // The table type with chart data options: `ChartProps` is not a discriminated union, so a typed
  // caller reaches it. `Chart` no longer checks for `columns`, so it fails as `Table` fails.
  const tableTypeWithChartDataOptions = chartPropsOf('table');

  const errorOf = (onError: ReturnType<typeof vi.fn>) => onError.mock.calls[0];

  it('fails exactly as Table fails with the same props, under the component name Table', async () => {
    vi.mocked(trackProductEvent).mockClear();
    const chartOnError = renderWithErrorBoundary(<Chart {...tableTypeWithChartDataOptions} />);
    await waitFor(() => expect(chartOnError).toHaveBeenCalled());
    const chartSdkErrors = sdkErrorComponents();

    const tableOnError = renderWithErrorBoundary(
      <Table {...(tableTypeWithChartDataOptions as unknown as TableProps)} />,
    );
    await waitFor(() => expect(tableOnError).toHaveBeenCalled());

    // `Table` guards its own boundary with a translatable error, so `Chart` must surface that very
    // error rather than a raw `TypeError` from somewhere deeper in the table.
    expect(errorOf(chartOnError)[0]).toBeInstanceOf(TranslatableError);
    expect((errorOf(chartOnError)[0] as TranslatableError).key).toBe('errors.tableNoColumns');

    // The message is whatever `Table` throws for these props, compared and not spelled out.
    expect((errorOf(chartOnError)[0] as Error).message).toBe(
      (errorOf(tableOnError)[0] as Error).message,
    );
    expect(errorOf(chartOnError)[1]).toMatchObject({ componentName: 'Table' });
    expect(errorOf(tableOnError)[1]).toMatchObject({ componentName: 'Table' });
    expect(chartSdkErrors).toEqual(['Table']);
  });

  it('still reports a missing Sisense context as Chart, before any body renders', async () => {
    const onError = renderWithErrorBoundary(
      <Chart chartType="table" dataSet="Sample ECommerce" dataOptions={{ columns: [] }} />,
      false,
    );

    await waitFor(() => expect(onError).toHaveBeenCalled());
    expect((errorOf(onError)[0] as Error).message).toBe(
      new TranslatableError('errors.chartNoSisenseContext').message,
    );
    expect(errorOf(onError)[1]).toMatchObject({ componentName: 'Chart' });
  });
});
