/** @vitest-environment jsdom */
// The chart-table toggle swaps the widget's chart type, so the host resolves a different body in
// the registry. What that costs is pinned here: the body and its decorators remount, the host
// does not, and the body's own component-init tracking stays suppressed under the host.
import { type ReactNode, useEffect } from 'react';

import { trackProductEvent } from '@sisense/sdk-tracking';
import { act, render } from '@testing-library/react';

import { MockedSisenseContextProvider } from '@/__test-helpers__';
import * as DM from '@/__test-helpers__/sample-ecommerce';
import { useChartTableToggle } from '@/domains/widgets/chart-table-toggle/use-chart-table-toggle';
import {
  eraseWidgetDefinition,
  type InternalWidgetDefinitions,
  type VisualizationLikeProps,
  WidgetDefinitionRegistryProvider,
} from '@/domains/widgets/widget-definitions';
import { UNKNOWN_WIDGET_ABILITIES } from '@/domains/widgets/widget-identity';
import { asSisenseComponent } from '@/infra/decorators/component-decorators/as-sisense-component';

import { ChartWidget } from './chart-widget';
import type { ChartWidgetProps } from './types';

vi.mock('@sisense/sdk-tracking');
vi.stubGlobal('__PACKAGE_VERSION__', 'unit-test-version');
// The download hooks translate the data options eagerly; they contribute header items only.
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

const bodyMounts = vi.fn();
const bodyUnmounts = vi.fn();

/**
 * A decorated body no module imports, so only the registry can supply it. It carries the same
 * decorators a real body does, so its component-init tracking is counted like a real body's.
 *
 * @param componentName - The tracking name of the stand-in body.
 * @returns The decorated stand-in body.
 */
const stubBody = (componentName: string) =>
  asSisenseComponent({ componentName })((_props: VisualizationLikeProps) => {
    useEffect(() => {
      bodyMounts(componentName);
      return () => bodyUnmounts(componentName);
    }, []);
    return <div data-testid={componentName} />;
  });

const COLUMN_BODY = 'StubColumnBody';
const TABLE_BODY = 'StubTableBody';

const internalDefinitions: InternalWidgetDefinitions = new Map(
  (
    [
      ['column', COLUMN_BODY],
      ['table', TABLE_BODY],
    ] as const
  ).map(([key, componentName]) => [
    key,
    eraseWidgetDefinition({
      key,
      displayName: key,
      abilities: UNKNOWN_WIDGET_ABILITIES,
      visualization: { Component: stubBody(componentName) },
    }),
  ]),
);

const Wrapper = ({ children }: { children: ReactNode }) => (
  <MockedSisenseContextProvider>
    <WidgetDefinitionRegistryProvider internalDefinitions={internalDefinitions}>
      {children}
    </WidgetDefinitionRegistryProvider>
  </MockedSisenseContextProvider>
);

const captured: { showTable?: (next: boolean) => void } = {};

/** A chart widget with the in-memory chart-table toggle applied, as a host app wires it. */
const TogglingChartWidget = (props: ChartWidgetProps) => {
  const { applyOverride, setIsTableView } = useChartTableToggle(props.chartType, {
    dataOptions: props.dataOptions,
  });
  useEffect(() => {
    captured.showTable = setIsTableView;
  }, [setIsTableView]);
  return <ChartWidget {...applyOverride(props)} />;
};

/** Event types recorded for a tracking action, in call order. */
const trackedNames = (action: 'sdkWidgetInit' | 'sdkComponentInit'): string[] =>
  vi
    .mocked(trackProductEvent)
    .mock.calls.filter((args) => args[0] === action)
    .map((args) => {
      const payload = args[1] as { componentName?: string; widgetName?: string };
      return payload.componentName ?? payload.widgetName ?? '';
    });

/** Lets the tracking effects settle; they fire in a promise. */
const flushTracking = () => act(async () => {});

const dataOptions = {
  category: [DM.Commerce.Gender],
  value: [DM.Commerce.Revenue],
  breakBy: [],
};

const showTable = (next: boolean) => {
  const setIsTableView = captured.showTable;
  if (!setIsTableView) throw new Error('The toggle did not reach the test');
  act(() => setIsTableView(next));
};

describe('ChartWidget under the chart-table toggle', () => {
  beforeEach(() => {
    vi.mocked(trackProductEvent).mockReset();
    vi.mocked(trackProductEvent).mockResolvedValue(undefined);
    bodyMounts.mockClear();
    bodyUnmounts.mockClear();
    captured.showTable = undefined;
  });

  it('remounts the body, not the host, and tracks the widget once', async () => {
    render(
      <TogglingChartWidget
        chartType="column"
        dataSource={DM.DataSource}
        dataOptions={dataOptions}
      />,
      { wrapper: Wrapper },
    );
    await flushTracking();

    expect(bodyMounts.mock.calls.map(([name]) => name)).toEqual([COLUMN_BODY]);
    expect(trackedNames('sdkWidgetInit')).toEqual(['column']);

    showTable(true);
    await flushTracking();

    // The toggle swaps the body: the table body mounts and the column body is torn down.
    expect(bodyMounts.mock.calls.map(([name]) => name)).toEqual([COLUMN_BODY, TABLE_BODY]);
    expect(bodyUnmounts.mock.calls.map(([name]) => name)).toEqual([COLUMN_BODY]);
    // The host is not remounted, so it does not count a second widget init.
    expect(trackedNames('sdkWidgetInit')).toEqual(['column']);

    showTable(false);
    await flushTracking();

    expect(bodyMounts.mock.calls.map(([name]) => name)).toEqual([
      COLUMN_BODY,
      TABLE_BODY,
      COLUMN_BODY,
    ]);
    expect(trackedNames('sdkWidgetInit')).toEqual(['column']);
  });

  it('keeps the nested component-init tracking of the body suppressed across the toggle', async () => {
    render(
      <TogglingChartWidget
        chartType="column"
        dataSource={DM.DataSource}
        dataOptions={dataOptions}
      />,
      { wrapper: Wrapper },
    );
    await flushTracking();

    showTable(true);
    await flushTracking();

    const names = trackedNames('sdkComponentInit');
    expect(names).toContain('ChartWidget');
    expect(names).not.toContain(COLUMN_BODY);
    expect(names).not.toContain(TABLE_BODY);
  });
});
