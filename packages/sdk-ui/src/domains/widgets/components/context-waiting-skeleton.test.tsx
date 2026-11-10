import type { ReactElement } from 'react';

import { render, screen } from '@testing-library/react';

import * as DM from '@/__test-helpers__/sample-ecommerce';
import { Chart } from '@/domains/visualizations/components/chart';
import { ChartWidget } from '@/domains/widgets/components/chart-widget';
import { PivotTableWidget } from '@/domains/widgets/components/pivot-table-widget';
import { SisenseContext } from '@/infra/contexts/sisense-context/sisense-context';
import type { ChartType } from '@/types';

/**
 * Renders the element while the Sisense context waits for its app.
 *
 * @param element - The element to render.
 * @returns The render result.
 */
const renderWhileAppLoads = (element: ReactElement) =>
  render(
    <SisenseContext.Provider
      value={{
        isInitialized: true,
        app: undefined,
        tracking: { enabled: false, packageName: 'sdk-ui' },
        errorBoundary: { showErrorBox: true },
      }}
    >
      {element}
    </SisenseContext.Provider>,
  );

const skeletonVariant = () => screen.getByRole('status').getAttribute('data-variant');

const chartDataOptions = { category: [DM.Commerce.AgeRange], value: [], breakBy: [] };

describe('the skeleton shown while the Sisense context waits for its app', () => {
  it.each<[ChartType, string]>([
    ['pie', 'pie'],
    ['bar', 'bars'],
    ['table', 'table'],
  ])('is the manifest skeleton of a %s Chart', (chartType, variant) => {
    renderWhileAppLoads(
      <Chart chartType={chartType} dataSet={DM.DataSource} dataOptions={chartDataOptions} />,
    );

    expect(skeletonVariant()).toBe(variant);
  });

  it('is the generic skeleton of a Chart with an unknown chart type', () => {
    renderWhileAppLoads(
      <Chart
        chartType={'unknown-type' as ChartType}
        dataSet={DM.DataSource}
        dataOptions={chartDataOptions}
      />,
    );

    expect(skeletonVariant()).toBe('generic');
  });

  it('is the manifest skeleton of a ChartWidget', () => {
    renderWhileAppLoads(
      <ChartWidget chartType="treemap" dataSource={DM.DataSource} dataOptions={chartDataOptions} />,
    );

    expect(skeletonVariant()).toBe('treemap');
  });

  it('is the pivot skeleton of a PivotTableWidget', () => {
    renderWhileAppLoads(
      <PivotTableWidget
        dataSource={DM.DataSource}
        dataOptions={{ rows: [DM.Commerce.AgeRange] }}
      />,
    );

    expect(skeletonVariant()).toBe('pivot');
  });
});
