import type { DataSource, PivotQueryResultData, QueryResultData } from '@sisense/sdk-data';
import { EMPTY_PIVOT_QUERY_RESULT_DATA } from '@sisense/sdk-data';
import type { JaqlRequest, PivotQueryClient } from '@sisense/sdk-pivot-query-client';
import type { Task } from '@sisense/task-manager';
import { AbstractTaskManager, Step } from '@sisense/task-manager';

import type { EmptyObject } from '../helpers/utility-types.js';
import { withCalculatedDimensionParseCache } from '../jaql/calculated-dimension-datatype-cache.js';
import type { ParseCalculatedDimensionFn } from '../jaql/enrich-calculated-dimension-datatypes.js';
import { enrichCalculatedDimensionDatatypes } from '../jaql/enrich-calculated-dimension-datatypes.js';
import { getJaqlQueryPayload, getPivotJaqlQueryPayload } from '../jaql/get-jaql-query-payload.js';
import type { QueryApiDispatcher } from '../query-api-dispatcher/query-api-dispatcher.js';
import { QUERY_DEFAULT_LIMIT } from '../query-client.js';
import type { ResultColumnMetadata } from '../query-result/get-data-from-query-result.js';
import { getDataFromQueryResult } from '../query-result/get-data-from-query-result.js';
import { TranslatableError } from '../translation/translatable-error.js';
import type {
  AbortRequestFunction,
  CountRowsResponse,
  JaqlQueryPayload,
  JaqlResponse,
  QueryDescription,
  QueryGuid,
} from '../types.js';
import type { PivotQueryTaskPassport, QueryTaskPassport } from './query-task-passport.js';

type QueryTask = Task<QueryTaskPassport>;
type PivotQueryTask = Task<PivotQueryTaskPassport>;

/** A request that was sent and has not settled yet. */
type SentRequest = {
  /** Aborts the HTTP request (or the pivot socket query). */
  abort: AbortRequestFunction;
  /**
   * The `queryGuid` of the payload actually sent, after `onBeforeQuery`; the server cancels by it.
   * Absent for pivot queries, which aborting cancels, and when `onBeforeQuery` returned a payload
   * without one.
   */
  queryGuid?: QueryGuid;
};

/**
 * Tells whether `onBeforeQuery`, which is caller code, returned a payload at all.
 *
 * @param jaqlPayload - The value `onBeforeQuery` returned.
 * @returns `true` when it is an object.
 */
const isJaqlPayload = (jaqlPayload: unknown): jaqlPayload is object =>
  typeof jaqlPayload === 'object' && jaqlPayload !== null;

/**
 * Reads the `queryGuid` of a payload returned by `onBeforeQuery`, which is caller code and may
 * return no payload or one without a `queryGuid`.
 *
 * @param jaqlPayload - The payload that is sent.
 * @returns The payload's `queryGuid`, or `undefined` when it has none.
 */
const getSentQueryGuid = (jaqlPayload: unknown): QueryGuid | undefined => {
  if (!isJaqlPayload(jaqlPayload) || !('queryGuid' in jaqlPayload)) {
    return undefined;
  }
  const { queryGuid } = jaqlPayload;
  return typeof queryGuid === 'string' ? queryGuid : undefined;
};

/**
 * Runs data, count-rows, CSV and pivot query tasks: builds each JAQL payload (resolving
 * calculated-dimension datatypes), sends it and keeps the aborters to cancel sent requests.
 */
export class QueryTaskManager extends AbstractTaskManager {
  /** Sent, not yet settled requests by task id, to be able to cancel them. */
  private sentRequestsMap = new Map<string, SentRequest>();

  private queryApi: QueryApiDispatcher;

  /**
   * Client for handling pivot data.
   */
  private pivotQueryClient: PivotQueryClient;

  /**
   * Cached calculated-dimension formula parser. Instance-scoped so a data source + formula +
   * context is resolved once and shared across every widget/query of this client (and across
   * re-renders), rather than parsed once per widget.
   */
  private parseCalculatedDimension: ParseCalculatedDimensionFn;

  constructor(queryApi: QueryApiDispatcher, pivotQueryClient: PivotQueryClient) {
    super();
    this.queryApi = queryApi;
    this.pivotQueryClient = pivotQueryClient;
    this.parseCalculatedDimension = withCalculatedDimensionParseCache(
      this.queryApi.parseCalculatedDimension.bind(this.queryApi),
    );
  }

  /**
   * Resolves and stamps the result data type on calculated dimensions in the payload before it is
   * sent. See {@link enrichCalculatedDimensionDatatypes}. No-op when the payload has no unresolved
   * calculated dimensions, so regular queries are unaffected.
   *
   * @param jaqlPayload - The JAQL payload to enrich in place.
   * @param dataSource - The data source the query runs against.
   * @returns The same payload, with calculated-dimension datatypes resolved.
   */
  private async enrichJaqlPayload(
    jaqlPayload: JaqlQueryPayload,
    dataSource: DataSource,
  ): Promise<JaqlQueryPayload> {
    await enrichCalculatedDimensionDatatypes(
      jaqlPayload,
      dataSource,
      this.parseCalculatedDimension,
    );
    return jaqlPayload;
  }

  /**
   * Builds the JAQL payload for a data query, resolving calculated-dimension datatypes and
   * applying the optional `onBeforeQuery` hook.
   *
   * @param task - The query task carrying the query description and execution config.
   * @returns The JAQL payload ready to send.
   */
  private async prepareJaqlPayload(task: QueryTask): Promise<JaqlQueryPayload> {
    const { queryDescription, executionConfig } = task.passport;
    const jaqlPayload: JaqlQueryPayload = await this.enrichJaqlPayload(
      getJaqlQueryPayload(queryDescription, executionConfig.shouldSkipHighlightsWithoutAttributes),
      queryDescription.dataSource,
    );
    const onBeforeQuery = task.passport.executionConfig.onBeforeQuery;
    if (onBeforeQuery) {
      return onBeforeQuery(jaqlPayload);
    }
    return jaqlPayload;
  }

  private async sendJaqlQuery(task: QueryTask, jaqlPayload: JaqlQueryPayload) {
    const { queryDescription, taskId } = task.passport;
    const { responsePromise, abortHttpRequest } = this.queryApi.sendJaqlRequest(
      task.passport.queryDescription.dataSource,
      jaqlPayload,
    );
    this.sentRequestsMap.set(taskId, {
      abort: abortHttpRequest,
      queryGuid: getSentQueryGuid(jaqlPayload),
    });
    const jaqlResponse = await responsePromise.finally(() => {
      this.sentRequestsMap.delete(taskId);
    });

    validateJaqlResponse(jaqlResponse);

    return getDataFromQueryResult(
      jaqlResponse,
      buildResultColumnsMetadata(queryDescription, jaqlResponse.headers),
    );
  }

  /**
   * Builds the JAQL payload for a count-rows query. Paging (`count`/`offset`) is stripped so the
   * payload is page-independent, then calculated-dimension datatypes are resolved and the
   * optional `onBeforeQuery` hook is applied.
   *
   * @param task - The query task carrying the query description and execution config.
   * @returns The page-independent JAQL payload ready to send.
   */
  private async prepareCountRowsJaqlPayload(task: QueryTask): Promise<JaqlQueryPayload> {
    const { queryDescription, executionConfig } = task.passport;
    // The total row count is page-independent: the server ignores paging when counting,
    // and omitting count/offset keeps the payload identical across pages of the same query.
    const pageIndependentQueryDescription = {
      ...queryDescription,
      count: undefined,
      offset: undefined,
    };
    const jaqlPayload: JaqlQueryPayload = await this.enrichJaqlPayload(
      getJaqlQueryPayload(
        pageIndependentQueryDescription,
        executionConfig.shouldSkipHighlightsWithoutAttributes,
      ),
      queryDescription.dataSource,
    );
    const onBeforeQuery = executionConfig.onBeforeQuery;
    if (onBeforeQuery) {
      return onBeforeQuery(jaqlPayload);
    }
    return jaqlPayload;
  }

  private async sendCountRowsQuery(task: QueryTask, jaqlPayload: JaqlQueryPayload) {
    const { taskId } = task.passport;
    const { responsePromise, abortHttpRequest } = this.queryApi.sendCountRowsRequest(
      task.passport.queryDescription.dataSource,
      jaqlPayload,
    );
    this.sentRequestsMap.set(taskId, {
      abort: abortHttpRequest,
      queryGuid: getSentQueryGuid(jaqlPayload),
    });
    const countRowsResponse = await responsePromise.finally(() => {
      this.sentRequestsMap.delete(taskId);
    });

    validateCountRowsResponse(countRowsResponse);

    return countRowsResponse.countRows;
  }

  private async sendCsvQuery(
    task: QueryTask,
    jaqlPayload: JaqlQueryPayload,
  ): Promise<ReadableStream | void> {
    const { taskId } = task.passport;
    const { responsePromise, abortHttpRequest } = this.queryApi.sendDownloadCsvRequest(
      task.passport.queryDescription.dataSource,
      jaqlPayload,
    );
    this.sentRequestsMap.set(taskId, {
      abort: abortHttpRequest,
      queryGuid: getSentQueryGuid(jaqlPayload),
    });
    return responsePromise.finally(() => {
      this.sentRequestsMap.delete(taskId);
    });
  }

  /**
   * Cancels a sent data, count-rows or CSV query: aborts the HTTP request and asks the server to
   * cancel the query by the `queryGuid` of the payload that was sent. Nothing is sent to the
   * server when no request is in flight or the payload sent carried no `queryGuid`.
   *
   * @param task - The query task to cancel.
   * @returns A promise that resolves once the cancel request succeeds.
   */
  private async cancelDataRetrievalQuery(task: QueryTask): Promise<void> {
    const taskId = task.passport.taskId;
    const sentRequest = this.sentRequestsMap.get(taskId);
    if (!sentRequest) {
      return;
    }
    sentRequest.abort();
    this.sentRequestsMap.delete(taskId);
    if (sentRequest.queryGuid === undefined) {
      return;
    }
    await this.queryApi.sendCancelJaqlQueryRequest(
      sentRequest.queryGuid,
      task.passport.queryDescription.dataSource,
    );
  }

  /**
   * Builds the JAQL payload for a pivot query, resolving calculated-dimension datatypes and
   * applying the optional `onBeforeQuery` hook.
   *
   * @param task - The pivot query task carrying the pivot query description and execution config.
   * @returns The JAQL payload ready to send.
   */
  private async preparePivotJaqlPayload(task: PivotQueryTask): Promise<JaqlQueryPayload> {
    const { pivotQueryDescription, executionConfig } = task.passport;
    const jaqlPayload: JaqlQueryPayload = await this.enrichJaqlPayload(
      getPivotJaqlQueryPayload(
        pivotQueryDescription,
        executionConfig.shouldSkipHighlightsWithoutAttributes,
      ),
      pivotQueryDescription.dataSource,
    );
    const onBeforeQuery = task.passport.executionConfig.onBeforeQuery;
    if (onBeforeQuery) {
      return onBeforeQuery(jaqlPayload);
    }
    return jaqlPayload;
  }

  /**
   * Executes the pivot query and returns the result. When `onBeforeQuery` returned no payload
   * (sdk-ui's pivot table does, to capture the JAQL without running it), nothing is sent and the
   * result is empty: the pivot client has no query to load and would otherwise wait forever.
   *
   * @param task - The pivot query task, carrying the query description and execution config.
   * @param jaqlPayload - The prepared JAQL payload to send.
   * @returns A promise of the pivot query result data.
   */
  private sendPivotJaqlQuery(
    task: PivotQueryTask,
    jaqlPayload: JaqlQueryPayload,
  ): Promise<PivotQueryResultData> {
    if (!isJaqlPayload(jaqlPayload)) {
      return Promise.resolve(EMPTY_PIVOT_QUERY_RESULT_DATA);
    }
    const { pivotQueryDescription, taskId } = task.passport;
    const abortController = new AbortController();
    this.sentRequestsMap.set(taskId, { abort: () => abortController.abort() });
    return this.pivotQueryClient
      .queryData(
        jaqlPayload as unknown as JaqlRequest,
        true,
        pivotQueryDescription.count ?? QUERY_DEFAULT_LIMIT,
        false,
        abortController.signal,
      )
      .finally(() => {
        this.sentRequestsMap.delete(taskId);
      });
  }

  /**
   * Cancels a pivot query. Pivot queries run over the pivot socket, so aborting the request
   * cancels the query on the server by its own query guid.
   *
   * @param task - The pivot query task to cancel.
   * @returns A promise that resolves once the query is aborted.
   */
  private cancelPivotJaqlQuery(task: PivotQueryTask): Promise<void> {
    const taskId = task.passport.taskId;
    const sentRequest = this.sentRequestsMap.get(taskId);
    if (sentRequest) {
      sentRequest.abort();
      this.sentRequestsMap.delete(taskId);
    }
    return Promise.resolve();
  }

  public executeQuerySending = super.createFlow<QueryTaskPassport, EmptyObject, QueryResultData>([
    new Step('PREPARE_JAQL_PAYLOAD', this.prepareJaqlPayload.bind(this), async () => {}),
    new Step(
      'SEND_JAQL_QUERY',
      this.sendJaqlQuery.bind(this),
      this.cancelDataRetrievalQuery.bind(this),
    ),
  ]);

  public executeCountRowsSending = super.createFlow<QueryTaskPassport, EmptyObject, number>([
    new Step('PREPARE_JAQL_PAYLOAD', this.prepareCountRowsJaqlPayload.bind(this), async () => {}),
    new Step(
      'SEND_COUNT_ROWS_QUERY',
      this.sendCountRowsQuery.bind(this),
      this.cancelDataRetrievalQuery.bind(this),
    ),
  ]);

  public executeDownloadCsvSending = super.createFlow<QueryTaskPassport, EmptyObject, Blob>([
    new Step('PREPARE_JAQL_PAYLOAD', this.prepareJaqlPayload.bind(this), async () => {}),
    new Step(
      'SEND_DOWNLOAD_CSV_QUERY',
      this.sendCsvQuery.bind(this),
      this.cancelDataRetrievalQuery.bind(this),
    ),
  ]);

  public executePivotQuerySending = super.createFlow<
    PivotQueryTaskPassport,
    EmptyObject,
    PivotQueryResultData
  >([
    new Step('PREPARE_JAQL_PAYLOAD', this.preparePivotJaqlPayload.bind(this), async () => {}),
    new Step(
      'SEND_JAQL_QUERY',
      this.sendPivotJaqlQuery.bind(this),
      this.cancelPivotJaqlQuery.bind(this),
    ),
  ]);
}

/**
 * Describes every column of a query result, in response column order: one entry per queried
 * element, followed by one per column the response added on top of them.
 *
 * @param queryDescription - The attributes and measures the query asked for.
 * @param responseHeaders - The column headers of the JAQL response.
 * @returns The metadata of every result column.
 */
export function buildResultColumnsMetadata(
  queryDescription: Pick<QueryDescription, 'attributes' | 'measures'>,
  responseHeaders: string[] | undefined,
): ResultColumnMetadata[] {
  const queriedColumns = [...queryDescription.attributes, ...queryDescription.measures];

  // extra columns are assumed to have been added by advanced analytics functions.
  // They have no model element behind them, so the response header doubles as both
  // identity and display label.
  const extraColumns: ResultColumnMetadata[] = (responseHeaders || [])
    .slice(queriedColumns.length)
    .map((c) => ({ name: c, title: c, type: 'number' }));

  return [...queriedColumns, ...extraColumns];
}

/**
 * Asserts that a JAQL response exists and carries no error.
 *
 * @param jaqlResponse - The response to check.
 * @throws A translatable error for a missing response, or an error built from the server's
 * `details` and `database` fields when the response reports one.
 */
export function validateJaqlResponse(
  jaqlResponse: JaqlResponse | undefined,
): asserts jaqlResponse is JaqlResponse {
  if (!jaqlResponse) {
    throw new TranslatableError('errors.noJaqlResponse');
  }
  if (jaqlResponse.error) {
    // Build the message from the human-readable server fields only. `extraDetails`
    // is a structured object and must not be serialized into user-facing error text
    // (it would append raw JSON like {"baseTranslationException":...} to the message).
    const message = [jaqlResponse.details, jaqlResponse.database].filter(Boolean).join(' ');
    throw new Error(message);
  }
}

/**
 * Asserts that a count-rows response exists and carries a numeric `countRows`.
 *
 * @param countRowsResponse - The response to check.
 * @throws A translatable error when the response is missing or malformed.
 */
export function validateCountRowsResponse(
  countRowsResponse: CountRowsResponse | undefined,
): asserts countRowsResponse is CountRowsResponse {
  if (!countRowsResponse || typeof countRowsResponse.countRows !== 'number') {
    throw new TranslatableError('errors.invalidCountRowsResponse');
  }
}
