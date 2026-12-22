/** @vitest-environment jsdom */

/* eslint-disable @typescript-eslint/unbound-method */
import type { PivotQueryResultData } from '@sisense/sdk-data';
import { EMPTY_PIVOT_QUERY_RESULT_DATA } from '@sisense/sdk-data';
import type { ExecuteQueryByWidgetIdParams, ExecuteQueryParams } from '@sisense/sdk-ui-angular';
import {
  executePivotQuery,
  executeQuery,
  executeQueryByWidgetId,
  executeQueryWithRowCount,
} from '@sisense/sdk-ui-preact/internal';
import type { Mock, Mocked } from 'vitest';

import type { ExecutePivotQueryParams } from './query.service';
import { QueryService } from './query.service';
import type { SisenseContextService } from './sisense-context.service';

vi.mock('../decorators/trackable.decorator', () => ({
  TrackableService: (_target: unknown, _key: string, descriptor: PropertyDescriptor) => descriptor,
}));

vi.mock('@sisense/sdk-ui-preact/internal', () => ({
  executeQuery: vi.fn(),
  executeQueryByWidgetId: vi.fn(),
  executePivotQuery: vi.fn(),
  executeQueryWithRowCount: vi.fn(),
}));

const executeQueryMock = executeQuery as Mock<typeof executeQuery>;
const executeQueryByWidgetIdMock = executeQueryByWidgetId as Mock<typeof executeQueryByWidgetId>;
const executePivotQueryMock = executePivotQuery as Mock<typeof executePivotQuery>;
const executeQueryWithRowCountMock = executeQueryWithRowCount as Mock<
  typeof executeQueryWithRowCount
>;

describe('QueryService', () => {
  let queryService: QueryService;
  let sisenseContextServiceMock: Mocked<SisenseContextService>;

  beforeEach(() => {
    vi.clearAllMocks();

    sisenseContextServiceMock = {
      getApp: vi.fn().mockResolvedValue({}),
    } as unknown as Mocked<SisenseContextService>;

    queryService = new QueryService(sisenseContextServiceMock);
  });

  it('should be created', () => {
    expect(queryService).toBeTruthy();
  });

  describe('executeQuery', () => {
    it('should execute a data query', async () => {
      executeQueryMock.mockResolvedValue({
        columns: [],
        rows: [],
      });

      const params: ExecuteQueryParams = {
        dataSource: 'Sample ECommerce',
        dimensions: [],
        measures: [],
        filters: [],
        highlights: [],
        count: 10,
        offset: 0,
        beforeQuery: vi.fn(),
      };
      const result = await queryService.executeQuery(params);
      expect(sisenseContextServiceMock.getApp).toHaveBeenCalled();
      expect(executeQueryMock).toHaveBeenCalledWith(
        {
          dataSource: 'Sample ECommerce',
          dimensions: [],
          measures: [],
          filters: [],
          highlights: [],
          count: 10,
          offset: 0,
        },
        {},
        { onBeforeQuery: expect.any(Function) },
      );
      expect(result).toEqual({ data: { columns: [], rows: [] } });
    });

    it('should execute a data query with total row count when includeRowCount is enabled', async () => {
      executeQueryWithRowCountMock.mockResolvedValue({
        data: { columns: [], rows: [] },
        rowCount: 1234,
      });

      const params: ExecuteQueryParams = {
        dataSource: 'Sample ECommerce',
        dimensions: [],
        measures: [],
        filters: [],
        highlights: [],
        count: 10,
        offset: 0,
        includeRowCount: true,
        beforeQuery: vi.fn(),
      };
      const result = await queryService.executeQuery(params);

      expect(executeQueryWithRowCountMock).toHaveBeenCalledWith(
        {
          dataSource: 'Sample ECommerce',
          dimensions: [],
          measures: [],
          filters: [],
          highlights: [],
          count: 10,
          offset: 0,
        },
        {},
        { onBeforeQuery: expect.any(Function) },
      );
      expect(executeQueryMock).not.toHaveBeenCalled();
      expect(result).toEqual({
        data: { columns: [], rows: [] },
        rowCount: 1234,
      });
    });

    it('should not request total row count by default', async () => {
      executeQueryMock.mockResolvedValue({
        columns: [],
        rows: [],
      });

      const params: ExecuteQueryParams = {
        dataSource: 'Sample ECommerce',
        dimensions: [],
        measures: [],
        filters: [],
        highlights: [],
      };
      const result = await queryService.executeQuery(params);

      expect(executeQueryWithRowCountMock).not.toHaveBeenCalled();
      expect(result.rowCount).toBeUndefined();
    });
  });

  describe('executeQueryByWidgetId', () => {
    it('should execute a data query by widget ID', async () => {
      executeQueryByWidgetIdMock.mockResolvedValue({
        data: { columns: [], rows: [] },
        query: { dimensions: [], measures: [], filters: [], highlights: [] },
        pivotQuery: undefined,
      });

      const params: ExecuteQueryByWidgetIdParams = {
        widgetOid: 'mockedWidgetOid',
        dashboardOid: 'mockedDashboardOid',
      };

      const result = await queryService.executeQueryByWidgetId(params);

      expect(sisenseContextServiceMock.getApp).toHaveBeenCalled();

      expect(executeQueryByWidgetIdMock).toHaveBeenCalledWith({
        ...params,
        app: {},
      });
      expect(result).toEqual({
        data: { columns: [], rows: [] },
        query: { dimensions: [], measures: [], filters: [], highlights: [] },
        pivotQuery: undefined,
      });
    });
  });

  describe('executePivotQuery', () => {
    it('should execute a pivot data query', async () => {
      const mockData: PivotQueryResultData = EMPTY_PIVOT_QUERY_RESULT_DATA;
      executePivotQueryMock.mockResolvedValue(mockData);

      const params: ExecutePivotQueryParams = {
        dataSource: 'Sample ECommerce',
        rows: [],
        columns: [],
        values: [],
        filters: [],
        highlights: [],
        grandTotals: {},
        count: 10,
        offset: 0,
        beforeQuery: vi.fn(),
      };
      const result = await queryService.executePivotQuery(params);
      expect(sisenseContextServiceMock.getApp).toHaveBeenCalled();
      expect(executePivotQueryMock).toHaveBeenCalledWith(
        {
          dataSource: params.dataSource,
          rows: params.rows,
          columns: params.columns,
          values: params.values,
          filters: params.filters,
          highlights: params.highlights,
          grandTotals: params.grandTotals,
          count: params.count,
          offset: params.offset,
        },
        {},
        { onBeforeQuery: params.beforeQuery },
      );
      expect(result).toEqual({ data: mockData });
    });
  });
});
