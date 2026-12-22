// Mocks the shared chart body — the body every chart type's definition renders, and the one a
// widget host draws — and provides a way to access the rendered charts. Use this to simulate user
// interactions with the chart while the actual chart body is mocked.
import type { FunctionComponent } from 'react';

import type { ChartProps } from '@/props';

import { RenderedChartModel } from './rendered-chart-model';

export type ChartMocksManager = {
  /**
   * Replace the actual chart body with a mocked version.
   */
  mockChartComponent: () => void;
  /**
   * Restore the actual chart body.
   */
  unmockChartComponent: () => void;
  /**
   * List of models of rendered charts.
   * Use these models to simulate user interactions with the rendered charts.
   */
  renderedCharts: RenderedChartModel[];
  /**
   * Clear all rendered charts from the mocks.
   */
  clearMocks: () => void;
};

const renderedCharts: RenderedChartModel[] = [];

const mockingConfig = {
  shouldChartBeMocked: false,
};

vi.mock('@/domains/visualizations/components/chart/chart-body', async () => {
  const actualModule = await vi.importActual<
    typeof import('@/domains/visualizations/components/chart/chart-body')
  >('@/domains/visualizations/components/chart/chart-body');

  return {
    ...actualModule,
    // Each chart type's definition builds its body once, at module load, so the real body is built
    // once here too and the mocking switch is read per render.
    asChartBody: (manifest: Parameters<typeof actualModule.asChartBody>[0]) => {
      const ActualBody = actualModule.asChartBody(manifest) as unknown as FunctionComponent<
        Record<string, unknown>
      >;
      return (props: Record<string, unknown>) => {
        if (!mockingConfig.shouldChartBeMocked) {
          return ActualBody(props); // Use the actual chart body
        }
        const chartProps = { ...props, chartType: manifest.chartType } as unknown as ChartProps;
        const chartModel = new RenderedChartModel(
          chartProps,
          `Chart_${renderedCharts.length} (${chartProps.chartType})`,
        );
        renderedCharts.push(chartModel);
        return chartModel.render();
      };
    },
  };
});

const mockChartComponent = () => {
  clearMocks();
  mockingConfig.shouldChartBeMocked = true;
};

const unmockChartComponent = () => {
  mockingConfig.shouldChartBeMocked = false;
};

const clearMocks = () => {
  renderedCharts.splice(0, renderedCharts.length);
};

export const chartMocksManager: ChartMocksManager = {
  mockChartComponent,
  unmockChartComponent,
  clearMocks,
  renderedCharts,
};
