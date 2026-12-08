import { Injectable } from '@angular/core';
import type { QueryResultData } from '@sisense/sdk-data';
import { getFilterListAndRelationsJaql } from '@sisense/sdk-data';
import {
  type ExecuteCsvQueryParams as ExecuteCsvQueryParamsPreact,
  type ExecuteCustomWidgetQueryParams as ExecuteCustomWidgetQueryParamsPreact,
  type ExecutePivotQueryParams as ExecutePivotQueryParamsPreact,
  type ExecuteQueryByWidgetIdParams as ExecuteQueryByWidgetIdParamsPreact,
  type ExecuteQueryParams as ExecuteQueryParamsPreact,
} from '@sisense/sdk-ui-preact';
import {
  executePivotQuery,
  executeQuery,
  executeQueryByWidgetId,
  executeQueryWithRowCount,
  HookAdapter,
  useExecuteCsvQueryInternal,
  useExecuteCustomWidgetQueryInternal,
} from '@sisense/sdk-ui-preact/internal';

import {
  createPluginContextConnector,
  createSisenseContextConnector,
} from '../component-wrapper-helpers';
import { TrackableService } from '../decorators/trackable.decorator';
import { SisenseContextService } from './sisense-context.service';

interface ExecuteQueryHandlers {
  /** Sync or async callback that allows to modify the JAQL payload before it is sent to the server. */
  beforeQuery?: ExecuteQueryParamsPreact['onBeforeQuery'];
}

/**
 * Parameters for data query execution.
 *
 * @public
 */
export interface ExecuteQueryParams
  extends Omit<ExecuteQueryParamsPreact, 'enabled' | 'onBeforeQuery'>,
    ExecuteQueryHandlers {}

/**
 * Parameters for data query by widget id execution.
 *
 * @public
 */
export interface ExecuteQueryByWidgetIdParams
  extends Omit<ExecuteQueryByWidgetIdParamsPreact, 'enabled' | 'onBeforeQuery'>,
    ExecuteQueryHandlers {}

/**
 * Parameters for pivot data query execution.
 *
 * @public
 */
export interface ExecutePivotQueryParams
  extends Omit<ExecutePivotQueryParamsPreact, 'enabled' | 'onBeforeQuery'>,
    ExecuteQueryHandlers {}

/**
 * Parameters for CSV data query execution.
 *
 * @public
 */
export interface ExecuteCsvQueryParams
  extends Omit<ExecuteCsvQueryParamsPreact, 'enabled' | 'onBeforeQuery'>,
    ExecuteQueryHandlers {}

/**
 * Parameters for custom widget query execution.
 *
 * @public
 */
export interface ExecuteCustomWidgetQueryParams
  extends Omit<ExecuteCustomWidgetQueryParamsPreact, 'enabled' | 'onBeforeQuery'>,
    ExecuteQueryHandlers {}

/**
 * Service for executing data queries.
 *
 * @group Queries
 * @public
 */
@Injectable({
  providedIn: 'root',
})
@TrackableService<QueryService>([
  'executeQuery',
  'executeQueryByWidgetId',
  'executePivotQuery',
  'executeCustomWidgetQuery',
])
export class QueryService {
  constructor(private sisenseContextService: SisenseContextService) {}

  /**
   * Executes a data query. If you want to display the query results, you can use
   * them to populate Compose SDK UI elements or third party UI elements.
   *
   * To learn how to populate third party UI elements with query results, see the
   * [External Charts Guide](/guides/sdk/guides/charts/guide-external-charts.html#query).
   *
   * @param params - Query parameters.
   * @returns Query result containing the data and, when `includeRowCount` is enabled,
   * the total row count of the query ignoring the `count` and `offset` paging.
   */
  async executeQuery(
    params: ExecuteQueryParams,
  ): Promise<{ data: QueryResultData; rowCount?: number }> {
    const {
      dataSource,
      dimensions,
      measures,
      filters,
      highlights,
      count,
      offset,
      ungroup,
      includeRowCount,
      beforeQuery,
    } = params;
    const app = await this.sisenseContextService.getApp();
    const { filters: filterList, relations: filterRelations } =
      getFilterListAndRelationsJaql(filters);
    const queryDescription = {
      dataSource,
      dimensions,
      measures,
      filters: filterList,
      filterRelations,
      highlights,
      count,
      offset,
      ungroup,
    };
    const executionConfig = { onBeforeQuery: beforeQuery };
    if (includeRowCount) {
      const { data, rowCount } = await executeQueryWithRowCount(
        queryDescription,
        app,
        executionConfig,
      );
      return { data, rowCount };
    }

    const data = await executeQuery(queryDescription, app, executionConfig);
    return { data };
  }

  /**
   * Executes a data query extracted from an existing widget in the Sisense instance.
   *
   * @param params - Parameters to identify the target widget.
   * @returns Query result.
   */
  async executeQueryByWidgetId(params: ExecuteQueryByWidgetIdParams) {
    const app = await this.sisenseContextService.getApp();

    return executeQueryByWidgetId({
      ...params,
      app,
      onBeforeQuery: params.beforeQuery,
    });
  }

  /**
   * Executes a data query for a pivot table.
   *
   * @param params - Pivot query parameters.
   * @returns Pivot query result.
   */
  async executePivotQuery(params: ExecutePivotQueryParams) {
    const {
      dataSource,
      rows,
      columns,
      values,
      grandTotals,
      filters,
      highlights,
      count,
      offset,
      beforeQuery,
    } = params;
    const { filters: filterList, relations: filterRelations } =
      getFilterListAndRelationsJaql(filters);

    const app = await this.sisenseContextService.getApp();
    const data = await executePivotQuery(
      {
        dataSource,
        rows,
        columns,
        values,
        grandTotals,
        filters: filterList,
        filterRelations,
        highlights,
        count,
        offset,
      },
      app,
      { onBeforeQuery: beforeQuery },
    );

    return { data };
  }

  /**
   * Executes a CSV data query.
   * Similar to {@link QueryService.executeQuery}, but returns the data in CSV format as text or as a stream.
   *
   * @param params - CSV query parameters.
   * @returns CSV query result.
   */
  async executeCsvQuery(params: ExecuteCsvQueryParams) {
    const hookAdapter = new HookAdapter(useExecuteCsvQueryInternal, [
      createPluginContextConnector(this.sisenseContextService),
      createSisenseContextConnector(this.sisenseContextService),
    ]);

    const resultPromise = new Promise<{ data: Blob | string }>((resolve, reject) => {
      hookAdapter.subscribe((res) => {
        const { data, isSuccess, isError, error } = res;
        if (isSuccess) {
          resolve({ data });
        } else if (isError) {
          reject(error);
        }
      });
    });

    hookAdapter.run(params);

    return resultPromise.finally(() => {
      hookAdapter.destroy();
    });
  }

  /**
   * Executes a data query from custom widget component props.
   *
   * This method takes custom widget props (dataSource, dataOptions, filters, etc.)
   * and executes the appropriate data query.
   *
   * @param params - Custom widget component props containing data source, data options, filters, etc.
   * @returns Promise resolving to query result with formatted data.
   */
  async executeCustomWidgetQuery(params: ExecuteCustomWidgetQueryParams) {
    const hookAdapter = new HookAdapter(useExecuteCustomWidgetQueryInternal, [
      createPluginContextConnector(this.sisenseContextService),
      createSisenseContextConnector(this.sisenseContextService),
    ]);

    const resultPromise = new Promise<{ data: QueryResultData }>((resolve, reject) => {
      hookAdapter.subscribe((res) => {
        const { data, isSuccess, isError, error } = res;
        if (isSuccess) {
          resolve({ data });
        } else if (isError) {
          reject(error);
        }
      });
    });

    hookAdapter.run(params);

    return resultPromise.finally(() => {
      hookAdapter.destroy();
    });
  }
}
