import type { CalculatedMeasure, FilterRelations, Measure } from '@sisense/sdk-data';
import {
  isFilterRelations,
  isLevelAttribute,
  isMembersFilter,
  Sort,
  withoutGuids,
} from '@sisense/sdk-data';
import { describe, expect, it } from 'vitest';

import { defined } from '@/__test-helpers__/defined';

import {
  SAMPLE_ECOMMERCE_MEASURED_VALUE_REVENUE_BY_GENDER_QUERY,
  SAMPLE_ECOMMERCE_MULTI_LEVEL_DATE_FILTERS_QUERY,
} from '../../../../__mocks__/nlq-v3-translator/example-queries.js';
import {
  MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
  MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
} from '../../__mocks__/mock-data-sources.js';
import type { NlqTranslationErrorResult } from '../../types.js';
import { getSuccessData } from '../shared/utils/translation-helpers.js';
import { flattenFilters } from '../shared/validation/flatten-filters.js';
import type { QueryJSON } from '../types.js';
import { translateQueryFromJSON } from './translate-query-from-json.js';

function isCalculatedMeasure(measure: Measure): measure is CalculatedMeasure {
  return 'expression' in measure && 'context' in measure;
}

/** Maps each date-level members filter to its members, keyed by the filter's granularity. */
function getMembersByDateLevel(
  filters: Parameters<typeof flattenFilters>[0],
): Record<string, string[]> {
  return Object.fromEntries(
    flattenFilters(filters)
      .filter(isMembersFilter)
      .flatMap(({ attribute, members }) =>
        isLevelAttribute(attribute) ? [[attribute.granularity, members]] : [],
      ),
  );
}

describe('translateQueryFromJSON', () => {
  it('should translate query json', () => {
    const mockQueryJSON = {
      dimensions: ['DM.Category.Category', 'DM.Brand.Brand'],
      measures: [
        {
          function: 'measureFactory.sum',
          args: ['DM.Commerce.Revenue', 'Total Revenue'],
        },
        {
          function: 'measureFactory.sum',
          args: ['DM.Commerce.Cost', 'Total Cost'],
        },
      ],
      filters: [
        {
          function: 'filterFactory.members',
          args: ['DM.Commerce.Date.Years', ['2024-01-01T00:00:00']],
        },
        {
          function: 'filterFactory.topRanking',
          args: [
            'DM.Brand.Brand',
            {
              function: 'measureFactory.sum',
              args: ['DM.Commerce.Revenue', 'Total Revenue'],
            },
            5,
          ],
        },
      ],
    };

    const result = translateQueryFromJSON({
      data: mockQueryJSON,
      context: {
        dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
        tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
      },
    });

    expect(result.success).toBe(true);
    expect(result).toHaveProperty('data');
    const query = getSuccessData(result);
    expect({
      ...query,
      ...(query.filters && { filters: withoutGuids(query.filters) }),
    }).toMatchSnapshot();
  });

  it('should accept empty datetime members filters as include-all no-op', () => {
    const mockQueryJSON = {
      dimensions: ['DM.Commerce.Date.Months'],
      measures: [
        {
          function: 'measureFactory.sum',
          args: ['DM.Commerce.Revenue', 'Total Revenue'],
        },
      ],
      filters: [
        {
          function: 'filterFactory.members',
          args: ['DM.Commerce.Date.Months', []],
        },
      ],
    };

    const result = translateQueryFromJSON({
      data: mockQueryJSON,
      context: {
        dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
        tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
      },
    });

    expect(result.success).toBe(true);
    const query = getSuccessData(result);
    const filters = flattenFilters(query.filters);
    expect(filters).toHaveLength(1);
    expect(isMembersFilter(filters[0]) && filters[0].members.length === 0).toBe(true);
  });

  describe('error handling', () => {
    it('should return structured error when dimensions translation fails', () => {
      const mockQueryJSON = {
        dimensions: [123, 'DM.Brand.Brand'], // Invalid: contains non-string
        measures: [
          {
            function: 'measureFactory.sum',
            args: ['DM.Commerce.Revenue', 'Total Revenue'],
          },
        ],
        filters: [],
      };

      const result = translateQueryFromJSON({
        data: mockQueryJSON as QueryJSON,
        context: {
          dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
          tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
        },
      });

      expect(result.success).toBe(false);
      expect(result).toHaveProperty('errors');
      const errorResponse = result as NlqTranslationErrorResult;
      expect(errorResponse.errors).toHaveLength(1);
      expect(errorResponse.errors[0]).toMatchObject({
        path: 'dimensions[0]',
        input: 123,
        message: expect.stringContaining(
          "Invalid dimension item. Expected a string (composeCode), a function call for a calculated dimension, or an object with 'column' and optional 'sortType'.",
        ),
      });
    });

    it('should return structured error when measures translation fails', () => {
      const mockQueryJSON = {
        dimensions: ['DM.Category.Category'],
        measures: [
          'invalid-measure', // Invalid: should be function call object
        ],
        filters: [],
      };

      const result = translateQueryFromJSON({
        data: mockQueryJSON as unknown as QueryJSON,
        context: {
          dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
          tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
        },
      });

      expect(result.success).toBe(false);
      expect(result).toHaveProperty('errors');
      const errorResponse = result as NlqTranslationErrorResult;
      expect(errorResponse.errors).toHaveLength(1);
      expect(errorResponse.errors[0]).toMatchObject({
        path: 'measures[0]',
        input: 'invalid-measure',
        message: expect.stringContaining(
          "Invalid measure item. Expected a function call (function/args) or object with 'column' and optional 'sortType'.",
        ),
      });
    });

    it('should return structured error when filters translation fails', () => {
      const invalidFilter = {
        function: 'filterFactory.members',
        args: ['DM.NonExistentTable.Column', ['test']], // Invalid: table doesn't exist
      };
      const mockQueryJSON = {
        dimensions: ['DM.Category.Category'],
        measures: [
          {
            function: 'measureFactory.sum',
            args: ['DM.Commerce.Revenue', 'Total Revenue'],
          },
        ],
        filters: [invalidFilter],
      };

      const result = translateQueryFromJSON({
        data: mockQueryJSON,
        context: {
          dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
          tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
        },
      });

      expect(result.success).toBe(false);
      expect(result).toHaveProperty('errors');
      const errorResponse = result as NlqTranslationErrorResult;
      expect(errorResponse.errors).toHaveLength(1);
      expect(errorResponse.errors[0]).toMatchObject({
        path: 'filters[0]',
        input: invalidFilter,
        message: expect.stringContaining("Table 'NonExistentTable' not found in the data model"),
      });
    });

    it('should return structured error when measuredValue filters contain FilterRelations', () => {
      const measuredValueWithLogicOr = {
        function: 'measureFactory.measuredValue',
        args: [
          {
            function: 'measureFactory.sum',
            args: ['DM.Commerce.Revenue', 'Filtered Revenue'],
          },
          [
            {
              function: 'filterFactory.logic.or',
              args: [
                {
                  function: 'filterFactory.members',
                  args: ['DM.Country.Country', ['United States']],
                },
                {
                  function: 'filterFactory.members',
                  args: ['DM.Commerce.Gender', ['Male']],
                },
              ],
            },
          ],
        ],
      };
      const mockQueryJSON = {
        dimensions: [],
        measures: [measuredValueWithLogicOr],
        filters: [],
      };

      const result = translateQueryFromJSON({
        data: mockQueryJSON,
        context: {
          dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
          tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
        },
      });

      expect(result.success).toBe(false);
      const errorResponse = result as NlqTranslationErrorResult;
      expect(errorResponse.errors[0]).toMatchObject({
        path: 'measures[0]',
        input: measuredValueWithLogicOr,
        message: expect.stringContaining(
          'FilterRelations (filterFactory.logic.or / filterFactory.logic.and) is not supported inside measureFactory.measuredValue filters',
        ),
      });
    });

    it('should translate measuredValue with plain filters successfully', () => {
      const result = translateQueryFromJSON({
        data: SAMPLE_ECOMMERCE_MEASURED_VALUE_REVENUE_BY_GENDER_QUERY,
        context: {
          dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
          tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
        },
      });

      expect(result.success).toBe(true);
      const query = getSuccessData(result);
      const { measures, dimensions, filters: queryFilters } = query;
      expect(measures).toHaveLength(1);
      expect(dimensions).toEqual([]);
      expect(queryFilters).toEqual([]);

      const measure = defined(measures, 'measures')[0];
      expect(measure.name).toBe('Revenue (Female and Male)');
      expect(measure.composeCode).toContain('measureFactory.measuredValue');
      expect(measure.composeCode).toContain('filterFactory.members');
      expect(measure.composeCode).toContain("'Revenue (Female and Male)'");
      expect(isCalculatedMeasure(measure)).toBe(true);
      const calculatedMeasure = measure as CalculatedMeasure;
      expect(calculatedMeasure.expression).toMatch(/^\(.+,/);
      expect(Object.keys(calculatedMeasure.context)).toHaveLength(2);
    });

    it('should translate query-level FilterRelations when not inside measuredValue', () => {
      const mockQueryJSON = {
        dimensions: ['DM.Category.Category'],
        measures: [
          {
            function: 'measureFactory.sum',
            args: ['DM.Commerce.Revenue', 'Total Revenue'],
          },
        ],
        filters: [
          {
            function: 'filterFactory.logic.or',
            args: [
              {
                function: 'filterFactory.members',
                args: ['DM.Country.Country', ['United States']],
              },
              {
                function: 'filterFactory.members',
                args: ['DM.Commerce.Gender', ['Male']],
              },
            ],
          },
        ],
      };

      const result = translateQueryFromJSON({
        data: mockQueryJSON,
        context: {
          dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
          tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
        },
      });

      expect(result.success).toBe(true);
      const query = getSuccessData(result);
      const { measures, dimensions, filters: queryFilters } = query;
      expect(dimensions).toHaveLength(1);
      expect(measures).toHaveLength(1);
      expect(defined(measures, 'measures')[0]?.name).toBe('Total Revenue');
      expect(queryFilters).toBeDefined();
      expect(isFilterRelations(queryFilters)).toBe(true);
      const filters = queryFilters as FilterRelations;
      expect(filters.operator).toBe('OR');
      expect(filters.composeCode).toContain('filterFactory.logic.or');
      expect(withoutGuids(filters)).toMatchSnapshot();
    });

    it('should return structured error when highlights translation fails', () => {
      const invalidHighlight = {
        function: 'measureFactory.sum', // Invalid: measures cannot be highlights
        args: ['DM.Commerce.Revenue'],
      };
      const mockQueryJSON = {
        dimensions: ['DM.Category.Category'],
        measures: [
          {
            function: 'measureFactory.sum',
            args: ['DM.Commerce.Revenue', 'Total Revenue'],
          },
        ],
        filters: [],
        highlights: [invalidHighlight],
      };

      const result = translateQueryFromJSON({
        data: mockQueryJSON,
        context: {
          dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
          tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
        },
      });

      expect(result.success).toBe(false);
      expect(result).toHaveProperty('errors');
      const errorResponse = result as NlqTranslationErrorResult;
      expect(errorResponse.errors).toHaveLength(1);
      expect(errorResponse.errors[0]).toMatchObject({
        path: 'highlights[0]',
        input: invalidHighlight,
        message: expect.stringContaining('Invalid filter JSON'),
      });
    });

    it('should collect and return multiple structured errors from different contexts', () => {
      const invalidMeasure = {
        function: 'measureFactory.nonExistentFunction', // Invalid: function doesn't exist
        args: ['DM.Commerce.Revenue'],
      };
      const invalidFilter = {
        function: 'filterFactory.members',
        args: ['DM.InvalidTable.Column', ['test']], // Invalid: table doesn't exist
      };
      const mockQueryJSON = {
        dimensions: [null, 'DM.Brand.Brand'], // Invalid: contains null
        measures: [invalidMeasure],
        filters: [invalidFilter],
      };

      const result = translateQueryFromJSON({
        data: mockQueryJSON as QueryJSON,
        context: {
          dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
          tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
        },
      });

      expect(result.success).toBe(false);
      expect(result).toHaveProperty('errors');
      const errorResponse = result as NlqTranslationErrorResult;
      expect(errorResponse.errors).toHaveLength(3);

      // Check dimensions error
      const dimensionError = errorResponse.errors.find((e) => e.path === 'dimensions[0]');
      expect(dimensionError).toBeDefined();
      expect(dimensionError).toMatchObject({
        path: 'dimensions[0]',
        input: null,
        message: expect.stringContaining(
          "Invalid dimension item. Expected a string (composeCode), a function call for a calculated dimension, or an object with 'column' and optional 'sortType'.",
        ),
      });

      // Check measures error
      const measureError = errorResponse.errors.find((e) => e.path === 'measures[0]');
      expect(measureError).toBeDefined();
      expect(measureError).toMatchObject({
        path: 'measures[0]',
        input: invalidMeasure,
        message: expect.stringContaining('measureFactory.nonExistentFunction'),
      });

      // Check filters error
      const filterError = errorResponse.errors.find((e) => e.path === 'filters[0]');
      expect(filterError).toBeDefined();
      expect(filterError).toMatchObject({
        path: 'filters[0]',
        input: invalidFilter,
        message: expect.stringContaining("Table 'InvalidTable' not found"),
      });
    });

    it('should handle complex nested filter errors with proper context', () => {
      const invalidFilter = {
        function: 'filterFactory.logic.and',
        args: [
          {
            function: 'filterFactory.members',
            args: ['DM.Country.NonExistentColumn', ['test']], // Invalid column
          },
          {
            function: 'filterFactory.measureGreaterThan',
            args: [
              {
                function: 'measureFactory.invalidAggregation', // Invalid measure function
                args: ['DM.Commerce.Revenue'],
              },
              1000,
            ],
          },
        ],
      };
      const mockQueryJSON = {
        dimensions: ['DM.Category.Category'],
        measures: [
          {
            function: 'measureFactory.sum',
            args: ['DM.Commerce.Revenue', 'Total Revenue'],
          },
        ],
        filters: [invalidFilter],
      };

      const result = translateQueryFromJSON({
        data: mockQueryJSON,
        context: {
          dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
          tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
        },
      });

      expect(result.success).toBe(false);
      expect(result).toHaveProperty('errors');
      const errorResponse = result as NlqTranslationErrorResult;
      expect(errorResponse.errors).toHaveLength(1);
      expect(errorResponse.errors[0]).toMatchObject({
        path: 'filters[0]',
        input: invalidFilter,
      });
    });

    it('should handle invalid function calls in measures with proper context', () => {
      const invalidMeasure = {
        function: 'filterFactory.members', // Invalid: filter function used as measure
        args: ['DM.Country.Country', ['United States']],
      };
      const mockQueryJSON = {
        dimensions: ['DM.Category.Category'],
        measures: [invalidMeasure],
        filters: [],
      };

      const result = translateQueryFromJSON({
        data: mockQueryJSON,
        context: {
          dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
          tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
        },
      });

      expect(result.success).toBe(false);
      expect(result).toHaveProperty('errors');
      const errorResponse = result as NlqTranslationErrorResult;
      expect(errorResponse.errors).toHaveLength(1);
      expect(errorResponse.errors[0]).toMatchObject({
        path: 'measures[0]',
        input: invalidMeasure,
        message: expect.stringContaining('Invalid measure JSON'),
      });
    });

    it('should handle attribute validation errors in dimensions', () => {
      const mockQueryJSON = {
        dimensions: ['DM.Category'], // Invalid: insufficient parts
        measures: [
          {
            function: 'measureFactory.sum',
            args: ['DM.Commerce.Revenue', 'Total Revenue'],
          },
        ],
        filters: [],
      };

      const result = translateQueryFromJSON({
        data: mockQueryJSON,
        context: {
          dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
          tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
        },
      });

      expect(result.success).toBe(false);
      expect(result).toHaveProperty('errors');
      const errorResponse = result as NlqTranslationErrorResult;
      expect(errorResponse.errors).toHaveLength(1);
      expect(errorResponse.errors[0]).toMatchObject({
        path: 'dimensions[0]',
        input: 'DM.Category',
        message: expect.stringContaining('Invalid dimensional element name format'),
      });
    });

    it('should handle date level validation errors in filters', () => {
      const invalidFilter = {
        function: 'filterFactory.members',
        args: ['DM.Country.Country.Years', ['2024']], // Invalid: date level on non-datetime column
      };
      const mockQueryJSON = {
        dimensions: ['DM.Category.Category'],
        measures: [
          {
            function: 'measureFactory.sum',
            args: ['DM.Commerce.Revenue', 'Total Revenue'],
          },
        ],
        filters: [invalidFilter],
      };

      const result = translateQueryFromJSON({
        data: mockQueryJSON,
        context: {
          dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
          tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
        },
      });

      expect(result.success).toBe(false);
      expect(result).toHaveProperty('errors');
      const errorResponse = result as NlqTranslationErrorResult;
      expect(errorResponse.errors).toHaveLength(1);
      expect(errorResponse.errors[0]).toMatchObject({
        path: 'filters[0]',
        input: invalidFilter,
        message: expect.stringMatching(/Invalid date level 'Years'.*not a datetime column/),
      });
    });
  });

  describe('styled columns', () => {
    it('should translate styled dimension columns with sortType', () => {
      const mockQueryJSON = {
        dimensions: ['DM.Category.Category', { column: 'DM.Brand.Brand', sortType: 'sortAsc' }],
        measures: [
          {
            function: 'measureFactory.sum',
            args: ['DM.Commerce.Revenue', 'Total Revenue'],
          },
        ],
        filters: [],
      };

      const result = translateQueryFromJSON({
        data: mockQueryJSON as QueryJSON,
        context: {
          dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
          tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
        },
      });

      expect(result.success).toBe(true);
      expect(result).toHaveProperty('data');
      const query = getSuccessData(result);
      const dimensions = defined(query.dimensions, 'query.dimensions');
      expect(dimensions).toHaveLength(2);
      expect(dimensions[0].composeCode).toBe('DM.Category.Category');
      expect(dimensions[0].getSort()).toBe(0); // Sort.None
      expect(dimensions[1].composeCode).toBe('DM.Brand.Brand');
      expect(dimensions[1].getSort()).toBe(1); // Sort.Ascending
    });

    it('should translate styled dimension columns without sortType', () => {
      const mockQueryJSON = {
        dimensions: ['DM.Category.Category', { column: 'DM.Brand.Brand' }],
        measures: [
          {
            function: 'measureFactory.sum',
            args: ['DM.Commerce.Revenue', 'Total Revenue'],
          },
        ],
        filters: [],
      };

      const result = translateQueryFromJSON({
        data: mockQueryJSON,
        context: {
          dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
          tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
        },
      });

      expect(result.success).toBe(true);
      expect(result).toHaveProperty('data');
      const query = getSuccessData(result);
      const dimensions = defined(query.dimensions, 'query.dimensions');
      expect(dimensions).toHaveLength(2);
      expect(dimensions[0].composeCode).toBe('DM.Category.Category');
      expect(dimensions[0].getSort()).toBe(Sort.None);
      expect(dimensions[1].composeCode).toBe('DM.Brand.Brand');
      expect(dimensions[1].getSort()).toBe(Sort.None); // no sortType provided
    });

    it('should translate styled measure columns with sortType', () => {
      const mockQueryJSON = {
        dimensions: ['DM.Category.Category'],
        measures: [
          {
            function: 'measureFactory.sum',
            args: ['DM.Commerce.Revenue', 'Total Revenue'],
          },
          {
            column: {
              function: 'measureFactory.sum',
              args: ['DM.Commerce.Cost', 'Total Cost'],
            },
            sortType: 'sortDesc',
          },
        ],
        filters: [],
      };

      const result = translateQueryFromJSON({
        data: mockQueryJSON as QueryJSON,
        context: {
          dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
          tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
        },
      });

      expect(result.success).toBe(true);
      expect(result).toHaveProperty('data');
      const query = getSuccessData(result);
      const measures = defined(query.measures, 'query.measures');
      expect(measures).toHaveLength(2);
      expect(measures[0].composeCode).toBe(
        "measureFactory.sum(DM.Commerce.Revenue, 'Total Revenue')",
      );
      expect(measures[0].getSort()).toBe(Sort.None);
      expect(measures[1].composeCode).toBe("measureFactory.sum(DM.Commerce.Cost, 'Total Cost')");
      expect(measures[1].getSort()).toBe(Sort.Descending);
    });

    it('should translate styled measure columns without sortType', () => {
      const mockQueryJSON = {
        dimensions: ['DM.Category.Category'],
        measures: [
          {
            function: 'measureFactory.sum',
            args: ['DM.Commerce.Revenue', 'Total Revenue'],
          },
          {
            column: {
              function: 'measureFactory.sum',
              args: ['DM.Commerce.Cost', 'Total Cost'],
            },
          },
        ],
        filters: [],
      };

      const result = translateQueryFromJSON({
        data: mockQueryJSON,
        context: {
          dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
          tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
        },
      });

      expect(result.success).toBe(true);
      expect(result).toHaveProperty('data');
      const query = getSuccessData(result);
      const measures = defined(query.measures, 'query.measures');
      expect(measures).toHaveLength(2);
      expect(measures[0].composeCode).toBe(
        "measureFactory.sum(DM.Commerce.Revenue, 'Total Revenue')",
      );
      expect(measures[0].getSort()).toBe(Sort.None);
      expect(measures[1].composeCode).toBe("measureFactory.sum(DM.Commerce.Cost, 'Total Cost')");
      expect(measures[1].getSort()).toBe(Sort.None); // no sortType provided
    });

    it('should translate mixed styled and non-styled columns', () => {
      const mockQueryJSON = {
        dimensions: ['DM.Category.Category', { column: 'DM.Brand.Brand', sortType: 'sortAsc' }],
        measures: [
          {
            function: 'measureFactory.sum',
            args: ['DM.Commerce.Revenue', 'Total Revenue'],
          },
          {
            column: {
              function: 'measureFactory.sum',
              args: ['DM.Commerce.Cost', 'Total Cost'],
            },
            sortType: 'sortDesc',
          },
        ],
        filters: [],
      };

      const result = translateQueryFromJSON({
        data: mockQueryJSON as QueryJSON,
        context: {
          dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
          tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
        },
      });

      expect(result.success).toBe(true);
      expect(result).toHaveProperty('data');
      const query = getSuccessData(result);
      const dimensions = defined(query.dimensions, 'query.dimensions');
      const measures = defined(query.measures, 'query.measures');
      expect(dimensions).toHaveLength(2);
      expect(dimensions[0].composeCode).toBe('DM.Category.Category');
      expect(dimensions[0].getSort()).toBe(Sort.None);
      expect(dimensions[1].composeCode).toBe('DM.Brand.Brand');
      expect(dimensions[1].getSort()).toBe(Sort.Ascending);

      expect(measures).toHaveLength(2);
      expect(measures[0].composeCode).toBe(
        "measureFactory.sum(DM.Commerce.Revenue, 'Total Revenue')",
      );
      expect(measures[0].getSort()).toBe(Sort.None);
      expect(measures[1].composeCode).toBe("measureFactory.sum(DM.Commerce.Cost, 'Total Cost')");
      expect(measures[1].getSort()).toBe(Sort.Descending);
    });
  });

  describe('trend and forecast', () => {
    it('should expand styled measure with trend only to base + trend measure', () => {
      const mockQueryJSON = {
        dimensions: ['DM.Category.Category'],
        measures: [
          {
            column: {
              function: 'measureFactory.sum',
              args: ['DM.Commerce.Revenue', 'Total Revenue'],
            },
            trend: { modelType: 'linear' },
          },
        ],
        filters: [],
      };

      const result = translateQueryFromJSON({
        data: mockQueryJSON as QueryJSON,
        context: {
          dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
          tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
        },
      });

      expect(result.success).toBe(true);
      expect(result).toHaveProperty('data');
      const query = getSuccessData(result);
      const measures = defined(query.measures, 'query.measures');
      expect(measures).toHaveLength(2);
      expect(measures[0].composeCode).toBe(
        "measureFactory.sum(DM.Commerce.Revenue, 'Total Revenue')",
      );
      expect(measures[0].name).toBe('Total Revenue');
      expect(measures[1].composeCode).toContain('measureFactory.trend');
      expect(measures[1].name).toBe('$trend_Total Revenue');
    });

    it('should expand styled measure with forecast only to base + forecast measure', () => {
      const mockQueryJSON = {
        dimensions: ['DM.Category.Category'],
        measures: [
          {
            column: {
              function: 'measureFactory.sum',
              args: ['DM.Commerce.Cost', 'Total Cost'],
            },
            forecast: { forecastHorizon: 6 },
          },
        ],
        filters: [],
      };

      const result = translateQueryFromJSON({
        data: mockQueryJSON,
        context: {
          dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
          tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
        },
      });

      expect(result.success).toBe(true);
      expect(result).toHaveProperty('data');
      const query = getSuccessData(result);
      const measures = defined(query.measures, 'query.measures');
      expect(measures).toHaveLength(2);
      expect(measures[0].composeCode).toBe("measureFactory.sum(DM.Commerce.Cost, 'Total Cost')");
      expect(measures[1].composeCode).toContain('measureFactory.forecast');
      expect(measures[1].name).toBe('$forecast_Total Cost');
    });

    it('should expand styled measure with both trend and forecast to three measures', () => {
      const mockQueryJSON = {
        dimensions: ['DM.Category.Category'],
        measures: [
          {
            column: {
              function: 'measureFactory.sum',
              args: ['DM.Commerce.Revenue', 'Total Revenue'],
            },
            trend: { modelType: 'linear' },
            forecast: { forecastHorizon: 3 },
          },
        ],
        filters: [],
      };

      const result = translateQueryFromJSON({
        data: mockQueryJSON as QueryJSON,
        context: {
          dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
          tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
        },
      });

      expect(result.success).toBe(true);
      expect(result).toHaveProperty('data');
      const query = getSuccessData(result);
      const measures = defined(query.measures, 'query.measures');
      expect(measures).toHaveLength(3);
      expect(measures[0].composeCode).toBe(
        "measureFactory.sum(DM.Commerce.Revenue, 'Total Revenue')",
      );
      expect(measures[1].composeCode).toContain('measureFactory.trend');
      expect(measures[1].name).toBe('$trend_Total Revenue');
      expect(measures[2].composeCode).toContain('measureFactory.forecast');
      expect(measures[2].name).toBe('$forecast_Total Revenue');
    });

    it('should not expand when measure is already measureFactory.trend (single measure)', () => {
      const mockQueryJSON = {
        dimensions: ['DM.Category.Category'],
        measures: [
          {
            function: 'measureFactory.trend',
            args: [
              {
                function: 'measureFactory.sum',
                args: ['DM.Commerce.Revenue', 'Total Revenue'],
              },
              'Trend Revenue',
              { modelType: 'linear' },
            ],
          },
        ],
        filters: [],
      };

      const result = translateQueryFromJSON({
        data: mockQueryJSON,
        context: {
          dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
          tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
        },
      });

      expect(result.success).toBe(true);
      expect(result).toHaveProperty('data');
      const query = getSuccessData(result);
      const measures = defined(query.measures, 'query.measures');
      expect(measures).toHaveLength(1);
      expect(measures[0].composeCode).toContain('measureFactory.trend');
      expect(measures[0].name).toBe('Trend Revenue');
    });

    it('should apply sortType to base and still add trend measure', () => {
      const mockQueryJSON = {
        dimensions: ['DM.Category.Category'],
        measures: [
          {
            column: {
              function: 'measureFactory.sum',
              args: ['DM.Commerce.Revenue', 'Total Revenue'],
            },
            sortType: 'sortDesc',
            trend: { modelType: 'advancedSmoothing' },
          },
        ],
        filters: [],
      };

      const result = translateQueryFromJSON({
        data: mockQueryJSON as QueryJSON,
        context: {
          dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
          tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
        },
      });

      expect(result.success).toBe(true);
      expect(result).toHaveProperty('data');
      const query = getSuccessData(result);
      const measures = defined(query.measures, 'query.measures');
      expect(measures).toHaveLength(2);
      expect(measures[0].composeCode).toBe(
        "measureFactory.sum(DM.Commerce.Revenue, 'Total Revenue')",
      );
      expect(measures[0].getSort()).toBe(Sort.Descending);
      expect(measures[1].composeCode).toContain('measureFactory.trend');
      expect(measures[1].name).toBe('$trend_Total Revenue');
    });
  });

  describe('datetime query validation', () => {
    it('should allow week filter with year breakdown on the same date column', () => {
      const mockQueryJSON = {
        dimensions: ['DM.Commerce.Date.Years', 'DM.Commerce.Age Range'],
        measures: [
          {
            function: 'measureFactory.sum',
            args: ['DM.Commerce.Revenue', 'Total Revenue'],
          },
        ],
        filters: [
          {
            function: 'filterFactory.members',
            args: ['DM.Commerce.Date.Weeks', ['2024-12-30T00:00:00']],
          },
        ],
      };

      const result = translateQueryFromJSON({
        data: mockQueryJSON,
        context: {
          dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
          tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
        },
      });

      expect(result.success).toBe(true);
    });

    it('should allow months breakdown with years filter on the same date column', () => {
      const mockQueryJSON = {
        dimensions: ['DM.Commerce.Date.Months'],
        measures: [
          {
            function: 'measureFactory.sum',
            args: ['DM.Commerce.Revenue', 'Total Revenue'],
          },
        ],
        filters: [
          {
            function: 'filterFactory.members',
            args: ['DM.Commerce.Date.Years', ['2013-01-01T00:00:00']],
          },
          {
            function: 'filterFactory.greaterThan',
            args: ['DM.Commerce.Revenue', 0],
          },
        ],
      } satisfies QueryJSON;

      const result = translateQueryFromJSON({
        data: mockQueryJSON,
        context: {
          dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
          tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
        },
      });

      expect(result.success).toBe(true);
    });

    it('should allow filters on the same date column at different levels', () => {
      // Dashboard filters on Years and Months of one date column, as on the Sample ECommerce dashboard
      const mockQueryJSON: QueryJSON = {
        dimensions: ['DM.Brand.Brand'],
        measures: [
          {
            function: 'measureFactory.sum',
            args: ['DM.Commerce.Revenue', 'Total Revenue'],
          },
        ],
        filters: [
          {
            function: 'filterFactory.members',
            args: ['DM.Commerce.Date.Years', ['2013-01-01T00:00:00']],
          },
          {
            function: 'filterFactory.members',
            args: ['DM.Commerce.Date.Months', []],
          },
          {
            function: 'filterFactory.members',
            args: ['DM.Commerce.Date.Weeks', ['2013-03-04T00:00:00']],
          },
        ],
      };

      const result = translateQueryFromJSON({
        data: mockQueryJSON,
        context: {
          dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
          tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
        },
      });

      expect(result.success).toBe(true);
      expect(getMembersByDateLevel(getSuccessData(result).filters)).toEqual({
        Years: ['2013-01-01T00:00:00'],
        Months: [],
        Weeks: ['2013-03-04T00:00:00'],
      });
    });

    it('should keep the members of each level for the multi-level date filters example', () => {
      const result = translateQueryFromJSON({
        data: SAMPLE_ECOMMERCE_MULTI_LEVEL_DATE_FILTERS_QUERY,
        context: {
          dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
          tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
        },
      });

      expect(result.success).toBe(true);
      expect(getMembersByDateLevel(getSuccessData(result).filters)).toEqual({
        Years: ['2013-01-01T00:00:00'],
        Months: ['2013-03-01T00:00:00'],
      });
    });

    it('should allow a highlight at a different level than a filter on the same date column', () => {
      const mockQueryJSON: QueryJSON = {
        dimensions: ['DM.Commerce.Date.Months'],
        measures: [
          {
            function: 'measureFactory.sum',
            args: ['DM.Commerce.Revenue', 'Total Revenue'],
          },
        ],
        filters: [
          {
            function: 'filterFactory.members',
            args: ['DM.Commerce.Date.Years', ['2013-01-01T00:00:00']],
          },
        ],
        highlights: [
          {
            function: 'filterFactory.members',
            args: ['DM.Commerce.Date.Months', ['2013-03-01T00:00:00']],
          },
        ],
      };

      const result = translateQueryFromJSON({
        data: mockQueryJSON,
        context: {
          dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
          tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
        },
      });

      expect(result.success).toBe(true);
    });

    it('should reject two dimensions on the same date column at different granularities (D2)', () => {
      const mockQueryJSON = {
        dimensions: ['DM.Commerce.Date.Years', 'DM.Commerce.Date.Months'],
        measures: [
          {
            function: 'measureFactory.sum',
            args: ['DM.Commerce.Revenue', 'Total Revenue'],
          },
        ],
        filters: [],
      };

      const result = translateQueryFromJSON({
        data: mockQueryJSON,
        context: {
          dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
          tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
        },
      });

      expect(result.success).toBe(false);
      const errorResponse = result as NlqTranslationErrorResult;
      const datetimeError = errorResponse.errors.find((error) => error.path === 'dimensions');
      expect(datetimeError).toBeDefined();
      expect(defined(datetimeError, 'datetimeError').message).toContain('conflicts');
      expect(defined(datetimeError, 'datetimeError').message).toContain('Commerce.Date');
    });

    it('should allow highlight granularity mismatch with dimension breakdown', () => {
      const mockQueryJSON = {
        dimensions: ['DM.Commerce.Date.Years'],
        measures: [
          {
            function: 'measureFactory.sum',
            args: ['DM.Commerce.Revenue', 'Total Revenue'],
          },
        ],
        filters: [],
        highlights: [
          {
            function: 'filterFactory.members',
            args: ['DM.Commerce.Date.Weeks', ['2024-12-30T00:00:00']],
          },
        ],
      };

      const result = translateQueryFromJSON({
        data: mockQueryJSON,
        context: {
          dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
          tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
        },
      });

      expect(result.success).toBe(true);
    });
  });
});
