/**
 * `useSyncedData` drives when a chart's `onDataReady`, `onBeforeRender` and `onReady` run, for
 * every chart type. These tests pin their order and counts through a whole chart: a first load,
 * a query change and a refresh, and explicit data that changes.
 */
import type { Data, Filter } from '@sisense/sdk-data';
import { filterFactory, measureFactory } from '@sisense/sdk-data';
import { render, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';

import * as jaqlTrend from '@/__mocks__/data/mock-jaql-trend.json';
import { mockToken, mockUrl, server } from '@/__mocks__/msw';
import * as DM from '@/__test-helpers__/sample-ecommerce';
import { Chart } from '@/domains/visualizations/components/chart/chart';
import type { HighchartsOptions } from '@/domains/visualizations/core/chart-options-processor/chart-options-service';
import { SisenseContextProvider } from '@/infra/contexts/sisense-context/sisense-context-provider';
import type { SisenseContextProviderProps } from '@/props';

const contextProviderProps: SisenseContextProviderProps = {
  url: mockUrl,
  token: mockToken,
  defaultDataSource: 'Sample ECommerce',
  appConfig: {
    queryCacheConfig: { enabled: false },
    trackingConfig: { enabled: false },
  },
};

/** The trend fixture without its trend column, its costs scaled to tell the loads apart. */
const jaqlResponse = (scale: number) => ({
  ...jaqlTrend,
  headers: jaqlTrend.headers.slice(0, 2),
  metadata: jaqlTrend.metadata.slice(0, 2),
  values: jaqlTrend.values.map(([month, cost]) => {
    const scaled = Number(cost.data) * scale;
    return [month, { data: scaled, text: String(scaled) }];
  }),
});

describe('useSyncedData: chart callbacks', () => {
  let log: string[];
  let requests: number;

  const callbacks = () => ({
    onDataReady: (data: Data) => {
      log.push('onDataReady');
      return data;
    },
    onBeforeRender: (options: HighchartsOptions) => {
      log.push('onBeforeRender');
      return options;
    },
    onReady: () => {
      log.push('onReady');
    },
  });

  beforeEach(() => {
    log = [];
    requests = 0;
    server.resetHandlers();
    server.use(
      http.post('*/api/datasources/:dataSource/jaql', () => {
        requests += 1;
        return HttpResponse.json(jaqlResponse(requests));
      }),
    );
  });

  describe('with a data source', () => {
    const handlers = callbacks();
    const chart = (props: { filters?: Filter[]; refreshCounter?: number }) => (
      <SisenseContextProvider {...contextProviderProps}>
        <Chart
          dataSet={DM.DataSource}
          chartType={'column'}
          dataOptions={{
            category: [DM.Commerce.Date.Months],
            value: [measureFactory.sum(DM.Commerce.Cost, 'Cost')],
            breakBy: [],
          }}
          filters={props.filters}
          refreshCounter={props.refreshCounter}
          {...handlers}
        />
      </SisenseContextProvider>
    );

    it('runs the callbacks once per load, in order', async () => {
      const { rerender } = render(chart({}));
      await waitFor(() => expect(log).toContain('onReady'));
      const firstLoad = [...log];

      log.length = 0;
      rerender(chart({ filters: [filterFactory.members(DM.Commerce.Gender, ['Male'])] }));
      await waitFor(() => expect(log).toContain('onReady'));
      const queryChange = [...log];

      log.length = 0;
      rerender(
        chart({
          filters: [filterFactory.members(DM.Commerce.Gender, ['Male'])],
          refreshCounter: 1,
        }),
      );
      await waitFor(() => expect(log).toContain('onReady'));
      const refresh = [...log];

      expect({ firstLoad, queryChange, refresh, requests }).toEqual({
        firstLoad: ['onDataReady', 'onBeforeRender', 'onReady'],
        // the commit that receives the new props still draws the previous data, before the
        // query for the new props has even started
        queryChange: ['onBeforeRender', 'onDataReady', 'onBeforeRender', 'onReady'],
        refresh: ['onBeforeRender', 'onDataReady', 'onBeforeRender', 'onReady'],
        requests: 3,
      });
    });
  });

  describe('with explicit data', () => {
    const handlers = callbacks();
    const data = (revenueScale: number): Data => ({
      columns: [
        { name: 'Years', type: 'string' },
        { name: 'Revenue', type: 'number' },
      ],
      rows: [
        ['2010', 10 * revenueScale],
        ['2011', 20 * revenueScale],
      ],
    });
    const chart = (dataSet: Data) => (
      <SisenseContextProvider {...contextProviderProps}>
        <Chart
          dataSet={dataSet}
          chartType={'column'}
          dataOptions={{
            category: [{ name: 'Years', type: 'string' }],
            value: [{ name: 'Revenue', aggregation: 'sum' }],
            breakBy: [],
          }}
          {...handlers}
        />
      </SisenseContextProvider>
    );

    it('runs the callbacks once per data set, in order, without a request', async () => {
      const { rerender } = render(chart(data(1)));
      await waitFor(() => expect(log).toContain('onReady'));
      const firstData = [...log];

      log.length = 0;
      rerender(chart(data(2)));
      await waitFor(() => expect(log).toContain('onDataReady'));
      await waitFor(() =>
        expect(log.filter((entry) => entry === 'onBeforeRender')).toHaveLength(2),
      );
      const nextData = [...log];

      expect({ firstData, nextData, requests }).toEqual({
        firstData: ['onDataReady', 'onBeforeRender', 'onReady'],
        // the commit that receives the new data set still draws the previous data; readiness
        // has no falling edge without a query, so `onReady` does not repeat
        nextData: ['onBeforeRender', 'onDataReady', 'onBeforeRender'],
        requests: 0,
      });
    });
  });
});
