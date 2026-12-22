/* eslint-disable @typescript-eslint/unbound-method */
import type { Attribute, Filter, Measure, QueryResultData } from '@sisense/sdk-data';
import {
  createAttribute,
  DimensionalAttribute,
  EMPTY_PIVOT_QUERY_RESULT_DATA,
} from '@sisense/sdk-data';
import type { PivotQueryClient } from '@sisense/sdk-pivot-query-client';
import type { HttpClient } from '@sisense/sdk-rest-client';
import type { Mocked } from 'vitest';

import type { ExecuteJaqlTestDataset } from './__test-helpers__/execute-jaql-test-dataset-loader.js';
import { getExecuteJaqlTestDataset } from './__test-helpers__/execute-jaql-test-dataset-loader.js';
import type { ExecutePivotJaqlTestDataset } from './__test-helpers__/execute-pivot-jaql-test-dataset-loader.js';
import { getExecutePivotJaqlTestDataset } from './__test-helpers__/execute-pivot-jaql-test-dataset-loader.js';
import type { DatasourceFieldsTestDataset } from './__test-helpers__/get-datasource-fields-test-dataset-loader.js';
import { getDatasourceFieldsTestDataset } from './__test-helpers__/get-datasource-fields-test-dataset-loader.js';
import {
  DimensionalQueryClient,
  QUERY_DEFAULT_LIMIT,
  validateQueryDescription,
} from './query-client.js';
import type {
  JaqlQueryPayload,
  PivotQueryDescription,
  QueryDescription,
  QueryExecutionConfig,
} from './types.js';

describe('DimensionalQueryClient', () => {
  let httpClientMock: Mocked<HttpClient>;
  let pivotClientMock: Mocked<PivotQueryClient>;
  let queryClient: DimensionalQueryClient;

  beforeEach(() => {
    httpClientMock = {
      post: vi.fn().mockResolvedValue({}),
      get: vi.fn().mockResolvedValue({}),
    } as unknown as Mocked<HttpClient>;
    pivotClientMock = {
      queryData: vi.fn().mockResolvedValue(EMPTY_PIVOT_QUERY_RESULT_DATA),
    } as unknown as Mocked<PivotQueryClient>;
    queryClient = new DimensionalQueryClient(httpClientMock, pivotClientMock);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('executeQuery', () => {
    let testDataset: ExecuteJaqlTestDataset;

    beforeAll(() => {
      testDataset = getExecuteJaqlTestDataset();
    });

    describe('for all test samples', () => {
      // all tests must be added synchronously and can't be added in runtime,
      // so we need to have single 'it' for testing all data-samples
      it('should execute the query and resolve with the result', async () => {
        for (const testSample of testDataset) {
          const queryDescription = testSample.queryInput;
          const expectedJaqlRequestBody: JaqlQueryPayload = {
            ...testSample.testJaqlData?.requestBody,
            queryGuid: expect.any(String) as string,
            datasource: { title: queryDescription.dataSource, live: false },
            by: 'ComposeSDK',
          } as JaqlQueryPayload;
          const expectedQueryResultData: QueryResultData =
            testSample.testJaqlData.expectedQueryResultData;
          httpClientMock.post.mockResolvedValue(testSample.testJaqlData?.expectedResponse);
          const queryResultData = await queryClient.executeQuery(queryDescription).resultPromise;
          expect(queryResultData).toStrictEqual(expectedQueryResultData);
          expect(httpClientMock.post).toHaveBeenCalledWith(
            expect.any(String),
            expectedJaqlRequestBody,
            undefined,
            expect.any(AbortSignal),
          );
        }
      });
    });
    it("should call 'onBeforeQuery' callback if it passed in config", async () => {
      const onBeforeQuery = vi.fn((jaql: JaqlQueryPayload) => jaql);
      const queryDescription: QueryDescription = {
        dataSource: 'test',
        attributes: [new DimensionalAttribute('AgeRange', '[Commerce.Age Range]', 'attribute')],
        measures: [],
        filters: [],
        highlights: [],
      };
      const executionResult = queryClient.executeQuery(queryDescription, { onBeforeQuery });
      expect(executionResult.resultPromise).toBeInstanceOf(Promise);
      await executionResult.resultPromise;
      expect(onBeforeQuery).toHaveBeenCalledOnce();
    });

    it('should cancel the query execution', async () => {
      const queryDescription: QueryDescription = testDataset[0].queryInput;
      const executionResult = queryClient.executeQuery(queryDescription);
      expect(executionResult.resultPromise).toBeInstanceOf(Promise);
      const cancelingReason = 'BECAUSE I CAN!';
      executionResult.cancel(cancelingReason);
      await expect(executionResult.resultPromise).rejects.toThrow(new RegExp(cancelingReason));
    });
  });

  describe('executeCountRowsQuery', () => {
    const queryDescription: QueryDescription = {
      dataSource: 'test',
      attributes: [new DimensionalAttribute('AgeRange', '[Commerce.Age Range]', 'attribute')],
      measures: [],
      filters: [],
      highlights: [],
      count: 100,
      offset: 50,
    };

    it('should execute the count rows query and resolve with the count', async () => {
      httpClientMock.post.mockResolvedValue({ countRows: 1234 });

      const count = await queryClient.executeCountRowsQuery(queryDescription).resultPromise;

      expect(count).toBe(1234);
      expect(httpClientMock.post).toHaveBeenCalledWith(
        'api/datasources/test/jaql/countrows',
        expect.objectContaining({ by: 'ComposeSDK' }),
        undefined,
        expect.any(AbortSignal),
      );
    });

    it('should send a page-independent payload without count and offset', async () => {
      httpClientMock.post.mockResolvedValue({ countRows: 1234 });

      await queryClient.executeCountRowsQuery(queryDescription).resultPromise;

      const jaqlPayload = httpClientMock.post.mock.calls[0][1] as JaqlQueryPayload;
      expect(jaqlPayload).not.toHaveProperty('count');
      expect(jaqlPayload).not.toHaveProperty('offset');
    });

    it("should call 'onBeforeQuery' callback if it passed in config", async () => {
      const onBeforeQuery = vi.fn((jaql: JaqlQueryPayload) => jaql);
      httpClientMock.post.mockResolvedValue({ countRows: 1234 });

      const executionResult = queryClient.executeCountRowsQuery(queryDescription, {
        onBeforeQuery,
      });
      await executionResult.resultPromise;

      expect(onBeforeQuery).toHaveBeenCalledOnce();
    });

    it('should reject when server returns an invalid count rows response', async () => {
      httpClientMock.post.mockResolvedValue({});

      await expect(
        queryClient.executeCountRowsQuery(queryDescription).resultPromise,
      ).rejects.toThrow('Invalid row count response received from the server.');
    });

    it('should reject when query description is invalid', async () => {
      const invalidQueryDescription: QueryDescription = {
        ...queryDescription,
        attributes: [],
      };

      await expect(
        queryClient.executeCountRowsQuery(invalidQueryDescription).resultPromise,
      ).rejects.toThrow();
    });

    it('should cancel the query execution', async () => {
      httpClientMock.post.mockResolvedValue({ countRows: 1234 });

      const executionResult = queryClient.executeCountRowsQuery(queryDescription);
      expect(executionResult.resultPromise).toBeInstanceOf(Promise);
      const cancelingReason = 'BECAUSE I CAN!';
      executionResult.cancel(cancelingReason);

      await expect(executionResult.resultPromise).rejects.toThrow(new RegExp(cancelingReason));
    });
  });

  describe('executeCsvQuery', () => {
    let testDataset: ExecuteJaqlTestDataset;

    beforeAll(() => {
      testDataset = getExecuteJaqlTestDataset();
    });

    describe('for all test samples', () => {
      // all tests must be added synchronously and can't be added in runtime,
      // so we need to have single 'it' for testing all data-samples
      it('should execute the query and resolve with the result', async () => {
        for (const testSample of testDataset) {
          const queryDescription = testSample.queryInput;
          const expectedCsvQueryResultData = testSample.testJaqlData.expectedCsvQueryResultData;
          const expectedHeaders = { 'Content-Type': 'application/x-www-form-urlencoded' };
          const expectedConfig = { nonJSONBody: true, returnBlob: true };
          const mockData = new Blob([expectedCsvQueryResultData], { type: 'text/csv' });
          httpClientMock.post.mockResolvedValue(mockData);
          const queryResultData = await queryClient.executeCsvQuery(queryDescription).resultPromise;
          expect(queryResultData).toStrictEqual(mockData);
          expect(httpClientMock.post).toHaveBeenCalledWith(
            expect.any(String),
            expect.any(URLSearchParams),
            { headers: expectedHeaders },
            expect.any(AbortSignal),
            expectedConfig,
          );
        }
      });
    });
    it("should call 'onBeforeQuery' callback if it passed in config", async () => {
      const onBeforeQuery = vi.fn((jaql: JaqlQueryPayload) => jaql);
      const queryDescription: QueryDescription = {
        dataSource: 'test',
        attributes: [new DimensionalAttribute('AgeRange', '[Commerce.Age Range]', 'attribute')],
        measures: [],
        filters: [],
        highlights: [],
      };
      const executionResult = queryClient.executeCsvQuery(queryDescription, { onBeforeQuery });
      expect(executionResult.resultPromise).toBeInstanceOf(Promise);
      await executionResult.resultPromise;
      expect(onBeforeQuery).toHaveBeenCalledOnce();
    });

    it('should reject when the response has no body', async () => {
      httpClientMock.post.mockResolvedValue(undefined);
      const queryDescription: QueryDescription = testDataset[0].queryInput;
      await expect(queryClient.executeCsvQuery(queryDescription).resultPromise).rejects.toThrow(
        'CSV query succeeded without a result',
      );
    });

    it('should cancel the query execution', async () => {
      const queryDescription: QueryDescription = testDataset[0].queryInput;
      const executionResult = queryClient.executeCsvQuery(queryDescription);
      expect(executionResult.resultPromise).toBeInstanceOf(Promise);
      const cancelingReason = 'BECAUSE I CAN!';
      executionResult.cancel(cancelingReason);
      await expect(executionResult.resultPromise).rejects.toThrow(new RegExp(cancelingReason));
    });
  });

  describe('executePivotQuery', () => {
    let testDataset: ExecutePivotJaqlTestDataset;

    beforeAll(() => {
      testDataset = getExecutePivotJaqlTestDataset();
    });

    describe('for all test samples', () => {
      // all tests must be added synchronously and can't be added in runtime,
      // so we need to have single 'it' for testing all data-samples
      it('should execute the pivot query and resolve with the result', async () => {
        for (const testSample of testDataset) {
          const queryDescription = testSample.queryInput;
          const expectedJaqlRequestBody: JaqlQueryPayload = {
            ...testSample.testPivotJaqlData?.requestBody,
            queryGuid: expect.any(String) as string,
            datasource: { title: queryDescription.dataSource, live: false },
            by: 'ComposeSDK',
          } as JaqlQueryPayload;
          const queryResultData = await queryClient.executePivotQuery(queryDescription)
            .resultPromise;
          expect(queryResultData).toStrictEqual(EMPTY_PIVOT_QUERY_RESULT_DATA);
          expect(pivotClientMock.queryData).toHaveBeenCalledWith(
            expectedJaqlRequestBody,
            true,
            QUERY_DEFAULT_LIMIT,
            false,
            expect.any(AbortSignal),
          );
        }
      });
    });
    it("should call 'onBeforeQuery' callback if it passed in config", async () => {
      const onBeforeQuery = vi.fn((jaql: JaqlQueryPayload) => jaql);
      const queryDescription: PivotQueryDescription = {
        dataSource: 'test',
        rowsAttributes: [new DimensionalAttribute('AgeRange', '[Commerce.Age Range]', 'attribute')],
        columnsAttributes: [],
        measures: [],
        grandTotals: {},
        filters: [],
        highlights: [],
      };
      const executionResult = queryClient.executePivotQuery(queryDescription, { onBeforeQuery });
      expect(executionResult.resultPromise).toBeInstanceOf(Promise);
      await executionResult.resultPromise;
      expect(onBeforeQuery).toHaveBeenCalledOnce();
    });

    it('should cancel the query execution', async () => {
      const queryDescription: PivotQueryDescription = testDataset[0].queryInput;
      const executionResult = queryClient.executePivotQuery(queryDescription);
      expect(executionResult.resultPromise).toBeInstanceOf(Promise);
      const cancelingReason = 'BECAUSE I CAN!';
      await executionResult.cancel(cancelingReason);
      await expect(executionResult.resultPromise).rejects.toThrow(new RegExp(cancelingReason));
    });

    it('should abort the running pivot query instead of cancelling it over REST', async () => {
      let receivedSignal: AbortSignal | undefined;
      pivotClientMock.queryData.mockImplementation((...args) => {
        receivedSignal = args[4];
        return new Promise(() => {});
      });
      const queryDescription: PivotQueryDescription = testDataset[0].queryInput;
      const executionResult = queryClient.executePivotQuery(queryDescription);
      await vi.waitFor(() => expect(receivedSignal).toBeDefined());

      await executionResult.cancel('superseded');

      expect(receivedSignal?.aborted).toBe(true);
      const restCancelCalls = httpClientMock.post.mock.calls.filter(([url]) =>
        String(url).includes('cancel_queries'),
      );
      expect(restCancelCalls).toEqual([]);
      await expect(executionResult.resultPromise).rejects.toThrow(/superseded/);
    });

    // e.g. the pivot table captures the JAQL with an 'onBeforeQuery' that returns nothing
    it("should resolve empty without sending when 'onBeforeQuery' returns no payload", async () => {
      const onBeforeQuery = vi.fn(() => undefined as unknown as JaqlQueryPayload);
      const queryDescription: PivotQueryDescription = testDataset[0].queryInput;

      const executionResult = queryClient.executePivotQuery(queryDescription, { onBeforeQuery });

      await expect(executionResult.resultPromise).resolves.toEqual(EMPTY_PIVOT_QUERY_RESULT_DATA);
      expect(onBeforeQuery).toHaveBeenCalledOnce();
      expect(pivotClientMock.queryData).not.toHaveBeenCalled();
    });
  });

  describe('cancelling a sent REST query', () => {
    const queryDescription: QueryDescription = {
      dataSource: 'test',
      attributes: [new DimensionalAttribute('AgeRange', '[Commerce.Age Range]', 'attribute')],
      measures: [],
      filters: [],
      highlights: [],
    };
    const isCancelUrl = (url: unknown) => String(url).includes('cancel_queries');

    /** Holds every query request in flight until it is aborted; cancel requests resolve. */
    const holdQueryRequests = () => {
      httpClientMock.post.mockImplementation((url, _body, _options, signal) =>
        isCancelUrl(url)
          ? Promise.resolve({})
          : new Promise((_resolve, reject) => {
              signal?.addEventListener('abort', () => reject(new Error(String(signal.reason))));
            }),
      );
    };
    const waitForQueryRequest = () =>
      vi.waitFor(() =>
        expect(httpClientMock.post.mock.calls.some(([url]) => !isCancelUrl(url))).toBe(true),
      );
    const getCancelRequestBodies = () =>
      httpClientMock.post.mock.calls.filter(([url]) => isCancelUrl(url)).map(([, body]) => body);
    const getSentJaqlPayload = () =>
      httpClientMock.post.mock.calls.find(([url]) => !isCancelUrl(url))?.[1] as JaqlQueryPayload;

    beforeEach(holdQueryRequests);

    it('should cancel a data query on the server by the queryGuid it sent', async () => {
      const executionResult = queryClient.executeQuery(queryDescription);
      await waitForQueryRequest();

      await executionResult.cancel('superseded');

      const sentQueryGuid = getSentJaqlPayload().queryGuid;
      expect(sentQueryGuid).toEqual(expect.any(String));
      expect(getCancelRequestBodies()).toEqual([{ queries: sentQueryGuid }]);
      await expect(executionResult.resultPromise).rejects.toThrow(/superseded/);
    });

    it('should cancel a count-rows query on the server by the queryGuid it sent', async () => {
      const executionResult = queryClient.executeCountRowsQuery(queryDescription);
      await waitForQueryRequest();

      await executionResult.cancel('superseded');

      expect(getCancelRequestBodies()).toEqual([{ queries: getSentJaqlPayload().queryGuid }]);
      await expect(executionResult.resultPromise).rejects.toThrow(/superseded/);
    });

    it.each([
      [
        'data',
        (config: QueryExecutionConfig) => queryClient.executeQuery(queryDescription, config),
      ],
      [
        'count-rows',
        (config: QueryExecutionConfig) =>
          queryClient.executeCountRowsQuery(queryDescription, config),
      ],
      [
        'CSV',
        (config: QueryExecutionConfig) => queryClient.executeCsvQuery(queryDescription, config),
      ],
    ])(
      "should cancel a %s query by the queryGuid set in 'onBeforeQuery'",
      async (_kind, execute) => {
        const onBeforeQuery = (jaql: JaqlQueryPayload) => ({ ...jaql, queryGuid: 'custom-guid' });
        const executionResult = execute({ onBeforeQuery });
        await waitForQueryRequest();

        await executionResult.cancel('superseded');

        expect(getCancelRequestBodies()).toEqual([{ queries: 'custom-guid' }]);
        await expect(executionResult.resultPromise).rejects.toThrow(/superseded/);
      },
    );

    it("should abort a data query without a server cancel when 'onBeforeQuery' returns no payload", async () => {
      const onBeforeQuery = () => undefined as unknown as JaqlQueryPayload;
      const executionResult = queryClient.executeQuery(queryDescription, { onBeforeQuery });
      await waitForQueryRequest();

      await executionResult.cancel('superseded');

      expect(getCancelRequestBodies()).toEqual([]);
      await expect(executionResult.resultPromise).rejects.toThrow(/superseded/);
    });
  });

  describe('getDataSourceFields', () => {
    let testDataset: DatasourceFieldsTestDataset;

    beforeAll(() => {
      testDataset = getDatasourceFieldsTestDataset();
    });

    it('should resolve the data source fields', async () => {
      for (const testSample of testDataset) {
        // Legacy fields/search resolves fullname via the viewer-safe list when the caller
        // only passes a title string.
        httpClientMock.get.mockResolvedValue([
          {
            title: testSample.datasource,
            fullname: `localhost/${testSample.datasource}`,
            live: false,
          },
        ]);
        httpClientMock.post.mockResolvedValue(testSample.fields);
        const gotDataSourceFields = await queryClient.getDataSourceFields(testSample.datasource);
        expect(gotDataSourceFields).toEqual(testSample.fields);
      }
    });

    it('should handle empty response', async () => {
      const { datasource } = testDataset[0];
      httpClientMock.get.mockResolvedValue([
        { title: datasource, fullname: `localhost/${datasource}`, live: false },
      ]);
      httpClientMock.post.mockResolvedValue(undefined);
      const gotDataSourceFields = await queryClient.getDataSourceFields(datasource);
      expect(gotDataSourceFields.length).toBe(0);
    });
  });

  describe('getDataSourceSchema', () => {
    it('should resolve the data source schema', async () => {
      const testValue = {};
      httpClientMock.get.mockResolvedValueOnce(testValue);
      const gotDataSourceSchema = await queryClient.getDataSourceSchema('test');
      expect(gotDataSourceSchema).toBe(testValue);
    });

    it('should handle empty response', async () => {
      httpClientMock.get.mockResolvedValue(undefined);
      const gotDataSourceSchema = await queryClient.getDataSourceSchema('test');
      expect(gotDataSourceSchema).toBeUndefined();
    });
  });

  describe('getDataSourceList', () => {
    it('should resolve the data source list', async () => {
      const testValue = {};
      httpClientMock.get.mockResolvedValueOnce(testValue);
      const gotDataSourceSchema = await queryClient.getDataSourceList();
      expect(gotDataSourceSchema).toBe(testValue);
    });

    it('should handle empty response', async () => {
      httpClientMock.get.mockResolvedValue(undefined);
      const gotDataSourceFields = await queryClient.getDataSourceList();
      expect(gotDataSourceFields.length).toBe(0);
    });
  });

  describe('validateQueryDescription', () => {
    const baseQueryDescription: QueryDescription = {
      dataSource: 'test',
      attributes: [],
      measures: [],
      filters: [],
      highlights: [],
    };

    it('should throw when no attribute and measure', async () => {
      await expect(queryClient.executeQuery(baseQueryDescription).resultPromise).rejects.toThrow();
    });

    it('should throw when invalid attributes', async () => {
      const queryDescription: QueryDescription = {
        ...baseQueryDescription,
        attributes: [
          {
            name: 'Years',
            type: 'date',
          } as Attribute,
        ],
      };
      await expect(queryClient.executeQuery(queryDescription).resultPromise).rejects.toThrow();
    });

    it('should throw when invalid measures', async () => {
      const queryDescription: QueryDescription = {
        ...baseQueryDescription,
        measures: [
          {
            name: 'Quantity',
            aggregation: 'sum',
            title: 'Total Quantity',
            enabled: true,
          } as unknown as Measure,
        ],
      };
      await expect(queryClient.executeQuery(queryDescription).resultPromise).rejects.toThrow();
    });

    it('should throw when invalid count', async () => {
      const queryDescription: QueryDescription = {
        ...baseQueryDescription,
        attributes: [
          createAttribute({
            name: 'BrandID',
            type: 'numeric-attribute',
            expression: '[Commerce.Brand ID]',
          }),
        ],
        count: -100,
      };
      await expect(queryClient.executeQuery(queryDescription).resultPromise).rejects.toThrow();
    });

    it('should throw when invalid offset', async () => {
      const queryDescription: QueryDescription = {
        ...baseQueryDescription,
        attributes: [
          createAttribute({
            name: 'BrandID',
            type: 'numeric-attribute',
            expression: '[Commerce.Brand ID]',
          }),
        ],
        offset: -100,
      };
      await expect(queryClient.executeQuery(queryDescription).resultPromise).rejects.toThrow();
    });

    describe('skipping validation', () => {
      const queryDescriptionWithOneAttribute: QueryDescription = {
        ...baseQueryDescription,
        attributes: [{ skipValidation: true } as Attribute],
      };

      it('should not throw errors for attributes that have skipValidation set to true', () => {
        const queryDescription: QueryDescription = {
          ...queryDescriptionWithOneAttribute,
        };

        expect(() => validateQueryDescription(queryDescription)).not.toThrow();
      });

      it('should not throw errors for measures that have skipValidation set to true', () => {
        const queryDescription: QueryDescription = {
          ...queryDescriptionWithOneAttribute,
          measures: [{ skipValidation: true } as Measure],
        };

        expect(() => validateQueryDescription(queryDescription)).not.toThrow();
      });

      it('should not throw errors for filters that have skipValidation set to true', () => {
        const queryDescription: QueryDescription = {
          ...queryDescriptionWithOneAttribute,
          filters: [{ skipValidation: true } as Filter],
        };

        expect(() => validateQueryDescription(queryDescription)).not.toThrow();
      });

      it('should not throw errors for highlights that have skipValidation set to true', () => {
        const queryDescription: QueryDescription = {
          ...queryDescriptionWithOneAttribute,
          highlights: [{ skipValidation: true } as Filter],
        };

        expect(() => validateQueryDescription(queryDescription)).not.toThrow();
      });

      it('should not throw when count is above query limit for CSV downloads', () => {
        const queryDescription: QueryDescription = {
          ...baseQueryDescription,
          attributes: [
            createAttribute({
              name: 'BrandID',
              type: 'numeric-attribute',
              expression: '[Commerce.Brand ID]',
            }),
          ],
          count: QUERY_DEFAULT_LIMIT + 1,
        };
        expect(() => queryClient.executeCsvQuery(queryDescription)).not.toThrow();
      });
    });
  });
});
