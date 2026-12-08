import { describe, expect, it } from 'vitest';

import * as DM from './__test-helpers__/sample-ecommerce.js';
import * as filterFactory from './dimensional-model/filters/factory.js';
import type { MembersFilter } from './dimensional-model/filters/filters.js';
import { createAttributeFromFilterJaql } from './dimensional-model/filters/utils/attribute-measure-util.js';
import type { FilterRelations, SortDirection } from './dimensional-model/interfaces.js';
import * as measureFactory from './dimensional-model/measures/factory.js';
import type { DimensionalCalculatedMeasure } from './dimensional-model/measures/measures.js';
import type { DataType, FilterJaql, FormulaJaql } from './dimensional-model/types.js';
import {
  AggregationTypes,
  CALCULATED_DIMENSION_JAQL_TYPE,
  JaqlSortDirection,
  MetadataTypes,
  Sort,
} from './dimensional-model/types.js';
import type { DataSource, DataSourceInfo } from './interfaces.js';
import {
  convertJaqlDataSourceForDto,
  convertSortDirectionToSort,
  createAttributeHelper,
  createCalculatedMeasureHelper,
  createDimensionalElementFromJaql,
  createFilterFromJaql,
  createMeasureByAggType,
  createMeasureHelper,
  encodeDataSourcePath,
  getDataSourceFullName,
  getDataSourceName,
  getFilterListAndRelationsJaql,
  guidFast,
  isDataSourceInfo,
  parseExpression,
  translateSharedFormulas,
} from './utils.js';

const filter1 = filterFactory.members(DM.Category.Category, ['Cell Phones', 'GPS Devices']);
const filter2 = filterFactory.exclude(filterFactory.contains(DM.Country.Country, 'A'));
const filter3 = filterFactory.members(DM.Commerce.Gender, ['Male']);

const mockSimpleFilterRelations: FilterRelations = {
  operator: 'OR' as const,
  left: filter1,
  right: filter2,
  composeCode: 'some compose code',
};

const mockNestedFilterRelations: FilterRelations = {
  operator: 'AND' as const,
  left: filter1,
  right: mockSimpleFilterRelations,
  composeCode: 'some compose code',
};

const simpleFilterRelationsResult = {
  operator: 'OR' as const,
  left: { instanceid: filter1.config.guid },
  right: { instanceid: filter2.config.guid },
};

const nestedFilterRelationsResult = {
  operator: 'AND' as const,
  left: { instanceid: filter1.config.guid },
  right: simpleFilterRelationsResult,
};

describe('utils', () => {
  describe('guidFast', () => {
    test('should return a string of default length if length is not provided', () => {
      const guid = guidFast();
      expect(typeof guid).toBe('string');
      expect(guid.length).toBe(20);
    });
    test('should return a string of provided length', () => {
      const guid = guidFast(10);
      expect(typeof guid).toBe('string');
      expect(guid.length).toBe(10);
    });
    test('should return unique uids with no regard to timestamp', () => {
      const guids = Array(2)
        .fill(0)
        .map(() => guidFast(13));
      const timestamps = Array(2)
        .fill(0)
        .map(() => Date.now());
      expect(timestamps[0]).toBe(timestamps[1]);
      expect(guids[0]).not.toBe(guids[1]);
    });
    test('should return uppercase hex with a dash at every fifth index, not an RFC 4122 UUID', () => {
      expect(guidFast()).toMatch(/^[0-9A-F]{5}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}$/);
      expect(guidFast(13)).toMatch(/^[0-9A-F]{5}-[0-9A-F]{4}-[0-9A-F]{2}$/);
    });
  });
  describe('getFilterListAndRelationsJaql', () => {
    test('should return undefined filters and undefined relations when input is undefined', () => {
      const result = getFilterListAndRelationsJaql(undefined);
      expect(result.filters).toBeUndefined();
      expect(result.relations).toBeUndefined();
    });
    test('should return filter list and undefined relations when input is an empty array', () => {
      const result = getFilterListAndRelationsJaql([]);
      expect(result.filters).toEqual([]);
      expect(result.relations).toBeUndefined();
    });
    test('should return filter list and undefined relations when input is an array of filters', () => {
      const filterArray = [filter1, filter2];
      const result = getFilterListAndRelationsJaql(filterArray);
      expect(result.filters).toEqual(filterArray);
      expect(result.relations).toBeUndefined();
    });
    test('should return filter list and relations when input is a simple FilterRelations', () => {
      const result = getFilterListAndRelationsJaql(mockSimpleFilterRelations);
      expect(result.filters).toEqual([filter1, filter2]);
      expect(result.relations).toEqual(simpleFilterRelationsResult);
    });
    test('should return filter list and relations when input is a nested FilterRelations', () => {
      const result = getFilterListAndRelationsJaql(mockNestedFilterRelations);
      expect(result.filters).toEqual([filter1, filter2]);
      expect(result.relations).toEqual(nestedFilterRelationsResult);
    });
    test('should correctly handle FilterRelations with cascading filters', () => {
      const cascadingFilter = filterFactory.cascading([filter2, filter3]);
      const filterRelationsWithCascading = {
        operator: 'OR' as const,
        left: filter1,
        right: cascadingFilter,
        composeCode: 'some compose code',
      };
      const result = getFilterListAndRelationsJaql(filterRelationsWithCascading);
      expect(result.filters).toEqual([filter1, filter2, filter3]);
      expect(result.relations).toEqual({
        left: { instanceid: filter1.config.guid },
        operator: 'OR',
        right: {
          left: { instanceid: filter2.config.guid },
          operator: 'AND',
          right: { instanceid: filter3.config.guid },
        },
      });
    });
  });

  describe('getDataSourceName', () => {
    test('should return the name of the data source if it is DataSourceInfo', () => {
      const dataSourceName = 'data-source-name';
      const dataSource: DataSourceInfo = {
        type: 'elasticube',
        title: dataSourceName,
      };
      const result = getDataSourceName(dataSource);
      expect(result).toBe(dataSourceName);
    });

    test('should return the data source itself if it is a string', () => {
      const dataSourceName = 'data-source-name';
      const result = getDataSourceName(dataSourceName);
      expect(result).toBe(dataSourceName);
    });
  });

  describe('getDataSourceFullName', () => {
    test('should return fullname from DataSourceInfo when present', () => {
      expect(
        getDataSourceFullName({
          type: 'elasticube',
          title: 'einat perspectives',
          fullname: 'LocalHost/einat perspectives',
        }),
      ).toBe('LocalHost/einat perspectives');
    });

    test('should return undefined for a string data source', () => {
      expect(getDataSourceFullName('Sample ECommerce')).toBeUndefined();
    });
  });

  describe('encodeDataSourcePath', () => {
    test('should preserve slash and encode spaces', () => {
      expect(encodeDataSourcePath('localhost/Sample ECommerce')).toBe(
        'localhost/Sample%20ECommerce',
      );
    });

    test('should encode colon in live fullnames', () => {
      expect(encodeDataSourcePath('live:SnowflakeLive')).toBe('live%3ASnowflakeLive');
    });

    test('should leave perspective fullname slash unencoded', () => {
      expect(encodeDataSourcePath('LocalHost/EcomPersp1')).toBe('LocalHost/EcomPersp1');
    });
  });

  describe('isDataSourceInfo', () => {
    test('should return true if the provided dataSource is a DataSourceInfo', () => {
      const dataSource: DataSourceInfo = {
        type: 'elasticube',
        title: 'data-source-name',
      };
      const result = isDataSourceInfo(dataSource);
      expect(result).toBe(true);
    });

    test('should return false if the provided dataSource is a string', () => {
      const dataSourceName = 'data-source-name';
      const result = isDataSourceInfo(dataSourceName);
      expect(result).toBe(false);
    });
  });

  describe('convertJaqlDataSourceForDto', () => {
    test('should convert a DataSource string to a JaqlDataSourceForDto object', () => {
      const dataSourceName = 'data-source-name';
      const result = convertJaqlDataSourceForDto(dataSourceName);
      expect(result).toEqual({
        title: dataSourceName,
        id: '',
      });
    });
    test('should convert a DataSourceInfo object to a JaqlDataSourceForDto object', () => {
      const dataSource: DataSource = {
        type: 'elasticube',
        title: 'data-source-name',
        id: 'data-source-id',
        address: 'data-source-address',
      };
      const result = convertJaqlDataSourceForDto(dataSource);
      expect(result).toEqual({
        title: dataSource.title,
        id: dataSource.id,
        live: false,
        address: dataSource.address,
      });
    });
  });

  describe('createFilterFromJaql calculated-dimension calendar operand', () => {
    // A Fusion widget filter over a calculated dimension whose operand is a raw date column. Fusion
    // stores the operand with `table`/`column` and no date level; rebuilding the filter keeps only
    // `dim`, so the raw column reference has to be restored when the JAQL is emitted again.
    // Without it the analytical engine cannot resolve `[Commerce.Date (Calendar)]` and answers
    // "The dimension, <datasource>.[Commerce.Date (Calendar)], was not found".
    // `FilterJaql` cannot describe this shape: it extends `BaseJaql`, which requires `dim`, `table`
    // and `column`, none of which a formula-based element has (see the "reconcile FilterJaql and
    // FilterJaqlInternal" TODO in `createFilterFromJaql`). This local type keeps every field of the
    // fixture strictly checked, leaving a single cast at the call boundary.
    type CalculatedDimensionOperand = {
      table: string;
      column: string;
      dim: string;
      datatype: `${DataType}`;
      title: string;
    };
    type CalculatedDimensionFilterJaql = {
      type: typeof CALCULATED_DIMENSION_JAQL_TYPE;
      title: string;
      formula: string;
      datatype: `${DataType}`;
      context: Record<string, CalculatedDimensionOperand>;
      filter: { from: number; to: number };
    };

    const calculatedDimensionFilterJaql: CalculatedDimensionFilterJaql = {
      type: CALCULATED_DIMENSION_JAQL_TYPE,
      title: 'DDIFF',
      formula: "ddIFF([date], CASE WHEN [brandId]>=0 THEN '2009-11-01' ELSE [date] END)",
      datatype: 'numeric',
      context: {
        '[brandId]': {
          table: 'Commerce',
          column: 'Brand ID',
          dim: '[Commerce.Brand ID]',
          datatype: 'numeric',
          title: 'Brand ID',
        },
        '[date]': {
          table: 'Commerce',
          column: 'Date',
          dim: '[Commerce.Date (Calendar)]',
          datatype: 'datetime',
          title: 'Date',
        },
      },
      filter: { from: 1, to: 5 },
    };

    const asFilterJaql = (jaql: CalculatedDimensionFilterJaql) => jaql as unknown as FilterJaql;

    test('emits the raw table/column of the calendar operand', () => {
      const filter = createFilterFromJaql(asFilterJaql(calculatedDimensionFilterJaql));

      expect(filter.jaql().jaql.context['[date]']).toMatchObject({
        dim: '[Commerce.Date (Calendar)]',
        table: 'Commerce',
        column: 'Date',
      });
    });
  });

  describe('createFilterFromJaql', () => {
    const instanceid = 'instanceid';

    // just one simple test to cover the function.
    // See more tests in src/dimensional-model/filters/utils/filter-jaql-util.test.ts
    test('MembersFilter members()', () => {
      const jaql = {
        table: 'Category',
        column: 'Category',
        dim: '[Category.Category]',
        datatype: 'text' as DataType,
        filter: {
          explicit: true,
          multiSelection: true,
          members: ['Cell Phones', 'GPS Devices'],
        },
        title: 'Category',
      };

      const filter = createFilterFromJaql(jaql, instanceid);
      const attribute = createAttributeFromFilterJaql(jaql);
      const expectedFilter = filterFactory.members(attribute, jaql.filter.members);
      expect(filter.jaql().jaql).toEqual(expectedFilter.jaql().jaql);
    });

    test('reads the filter tile expand state into config.collapsed', () => {
      const jaql = {
        table: 'Category',
        column: 'Category',
        dim: '[Category.Category]',
        datatype: 'text' as DataType,
        filter: { members: ['Cell Phones'] },
        title: 'Category',
      };

      expect(createFilterFromJaql({ ...jaql, collapsed: false }, instanceid).config.collapsed).toBe(
        false,
      );
      expect(createFilterFromJaql(jaql, instanceid).config).not.toHaveProperty('collapsed');
      expect(
        createFilterFromJaql(
          {
            ...jaql,
            filter: { ...jaql.filter, filter: { members: ['GPS Devices'] } },
            collapsed: false,
          },
          instanceid,
        ).config.collapsed,
      ).toBe(false);
    });

    test('should create MembersFilter with inner background filter', () => {
      const jaql = {
        table: 'Category',
        column: 'Category',
        dim: '[Category.Category]',
        datatype: 'text' as DataType,
        filter: {
          explicit: true,
          multiSelection: true,
          members: ['Cell Phones'],
          filter: {
            members: ['Cell Phones', 'GPS Devices'],
          },
        },
        title: 'Category',
      };

      const filter = createFilterFromJaql(jaql, instanceid) as MembersFilter;
      const attribute = createAttributeFromFilterJaql(jaql);

      const expectedFilter = filterFactory.members(attribute, jaql.filter.members, {
        guid: 'id-123',
        backgroundFilter: filterFactory.members(attribute, jaql.filter.filter.members),
      }) as MembersFilter;

      expect(filter.jaql().jaql).toEqual(expectedFilter.jaql().jaql);
      expect(filter.config.backgroundFilter).toBeDefined();
      expect(expectedFilter.config.backgroundFilter).toBeDefined();
    });

    test('should keep disabled and locked state of a filter with inner background filter', () => {
      const jaql = {
        table: 'Category',
        column: 'Category',
        dim: '[Category.Category]',
        datatype: 'text' as DataType,
        filter: {
          members: ['Cell Phones'],
          filter: { members: ['Cell Phones', 'Cameras'] },
        },
        title: 'Category',
      };

      const filter = createFilterFromJaql(jaql, instanceid, true, true);

      expect(filter.config).toMatchObject({
        disabled: true,
        locked: true,
        backgroundFilter: expect.anything(),
      });
    });

    test('should preserve agg from original JAQL in members filter output', () => {
      const jaql = {
        table: 'Commerce',
        column: 'Revenue',
        dim: '[Commerce.Revenue]',
        datatype: 'numeric' as DataType,
        agg: 'sum',
        filter: {
          explicit: true,
          multiSelection: true,
          members: ['100', '200'],
        },
        title: 'Total Revenue',
      };

      const filter = createFilterFromJaql(jaql, instanceid);
      expect(filter.jaql().jaql.agg).toBe('sum');
      expect(filter.jaql(true).agg).toBe('sum');
    });
  });
  describe('convertSortDirectionToSort', () => {
    test('should convert SortDirection to Sort', () => {
      [
        ['sortAsc', Sort.Ascending],
        ['sortDesc', Sort.Descending],
        ['sortNone', Sort.None],
      ].forEach(([sortDirection, expected]) => {
        const result = convertSortDirectionToSort(sortDirection as SortDirection);
        expect(result).toBe(expected);
      });
    });
  });

  describe('createAttributeHelper', () => {
    test('should create attribute with indexed and merged', () => {
      const attribute = createAttributeHelper({
        expression: '[Commerce.Revenue]',
        dataType: 'numeric',
        indexed: true,
        merged: true,
      });

      expect(attribute.indexed).toBe(true);
      expect(attribute.merged).toBe(true);
    });
  });

  describe('createMeasureByAggType', () => {
    test('should create sum measure for Sum aggregation type', () => {
      const attribute = createAttributeHelper({
        expression: '[Commerce.Revenue]',
        dataType: 'numeric',
      });
      const measure = createMeasureByAggType(
        AggregationTypes.Sum,
        attribute,
        'Total Revenue',
        undefined,
      );

      expect(measure).toBeDefined();
      expect(measure.name).toBe('Total Revenue');
    });

    test('should create count distinct measure for CountDistinct aggregation type', () => {
      const attribute = createAttributeHelper({
        expression: '[Commerce.Category]',
        dataType: 'text',
      });
      const measure = createMeasureByAggType(
        AggregationTypes.CountDistinct,
        attribute,
        'Distinct Category',
        undefined,
      );

      expect(measure).toBeDefined();
      expect(measure.name).toBe('Distinct Category');
    });

    test.each([
      [AggregationTypes.StandardDeviationPop, 'stdevp'],
      [AggregationTypes.VariancePop, 'varp'],
      [AggregationTypes.Mode, 'mode'],
    ])('should keep the %s aggregation type instead of falling back to sum', (agg, jaqlAgg) => {
      const attribute = createAttributeHelper({
        expression: '[Commerce.Revenue]',
        dataType: 'numeric',
      });
      const measure = createMeasureByAggType(agg, attribute, 'Revenue', undefined);

      expect(measure.aggregation).toBe(agg);
      expect(measure.jaql().jaql.agg).toBe(jaqlAgg);
      expect(measure.composeCode).toContain(`measureFactory.${agg}(`);
    });

    test('should default to sum for unknown aggregation type', () => {
      const attribute = createAttributeHelper({
        expression: '[Commerce.Revenue]',
        dataType: 'numeric',
      });
      const measure = createMeasureByAggType(
        'unknown-agg' as Parameters<typeof createMeasureByAggType>[0],
        attribute,
        'Default Measure',
        undefined,
      );

      expect(measure).toBeDefined();
      expect(measure.name).toBe('Default Measure');
    });
  });

  describe('createDimensionalElementFromJaql', () => {
    test('should pass indexed and merged from jaql to attribute', () => {
      const jaql = {
        dim: '[Commerce.Revenue]',
        datatype: 'numeric',
        title: 'Revenue',
        table: 'Commerce',
        column: 'Revenue',
        indexed: true,
        merged: true,
      } as const;

      const element = createDimensionalElementFromJaql(jaql);

      expect(element.indexed).toBe(true);
      expect(element.merged).toBe(true);
    });

    test('creates a calculated attribute (not a measure) for a calculated_dimension jaql', () => {
      const jaql = {
        type: 'calculated_dimension',
        formula: "IF([844DC-5D4] > 1000, 'High', 'Low')",
        title: 'Formula',
        context: {
          '[844DC-5D4]': {
            dim: '[Commerce.Revenue]',
            datatype: 'numeric',
            title: 'Revenue',
          },
        },
      } as unknown as FormulaJaql;

      const element = createDimensionalElementFromJaql(jaql);

      expect(MetadataTypes.isCalculatedAttribute(element)).toBe(true);
      expect(MetadataTypes.isMeasure(element)).toBe(false);
      expect(MetadataTypes.isAttribute(element)).toBe(true);
      expect(element.jaql().jaql).toMatchObject({
        type: 'calculated_dimension',
        formula: "IF([844DC-5D4] > 1000, 'High', 'Low')",
      });
    });

    test('emits a valid seconds level for a Fusion seconds item stored without a bucket', () => {
      const jaql = {
        dim: '[Commerce.Date (Calendar)]',
        datatype: 'datetime',
        title: 'Time in Date',
        table: 'Commerce',
        column: 'Date',
        dateTimeLevel: 'seconds',
      } as const;

      const element = createDimensionalElementFromJaql(jaql);

      expect(element.jaql(true)).toMatchObject({ dateTimeLevel: 'seconds', bucket: '0' });
      expect(element.jaql(true)).not.toHaveProperty('level');
    });
  });

  describe('createMeasureHelper', () => {
    test('should create a measure helper', () => {
      const testCases = [
        AggregationTypes.Sum,
        AggregationTypes.Count,
        AggregationTypes.Average,
        AggregationTypes.CountDistinct,
        AggregationTypes.Median,
        AggregationTypes.Variance,
        AggregationTypes.StandardDeviation,
        'invalid-agg',
      ];

      testCases.forEach((agg) => {
        const baseObject = {
          expression: '[Commerce.Revenue]',
          dataType: 'numeric',
          agg,
        };

        const result = createMeasureHelper(baseObject);
        expect(result).toBeDefined();
      });
    });

    test.each(['stdevp', 'varp', 'mode'])(
      'should keep the JAQL "%s" aggregation when converting it back to JAQL',
      (agg) => {
        const measure = createMeasureHelper({
          expression: '[Commerce.Revenue]',
          dataType: 'numeric',
          agg,
        });

        expect(measure.jaql().jaql.agg).toBe(agg);
      },
    );
  });

  describe('createCalculatedMeasureHelper', () => {
    test('should create a calculated measure helper', () => {
      const jaql = {
        type: 'measure',
        formula: 'QUARTILE([042C4-365], 2)',
        context: {
          '[042C4-365]': {
            table: 'Commerce',
            column: 'Revenue',
            dim: '[Commerce.Revenue]',
            datatype: 'numeric',
            title: 'Revenue',
          },
        },
        title: 'QUARTILE([Revenue], 2)',
        datatype: 'numeric',
        filter: {
          fromNotEqual: '500',
        },
        datasource: {
          address: 'LocalHost',
          title: 'Sample ECommerce',
          id: 'localhost_aSampleIAAaECommerce',
          database: 'aSampleIAAaECommerce',
        },
      } as FormulaJaql;

      const result = createCalculatedMeasureHelper(jaql);
      const attribute = createAttributeHelper({
        expression: '[Commerce.Revenue]',
        dataType: 'numeric',
        title: 'Revenue',
      });
      // ingest now carries the jaql datatype, and `customFormula` has no parameter for it
      const expected = measureFactory.customFormula(
        'QUARTILE([Revenue], 2)',
        'QUARTILE([042C4-365], 2)',
        { '[042C4-365]': attribute },
      ) as DimensionalCalculatedMeasure;

      expect(result).toStrictEqual(expected.withDatatype('numeric'));
    });
  });

  describe('translateSharedFormulas', () => {
    const createTestFormula = (
      title: string,
      formula: string,
      context: FormulaJaql['context'],
    ) => ({
      title,
      formula,
      context,
    });

    it('should translate a single FormulaJaql in array to CalculatedMeasure', () => {
      const formulaJaql: FormulaJaql = createTestFormula('Test Formula', '[M1] + 10', {
        '[M1]': {
          dim: '[Commerce.Revenue]',
          datatype: 'numeric',
          title: 'Revenue',
          agg: 'sum',
          table: 'Commerce',
          column: 'Revenue',
        },
      });

      const results = translateSharedFormulas([formulaJaql]);
      const result = results[0];

      expect(results).toHaveLength(1);
      expect(result.name).toBe('Test Formula');
      expect(result.expression).toBe('[M1] + 10');
      expect(result.context['[M1]']).toBeDefined();
    });

    it('should translate multiple FormulaJaql to CalculatedMeasure array', () => {
      const formulas: FormulaJaql[] = [
        createTestFormula('Formula 1', '[M1] + 10', {
          '[M1]': {
            dim: '[Commerce.Revenue]',
            datatype: 'numeric',
            title: 'Revenue',
            agg: 'sum',
            table: 'Commerce',
            column: 'Revenue',
          },
        }),
        createTestFormula('Formula 2', '[M2] * 2', {
          '[M2]': {
            dim: '[Commerce.Cost]',
            datatype: 'numeric',
            title: 'Cost',
            agg: 'sum',
            table: 'Commerce',
            column: 'Cost',
          },
        }),
      ];

      const results = translateSharedFormulas(formulas);

      expect(results).toHaveLength(2);
      expect(results[0].name).toBe('Formula 1');
      expect(results[1].name).toBe('Formula 2');
    });

    it('should preserve formula properties (description, sort)', () => {
      const formulaJaql: FormulaJaql = {
        title: 'Sorted Formula',
        formula: '[M1] * 2',
        description: 'Test description',
        sort: JaqlSortDirection.DESC,
        context: {
          '[M1]': {
            dim: '[Commerce.Revenue]',
            datatype: 'numeric',
            title: 'Revenue',
            agg: 'sum',
            table: 'Commerce',
            column: 'Revenue',
          },
        },
      };

      const results = translateSharedFormulas([formulaJaql]);
      const result = results[0];

      expect(result.name).toBe('Sorted Formula');
      expect(result.description).toBe('Test description');
      const jaql = result.jaql();
      expect(jaql.jaql.sort).toBe('desc');
    });

    it('should handle nested calculated measures in context', () => {
      const baseMeasure = measureFactory.sum(DM.Commerce.Revenue, 'Total Revenue');
      const nestedFormula = measureFactory.customFormula('Nested', '[M1] + 5', {
        '[M1]': baseMeasure,
      });

      const formulaJaql: FormulaJaql = {
        title: 'Parent Formula',
        formula: '[Nested] * 2',
        context: {
          '[Nested]': nestedFormula.jaql(true) as FormulaJaql,
        },
      };

      const results = translateSharedFormulas([formulaJaql]);
      const result = results[0];

      expect(result.name).toBe('Parent Formula');
      expect(result.expression).toBe('[Nested] * 2');
      expect(result.context['[Nested]']).toBeDefined();
    });

    it('should handle empty array', () => {
      const results = translateSharedFormulas([]);
      expect(results).toHaveLength(0);
    });

    it('should include formula title in error message when translation fails', () => {
      const formulas: FormulaJaql[] = [
        createTestFormula('Valid Formula', '[M1] + 10', {
          '[M1]': {
            dim: '[Commerce.Revenue]',
            datatype: 'numeric',
            title: 'Revenue',
            agg: 'sum',
            table: 'Commerce',
            column: 'Revenue',
          },
        }),
        {
          title: 'Invalid Formula',
          // Missing formula field
        } as unknown as FormulaJaql,
      ];

      expect(() => translateSharedFormulas(formulas)).toThrow('Invalid Formula');
    });

    it('should throw error for invalid formula structure in array', () => {
      const invalidFormula = {
        title: 'Invalid',
        // Missing formula field
      } as unknown as FormulaJaql;

      expect(() => translateSharedFormulas([invalidFormula])).toThrow('Invalid');
    });
  });
});

describe('parseExpression', () => {
  it('splits a simple [Table.Column] expression', () => {
    expect(parseExpression('[Commerce.Revenue]')).toEqual({
      table: 'Commerce',
      column: 'Revenue',
    });
  });

  it('strips the `(Calendar)` suffix from a datetime column', () => {
    expect(parseExpression('[Commerce.Date (Calendar)]')).toEqual({
      table: 'Commerce',
      column: 'Date',
    });
  });

  // A CSV data source column expression carries the table name including its `.csv`
  // extension: `[till_2035_dates.csv.datetime (Calendar)]`. A greedy left-split takes
  // `csv` as the column and drops the real one — derived names come out as
  // `Days in csv` and the widget↔filter identity match breaks.
  it('splits a CSV table expression on the LAST dot', () => {
    expect(parseExpression('[till_2035_dates.csv.datetime (Calendar)]')).toEqual({
      table: 'till_2035_dates.csv',
      column: 'datetime',
    });
  });

  it('splits a CSV table expression without a datetime marker', () => {
    expect(parseExpression('[sales_export.csv.amount]')).toEqual({
      table: 'sales_export.csv',
      column: 'amount',
    });
  });

  it('returns table-only when the expression has no dot', () => {
    expect(parseExpression('[SoloTable]')).toEqual({ table: 'SoloTable', column: '' });
  });
});
