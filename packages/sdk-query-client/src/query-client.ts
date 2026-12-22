import type { DataSource } from '@sisense/sdk-data';
import { MetadataTypes } from '@sisense/sdk-data';
import { PivotQueryClient } from '@sisense/sdk-pivot-query-client';
import type { HttpClient } from '@sisense/sdk-rest-client';
import { ExecutionResultStatus } from '@sisense/task-manager';

import type { QueryClient } from './interfaces.js';
import { QueryApiDispatcher } from './query-api-dispatcher/query-api-dispatcher.js';
import { QueryTaskManager } from './query-task-manager/query-task-manager.js';
import {
  PivotQueryTaskPassport,
  QueryTaskPassport,
} from './query-task-manager/query-task-passport.js';
import { TranslatableError } from './translation/translatable-error.js';
import type {
  ExecutingCountRowsQueryResult,
  ExecutingCsvQueryResult,
  ExecutingPivotQueryResult,
  ExecutingQueryResult,
  PivotQueryDescription,
  QueryDescription,
  QueryExecutionConfig,
} from './types.js';

/** @internal */
export const QUERY_DEFAULT_LIMIT = 20000;
const UNSPECIFIED_REASON = 'Unspecified reason';

/**
 * The default {@link QueryClient}: turns dimensional query descriptions into JAQL, sends them to a
 * Sisense instance through a task manager, and delegates pivot queries to a pivot query client.
 */
export class DimensionalQueryClient implements QueryClient {
  private taskManager: QueryTaskManager;

  private queryApi: QueryApiDispatcher;

  private shouldSkipHighlightsWithoutAttributes: boolean;

  constructor(
    httpClient: HttpClient,
    pivotQueryClient: PivotQueryClient = new PivotQueryClient(httpClient.url, httpClient.auth),
    shouldSkipHighlightsWithoutAttributes?: boolean,
  ) {
    validateHttpClient(httpClient);

    this.queryApi = new QueryApiDispatcher(httpClient);

    this.taskManager = new QueryTaskManager(this.queryApi, pivotQueryClient);
    this.shouldSkipHighlightsWithoutAttributes = shouldSkipHighlightsWithoutAttributes ?? false;
  }

  /**
   * Executes query.
   *
   * @param queryDescription - All options that describe query.
   * @param config - Query execution configuration.
   * @returns Object with a promise that resolves to query result data and a cancel function that can be used to cancel sent query.
   * The `resultPromise` rejects when the query description is invalid; the call itself does not throw.
   */
  public executeQuery(
    queryDescription: QueryDescription,
    config?: QueryExecutionConfig,
  ): ExecutingQueryResult {
    const taskPassport = new QueryTaskPassport('SEND_JAQL_QUERY', queryDescription, {
      ...(config ? config : {}),
      shouldSkipHighlightsWithoutAttributes: this.shouldSkipHighlightsWithoutAttributes || false,
    });
    return {
      resultPromise: new Promise((resolve, reject) => {
        validateQueryDescription(queryDescription);
        void this.taskManager.executeQuerySending(taskPassport).then((executionResult) => {
          if (executionResult.status !== ExecutionResultStatus.SUCCESS) {
            reject(executionResult.error);
          } else if (executionResult.result === undefined) {
            reject(new Error('Query succeeded without a result'));
          } else {
            resolve(executionResult.result);
          }
        });
      }),
      cancel: (reason?: string) =>
        this.taskManager.cancel(taskPassport.taskId, reason || UNSPECIFIED_REASON),
    };
  }

  /**
   * Executes a query that returns only the total row count of the given query,
   * ignoring any `count`/`offset` paging.
   *
   * Requires a Sisense instance that supports the row count API; on older versions
   * the returned promise rejects since the endpoint does not exist.
   *
   * @param queryDescription - All options that describe the query.
   * @param config - Query execution configuration.
   * @returns Object with a promise that resolves to the total row count and a cancel function that can be used to cancel sent query.
   * The `resultPromise` rejects when the query description is invalid; the call itself does not throw.
   */
  public executeCountRowsQuery(
    queryDescription: QueryDescription,
    config?: QueryExecutionConfig,
  ): ExecutingCountRowsQueryResult {
    const taskPassport = new QueryTaskPassport('SEND_COUNT_ROWS_QUERY', queryDescription, {
      ...(config ? config : {}),
      shouldSkipHighlightsWithoutAttributes: this.shouldSkipHighlightsWithoutAttributes || false,
    });
    return {
      resultPromise: new Promise((resolve, reject) => {
        validateQueryDescription(queryDescription);
        void this.taskManager.executeCountRowsSending(taskPassport).then((executionResult) => {
          if (executionResult.status !== ExecutionResultStatus.SUCCESS) {
            reject(executionResult.error);
          } else if (executionResult.result === undefined) {
            reject(new Error('Count rows query succeeded without a result'));
          } else {
            resolve(executionResult.result);
          }
        });
      }),
      cancel: (reason?: string) =>
        this.taskManager.cancel(taskPassport.taskId, reason || UNSPECIFIED_REASON),
    };
  }

  public executeCsvQuery(
    queryDescription: QueryDescription,
    config?: QueryExecutionConfig,
  ): ExecutingCsvQueryResult {
    const taskPassport = new QueryTaskPassport('SEND_DOWNLOAD_CSV_QUERY', queryDescription, {
      ...(config ? config : {}),
      shouldSkipHighlightsWithoutAttributes: this.shouldSkipHighlightsWithoutAttributes || false,
    });
    return {
      resultPromise: new Promise((resolve, reject) => {
        validateQueryDescription(queryDescription);
        void this.taskManager.executeDownloadCsvSending(taskPassport).then((executionResult) => {
          if (executionResult.status !== ExecutionResultStatus.SUCCESS) {
            reject(executionResult.error);
          } else if (executionResult.result === undefined) {
            // The HTTP client resolves `undefined` for a 204 or 304 response.
            reject(new Error('CSV query succeeded without a result'));
          } else {
            resolve(executionResult.result);
          }
        });
      }),
      cancel: (reason?: string) =>
        this.taskManager.cancel(taskPassport.taskId, reason || UNSPECIFIED_REASON),
    };
  }

  /**
   * Executes pivot query.
   *
   * @param pivotQueryDescription - All options that describe the pivot query.
   * @param config - Query execution configuration.
   * @returns Object with a promise that resolves to pivot query result data and a cancel function that can be used to cancel sent query.
   * The `resultPromise` rejects when the query description is invalid; the call itself does not throw.
   */
  public executePivotQuery(
    pivotQueryDescription: PivotQueryDescription,
    config?: QueryExecutionConfig,
  ): ExecutingPivotQueryResult {
    const taskPassport = new PivotQueryTaskPassport('SEND_JAQL_QUERY', pivotQueryDescription, {
      ...(config ? config : {}),
      shouldSkipHighlightsWithoutAttributes: this.shouldSkipHighlightsWithoutAttributes || false,
    });
    return {
      resultPromise: new Promise((resolve, reject) => {
        validatePivotQueryDescription(pivotQueryDescription);
        void this.taskManager.executePivotQuerySending(taskPassport).then((executionResult) => {
          if (executionResult.status !== ExecutionResultStatus.SUCCESS) {
            reject(executionResult.error);
          } else if (executionResult.result === undefined) {
            reject(new Error('Pivot query succeeded without a result'));
          } else {
            resolve(executionResult.result);
          }
        });
      }),
      cancel: (reason?: string) =>
        this.taskManager.cancel(taskPassport.taskId, reason || UNSPECIFIED_REASON),
    };
  }

  public async getDataSourceFields(dataSource: DataSource, count = 9999, offset = 0) {
    const dataSourceFields = await this.queryApi.getDataSourceFields(dataSource, {
      count,
      offset,
    });
    return dataSourceFields || [];
  }

  /**
   * Returns the schema of a data source by its name.
   *
   * @param datasourceName - The title of the data source (data model).
   * @returns The data model schema, or `undefined` when the server returns no body.
   */
  public getDataSourceSchema(datasourceName: string) {
    return this.queryApi.getDataSourceSchema(datasourceName);
  }

  /**
   * Returns a list of data sources.
   *
   * @returns The data sources the current user can query, or an empty array when the server
   * returns no body.
   */
  public async getDataSourceList() {
    const dataSourceList = await this.queryApi.getDataSourceList();
    return dataSourceList || [];
  }
}

/**
 * Validates query description.
 *
 * @param queryDescription - Query description to validate.
 * @param config - Query execution configuration.
 * @throws Error if query description is invalid.
 */
export function validateQueryDescription(queryDescription: QueryDescription): void {
  const { attributes, measures, filters, highlights, count, offset } = queryDescription;

  if (count && count < 0) {
    throw new TranslatableError('errors.invalidCountNegative', { count: count.toString() });
  }

  if (offset && offset < 0) {
    throw new TranslatableError('errors.invalidOffset', { offset: offset.toString() });
  }

  if (attributes.length + measures.length === 0) {
    throw new TranslatableError('errors.noDimensionsOrMeasures');
  }

  attributes.forEach((attribute) => {
    if (!attribute.skipValidation && !MetadataTypes.isAttribute(attribute)) {
      const { name: attributeName } = attribute;
      throw new TranslatableError('errors.invalidAttribute', { attributeName });
    }
  });

  measures.forEach((measure) => {
    if (!measure.skipValidation && !MetadataTypes.isMeasure(measure)) {
      throw new TranslatableError('errors.invalidMeasure', { measureName: measure.name });
    }
  });

  filters.forEach((filter) => {
    if (!filter.skipValidation && !MetadataTypes.isFilter(filter)) {
      throw new TranslatableError('errors.invalidFilter', { filterName: filter.name });
    }
  });

  highlights.forEach((highlight) => {
    if (!highlight.skipValidation && !MetadataTypes.isFilter(highlight)) {
      throw new TranslatableError('errors.invalidHighlight', { highlightName: highlight.name });
    }
  });
}

/**
 * Validates pivot query description.
 *
 * @param queryDescription - Pivot query description to validate.
 * @throws Error if query description is invalid.
 */
export function validatePivotQueryDescription(queryDescription: PivotQueryDescription): void {
  const { rowsAttributes, columnsAttributes, measures, filters, highlights, count, offset } =
    queryDescription;

  if (count && count < 0) {
    throw new TranslatableError('errors.invalidCountNegative', { count: count.toString() });
  }

  if (offset && offset < 0) {
    throw new TranslatableError('errors.invalidOffset', { offset: offset.toString() });
  }

  if (rowsAttributes.length + columnsAttributes.length + measures.length === 0) {
    throw new TranslatableError('errors.noDimensionsOrMeasures');
  }

  filters.forEach((filter) => {
    if (!filter.skipValidation && !MetadataTypes.isFilter(filter)) {
      throw new TranslatableError('errors.invalidFilter', { filterName: filter.name });
    }
  });

  highlights.forEach((highlight) => {
    if (!highlight.skipValidation && !MetadataTypes.isFilter(highlight)) {
      throw new TranslatableError('errors.invalidHighlight', { highlightName: highlight.name });
    }
  });
}

/**
 * Validates http client.
 *
 * @param httpClient - Http client to validate.
 * @throws Error if http client is invalid.
 */
function validateHttpClient(httpClient: HttpClient): void {
  if (!httpClient) {
    throw new TranslatableError('errors.missingHttpClient');
  }
  if (!httpClient.post) {
    throw new TranslatableError('errors.missingPostMethod');
  }
}
