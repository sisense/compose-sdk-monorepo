/** @vitest-environment jsdom */
// Characterization of the props `ChartWidget` passes to its body, one case per built-in chart
// type. Written against the host before it started taking its body from the widget definition
// registry, and kept agnostic of where the body comes from: one spy stands in both for the
// `Chart` dispatcher the host used to import and for the body of every chart type's definition,
// so the same assertions hold before and after the switch.
import type { ReactElement, ReactNode } from 'react';

import { measureFactory } from '@sisense/sdk-data';
import { render } from '@testing-library/react';

import * as DM from '@/__test-helpers__/sample-ecommerce';
import { BUILT_IN_WIDGETS } from '@/domains/widgets/built-in-widgets';
import { BUILT_IN_CHART_TYPES } from '@/domains/widgets/built-in-widgets/__test-helpers__/chart-types';
import {
  eraseWidgetDefinition,
  type InternalWidgetDefinitions,
  type VisualizationLikeProps,
  WidgetDefinitionRegistryProvider,
} from '@/domains/widgets/widget-definitions';
import { abilitiesOfKey, UNKNOWN_WIDGET_ABILITIES } from '@/domains/widgets/widget-identity';
import { getDataOptionsMapping } from '@/domains/widgets/widget-metadata/data-options-mapping';
import type { DataPanelInput } from '@/domains/widgets/widget-metadata/types';
import type { ClientApplication } from '@/infra/app/types';
import { MenuProvider } from '@/infra/contexts/menu-provider/menu-provider';
import { useSisenseContextMock } from '@/infra/contexts/sisense-context/__mocks__/sisense-context';
import type { SisenseContextPayload } from '@/infra/contexts/sisense-context/sisense-context';
import type { ChartType } from '@/types';

import { ChartWidget } from './chart-widget';
import type { ChartWidgetProps } from './types';

/** Stand-in body props: what a definition's body must accept, read back as a plain record. */
type StubBodyProps = VisualizationLikeProps & Record<string, unknown>;

const { bodyMock } = vi.hoisted(() => ({
  bodyMock: vi.fn((_props: StubBodyProps) => null),
}));

vi.mock('@/infra/contexts/sisense-context/sisense-context');
// The shared chart body every chart type's definition builds. Each definition's body is stubbed
// with the same spy below, so a case records one call either way.
vi.mock('@/domains/visualizations/components/chart/chart-body', () => ({
  asChartBody: () => bodyMock,
}));
// The download hooks translate the data options eagerly, which the bare per-type data options
// below do not satisfy; they contribute header items only and no body prop.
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

/**
 * One definition per chart type, each holding the same spy as its body: the registry supplies a
 * body for every key the host can look up, and none of them is a real visualization.
 */
const internalDefinitions: InternalWidgetDefinitions = new Map(
  BUILT_IN_CHART_TYPES.map((chartType) => [
    chartType,
    eraseWidgetDefinition({
      key: chartType,
      displayName: chartType,
      abilities: UNKNOWN_WIDGET_ABILITIES,
      visualization: { Component: bodyMock },
    }),
  ]),
);

const RegistryWrapper = ({ children }: { children: ReactNode }) => (
  <WidgetDefinitionRegistryProvider internalDefinitions={internalDefinitions}>
    <MenuProvider>{children}</MenuProvider>
  </WidgetDefinitionRegistryProvider>
);

const renderWidget = (ui: ReactElement) => render(ui, { wrapper: RegistryWrapper });

const lastBodyProps = (): StubBodyProps => {
  const calls = bodyMock.mock.calls;
  return calls[calls.length - 1]?.[0];
};

const contextMock = (): SisenseContextPayload => ({
  app: {
    defaultDataSource: DM.DataSource,
    settings: {
      trackingConfig: { enabled: false },
      accessibilityConfig: { enabled: false },
    },
  } as unknown as ClientApplication,
  tracking: { packageName: 'test', enabled: false },
  isInitialized: true,
  errorBoundary: { showErrorBox: true },
});

/** One item for a slot: a measure, a date dimension or a plain dimension, by what it accepts. */
const slotItem = (input: DataPanelInput): unknown => {
  if (input.type === 'measure') return measureFactory.sum(DM.Commerce.Revenue);
  return input.dataTypes?.includes('datetime') ? DM.Commerce.Date.Days : DM.Commerce.Gender;
};

/**
 * The data options of a chart type, shaped by its own slots and filled with one item each: the
 * host forwards them untouched, so the shape is what distinguishes one type's case from another's.
 *
 * @param chartType - The built-in chart type.
 * @returns The data options of that chart type.
 */
const dataOptionsOf = (chartType: ChartType): ChartWidgetProps['dataOptions'] => {
  const widget = BUILT_IN_WIDGETS[chartType];
  const inputs = widget.dataPanel?.config?.inputs ?? [];
  return getDataOptionsMapping(widget).toDataOptions({
    slots: Object.fromEntries(inputs.map((input) => [input.name, [slotItem(input)]])),
    settings: {},
  });
};

/** Split by the auto-height ability, so neither case asserts inside a conditional. */
const AUTO_HEIGHT_CHART_TYPES = BUILT_IN_CHART_TYPES.filter(
  (chartType) => abilitiesOfKey(chartType).layout.autoHeight,
);
const FIXED_HEIGHT_CHART_TYPES = BUILT_IN_CHART_TYPES.filter(
  (chartType) => !abilitiesOfKey(chartType).layout.autoHeight,
);

describe('ChartWidget body props per chart type (characterization)', () => {
  beforeEach(() => {
    // The body spy is shared across cases, and the assertions read its last call.
    vi.clearAllMocks();
    useSisenseContextMock.mockReturnValue(contextMock());
  });

  it('splits every built-in chart type over the two auto-height cases', () => {
    expect(AUTO_HEIGHT_CHART_TYPES.length).toBeGreaterThan(0);
    expect(FIXED_HEIGHT_CHART_TYPES.length).toBeGreaterThan(0);
    expect(AUTO_HEIGHT_CHART_TYPES.length + FIXED_HEIGHT_CHART_TYPES.length).toBe(
      BUILT_IN_CHART_TYPES.length,
    );
  });

  it.each(BUILT_IN_CHART_TYPES)('passes the body props of a %s widget', (chartType) => {
    const dataOptions = dataOptionsOf(chartType);
    const widgetProps: ChartWidgetProps = {
      chartType,
      dataOptions,
      title: 'A widget',
      // The drilldown hook always hands the body a `filters` prop, set or not.
      filters: [],
      styleOptions: { width: 400, height: 300, header: { hidden: false } },
    };

    renderWidget(<ChartWidget {...widgetProps} />);
    const bodyProps = lastBodyProps();

    expect(bodyMock).toHaveBeenCalled();
    expect(Object.keys(bodyProps).sort()).toEqual(
      [
        ...Object.keys(widgetProps),
        'dataSet',
        'refreshCounter',
        'onHeightChange',
        'onDataPointClick',
        'onDataPointContextMenu',
        'onDataPointsSelected',
        'onBeforeRender',
      ].sort(),
    );
    expect(bodyProps).toMatchObject({
      chartType,
      dataOptions,
      title: 'A widget',
      // The app's default data source, since the widget sets none.
      dataSet: DM.DataSource,
      // Width and height size the container, not the body.
      styleOptions: { header: { hidden: false } },
      refreshCounter: 0,
    });
    expect(bodyProps.styleOptions).not.toHaveProperty('width');
    expect(bodyProps.styleOptions).not.toHaveProperty('height');
  });

  it.each(AUTO_HEIGHT_CHART_TYPES)(
    'gives a %s widget an onHeightChange handler, since its type offers auto height',
    (chartType) => {
      renderWidget(
        <ChartWidget
          chartType={chartType}
          dataOptions={dataOptionsOf(chartType)}
          styleOptions={{ isAutoHeight: true }}
        />,
      );

      expect(lastBodyProps().onHeightChange).toEqual(expect.any(Function));
    },
  );

  it.each(FIXED_HEIGHT_CHART_TYPES)(
    'gives a %s widget no onHeightChange handler, since its type has no auto height',
    (chartType) => {
      renderWidget(
        <ChartWidget
          chartType={chartType}
          dataOptions={dataOptionsOf(chartType)}
          styleOptions={{ isAutoHeight: true }}
        />,
      );

      expect(lastBodyProps().onHeightChange).toBeUndefined();
    },
  );
});
