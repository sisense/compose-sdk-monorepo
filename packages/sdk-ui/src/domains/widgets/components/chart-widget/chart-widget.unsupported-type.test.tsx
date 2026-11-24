/** @vitest-environment jsdom */
// What the host renders when it resolves no body, with its own header features running. The other
// host suites stub the download hooks, which hid both ways a body can be missing: a chart-family
// key the registry holds no definition for, and a chart type that names no chart at all. Both end
// in the unsupported widget box, inside the host's own chrome.
//
// Nothing is mocked here beyond the Sisense context value, so the host runs its real hooks —
// including the download hooks, which translate the widget's data options during render.
import type { ReactNode } from 'react';

import { render, screen } from '@testing-library/react';

import { setupI18nMock } from '@/__test-helpers__';
import * as DM from '@/__test-helpers__/sample-ecommerce';
import {
  type InternalWidgetDefinitions,
  WidgetDefinitionRegistryProvider,
} from '@/domains/widgets/widget-definitions';
import { BUILT_IN_WIDGET_DEFINITIONS } from '@/domains/widgets/widget-definitions/built-in-definitions';
import type { ClientApplication } from '@/infra/app/types';
import { MenuProvider } from '@/infra/contexts/menu-provider/menu-provider';
import {
  SisenseContext,
  type SisenseContextPayload,
} from '@/infra/contexts/sisense-context/sisense-context';
import type { ChartType } from '@/types';

import { ChartWidget } from './chart-widget';

setupI18nMock();

// The real context, not a mocked `useSisenseContext`: `ErrorTracker` reads it through
// `static contextType`, so a mocked module would leave it undefined and replace the error under
// test with a `TypeError` from the tracker.
const contextValue: SisenseContextPayload = {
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
};

const wrapperWith = (definitions: InternalWidgetDefinitions) =>
  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <SisenseContext.Provider value={contextValue}>
        <WidgetDefinitionRegistryProvider internalDefinitions={definitions}>
          <MenuProvider>{children}</MenuProvider>
        </WidgetDefinitionRegistryProvider>
      </SisenseContext.Provider>
    );
  };

/** The built-in definitions without the one for `key`, so that key resolves to no body. */
const definitionsWithout = (key: string): InternalWidgetDefinitions =>
  new Map([...BUILT_IN_WIDGET_DEFINITIONS].filter(([definitionKey]) => definitionKey !== key));

const dataOptions = {
  category: [DM.Commerce.Gender],
  value: [DM.Commerce.Revenue],
  breakBy: [],
};

const renderWidget = (chartType: string, definitions = BUILT_IN_WIDGET_DEFINITIONS) =>
  render(
    <ChartWidget
      chartType={chartType as ChartType}
      dataSource={DM.DataSource}
      dataOptions={dataOptions}
    />,
    { wrapper: wrapperWith(definitions) },
  );

// An untyped caller (JavaScript, Angular, Vue) can pass any string; `'pivot'` and `'text'` are
// built-in keys of other families, `'no-such-chart'` is no key at all.
const NON_CHART_TYPES = ['no-such-chart', 'pivot', 'text'] as const;

describe('ChartWidget with no body to render', () => {
  it('reaches the unsupported widget box for a chart key the registry holds no definition for', () => {
    renderWidget('column', definitionsWithout('column'));

    expect(screen.getByLabelText('error-box')).toHaveTextContent('Unsupported widget type: column');
  });

  it.each(NON_CHART_TYPES)(
    'renders the unsupported widget box for %s, which names no chart',
    (chartType) => {
      renderWidget(chartType);

      const box = screen.getByLabelText('error-box');
      expect(box).toHaveTextContent(`Unsupported widget type: ${chartType}`);
      // The data options translator rejects such a chart type; the download hooks must not ask it
      // during the render, or its throw would replace the whole widget with an error box.
      expect(box).not.toHaveTextContent('Unexpected chart type');
    },
  );

  // The Excel hook translates only when its action is enabled, so the CSV hook alone would hide a
  // regression there.
  it.each(NON_CHART_TYPES)(
    'renders the unsupported widget box for %s with the downloads enabled',
    (chartType) => {
      render(
        <ChartWidget
          chartType={chartType as ChartType}
          dataSource={DM.DataSource}
          dataOptions={dataOptions}
          id="widget-1"
          config={{
            actions: { downloadCsv: { enabled: true }, downloadExcel: { enabled: true } },
          }}
        />,
        { wrapper: wrapperWith(BUILT_IN_WIDGET_DEFINITIONS) },
      );

      const box = screen.getByLabelText('error-box');
      expect(box).toHaveTextContent(`Unsupported widget type: ${chartType}`);
      expect(box).not.toHaveTextContent('Unexpected chart type');
    },
  );
});
