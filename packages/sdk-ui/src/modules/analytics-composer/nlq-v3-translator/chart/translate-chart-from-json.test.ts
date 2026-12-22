import { defined } from '@/__test-helpers__/defined';

import { SAMPLE_ECOMMERCE_TREEMAP_CHART } from '../../__mocks__/example-charts.js';
import {
  MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
  MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
} from '../../__mocks__/mock-data-sources.js';
import type { NlqTranslationError } from '../../types.js';
import { getErrors, getSuccessData } from '../shared/utils/translation-helpers.js';
import type { ChartJSON } from '../types.js';
import { translateChartFromJSON } from './translate-chart-from-json.js';
import { translateChartToJSON } from './translate-chart-to-json.js';

describe('translateChartFromJSON', () => {
  it('should translate treemap chart with category and value', () => {
    const result = translateChartFromJSON({
      data: SAMPLE_ECOMMERCE_TREEMAP_CHART,
      context: {
        dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
        tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
      },
    });

    expect(result.success).toBe(true);
    const chartProps = getSuccessData(result);
    expect(chartProps.chartType).toBe('treemap');
    expect(chartProps.dataOptions).toBeDefined();
    const dataOptions = chartProps.dataOptions as { category?: unknown[]; value?: unknown[] };
    expect(dataOptions.category).toHaveLength(2);
    expect(dataOptions.value).toHaveLength(1);
  });
  it('should produce StyledMeasureColumn for value with sortType', () => {
    const chartJSON = {
      chartType: 'bar',
      dataOptions: {
        category: ['DM.Category.Category'],
        value: [
          {
            column: {
              function: 'measureFactory.sum',
              args: ['DM.Commerce.Revenue', 'Total Revenue'],
            },
            sortType: 'sortDesc' as const,
          },
        ],
        breakBy: [],
      },
    };

    const result = translateChartFromJSON({
      data: chartJSON,
      context: {
        dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
        tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
      },
    });

    expect(result.success).toBe(true);
    const chartProps = getSuccessData(result);
    expect(chartProps.dataOptions).toBeDefined();
    const value = (chartProps.dataOptions as { value?: unknown[] }).value;
    expect(value).toHaveLength(1);
    expect(defined(value, 'value')[0]).toHaveProperty('column');
    expect(defined(value, 'value')[0]).toHaveProperty('sortType', 'sortDesc');
  });

  it('should produce StyledColumn for breakBy with sortType', () => {
    const chartJSON = {
      chartType: 'column',
      dataOptions: {
        category: ['DM.Commerce.Date.Years'],
        value: [
          {
            function: 'measureFactory.sum',
            args: ['DM.Commerce.Revenue', 'Total Revenue'],
          },
        ],
        breakBy: [{ column: 'DM.Commerce.Gender', sortType: 'sortAsc' as const }],
      },
    };

    const result = translateChartFromJSON({
      data: chartJSON,
      context: {
        dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
        tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
      },
    });

    expect(result.success).toBe(true);
    const chartProps = getSuccessData(result);
    expect(chartProps.dataOptions).toBeDefined();
    const breakBy = (chartProps.dataOptions as { breakBy?: unknown[] }).breakBy;
    expect(breakBy).toHaveLength(1);
    expect(defined(breakBy, 'breakBy')[0]).toHaveProperty('column');
    expect(defined(breakBy, 'breakBy')[0]).toHaveProperty('sortType', 'sortAsc');
  });

  it('should produce unwrapped Attribute/Measure for plain string/FunctionCall', () => {
    const chartJSON = {
      chartType: 'bar',
      dataOptions: {
        category: ['DM.Category.Category'],
        value: [
          {
            function: 'measureFactory.sum',
            args: ['DM.Commerce.Revenue', 'Total Revenue'],
          },
        ],
        breakBy: [],
      },
    };

    const result = translateChartFromJSON({
      data: chartJSON,
      context: {
        dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
        tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
      },
    });

    expect(result.success).toBe(true);
    const chartProps = getSuccessData(result);
    const dataOptions = chartProps.dataOptions as {
      category?: unknown[];
      value?: unknown[];
    };
    expect(dataOptions.category).toHaveLength(1);
    expect(dataOptions.value).toHaveLength(1);
    // Plain string produces Attribute (no column wrapper)
    expect(defined(dataOptions.category, 'dataOptions.category')[0]).not.toHaveProperty('column');
    expect(defined(dataOptions.category, 'dataOptions.category')[0]).toHaveProperty('composeCode');
    // Plain FunctionCall produces Measure (no column wrapper)
    expect(defined(dataOptions.value, 'dataOptions.value')[0]).not.toHaveProperty('column');
    expect(defined(dataOptions.value, 'dataOptions.value')[0]).toHaveProperty('composeCode');
  });

  it('should return error with suggestion when dimension has table typo', () => {
    const chartJSON = {
      chartType: 'column',
      dataOptions: {
        category: ['DM.Comerce.Category'],
        value: [{ function: 'measureFactory.sum', args: ['DM.Commerce.Revenue'] }],
      },
    };

    const result = translateChartFromJSON({
      data: chartJSON,
      context: {
        dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
        tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
      },
    });

    expect(result.success).toBe(false);
    expect(getErrors(result).some((msg) => msg.includes("Did you mean 'Commerce'?"))).toBe(true);
  });

  it('should return error with suggestion when measure has column typo', () => {
    const chartJSON = {
      chartType: 'column',
      dataOptions: {
        category: ['DM.Category.Category'],
        value: [{ function: 'measureFactory.sum', args: ['DM.Commerce.Reveneu'] }],
      },
    };

    const result = translateChartFromJSON({
      data: chartJSON,
      context: {
        dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
        tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
      },
    });

    expect(result.success).toBe(false);
    expect(getErrors(result).some((msg) => msg.includes("Did you mean 'Revenue'?"))).toBe(true);
  });

  it('should collect multiple errors across category and value axes', () => {
    const chartJSON = {
      chartType: 'column',
      dataOptions: {
        category: ['DM.Commerce.Date.Year'], // Invalid: should be 'Years'
        value: [
          {
            function: 'measureFactory.sum',
            args: ['DM.Commerce.RevenueTYPO', 'Total Revenue'], // Invalid: typo in Revenue
          },
        ],
        breakBy: ['DM.Commerce.Gender'],
      },
    };

    const result = translateChartFromJSON({
      data: chartJSON,
      context: {
        dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
        tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
      },
    });

    expect(result.success).toBe(false);
    const errors = (result as { errors: NlqTranslationError[] }).errors;
    expect(errors.length).toBeGreaterThanOrEqual(2);

    const categoryError = errors.find((e) => e.path === 'dataOptions.category[0]');
    const valueError = errors.find((e) => e.path.startsWith('dataOptions.value'));

    expect(categoryError).toBeDefined();
    expect(defined(categoryError, 'categoryError').message).toMatch(/Invalid date level 'Year'/);
    expect(defined(categoryError, 'categoryError').message).toMatch(/Did you mean 'Years'/);

    expect(valueError).toBeDefined();
    expect(defined(valueError, 'valueError').message).toMatch(
      /RevenueTYPO|not found|Did you mean 'Revenue'/,
    );
  });

  it('should return error when chartType prop has typo (chartTypeZZ)', () => {
    const chartJSON = {
      chartTypeZZ: 'column',
      dataOptions: {
        category: ['DM.Commerce.Date.Years'],
        value: [{ function: 'measureFactory.sum', args: ['DM.Commerce.Revenue', 'Total Revenue'] }],
        breakBy: ['DM.Commerce.Gender'],
      },
    };

    const result = translateChartFromJSON({
      data: chartJSON as unknown as ChartJSON,
      context: {
        dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
        tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
      },
    });

    expect(result.success).toBe(false);
    const errors = (result as { errors: NlqTranslationError[] }).errors;
    const chartTypeError = errors.find((e) => e.path === 'chartType');
    expect(chartTypeError).toBeDefined();
    const error = defined(chartTypeError, 'chartTypeError');
    expect(error.message).toMatch(/chartType is required/);
    expect(error.message).toMatch(/chartTypeZZ/);
    expect(error.input).toEqual({ chartTypeZZ: 'column' });
  });

  it('should return error with suggestion when chartType value is invalid (colunn)', () => {
    const chartJSON = {
      chartType: 'colunn',
      dataOptions: {
        category: ['DM.Commerce.Date.Years'],
        value: [{ function: 'measureFactory.sum', args: ['DM.Commerce.Revenue', 'Total Revenue'] }],
        breakBy: ['DM.Commerce.Gender'],
      },
    };

    const result = translateChartFromJSON({
      data: chartJSON,
      context: {
        dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
        tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
      },
    });

    expect(result.success).toBe(false);
    const errors = (result as { errors: NlqTranslationError[] }).errors;
    const chartTypeError = errors.find((e) => e.path === 'chartType');
    expect(chartTypeError).toBeDefined();
    expect(defined(chartTypeError, 'chartTypeError').message).toMatch(/Invalid chartType 'colunn'/);
    expect(defined(chartTypeError, 'chartTypeError').message).toMatch(/Did you mean 'column'/);
  });

  it('should return error when chartType value is invalid (columnINVALID) without suggestion', () => {
    const chartJSON = {
      chartType: 'columnINVALID',
      dataOptions: {
        category: ['DM.Commerce.Date.Years'],
        value: [{ function: 'measureFactory.sum', args: ['DM.Commerce.Revenue', 'Total Revenue'] }],
      },
    };

    const result = translateChartFromJSON({
      data: chartJSON,
      context: {
        dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
        tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
      },
    });

    expect(result.success).toBe(false);
    const errors = (result as { errors: NlqTranslationError[] }).errors;
    const chartTypeError = errors.find((e) => e.path === 'chartType');
    expect(chartTypeError).toBeDefined();
    expect(defined(chartTypeError, 'chartTypeError').message).toMatch(
      /Invalid chartType 'columnINVALID'/,
    );
    expect(defined(chartTypeError, 'chartTypeError').message).toMatch(/Valid types/);
  });

  it('should return error when dataOptions has typo in axis key (categry)', () => {
    const chartJSON = {
      chartType: 'column',
      dataOptions: {
        categry: ['DM.Commerce.Date.Years'],
        value: [{ function: 'measureFactory.sum', args: ['DM.Commerce.Revenue', 'Total Revenue'] }],
      },
    };

    const result = translateChartFromJSON({
      data: chartJSON,
      context: {
        dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
        tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
      },
    });

    expect(result.success).toBe(false);
    const errors = (result as { errors: NlqTranslationError[] }).errors;
    const dataOptionsError = errors.find((e) => e.path === 'dataOptions.categry');
    expect(dataOptionsError).toBeDefined();
    expect(defined(dataOptionsError, 'dataOptionsError').message).toMatch(
      /Unknown dataOptions key 'categry'/,
    );
    expect(defined(dataOptionsError, 'dataOptionsError').message).toMatch(
      /Did you mean 'category'/,
    );
  });

  it('should not duplicate error when typo suggests required axis (categoryz -> category)', () => {
    const chartJSON = {
      chartType: 'column',
      dataOptions: {
        categoryz: ['DM.Commerce.Date.Years'],
        value: [{ function: 'measureFactory.sum', args: ['DM.Commerce.Revenue', 'Total Revenue'] }],
      },
    };

    const result = translateChartFromJSON({
      data: chartJSON,
      context: {
        dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
        tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
      },
    });

    expect(result.success).toBe(false);
    const errors = (result as { errors: NlqTranslationError[] }).errors;
    const typoError = errors.find((e) => e.path === 'dataOptions.categoryz');
    const missingError = errors.find(
      (e) => e.path === 'dataOptions.category' && e.message.includes('Missing'),
    );
    expect(typoError).toBeDefined();
    expect(defined(typoError, 'typoError').message).toMatch(/Unknown dataOptions key 'categoryz'/);
    expect(defined(typoError, 'typoError').message).toMatch(/Did you mean 'category'/);
    expect(missingError).toBeUndefined();
  });

  it('should return error when axis is invalid for chart type (category on scattermap)', () => {
    const chartJSON = {
      chartType: 'scattermap',
      dataOptions: {
        category: ['DM.Commerce.Date.Years'],
        geo: ['DM.Country.Country'],
      },
    };

    const result = translateChartFromJSON({
      data: chartJSON,
      context: {
        dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
        tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
      },
    });

    expect(result.success).toBe(false);
    const errors = (result as { errors: NlqTranslationError[] }).errors;
    const invalidAxisError = errors.find(
      (e) => e.path === 'dataOptions.category' && e.message.includes('not valid for chart type'),
    );
    expect(invalidAxisError).toBeDefined();
    expect(defined(invalidAxisError, 'invalidAxisError').message).toMatch(/scattermap/);
    expect(defined(invalidAxisError, 'invalidAxisError').message).toMatch(
      /geo|size|colorBy|details/,
    );
  });

  it('should return error when required axis is missing (column without value)', () => {
    const chartJSON = {
      chartType: 'column',
      dataOptions: {
        category: ['DM.Commerce.Date.Years'],
      },
    };

    const result = translateChartFromJSON({
      data: chartJSON,
      context: {
        dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
        tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
      },
    });

    expect(result.success).toBe(false);
    const errors = (result as { errors: NlqTranslationError[] }).errors;
    const missingError = errors.find(
      (e) => e.path === 'dataOptions.value' && e.message.includes('Missing'),
    );
    expect(missingError).toBeDefined();
    expect(defined(missingError, 'missingError').message).toMatch(/requires.*value/);
  });

  it('should accept a required list key sent as an empty list, and still miss it when absent', () => {
    // The missing-required check reads presence: a key that is there holding an empty list is
    // present, so the translation succeeds — the assistant builds a chart this way, one bar per
    // measure and no category. Whether an empty list may stand for a required slot is a question
    // of the SHAPE of the value, which this translator does not check.
    const chartJSON = {
      chartType: 'line',
      dataOptions: {
        category: [],
        value: [{ function: 'measureFactory.sum', args: ['DM.Commerce.Cost'] }],
      },
    } as unknown as ChartJSON;

    const result = translateChartFromJSON({
      data: chartJSON,
      context: {
        dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
        tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
      },
    });

    const absent = translateChartFromJSON({
      data: {
        chartType: 'line',
        dataOptions: { value: [{ function: 'measureFactory.sum', args: ['DM.Commerce.Cost'] }] },
      },
      context: {
        dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
        tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
      },
    });

    expect(result.success).toBe(true);

    // Leaving the key out is a different case: then it is missing.
    if (absent.success) {
      throw new Error('Expected the translation without `category` to fail');
    }
    expect(absent.errors).toContainEqual(
      expect.objectContaining({
        path: 'dataOptions.category',
        message: expect.stringContaining('Missing: category'),
      }),
    );
  });

  it('should accept a required list holding one item, and a required single value', () => {
    const list = translateChartFromJSON({
      data: {
        chartType: 'line',
        dataOptions: {
          category: ['DM.Commerce.Date.Years'],
          value: [{ function: 'measureFactory.sum', args: ['DM.Commerce.Cost'] }],
        },
      },
      context: {
        dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
        tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
      },
    });

    // The calendar heatmap's `date` and `value` hold one item each, not a list.
    const single = translateChartFromJSON({
      data: {
        chartType: 'calendar-heatmap',
        dataOptions: {
          date: 'DM.Commerce.Date.Days',
          value: { function: 'measureFactory.sum', args: ['DM.Commerce.Cost'] },
        },
      },
      context: {
        dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
        tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
      },
    });

    expect(list.success).toBe(true);
    expect(single.success).toBe(true);
  });

  it('should return error when indicator has no measures', () => {
    const chartJSON = {
      chartType: 'indicator',
      dataOptions: {},
    };

    const result = translateChartFromJSON({
      data: chartJSON,
      context: {
        dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
        tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
      },
    });

    expect(result.success).toBe(false);
    const errors = (result as { errors: NlqTranslationError[] }).errors;
    const indicatorError = errors.find(
      (e) =>
        e.path === 'dataOptions' &&
        e.message ===
          "Chart type 'indicator' requires at least one of: value, secondary, min, max.",
    );
    expect(indicatorError).toBeDefined();
  });

  it('should return error when scatter has neither x nor y', () => {
    const chartJSON = {
      chartType: 'scatter',
      dataOptions: { breakByColor: 'DM.Commerce.Gender' },
    };

    const result = translateChartFromJSON({
      data: chartJSON,
      context: {
        dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
        tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
      },
    });

    expect(result.success).toBe(false);
    const errors = (result as { errors: NlqTranslationError[] }).errors;
    const scatterError = errors.find(
      (e) =>
        e.path === 'dataOptions' &&
        e.message === "Chart type 'scatter' requires at least one of: x, y.",
    );
    expect(scatterError).toBeDefined();
  });

  it('should return the same error when every named key of an indicator is an empty list', () => {
    const chartJSON = {
      chartType: 'indicator',
      dataOptions: { value: [], secondary: [], min: [], max: [] },
    } as unknown as ChartJSON;

    const result = translateChartFromJSON({
      data: chartJSON,
      context: {
        dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
        tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
      },
    });

    expect(result.success).toBe(false);
    const errors = (result as { errors: NlqTranslationError[] }).errors;
    const indicatorError = errors.find(
      (e) =>
        e.path === 'dataOptions' &&
        e.message ===
          "Chart type 'indicator' requires at least one of: value, secondary, min, max.",
    );
    expect(indicatorError).toBeDefined();
  });

  it('should return the scatter error when both x and y are empty lists', () => {
    // A list the model sends empty fills no slot, as the composed schema states with `minItems`.
    const chartJSON = {
      chartType: 'scatter',
      dataOptions: { x: [], y: [] },
    } as unknown as ChartJSON;

    const result = translateChartFromJSON({
      data: chartJSON,
      context: {
        dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
        tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
      },
    });

    expect(result.success).toBe(false);
    const errors = (result as { errors: NlqTranslationError[] }).errors;
    const scatterError = errors.find(
      (e) =>
        e.path === 'dataOptions' &&
        e.message === "Chart type 'scatter' requires at least one of: x, y.",
    );
    expect(scatterError).toBeDefined();
  });

  it('should count a non-array single value as filling its slot', () => {
    // `x` holds one item, not a list: being there is holding it, even beside an empty `y`.
    const chartJSON = {
      chartType: 'scatter',
      dataOptions: { x: 'DM.Commerce.Gender', y: [] },
    } as unknown as ChartJSON;

    const result = translateChartFromJSON({
      data: chartJSON,
      context: {
        dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
        tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
      },
    });

    expect(result.success).toBe(true);
  });

  it('should accept a scatter with only one of x and y', () => {
    const chartJSON = {
      chartType: 'scatter',
      dataOptions: { x: 'DM.Commerce.Gender' },
    };

    const result = translateChartFromJSON({
      data: chartJSON,
      context: {
        dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
        tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
      },
    });

    expect(result.success).toBe(true);
  });

  it('should accept an indicator with only its secondary value', () => {
    const chartJSON = {
      chartType: 'indicator',
      dataOptions: {
        secondary: [{ function: 'measureFactory.sum', args: ['DM.Commerce.Revenue'] }],
      },
    };

    const result = translateChartFromJSON({
      data: chartJSON,
      context: {
        dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
        tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
      },
    });

    expect(result.success).toBe(true);
  });

  it('should enrich boxplot dataOptions with boxType and outliersEnabled from styleOptions.subtype', () => {
    const chartJSON = {
      chartType: 'boxplot',
      dataOptions: {
        category: ['DM.Category.Category'],
        value: ['DM.Commerce.Cost'],
      },
      styleOptions: { subtype: 'boxplot/iqr' },
    } as unknown as ChartJSON;

    const result = translateChartFromJSON({
      data: chartJSON,
      context: {
        dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
        tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
      },
    });

    expect(result.success).toBe(true);
    const chartProps = getSuccessData(result);
    const dataOptions = chartProps.dataOptions as {
      category?: unknown[];
      value?: unknown[];
      boxType?: string;
      outliersEnabled?: boolean;
    };
    expect(dataOptions.boxType).toBe('iqr');
    expect(dataOptions.outliersEnabled).toBe(true);
    expect(dataOptions.category).toHaveLength(1);
    expect(dataOptions.value).toHaveLength(1);
  });
});

describe('translateChartFromJSON — KPI validation', () => {
  const context = {
    dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
    tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
  };
  const REVENUE = {
    function: 'measureFactory.sum',
    args: ['DM.Commerce.Revenue', 'Total Revenue'],
  };

  const translateKpi = (
    dataOptions: Record<string, unknown>,
    chartType = 'kpi',
  ): NlqTranslationError[] => {
    const result = translateChartFromJSON({
      data: { chartType, dataOptions },
      context,
    });
    if (result.success) throw new Error('Expected error result');
    return result.errors;
  };

  it('rejects an invalid valueMode', () => {
    const errors = translateKpi({ value: REVENUE, valueMode: 'average' });
    expect(errors).toHaveLength(1);
    expect(errors[0].path).toBe('dataOptions.valueMode');
    expect(errors[0].message).toContain('last, total');
  });

  it('rejects a comparison with an unknown type', () => {
    const errors = translateKpi({ value: REVENUE, comparison: { type: 'forecast' } });
    expect(errors[0].path).toBe('dataOptions.comparison');
  });

  it.each([
    ['delta', 'value'],
    ['value', 'value'],
    ['target', 'target'],
  ])("rejects a '%s' comparison without '%s'", (type, baselineKey) => {
    const errors = translateKpi({ value: REVENUE, comparison: { type } });
    expect(errors[0].path).toBe(`dataOptions.comparison.${baselineKey}`);
  });

  it.each([
    ['delta', 'value', 0],
    ['value', 'value', ''],
    ['target', 'target', false],
  ])("rejects a '%s' comparison with a falsy '%s' baseline", (type, baselineKey, baseline) => {
    const errors = translateKpi({ value: REVENUE, comparison: { type, [baselineKey]: baseline } });
    expect(errors).toHaveLength(1);
    expect(errors[0].path).toBe(`dataOptions.comparison.${baselineKey}`);
  });

  it('reports an unresolvable comparison measure at dataOptions.comparison.value', () => {
    const errors = translateKpi({
      value: REVENUE,
      comparison: {
        type: 'delta',
        value: { function: 'measureFactory.sum', args: ['DM.Commerce.NoSuchColumn'] },
      },
    });
    expect(errors.length).toBeGreaterThan(0);
    expect(errors.every((e) => e.path === 'dataOptions.comparison.value')).toBe(true);
  });

  it('requires value for a KPI chart', () => {
    const errors = translateKpi({ category: 'DM.Commerce.Date.Months' });
    expect(errors[0].path).toBe('dataOptions.value');
  });

  it('rejects KPI-only keys on other chart types', () => {
    const errors = translateKpi(
      { category: ['DM.Commerce.Date.Years'], value: [REVENUE], valueMode: 'total' },
      'column',
    );
    expect(errors[0].path).toBe('dataOptions.valueMode');
    expect(errors[0].message).toContain("not valid for chart type 'column'");
  });
});

describe('translateChartFromJSON — missing empty list slots', () => {
  const context = {
    dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
    tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
  };
  const REVENUE = { function: 'measureFactory.sum', args: ['DM.Commerce.Revenue', 'Revenue'] };

  /** The chart types whose data options hold a `breakBy` list. */
  const BREAK_BY_CHART_TYPES = [
    'line',
    'area',
    'bar',
    'column',
    'polar',
    'streamgraph',
    'arearange',
  ];

  /** The categorical chart types, which declare no `breakBy` slot. */
  const CATEGORICAL_CHART_TYPES = ['pie', 'funnel', 'treemap', 'sunburst'];

  const translate = (data: ChartJSON) => translateChartFromJSON({ data, context });

  it.each(BREAK_BY_CHART_TYPES)(
    'fills the omitted breakBy of %s with an empty list',
    (chartType) => {
      const chartProps = getSuccessData(
        translate({
          chartType,
          dataOptions: { category: ['DM.Commerce.Date.Years'], value: [REVENUE] },
        }),
      );

      expect(chartProps.dataOptions).toHaveProperty('breakBy', []);
    },
  );

  it.each(CATEGORICAL_CHART_TYPES)('adds no breakBy to %s, which has no such slot', (chartType) => {
    const chartProps = getSuccessData(
      translate({
        chartType,
        dataOptions: { category: ['DM.Category.Category'], value: [REVENUE] },
      }),
    );

    expect(chartProps.dataOptions).not.toHaveProperty('breakBy');
  });

  it('leaves a breakBy the JSON holds untouched', () => {
    const chartProps = getSuccessData(
      translate({
        chartType: 'line',
        dataOptions: {
          category: ['DM.Commerce.Date.Years'],
          value: [REVENUE],
          breakBy: ['DM.Commerce.Gender'],
        },
      }),
    );

    expect((chartProps.dataOptions as { breakBy: unknown[] }).breakBy).toHaveLength(1);
  });

  it('fills every optional list slot of a chart type', () => {
    const chartProps = getSuccessData(
      translate({ chartType: 'indicator', dataOptions: { value: [REVENUE] } }),
    );

    expect(chartProps.dataOptions).toMatchObject({ secondary: [], min: [], max: [] });
  });

  it('fills no single-value slot', () => {
    const chartProps = getSuccessData(
      translate({ chartType: 'scatter', dataOptions: { x: 'DM.Category.Category' } }),
    );

    const dataOptions = chartProps.dataOptions as Record<string, unknown>;
    expect(dataOptions).not.toHaveProperty('y');
    expect(dataOptions).not.toHaveProperty('size');
  });

  it("fills no slot whose cardinality is 'optional-tuple'", () => {
    const chartProps = getSuccessData(
      translate({ chartType: 'areamap', dataOptions: { geo: ['DM.Country.Country'] } }),
    );

    // `AreamapChartDataOptions.color` is read as `color[0]` whenever it holds a value.
    expect(chartProps.dataOptions).not.toHaveProperty('color');
  });

  it('still reports a missing required slot', () => {
    const errors = getErrors(translate({ chartType: 'line', dataOptions: { value: [REVENUE] } }));

    expect(errors.some((message) => message.includes('Missing: category'))).toBe(true);
  });

  it('still reports a missing required slot that holds a list', () => {
    const errors = getErrors(translate({ chartType: 'table', dataOptions: {} }));

    expect(errors.some((message) => message.includes('Missing: columns'))).toBe(true);
  });
});

describe('translateChartFromJSON — seriesToColorMap', () => {
  const context = {
    dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
    tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
  };
  const REVENUE = { function: 'measureFactory.sum', args: ['DM.Commerce.Revenue', 'Revenue'] };
  const seriesToColorMap = { Female: '#00cee6' };

  it('keeps it for a chart type whose slots offer member colors', () => {
    const result = translateChartFromJSON({
      data: {
        chartType: 'line',
        dataOptions: {
          category: ['DM.Commerce.Date.Years'],
          value: [REVENUE],
          seriesToColorMap,
        },
      },
      context,
    });

    expect(getSuccessData(result).dataOptions).toHaveProperty('seriesToColorMap', seriesToColorMap);
  });

  it.each(['boxplot', 'table'])('rejects it for %s, which offers none', (chartType) => {
    const dataOptions =
      chartType === 'table'
        ? { columns: ['DM.Category.Category'], seriesToColorMap }
        : { category: ['DM.Category.Category'], value: ['DM.Commerce.Cost'], seriesToColorMap };

    const errors = getErrors(translateChartFromJSON({ data: { chartType, dataOptions }, context }));

    expect(errors.some((message) => message.includes("'seriesToColorMap'"))).toBe(true);
  });
});

describe('translateChartFromJSON — box plot settings', () => {
  const context = {
    dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
    tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
  };
  const boxplotJSON = (dataOptions: ChartJSON['dataOptions']): ChartJSON => ({
    chartType: 'boxplot',
    dataOptions: {
      category: ['DM.Category.Category'],
      value: ['DM.Commerce.Cost'],
      ...dataOptions,
    },
    styleOptions: { subtype: 'boxplot/iqr' },
  });
  const settingsOf = (data: ChartJSON) =>
    getSuccessData(translateChartFromJSON({ data, context })).dataOptions as {
      boxType?: unknown;
      outliersEnabled?: unknown;
    };

  it('derives both settings from the subtype when the JSON leaves them out', () => {
    expect(settingsOf(boxplotJSON({}))).toMatchObject({ boxType: 'iqr', outliersEnabled: true });
  });

  it('keeps an explicit outliersEnabled false against the subtype default', () => {
    expect(settingsOf(boxplotJSON({ outliersEnabled: false }))).toMatchObject({
      boxType: 'iqr',
      outliersEnabled: false,
    });
  });

  it('keeps an explicit outliersEnabled true for a subtype that draws none', () => {
    const json = boxplotJSON({ outliersEnabled: true });
    json.styleOptions = { subtype: 'boxplot/extremums' };

    expect(settingsOf(json)).toMatchObject({ boxType: 'extremums', outliersEnabled: true });
  });

  it('keeps an explicit boxType over the subtype, and derives outliersEnabled from it', () => {
    expect(settingsOf(boxplotJSON({ boxType: 'extremums' }))).toMatchObject({
      boxType: 'extremums',
      outliersEnabled: false,
    });
  });

  it('rejects a measure in `value`, which the box plot fills with a numeric attribute', () => {
    // `value` is the one key two widget types fill with different item types, so the chart type
    // has to reach the detection: without it the content of the value answers, and a measure
    // would be taken for one. The box plot takes a numeric attribute there.
    const json = boxplotJSON({
      value: [{ function: 'measureFactory.sum', args: ['DM.Commerce.Cost'] }],
    });

    const result = translateChartFromJSON({ data: json, context });

    expect(result.success).toBe(false);
    expect(getErrors(result).some((message) => message.toLowerCase().includes('attribute'))).toBe(
      true,
    );
  });
});

const SLOT_SHAPE_CONTEXT = {
  dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
  tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
};
const REVENUE_MEASURE = {
  function: 'measureFactory.sum',
  args: ['DM.Commerce.Revenue', 'Revenue'],
};

/** The translated data options of a chart JSON, read by data options key. */
const dataOptionsOf = (data: ChartJSON) =>
  getSuccessData(translateChartFromJSON({ data, context: SLOT_SHAPE_CONTEXT }))
    .dataOptions as Record<string, unknown>;

describe('translateChartFromJSON — a one-item list for a single-value slot', () => {
  const REVENUE = REVENUE_MEASURE;

  /**
   * One chart JSON per single-value slot, holding the item as a one-item list, paired with the
   * same JSON holding it as the scalar the slot declares. A slot with `cardinality: 'single'`
   * holds one item whatever the JSON sends, so both must translate to the same scalar.
   *
   * The list form is typed loosely on purpose: `DataOptionsJSON` declares these keys as one item,
   * so a one-item list is exactly the off-contract shape a generated chart JSON sends and the
   * translator has to normalise. The scalar form meets the contract.
   */
  const SINGLE_VALUE_CASES: readonly [
    string,
    string,
    Record<string, unknown>,
    ChartJSON['dataOptions'],
  ][] = [
    [
      'calendar-heatmap',
      'value',
      { date: 'DM.Commerce.Date.Days', value: [REVENUE] },
      { date: 'DM.Commerce.Date.Days', value: REVENUE },
    ],
    [
      'scatter',
      'x',
      { x: ['DM.Category.Category'], y: REVENUE },
      { x: 'DM.Category.Category', y: REVENUE },
    ],
    [
      'sankey',
      'value',
      { category: ['DM.Commerce.Gender', 'DM.Category.Category'], value: [REVENUE] },
      { category: ['DM.Commerce.Gender', 'DM.Category.Category'], value: REVENUE },
    ],
    [
      'scattermap',
      'size',
      { geo: ['DM.Country.Country'], size: [REVENUE] },
      { geo: ['DM.Country.Country'], size: REVENUE },
    ],
  ];

  it.each(SINGLE_VALUE_CASES)(
    "unwraps a one-item %s '%s' to the item itself",
    (chartType, axisKey, listDataOptions, scalarDataOptions) => {
      const fromList = dataOptionsOf({ chartType, dataOptions: listDataOptions });

      expect(Array.isArray(fromList[axisKey])).toBe(false);
      expect(fromList[axisKey]).toBeDefined();
      expect(fromList).toEqual(dataOptionsOf({ chartType, dataOptions: scalarDataOptions }));
    },
  );
});

describe('translateChartFromJSON — a cleared slot', () => {
  const REVENUE = REVENUE_MEASURE;

  it("clears an 'optional-tuple' slot to undefined, not to an empty list", () => {
    // `AreamapChartDataOptions.color` is an optional one-item tuple read as `color[0]`, so an
    // empty list is not a value it admits.
    const dataOptions = dataOptionsOf({
      chartType: 'areamap',
      dataOptions: { geo: ['DM.Country.Country'], color: [] },
    });

    expect(dataOptions.color).toBeUndefined();
  });

  it("keeps a one-item 'optional-tuple' slot as a tuple", () => {
    const dataOptions = dataOptionsOf({
      chartType: 'areamap',
      dataOptions: { geo: ['DM.Country.Country'], color: [REVENUE] },
    });

    expect(dataOptions.color).toHaveLength(1);
  });

  it('clears an optional list slot to an empty list', () => {
    const dataOptions = dataOptionsOf({
      chartType: 'line',
      dataOptions: { category: ['DM.Commerce.Date.Years'], value: [REVENUE], breakBy: [] },
    });

    expect(dataOptions.breakBy).toEqual([]);
  });
});

describe('translateChartFromJSON — the metadata view of the options', () => {
  const context = {
    dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
    tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
  };

  it('validates against the view the options carry, not the built-in types', () => {
    // A view that declares no widget type at all knows no chart type and no data options key.
    const result = translateChartFromJSON(
      { data: SAMPLE_ECOMMERCE_TREEMAP_CHART, context },
      { widgetMetadata: [] },
    );
    expect(result.success).toBe(false);
    if (result.success) return;
    expect(getErrors(result)[0]).toMatch(/Unknown dataOptions key/);
  });

  it('falls back to the built-in types when no options are given', () => {
    expect(translateChartFromJSON({ data: SAMPLE_ECOMMERCE_TREEMAP_CHART, context }).success).toBe(
      true,
    );
  });
});

describe('translateChartFromJSON — a calculated dimension in a key decided by content', () => {
  const context = {
    dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
    tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
  };

  /** A calculated dimension as the JSON holds it: a bare `attributeFactory` call. */
  const CALCULATED_DIMENSION = {
    function: 'attributeFactory.customFormula',
    args: [
      'brand cat',
      'Concat([C1], " ", [C2])',
      { '[C1]': 'DM.Brand.Brand', '[C2]': 'DM.Category.Category' },
    ],
  };

  it("reads a calculated dimension in the scatter's x as a dimension, and writes it back", () => {
    // `x` is a key no chart type fixes an item type for, so its content decides. A calculated
    // dimension and a calculated measure are both `{ function, args }`; the factory prefix is what
    // parts them, and without reading it the measure translator gets a dimension it cannot build.
    const chartProps = getSuccessData(
      translateChartFromJSON({
        data: { chartType: 'scatter', dataOptions: { x: CALCULATED_DIMENSION } },
        context,
      }),
    );
    expect((chartProps.dataOptions as { x?: unknown }).x).toMatchObject({ name: 'brand cat' });

    const json = getSuccessData(translateChartToJSON(chartProps));
    expect((json.dataOptions as { x?: unknown }).x).toMatchObject(CALCULATED_DIMENSION);
  });
});
