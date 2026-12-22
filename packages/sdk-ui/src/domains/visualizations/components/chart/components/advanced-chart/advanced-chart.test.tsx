import { useRef } from 'react';

import { measureFactory } from '@sisense/sdk-data';
import { render, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';

import * as jaqlForecast from '@/__mocks__/data/mock-jaql-forecast.json';
import * as jaqlTrend from '@/__mocks__/data/mock-jaql-trend.json';
import { mockToken, mockUrl, server } from '@/__mocks__/msw';
import * as DM from '@/__test-helpers__/sample-ecommerce';
import {
  useWidgetErrorsAndWarnings,
  WidgetErrorsAndWarningsProvider,
} from '@/domains/widgets/shared/widget-errors-and-warnings-context';
import type { HighchartsOptions, SisenseContextProviderProps } from '@/index';
import { Chart } from '@/index';
import { SisenseContextProvider } from '@/infra/contexts/sisense-context/sisense-context-provider';

const contextProviderProps: SisenseContextProviderProps = {
  url: mockUrl,
  token: mockToken,
  defaultDataSource: 'Sample ECommerce',
  appConfig: {
    queryCacheConfig: { enabled: false },
    trackingConfig: { enabled: false },
  },
};

/**
 * Reads the titles of a JAQL request's metadata items. Narrows rather than casts: a request whose
 * `metadata` is not a list of JAQL items is a broken request, and the test should name it instead
 * of throwing inside `.map`.
 */
const queriedTitlesOf = (body: unknown): string[] => {
  const fieldOf = (value: unknown, key: string): unknown =>
    typeof value === 'object' && value !== null && key in value
      ? (value as Record<string, unknown>)[key]
      : undefined;
  const metadata = fieldOf(body, 'metadata');
  if (!Array.isArray(metadata)) {
    throw new Error(`the JAQL request has no metadata list (metadata is ${typeof metadata})`);
  }
  return metadata.map((item: unknown) => {
    const title = fieldOf(fieldOf(item, 'jaql'), 'title');
    return typeof title === 'string' ? title : '';
  });
};

describe('Advanced Charts', () => {
  beforeEach(() => {
    server.resetHandlers();
  });
  // Heavier than the trend-only case; under CI coverage the default 5s budget is tight.
  it('should render forecast trend combo chart', async () => {
    server.use(
      http.post('*/api/datasources/:dataSource/jaql', () => HttpResponse.json(jaqlForecast)),
    );

    let preparedHighchartsOptions: HighchartsOptions | undefined;

    const { findByTestId } = render(
      <SisenseContextProvider {...contextProviderProps}>
        <Chart
          dataSet={DM.DataSource}
          chartType={'line'}
          dataOptions={{
            category: [DM.Commerce.Date.Months],
            value: [
              {
                column: measureFactory.sum(DM.Commerce.Revenue, 'Total Revenue'),
                forecast: {
                  forecastHorizon: 6,
                },
              },
              {
                column: measureFactory.sum(DM.Commerce.Cost, 'Total Cost'),
                forecast: {
                  forecastHorizon: 6,
                },
                trend: {
                  modelType: 'advancedSmoothing',
                },
              },
            ],
            breakBy: [],
          }}
          styleOptions={{ height: 600 }}
          onBeforeRender={(options: HighchartsOptions) => {
            preparedHighchartsOptions = options;
            return options;
          }}
        />
      </SisenseContextProvider>,
    );

    await waitFor(() => {
      expect(preparedHighchartsOptions).toBeDefined();
      expect(preparedHighchartsOptions).toMatchSnapshot();
    });

    expect(await findByTestId('chart-root')).toBeInTheDocument();
  }, 15000);

  it('should render trend chart', async () => {
    server.use(http.post('*/api/datasources/:dataSource/jaql', () => HttpResponse.json(jaqlTrend)));

    let preparedHighchartsOptions: HighchartsOptions | undefined;

    const { findByTestId } = render(
      <SisenseContextProvider {...contextProviderProps}>
        <Chart
          dataSet={DM.DataSource}
          chartType={'line'}
          dataOptions={{
            category: [DM.Commerce.Date.Months],
            value: [
              {
                column: measureFactory.sum(DM.Commerce.Cost, 'Cost'),
                trend: {
                  modelType: 'advancedSmoothing',
                },
              },
            ],
            breakBy: [],
          }}
          onBeforeRender={(options: HighchartsOptions) => {
            preparedHighchartsOptions = options;
            return options;
          }}
        />
      </SisenseContextProvider>,
    );

    await waitFor(() => {
      expect(preparedHighchartsOptions).toBeDefined();
      expect(preparedHighchartsOptions).toMatchSnapshot();
    });

    expect(await findByTestId('chart-root')).toBeInTheDocument();
  });
});

describe('Advanced chart: a query failure that is not an analytics-function failure', () => {
  /**
   * The advanced chart's own boundaries exist to retry without the failed analytics measures,
   * never to terminate an error. A failure the retry cannot fix belongs to the chart's own error
   * boundary, like any other chart failure.
   */
  const trendChart = (onReady?: () => void) => (
    <Chart
      dataSet={DM.DataSource}
      chartType={'line'}
      dataOptions={{
        category: [DM.Commerce.Date.Months],
        value: [
          {
            column: measureFactory.sum(DM.Commerce.Cost, 'Cost'),
            trend: { modelType: 'advancedSmoothing' },
          },
        ],
        breakBy: [],
      }}
      onReady={onReady}
    />
  );

  /** Reads the errors the chart writes into the widget errors context, for the header info button. */
  let contextErrors: string[] = [];
  const ErrorsProbe = () => {
    contextErrors = useWidgetErrorsAndWarnings().errors;
    return null;
  };
  /** Seeds the widget errors context before the chart mounts, as a previous render would have. */
  const SeedErrors = ({ messages }: { messages: string[] }) => {
    const { setErrors } = useWidgetErrorsAndWarnings();
    const seeded = useRef(false);
    if (!seeded.current) {
      seeded.current = true;
      setErrors(messages);
    }
    return null;
  };
  const withErrorsContext = (chart: JSX.Element) => (
    <WidgetErrorsAndWarningsProvider>
      <ErrorsProbe />
      {chart}
    </WidgetErrorsAndWarningsProvider>
  );

  beforeEach(() => {
    contextErrors = [];
    server.use(
      http.post('*/api/datasources/:dataSource/jaql', () =>
        HttpResponse.json({ error: true, details: 'query failed' }, { status: 500 }),
      ),
    );
  });

  it("reports it through the chart's own error boundary, and shows the standard error box", async () => {
    const onError = vi.fn();

    render(
      <SisenseContextProvider {...contextProviderProps} onError={onError}>
        {trendChart()}
      </SisenseContextProvider>,
    );

    await waitFor(() => expect(onError).toHaveBeenCalledTimes(1));
    expect(onError.mock.calls[0][1].componentName).toBe('Chart');
    expect(await screen.findByLabelText('error-box')).toBeInTheDocument();
  }, 15000);

  it('shows no error box when the host turned runtime errors off', async () => {
    const onError = vi.fn();

    render(
      <SisenseContextProvider {...contextProviderProps} showRuntimeErrors={false} onError={onError}>
        {trendChart()}
      </SisenseContextProvider>,
    );

    // the error still reaches the host; only the box is the host's to switch off
    await waitFor(() => expect(onError).toHaveBeenCalledTimes(1));
    expect(screen.queryByLabelText('error-box')).toBeNull();
  }, 15000);

  it("keeps the error messages in the widget's errors context for the header info button", async () => {
    render(
      <SisenseContextProvider {...contextProviderProps} showRuntimeErrors={false}>
        {withErrorsContext(trendChart())}
      </SisenseContextProvider>,
    );

    await waitFor(() => expect(contextErrors.length).toBeGreaterThan(0));
    expect(contextErrors[0]).toContain('500');
  }, 15000);

  it('keeps the retry failure in the errors context too, not only the first failure', async () => {
    // the first query fails validation of the trend measure, so the retry runs without it; the
    // retry then fails for an unrelated reason. The header info button lists both.
    const requestedMeasures: string[][] = [];
    server.use(
      http.post('*/api/datasources/:dataSource/jaql', async ({ request }) => {
        const first = requestedMeasures.length === 0;
        requestedMeasures.push(queriedTitlesOf(await request.json()));
        return HttpResponse.json({
          error: true,
          details: first
            ? 'BE#733473 More than 1 Function failed, aggregated failures: $trend_Cost is not supported'
            : 'the retry failed for its own reason',
        });
      }),
    );
    const onError = vi.fn();

    render(
      <SisenseContextProvider {...contextProviderProps} showRuntimeErrors={false} onError={onError}>
        {withErrorsContext(trendChart())}
      </SisenseContextProvider>,
    );

    // the retry failure still reaches the chart's own boundary, and the host, exactly once
    await waitFor(() => expect(onError).toHaveBeenCalledTimes(1));
    expect(onError.mock.calls[0][0].message).toContain('the retry failed for its own reason');
    expect(onError.mock.calls[0][1].componentName).toBe('Chart');
    // and both failures are listed for the header info button
    expect(contextErrors.join('\n')).toContain('$trend_Cost is not supported');
    expect(contextErrors.join('\n')).toContain('the retry failed for its own reason');
    // the retry is the point of the first boundary: it drops the measure the server named and
    // keeps the rest, so the two queries are not the same query twice
    expect(requestedMeasures).toHaveLength(2);
    expect(requestedMeasures[0]).toContain('$measure1_$trend_Cost');
    expect(requestedMeasures[1]).not.toContain('$measure1_$trend_Cost');
    expect(requestedMeasures[1]).toContain('$measure0_Cost');
  }, 15000);

  it('reports a render that throws undefined as the chart failing, not as a TypeError', async () => {
    // a boundary is handed the thrown value as it is; `undefined.toString()` would raise a
    // TypeError from the fallback render and send that to the host in place of the real failure
    server.use(http.post('*/api/datasources/:dataSource/jaql', () => HttpResponse.json(jaqlTrend)));
    const onError = vi.fn();

    render(
      <SisenseContextProvider {...contextProviderProps} onError={onError}>
        <Chart
          dataSet={DM.DataSource}
          chartType={'line'}
          dataOptions={{
            category: [DM.Commerce.Date.Months],
            value: [
              {
                column: measureFactory.sum(DM.Commerce.Cost, 'Cost'),
                trend: { modelType: 'advancedSmoothing' },
              },
            ],
            breakBy: [],
          }}
          onBeforeRender={() => {
            throw undefined;
          }}
        />
      </SisenseContextProvider>,
    );

    await waitFor(() => expect(onError).toHaveBeenCalledTimes(1));
    // `asError(undefined)` is `new Error(String(undefined))`, so the host gets exactly this
    expect(onError.mock.calls[0][0]).toBeInstanceOf(Error);
    expect(onError.mock.calls[0][0].message).toBe('undefined');
    expect(onError.mock.calls[0][1].componentName).toBe('Chart');
    expect(await screen.findByLabelText('error-box')).toBeInTheDocument();
  }, 15000);

  it('reports a thrown value that is not an Error once, without looping', async () => {
    // React hands a boundary whatever was thrown; a third party may throw a string
    server.use(http.post('*/api/datasources/:dataSource/jaql', () => HttpResponse.json(jaqlTrend)));
    const onError = vi.fn();

    render(
      <SisenseContextProvider {...contextProviderProps} onError={onError}>
        <Chart
          dataSet={DM.DataSource}
          chartType={'line'}
          dataOptions={{
            category: [DM.Commerce.Date.Months],
            value: [
              {
                column: measureFactory.sum(DM.Commerce.Cost, 'Cost'),
                trend: { modelType: 'advancedSmoothing' },
              },
            ],
            breakBy: [],
          }}
          onBeforeRender={() => {
            throw 'rendering blew up';
          }}
        />
      </SisenseContextProvider>,
    );

    await waitFor(() => expect(onError).toHaveBeenCalledTimes(1));
    expect(onError.mock.calls[0][0].message).toContain('rendering blew up');
    expect(onError.mock.calls[0][1].componentName).toBe('Chart');
  }, 15000);

  it('retries on a data change after a failure, with one new request and no second re-key', async () => {
    // The retry path Dmytro's review asked for: a failed query, then new `dataOptions` that
    // succeed. The mount guard must not swallow this retry — and must not add a request of its
    // own, which is what re-keying on a fresh mount used to do.
    let requests = 0;
    let failing = true;
    server.use(
      http.post('*/api/datasources/:dataSource/jaql', () => {
        requests += 1;
        // One declared body type for both branches: msw infers the response type from the
        // resolver, and a union of the error body and the JAQL fixture does not type-check.
        const body: Record<string, unknown> = failing
          ? { error: true, details: 'BE#000001 the first query failed' }
          : jaqlTrend;
        return HttpResponse.json(body);
      }),
    );
    const onError = vi.fn();
    const onReady = vi.fn();

    const { rerender } = render(
      <SisenseContextProvider {...contextProviderProps} onError={onError}>
        {withErrorsContext(trendChart(onReady))}
      </SisenseContextProvider>,
    );

    await waitFor(() => expect(onError).toHaveBeenCalledTimes(1));
    const requestsAfterFailure = requests;

    failing = false;
    rerender(
      <SisenseContextProvider {...contextProviderProps} onError={onError}>
        {withErrorsContext(
          <Chart
            dataSet={DM.DataSource}
            chartType={'line'}
            dataOptions={{
              category: [DM.Commerce.Date.Years],
              value: [
                {
                  column: measureFactory.sum(DM.Commerce.Cost, 'Cost'),
                  trend: { modelType: 'advancedSmoothing' },
                },
              ],
              breakBy: [],
            }}
            onReady={onReady}
          />,
        )}
      </SisenseContextProvider>,
    );

    // the data change retries: the chart draws and reports readiness, and no further failure
    await waitFor(() => expect(onReady).toHaveBeenCalled());
    expect(onError).toHaveBeenCalledTimes(1);
    expect(screen.queryByLabelText('error-box')).toBeNull();
    // and the retry is one query for the new data, not one per boundary re-key
    expect(requests).toBe(requestsAfterFailure + 1);
    // the failure of the previous data is not still listed against the render on screen
    expect(contextErrors.join('\n')).not.toContain('the first query failed');
  }, 15000);

  it('retries with the analytics measures again when the data changes after a retry succeeded', async () => {
    // The first query fails validation of the trend measure and the retry without it draws; the
    // failure stays listed. New data options then start over with the trend measure: the commit
    // that receives them still renders the retry (whose chart queries the new options without the
    // trend), and the next one re-keys the boundaries and queries with the trend again.
    const queriedTitles: string[][] = [];
    server.use(
      http.post('*/api/datasources/:dataSource/jaql', async ({ request }) => {
        const titles = queriedTitlesOf(await request.json());
        queriedTitles.push(titles);
        // one declared body type for both branches, as msw infers the response type from it
        const body: Record<string, unknown> = titles.some((title) => title.includes('$trend'))
          ? {
              error: true,
              details:
                'BE#733473 More than 1 Function failed, aggregated failures: $trend_Cost is not supported',
            }
          : jaqlTrend;
        return HttpResponse.json(body);
      }),
    );
    const onError = vi.fn();
    const chartOf = (category: typeof DM.Commerce.Date.Months) => (
      <SisenseContextProvider {...contextProviderProps} showRuntimeErrors={false} onError={onError}>
        {withErrorsContext(
          <Chart
            dataSet={DM.DataSource}
            chartType={'line'}
            dataOptions={{
              category: [category],
              value: [
                {
                  column: measureFactory.sum(DM.Commerce.Cost, 'Cost'),
                  trend: { modelType: 'advancedSmoothing' },
                },
              ],
              breakBy: [],
            }}
          />,
        )}
      </SisenseContextProvider>
    );

    const { rerender } = render(chartOf(DM.Commerce.Date.Months));
    await waitFor(() => expect(queriedTitles).toHaveLength(2));
    await waitFor(() => expect(contextErrors.join('\n')).toContain('$trend_Cost is not supported'));
    expect(queriedTitles[0]).toContain('$measure1_$trend_Cost');
    expect(queriedTitles[1]).not.toContain('$measure1_$trend_Cost');

    rerender(chartOf(DM.Commerce.Date.Years));

    await waitFor(() => expect(queriedTitles).toHaveLength(5));
    // the retry still on screen queries the new options without the trend, then the re-keyed
    // boundaries query them with it, and that failure is retried without it once more
    expect(
      queriedTitles.slice(2).map((titles) => titles.includes('$measure1_$trend_Cost')),
    ).toEqual([false, true, false]);
    expect(queriedTitles.slice(2).every((titles) => titles.includes('Years'))).toBe(true);
    // the failure of the previous options was cleared before the new one was listed
    await waitFor(() => expect(contextErrors).toHaveLength(1));
    expect(queriedTitles).toHaveLength(5);
    expect(onError).not.toHaveBeenCalled();
  }, 15000);

  it('keeps a failure of the fresh mount while dropping the one it inherited', async () => {
    // The chart's own boundary mounts a fresh AdvancedChart after a re-throw, and a child
    // boundary's `onError` runs during THAT commit — before this component's passive effect.
    // Clearing the whole list on mount could erase the failure that just happened.
    //
    // Honest limit: this test does NOT distinguish the two implementations — it passes with the
    // whole-list `setErrors([])` too, so it pins the described behaviour, not the fix. The
    // narrowed clear is kept because it is strictly safer and costs nothing, not because a test
    // forces it.
    // A SYNCHRONOUS throw during this mount's render: the inner boundary's `onError` records it
    // during the commit, before any passive effect. An async query failure would land after the
    // effect and would not exercise this at all.
    server.use(http.post('*/api/datasources/:dataSource/jaql', () => HttpResponse.json(jaqlTrend)));
    const throwingChart = (
      <Chart
        dataSet={DM.DataSource}
        chartType={'line'}
        dataOptions={{
          category: [DM.Commerce.Date.Months],
          value: [
            {
              column: measureFactory.sum(DM.Commerce.Cost, 'Cost'),
              trend: { modelType: 'advancedSmoothing' },
            },
          ],
          breakBy: [],
        }}
        onBeforeRender={() => {
          throw new Error('BE#000002 this mount also failed');
        }}
      />
    );

    // Seed the context FIRST, in its own commit, so the chart's first render sees it as the
    // fresh mount after a re-throw would.
    const tree = (chart: JSX.Element | null) => (
      <SisenseContextProvider {...contextProviderProps} showRuntimeErrors={false}>
        <WidgetErrorsAndWarningsProvider>
          <SeedErrors messages={['a failure inherited from before this mount']} />
          <ErrorsProbe />
          {chart}
        </WidgetErrorsAndWarningsProvider>
      </SisenseContextProvider>
    );
    const { rerender } = render(tree(null));
    await waitFor(() => expect(contextErrors.join('\n')).toContain('inherited from before'));

    rerender(tree(throwingChart));

    await waitFor(() => expect(contextErrors.join('\n')).toContain('this mount also failed'));
    // the inherited message is gone, the one from this mount survives
    expect(contextErrors.join('\n')).not.toContain('inherited from before this mount');
  }, 15000);

  it('reports a thrown object with no prototype as the chart failing', async () => {
    // A prototype-less throw: `String(thrown)` would raise "Cannot convert object to primitive
    // value", so the host must still receive a real Error rather than a TypeError about the
    // conversion. Note this does NOT reach `asError`'s catch branch — mutating that branch alone
    // leaves this test green, so the value is normalized before `asError` sees it. The branch
    // stays as a guard for a path a test has not yet found.
    server.use(http.post('*/api/datasources/:dataSource/jaql', () => HttpResponse.json(jaqlTrend)));
    const onError = vi.fn();

    render(
      <SisenseContextProvider {...contextProviderProps} onError={onError}>
        <Chart
          dataSet={DM.DataSource}
          chartType={'line'}
          dataOptions={{
            category: [DM.Commerce.Date.Months],
            value: [
              {
                column: measureFactory.sum(DM.Commerce.Cost, 'Cost'),
                trend: { modelType: 'advancedSmoothing' },
              },
            ],
            breakBy: [],
          }}
          onBeforeRender={() => {
            throw Object.create(null) as never;
          }}
        />
      </SisenseContextProvider>,
    );

    await waitFor(() => expect(onError).toHaveBeenCalledTimes(1));
    expect(onError.mock.calls[0][0]).toBeInstanceOf(Error);
    expect(onError.mock.calls[0][1].componentName).toBe('Chart');
    expect(await screen.findByLabelText('error-box')).toBeInTheDocument();
  }, 15000);

  it('never signals readiness for a failure it does not draw', async () => {
    const onReady = vi.fn();
    const onError = vi.fn();

    render(
      <SisenseContextProvider {...contextProviderProps} onError={onError}>
        {trendChart(onReady)}
      </SisenseContextProvider>,
    );

    await waitFor(() => expect(onError).toHaveBeenCalledTimes(1));
    expect(onReady).not.toHaveBeenCalled();
  }, 15000);
});
