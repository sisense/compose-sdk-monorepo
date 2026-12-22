import { defined } from '@/__test-helpers__/defined';
import { sampleEcommerceDashboard } from '@/domains/dashboarding/dashboard-model/__mocks__/sample-ecommerce-dashboard';
import { widgetModelTranslator } from '@/index';

import {
  MOCK_CODE_EXECUTE_PIVOT_QUERY_REACT_1,
  MOCK_CODE_EXECUTE_QUERY_REACT_2,
} from '../__mocks__/mock-code-for-queries';
import type { ExecutePivotQueryCodeParams, ExecuteQueryCodeParams } from '../types';
import * as executeQueryComposer from './execute-query-composer';

describe('executeQueryComposer', () => {
  describe('toExecuteQueryParams', () => {
    it('should translate widget model to query params', () => {
      const widgets = defined(sampleEcommerceDashboard.widgets, 'sampleEcommerceDashboard.widgets');
      widgets.forEach((widget) => {
        const widgetModel = widgetModelTranslator.fromWidgetDto(widget);
        const queryParams = widgetModelTranslator.toExecuteQueryParams(widgetModel);
        expect(queryParams).toBeDefined();
        if (!queryParams) return;
      });
    });
  });

  describe('toExecuteQueryCode', () => {
    let queryCodeParams: ExecuteQueryCodeParams;
    beforeEach(() => {
      queryCodeParams = {
        queryParams: {
          dataSource: 'Sample ECommerce',
          dimensions: [],
          measures: [],
          filters: [],
          highlights: [],
        },
      }; // react by default
    });

    it('should compose client-side widget code in React with chart not included', () => {
      expect(executeQueryComposer.toExecuteQueryCode(queryCodeParams)).toEqual(
        MOCK_CODE_EXECUTE_QUERY_REACT_2,
      );
    });
  });

  describe('toExecutePivotQueryCode', () => {
    let pivotQueryCodeParams: ExecutePivotQueryCodeParams;
    beforeEach(() => {
      pivotQueryCodeParams = {
        pivotQueryParams: {
          dataSource: 'Sample ECommerce',
          rows: [],
          values: [],
          filters: [],
          highlights: [],
        },
      }; // react by default
    });

    it('should compose client-side widget code in React with chart not included 1', () => {
      expect(executeQueryComposer.toExecutePivotQueryCode(pivotQueryCodeParams)).toEqual(
        MOCK_CODE_EXECUTE_PIVOT_QUERY_REACT_1,
      );
    });
  });
});
