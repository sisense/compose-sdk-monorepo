import { DateLevels, DimensionalLevelAttribute, measureFactory } from '@sisense/sdk-data';
import type { PivotQueryClient } from '@sisense/sdk-pivot-query-client';
import { Task } from '@sisense/task-manager';

import type { QueryApiDispatcher } from '../query-api-dispatcher/query-api-dispatcher.js';
import { getDataFromQueryResult } from '../query-result/get-data-from-query-result.js';
import type { CountRowsResponse } from '../types.js';
import {
  buildResultColumnsMetadata,
  QueryTaskManager,
  validateCountRowsResponse,
  validateJaqlResponse,
} from './query-task-manager.js';
import { QueryTaskPassport } from './query-task-passport.js';

describe('QueryTaskManager cancelling a data query', () => {
  it('should not ask the server to cancel when no request is in flight', async () => {
    const sendCancelJaqlQueryRequest = vi.fn().mockResolvedValue(undefined);
    const queryApi = {
      sendCancelJaqlQueryRequest,
      parseCalculatedDimension: vi.fn(),
    } as unknown as QueryApiDispatcher;
    const manager = new QueryTaskManager(queryApi, {} as PivotQueryClient);
    const passport = new QueryTaskPassport(
      'SEND_JAQL_QUERY',
      { dataSource: 'test', attributes: [], measures: [], filters: [], highlights: [] },
      { shouldSkipHighlightsWithoutAttributes: false },
    );

    // The send step's cancel, reached with no request registered for the task: it was never sent
    // or has already settled, so there is no running query to name.
    const { cancelDataRetrievalQuery } = manager as unknown as {
      cancelDataRetrievalQuery: (task: Task<QueryTaskPassport>) => Promise<void>;
    };
    await cancelDataRetrievalQuery.call(manager, new Task([], passport, []));

    expect(sendCancelJaqlQueryRequest).not.toHaveBeenCalled();
  });
});

describe('validateCountRowsResponse', () => {
  it('should throw error for empty response', () => {
    expect(() => validateCountRowsResponse(undefined)).toThrow(
      'Invalid row count response received from the server.',
    );
  });

  it('should throw error for response without numeric countRows', () => {
    expect(() => validateCountRowsResponse({} as CountRowsResponse)).toThrow(
      'Invalid row count response received from the server.',
    );
  });

  it('should not throw error for valid response', () => {
    expect(validateCountRowsResponse({ countRows: 0 })).toBeUndefined();
  });
});

describe('validateJaqlResponse', () => {
  it('should throw error for empty', () => {
    expect(() => validateJaqlResponse(undefined)).toThrow(
      'No jaql response received from the server',
    );
  });

  it('should throw error', () => {
    const jaqlResponse = {
      error: true,
      details: 'Current user is not authorized to view the requested cube or data set',
      type: 'db_unauthorized',
      errorSource: 'query',
      httpStatusCode: 401,
      database: 'Sample ECommerce',
    };
    expect(() => validateJaqlResponse(jaqlResponse)).toThrow(
      `${jaqlResponse.details} ${jaqlResponse.database}`,
    );
  });

  it('should not include extraDetails JSON in the thrown message', () => {
    const jaqlResponse = {
      error: true,
      details: 'The dimension, Sample Retail.[Brand.Brand], was not found',
      extraDetails:
        '{"inFormulaValidation":"true","baseTranslationException":"DimensionNotFoundException","dimension":"Sample Retail.[Brand.Brand]"}',
    };

    let message = '';
    try {
      validateJaqlResponse(jaqlResponse);
    } catch (error) {
      message = (error as Error).message;
    }

    expect(message).toBe('The dimension, Sample Retail.[Brand.Brand], was not found');
    expect(message).not.toContain('{');
  });

  it('should not throw error', () => {
    const jaqlResponse = {
      metadata: [],
    };
    expect(validateJaqlResponse(jaqlResponse)).toBeUndefined();
  });
});

describe('buildResultColumnsMetadata', () => {
  const dateDays = new DimensionalLevelAttribute(
    'Days',
    '[Commerce.Date (Calendar)]',
    DateLevels.Days,
    'yyyy-MM-dd',
  );
  const years = new DimensionalLevelAttribute(
    'Years',
    '[Commerce.Date (Calendar)]',
    DateLevels.Years,
    'yyyy',
  );

  it('carries the aggregated attribute of a datetime measure through to the result column type', () => {
    const maxDate = measureFactory.max(dateDays, 'Max Date');

    const metadata = buildResultColumnsMetadata({ attributes: [years], measures: [maxDate] }, [
      'Years',
      'Max Date',
    ]);

    expect(metadata).toStrictEqual([years, maxDate]);
    const data = getDataFromQueryResult(
      {
        headers: ['Years', 'Max Date'],
        metadata: [{ jaql: { title: 'Years' } }, { jaql: { title: 'Max Date' } }],
        values: [
          [
            { data: '2010-01-01T00:00:00', text: '2010' },
            { data: '2010-12-31T00:00:00', text: '31/12/2010 00:00:00 AM' },
          ],
        ],
      },
      metadata,
    );
    expect(data.columns.map((column) => column.type)).toStrictEqual(['datetime', 'datetime']);
  });

  it('types the extra columns of advanced analytics as number', () => {
    const maxDate = measureFactory.max(dateDays, 'Max Date');

    const metadata = buildResultColumnsMetadata({ attributes: [], measures: [maxDate] }, [
      'Max Date',
      'Max Date_trend',
    ]);

    expect(metadata).toStrictEqual([
      maxDate,
      { name: 'Max Date_trend', title: 'Max Date_trend', type: 'number' },
    ]);
  });
});
