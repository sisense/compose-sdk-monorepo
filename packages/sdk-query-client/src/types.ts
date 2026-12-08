import type {
  Attribute,
  Cell,
  DataSource,
  Filter,
  FilterRelationsJaql,
  JaqlDataSource,
  Measure,
  MetadataItem,
  PivotAttribute,
  PivotGrandTotals,
  PivotMeasure,
  PivotQueryResultData,
  QueryResultData,
} from '@sisense/sdk-data';

/**
 * All the properties that fully describe a query you want to send.
 */
export type QueryDescription = {
  dataSource: DataSource;
  attributes: Attribute[];
  measures: Measure[];
  filters: Filter[];
  highlights: Filter[];
  filterRelations?: FilterRelationsJaql;
  count?: number;
  offset?: number;
  ungroup?: boolean;
};

/**
 * All the properties that fully describe a pivot query you want to send.
 */
export type PivotQueryDescription = {
  dataSource: DataSource;
  rowsAttributes: (Attribute | PivotAttribute)[];
  columnsAttributes: (Attribute | PivotAttribute)[];
  measures: (Measure | PivotMeasure)[];
  grandTotals: PivotGrandTotals;
  filters: Filter[];
  highlights: Filter[];
  filterRelations?: FilterRelationsJaql;
  count?: number;
  offset?: number;
};

/**
 * Additional configuration for query execution.
 */
export type QueryExecutionConfig = {
  /**
   * Sync or async callback that allows to modify the JAQL payload before it is sent to the server.
   */
  onBeforeQuery?: (jaql: JaqlQueryPayload) => JaqlQueryPayload | Promise<JaqlQueryPayload>;
};

/**
 * The query execution configuration with the client-level settings added by the query client.
 */
export type QueryExecutionConfigInternal = QueryExecutionConfig & {
  shouldSkipHighlightsWithoutAttributes: boolean;
};

/**
 * The options part of a JAQL query payload: the data source, request identity, paging and, for
 * pivot queries, the pivot-only options.
 */
export type QueryOptions = {
  // notice datasource (in lower case) is expected by JAQL API
  datasource: JaqlDataSource;
  by: string;
  queryGuid: string;
  count?: number;
  offset?: number;
  // ungroup may be needed for queries with no aggregation
  ungroup?: boolean;

  /* PIVOT OPTIONS START */
  dashboard?: string;
  widget?: string;
  format?: string;
  grandTotals?: {
    title?: string;
    columns?: boolean;
    rows?: boolean;
  };
  /* PIVOT OPTIONS END */
};

/**
 * A running query: a promise of its result data and a function that cancels it.
 */
export type ExecutingQueryResult = {
  resultPromise: Promise<QueryResultData>;
  cancel: (reason?: string) => Promise<void>;
};

/**
 * A running count-rows query: a promise of the total row count and a function that cancels it.
 */
export type ExecutingCountRowsQueryResult = {
  resultPromise: Promise<number>;
  cancel: (reason?: string) => Promise<void>;
};

/**
 * A running CSV download query: a promise of the CSV file contents and a function that cancels it.
 */
export type ExecutingCsvQueryResult = {
  resultPromise: Promise<Blob>;
  cancel: (reason?: string) => Promise<void>;
};

/**
 * A running pivot query: a promise of its pivot result data and a function that cancels it.
 */
export type ExecutingPivotQueryResult = {
  resultPromise: Promise<PivotQueryResultData>;
  cancel: (reason?: string) => Promise<void>;
};

/**
 * The JAQL query payload sent to the server: the query options, the metadata items and, when set,
 * the filter relations.
 */
export type JaqlQueryPayload = QueryOptions & {
  filterRelations?: FilterRelationsJaql;
  metadata: MetadataItem[];
};

/**
 * Response of the server's JAQL count-rows endpoint.
 */
export type CountRowsResponse = {
  countRows: number;
};

/**
 * Response of the server's JAQL endpoint: the result metadata and values on success, or the
 * error fields when the query failed.
 */
export type JaqlResponse = {
  metadata?: MetadataItem[];
  headers?: string[];
  values?: Cell[][] | Cell[];
  error?: boolean;
  details?: string;
  extraDetails?: string;
  type?: string;
  errorSource?: string;
  httpStatusCode?: number;
  database?: string;
};

/**
 * Aborts an in-flight HTTP request, optionally with a reason.
 */
export type AbortRequestFunction = (reason?: string) => void;

/**
 * The unique identifier of a query, sent as `queryGuid` and used to cancel it.
 */
export type QueryGuid = string;

/**
 * Response of the server's calculated-dimension formula parse endpoint.
 *
 * A discriminated union on `error`: on success it carries the resolved result `dataType` (e.g.
 * `text`, `numeric`, `datetime`); when the formula fails validation the server returns
 * `error: true` with a human-readable `message` instead.
 */
export type CalculatedDimensionParseResponse =
  | { error?: false; dataType?: string }
  | { error: true; message?: string };
