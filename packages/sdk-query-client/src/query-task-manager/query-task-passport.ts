import { TaskPassport } from '@sisense/task-manager';

import type {
  PivotQueryDescription,
  QueryDescription,
  QueryExecutionConfigInternal,
} from '../types.js';

type TaskType = 'SEND_JAQL_QUERY' | 'SEND_DOWNLOAD_CSV_QUERY' | 'SEND_COUNT_ROWS_QUERY';

/**
 * The task passport for a regular query task: sending a JAQL query, a CSV download query or a
 * count-rows query.
 */
export class QueryTaskPassport extends TaskPassport {
  public queryDescription: QueryDescription;

  public executionConfig: QueryExecutionConfigInternal;

  public type: TaskType;

  constructor(
    type: TaskType,
    queryDescription: QueryDescription,
    executionConfig: QueryExecutionConfigInternal,
  ) {
    super();
    this.queryDescription = queryDescription;
    this.type = type;
    this.executionConfig = executionConfig;
  }
}

/**
 * The task passport for a pivot query task.
 */
export class PivotQueryTaskPassport extends TaskPassport {
  public pivotQueryDescription: PivotQueryDescription;

  public executionConfig: QueryExecutionConfigInternal;

  public type: TaskType;

  constructor(
    type: TaskType,
    pivotQueryDescription: PivotQueryDescription,
    executionConfig: QueryExecutionConfigInternal,
  ) {
    super();
    this.pivotQueryDescription = pivotQueryDescription;
    this.type = type;
    this.executionConfig = executionConfig;
  }
}
