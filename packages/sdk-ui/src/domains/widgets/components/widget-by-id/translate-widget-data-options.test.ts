/* eslint-disable vitest/expect-expect */
import type {
  Attribute,
  BaseJaql,
  DateLevelJaql,
  DimensionalCalculatedMeasure,
  FilterJaql,
  PivotJaql,
} from '@sisense/sdk-data';
import {
  DateLevels,
  DimensionalAttribute,
  DimensionalBaseMeasure,
  DimensionalCalculatedAttribute,
  isLevelAttribute,
  JaqlSortDirection,
  type LevelAttribute,
  MetadataTypes,
} from '@sisense/sdk-data';
import { measureFactory } from '@sisense/sdk-data';
import isObject from 'lodash-es/isObject';

import { defined } from '@/__test-helpers__/defined';

import { Commerce } from '../../../../__test-helpers__/sample-ecommerce';
import type {
  AnyColumn,
  BoxplotChartDataOptions,
  PivotTableDataOptions,
  StyledColumn,
  StyledMeasureColumn,
  TableDataOptions,
} from '../../../../domains/visualizations/core/chart-data-options/types.js';
import { normalizeColumn } from '../../../../domains/visualizations/core/chart-data-options/utils.js';
import type {
  CartesianChartDataOptions,
  CategoricalChartDataOptions,
  IndicatorChartDataOptions,
  KpiChartDataOptions,
  NumberFormatConfig,
  SankeyChartDataOptions,
  ScatterChartDataOptions,
} from '../../../../types.js';
import { getCompleteNumberFormatConfig } from '../../../visualizations/core/chart-options-processor/translations/number-format-config.js';
import { getWidgetMetadata } from '../../built-in-widgets/get-widget-metadata.js';
import { settingDefaultsOf } from '../../widget-metadata/settings.js';
import { toSankeyPanels } from '../../widget-model/widget-model-translator/to-widget-dto-panels.js';
import {
  daysAndTimeItems,
  defaultDaysAndTimeMask,
  hoursItemWithMask,
} from './__mocks__/days-and-time-mock.js';
import { jaqlMock } from './__mocks__/jaql-mock.js';
import {
  createDataColumn,
  createDataOptionsFromPanels,
  createPanelItem,
  extractBoxplotBoxType,
  extractDataOptions,
  readDatetimeMaskFormat,
} from './translate-widget-data-options.js';
import type { BoxplotWidgetStyle, DatetimeMask, PanelItem } from './types.js';
import { CurrencyPosition } from './types.js';
import type { Panel, WidgetStyle } from './types.js';

const styleMock = {} as WidgetStyle;

function convertToDimensionalModel(
  column: AnyColumn,
): DimensionalAttribute | DimensionalBaseMeasure | DimensionalCalculatedMeasure {
  return ('column' in column ? column.column : column) as
    | DimensionalAttribute
    | DimensionalBaseMeasure
    | DimensionalCalculatedMeasure;
}

function getSortTypeFromJaqlSort(jaqlSort?: `${JaqlSortDirection}`) {
  if (jaqlSort === JaqlSortDirection.ASC) {
    return 'sortAsc';
  } else if (jaqlSort === JaqlSortDirection.DESC) {
    return 'sortDesc';
  } else {
    return 'sortNone';
  }
}

function getSortTypeFromPanelItem(panelItem: PanelItem) {
  const panelSort = panelItem.jaql.sort ?? panelItem.categoriesSorting;
  const pivotSort = (panelItem.jaql as PivotJaql).sortDetails;

  if (isObject(pivotSort)) {
    return {
      direction: getSortTypeFromJaqlSort(pivotSort?.dir),
    };
  }

  return getSortTypeFromJaqlSort(panelSort);
}

function compareBaseJaqls(sourceJaql: BaseJaql | FilterJaql, targetJaql: BaseJaql | FilterJaql) {
  expect(sourceJaql.dim).toEqual(targetJaql.dim);
  expect(sourceJaql.level).toEqual(targetJaql.level);
  expect(sourceJaql.agg).toEqual(targetJaql.agg);
  expect(sourceJaql.title).toEqual(targetJaql.title);
  expect(sourceJaql.sort).toEqual(targetJaql.sort);
  if ('filter' in sourceJaql || 'filter' in targetJaql) {
    expect((sourceJaql as FilterJaql).filter).toEqual((targetJaql as FilterJaql).filter);
  }
}

export function verifyColumn(column: AnyColumn, panelItem: PanelItem) {
  const model = convertToDimensionalModel(column);
  const panelJaql = panelItem.jaql;
  const { jaql } = model.jaql();
  const isFormulaJaql = 'formula' in panelJaql;

  if ('sortType' in column) {
    const expectedSortType = getSortTypeFromPanelItem(panelItem);
    expect(column.sortType).toEqual(expectedSortType);
  }

  if ('chartType' in column) {
    expect(column.chartType).toEqual(panelItem.singleSeriesType);
  }

  if (isFormulaJaql) {
    expect(jaql.formula).toEqual(panelJaql.formula);

    const panelContext = panelJaql.context || {};
    Object.keys(panelContext).forEach((jaqlContextKey) =>
      compareBaseJaqls(panelContext[jaqlContextKey] as BaseJaql, jaql.context[jaqlContextKey]),
    );
  } else {
    compareBaseJaqls(jaql, panelJaql);
  }
}
describe('utils for widget data options translation', () => {
  describe('translate widget data options', () => {
    describe('extractDataOptions', () => {
      it('should extract data options for table chart correctly', () => {
        const panels = [
          {
            name: 'columns',
            items: [
              {
                jaql: {
                  table: 'Commerce',
                  column: 'Gender',
                  dim: '[Commerce.Gender]',
                  datatype: 'text',
                  title: 'Gender',
                },
              },
            ],
          },
        ] as Panel[];

        const tableDataOptions = extractDataOptions(
          'tablewidget',
          panels,
          styleMock,
        ) as TableDataOptions;

        expect(
          (tableDataOptions.columns[0] as StyledColumn).column instanceof DimensionalAttribute,
        ).toBeTruthy();
        verifyColumn(tableDataOptions.columns[0], panels[0].items[0]);
      });

      it('should take table column width from style.tableState.colResize over format.width', () => {
        const panels = [
          {
            name: 'columns',
            items: [
              {
                jaql: {
                  table: 'Commerce',
                  column: 'Gender',
                  dim: '[Commerce.Gender]',
                  datatype: 'text',
                  title: 'Gender',
                },
                // a stale width that should be overridden by tableState.colResize
                format: { width: 999 },
              },
            ],
          },
        ] as Panel[];
        const style = {
          tableState: {
            colResize: { columns: ['150.5px'] },
          },
        } as WidgetStyle;

        const tableDataOptions = extractDataOptions(
          'tablewidget',
          panels,
          style,
        ) as TableDataOptions;

        expect((tableDataOptions.columns[0] as StyledColumn).width).toBe(151);
      });

      it('should map colResize widths positionally across multiple columns', () => {
        const panels = [
          {
            name: 'columns',
            items: [
              {
                jaql: { dim: '[Commerce.Brand]', datatype: 'text', title: 'Brand' },
              },
              {
                jaql: { dim: '[Commerce.Category]', datatype: 'text', title: 'Category' },
              },
            ],
          },
        ] as Panel[];
        const style = {
          tableState: {
            colResize: { columns: ['100px', '200px'] },
          },
        } as WidgetStyle;

        const tableDataOptions = extractDataOptions(
          'tablewidget',
          panels,
          style,
        ) as TableDataOptions;

        expect((tableDataOptions.columns[0] as StyledColumn).width).toBe(100); // Brand
        expect((tableDataOptions.columns[1] as StyledColumn).width).toBe(200); // Category
      });

      it('should map colResize widths for enabled columns when a middle panel item is disabled', () => {
        const panels = [
          {
            name: 'columns',
            items: [
              {
                jaql: { dim: '[Commerce.Brand]', datatype: 'text', title: 'Brand' },
                format: { width: 50 },
              },
              {
                disabled: true,
                jaql: { dim: '[Commerce.Category]', datatype: 'text', title: 'Category' },
                format: { width: 999 },
              },
              {
                jaql: { dim: '[Commerce.Age Range]', datatype: 'text', title: 'Age Range' },
                format: { width: 80 },
              },
            ],
          },
        ] as Panel[];
        const style = {
          tableState: {
            colResize: { columns: ['100px', '200px'] },
          },
        } as WidgetStyle;

        const tableDataOptions = extractDataOptions(
          'tablewidget',
          panels,
          style,
        ) as TableDataOptions;

        expect(tableDataOptions.columns).toHaveLength(2);
        expect((tableDataOptions.columns[0] as StyledColumn).width).toBe(100);
        expect((tableDataOptions.columns[1] as StyledColumn).width).toBe(200);
      });

      it('should fall back to format.width for enabled columns when colResize includes a disabled column', () => {
        const panels = [
          {
            name: 'columns',
            items: [
              {
                jaql: { dim: '[Commerce.Brand]', datatype: 'text', title: 'Brand' },
                format: { width: 120 },
              },
              {
                disabled: true,
                jaql: { dim: '[Commerce.Category]', datatype: 'text', title: 'Category' },
              },
              {
                jaql: { dim: '[Commerce.Age Range]', datatype: 'text', title: 'Age Range' },
                format: { width: 80 },
              },
            ],
          },
        ] as Panel[];
        const style = {
          tableState: {
            // stale: still lists the disabled middle column
            colResize: { columns: ['100px', '150px', '200px'] },
          },
        } as WidgetStyle;

        const tableDataOptions = extractDataOptions(
          'tablewidget',
          panels,
          style,
        ) as TableDataOptions;

        expect(tableDataOptions.columns).toHaveLength(2);
        expect((tableDataOptions.columns[0] as StyledColumn).width).toBe(120);
        expect((tableDataOptions.columns[1] as StyledColumn).width).toBe(80);
      });

      it('should apply colResize width to a formula column', () => {
        const panels = [
          {
            name: 'columns',
            items: [
              { jaql: { dim: '[Category.Category]', datatype: 'text', title: 'Category' } },
              { jaql: { dim: '[Commerce.Age Range]', datatype: 'text', title: 'Age Range' } },
              {
                jaql: {
                  dim: '[Commerce.Quantity]',
                  datatype: 'numeric',
                  agg: 'sum',
                  title: 'Total Quantity',
                },
              },
              { jaql: jaqlMock.formula, format: { width: 999 } },
            ],
          },
        ] as Panel[];
        const style = {
          tableState: {
            colResize: { columns: ['158.047px', '116.75px', '136.25px', '397.25px'] },
          },
        } as WidgetStyle;

        const tableDataOptions = extractDataOptions(
          'tablewidget',
          panels,
          style,
        ) as TableDataOptions;

        expect((tableDataOptions.columns[0] as StyledColumn).width).toBe(158);
        expect((tableDataOptions.columns[1] as StyledColumn).width).toBe(117);
        expect((tableDataOptions.columns[2] as StyledMeasureColumn).width).toBe(136);
        expect((tableDataOptions.columns[3] as StyledMeasureColumn).width).toBe(397); // formula column
      });

      it('should fall back to format.width when style.tableState is absent', () => {
        const panels = [
          {
            name: 'columns',
            items: [
              {
                jaql: {
                  dim: '[Commerce.Gender]',
                  datatype: 'text',
                  title: 'Gender',
                },
                format: { width: 120 },
              },
            ],
          },
        ] as Panel[];

        const tableDataOptions = extractDataOptions(
          'tablewidget',
          panels,
          styleMock,
        ) as TableDataOptions;

        expect((tableDataOptions.columns[0] as StyledColumn).width).toBe(120);
      });

      it('should fall back to format.width when colResize column count does not equal the visible column count', () => {
        const panels = [
          {
            name: 'columns',
            items: [
              {
                jaql: { dim: '[Commerce.Gender]', datatype: 'text', title: 'Gender' },
                format: { width: 120 },
              },
              {
                jaql: { dim: '[Commerce.Age Range]', datatype: 'text', title: 'Age Range' },
              },
            ],
          },
        ] as Panel[];
        const style = {
          tableState: {
            colResize: { columns: ['150px'] }, // only 1 entry for 2 visible columns
          },
        } as WidgetStyle;

        const tableDataOptions = extractDataOptions(
          'tablewidget',
          panels,
          style,
        ) as TableDataOptions;

        expect((tableDataOptions.columns[0] as StyledColumn).width).toBe(120);
        expect((tableDataOptions.columns[1] as StyledColumn).width).toBeUndefined();
      });

      it('should fall back to format.width when colResize entry is malformed, negative, or zero', () => {
        const panels = [
          {
            name: 'columns',
            items: [
              {
                jaql: { dim: '[Commerce.Gender]', datatype: 'text', title: 'Gender' },
                format: { width: 120 },
              },
              {
                jaql: { dim: '[Commerce.Age Range]', datatype: 'text', title: 'Age Range' },
                format: { width: 80 },
              },
              {
                jaql: { dim: '[Commerce.Brand]', datatype: 'text', title: 'Brand' },
              },
            ],
          },
        ] as Panel[];
        const style = {
          tableState: {
            colResize: { columns: ['invalid', '-50px', '0px'] },
          },
        } as WidgetStyle;

        const tableDataOptions = extractDataOptions(
          'tablewidget',
          panels,
          style,
        ) as TableDataOptions;

        expect((tableDataOptions.columns[0] as StyledColumn).width).toBe(120);
        expect((tableDataOptions.columns[1] as StyledColumn).width).toBe(80);
        expect((tableDataOptions.columns[2] as StyledColumn).width).toBeUndefined();
      });

      it('should apply valid colResize widths and fall back for invalid entries in the same array', () => {
        const panels = [
          {
            name: 'columns',
            items: [
              {
                jaql: { dim: '[Commerce.Gender]', datatype: 'text', title: 'Gender' },
                format: { width: 120 },
              },
              {
                jaql: { dim: '[Commerce.Age Range]', datatype: 'text', title: 'Age Range' },
                format: { width: 80 },
              },
            ],
          },
        ] as Panel[];
        const style = {
          tableState: {
            colResize: { columns: ['150px', 'not-a-number'] },
          },
        } as WidgetStyle;

        const tableDataOptions = extractDataOptions(
          'tablewidget',
          panels,
          style,
        ) as TableDataOptions;

        expect((tableDataOptions.columns[0] as StyledColumn).width).toBe(150);
        expect((tableDataOptions.columns[1] as StyledColumn).width).toBe(80);
      });

      it('should return correct data options for cartesian chart', () => {
        const { sort, ...costAggregatedWithoutSort } = jaqlMock.costAggregated;
        const panels: Panel[] = [
          {
            name: 'categories',
            items: [
              {
                jaql: jaqlMock.category,
              },
            ],
          },
          {
            name: 'values',
            items: [
              {
                jaql: costAggregatedWithoutSort,
                categoriesSorting: JaqlSortDirection.DESC,
              },
            ],
          },
          {
            name: 'break by',
            items: [
              {
                jaql: jaqlMock.ageRange,
              },
            ],
          },
        ];

        const dataOptions = extractDataOptions('chart/column', panels, styleMock);
        const { category, value, breakBy } = dataOptions as CartesianChartDataOptions;

        verifyColumn(category[0], panels[0].items[0]);
        verifyColumn(value[0], panels[1].items[0]);
        verifyColumn(breakBy[0], panels[2].items[0]);
      });

      describe('calculated dimension (calculated_dimension)', () => {
        it('routes a calculated_dimension item to a dimension column, never a measure', () => {
          const panelItem: PanelItem = {
            jaql: jaqlMock.calculatedDimension,
            panel: 'rows',
          };

          const column = createDataColumn(panelItem) as StyledColumn;

          expect(column.column instanceof DimensionalCalculatedAttribute).toBe(true);
          expect(MetadataTypes.isCalculatedAttribute(column.column)).toBe(true);
          expect(MetadataTypes.isMeasure(column.column)).toBe(false);

          const { jaql } = (column.column as DimensionalCalculatedAttribute).jaql();
          expect(jaql.type).toBe('calculated_dimension');
          expect(jaql.formula).toBe(jaqlMock.calculatedDimension.formula);
          expect(Object.keys(jaql.context)).toEqual(['[844DC-5D4]']);
        });

        it('places a Fusion calculated_dimension as a chart category, leaving measures intact', () => {
          const panels: Panel[] = [
            { name: 'categories', items: [{ jaql: jaqlMock.calculatedDimension }] },
            { name: 'values', items: [{ jaql: jaqlMock.costAggregated }] },
            { name: 'break by', items: [] },
          ];

          const { category, value } = extractDataOptions(
            'chart/column',
            panels,
            styleMock,
          ) as CartesianChartDataOptions;

          expect(category).toHaveLength(1);
          expect(
            (category[0] as StyledColumn).column instanceof DimensionalCalculatedAttribute,
          ).toBe(true);
          expect(MetadataTypes.isCalculatedAttribute((category[0] as StyledColumn).column)).toBe(
            true,
          );
          expect(value).toHaveLength(1);
          expect((value[0] as StyledMeasureColumn).column instanceof DimensionalBaseMeasure).toBe(
            true,
          );
        });
      });

      it('should return correct data options for cartesian chart with multiple values', () => {
        const panels: Panel[] = [
          {
            name: 'x-axis',
            items: [
              {
                jaql: jaqlMock.category,
              },
            ],
          },
          {
            name: 'values',
            items: [
              {
                jaql: jaqlMock.costAggregated,
                singleSeriesType: 'line',
              },
              {
                jaql: jaqlMock.formula,
                singleSeriesType: 'area',
                y2: true,
              },
            ],
          },
          {
            name: 'break by',
            items: [],
          },
        ];

        const dataOptions = extractDataOptions('chart/area', panels, styleMock);
        const { category, value } = dataOptions as CartesianChartDataOptions;

        verifyColumn(category[0], panels[0].items[0]);
        verifyColumn(value[0], panels[1].items[0]);
        verifyColumn(value[1], panels[1].items[1]);
      });

      it('should return correct data options for categorical chart', () => {
        const panels: Panel[] = [
          {
            name: 'categories',
            items: [
              {
                jaql: jaqlMock.date,
              },
            ],
          },
          {
            name: 'values',
            items: [
              {
                jaql: jaqlMock.costAggregated,
              },
            ],
          },
        ];

        const dataOptions = extractDataOptions('chart/pie', panels, styleMock);
        const { category, value } = dataOptions as CategoricalChartDataOptions;

        verifyColumn(category[0], panels[0].items[0]);
        verifyColumn(value[0], panels[1].items[0]);
      });

      it('should return correct data options for indicator', () => {
        const panels: Panel[] = [
          {
            name: 'value',
            items: [
              {
                jaql: jaqlMock.costAggregated,
              },
            ],
          },
          {
            name: 'secondary',
            items: [
              {
                jaql: jaqlMock.formula,
              },
            ],
          },
          {
            name: 'min',
            items: [
              {
                jaql: jaqlMock.constant1,
              },
            ],
          },
          {
            name: 'max',
            items: [
              {
                jaql: jaqlMock.constant2,
              },
            ],
          },
        ];

        const dataOptions = extractDataOptions('indicator', panels, styleMock);
        const { value, secondary, min, max } = dataOptions as IndicatorChartDataOptions;

        verifyColumn(defined(value, 'value')[0], panels[0].items[0]);
        verifyColumn(defined(secondary, 'secondary')[0], panels[1].items[0]);
        verifyColumn(defined(min, 'min')[0], panels[2].items[0]);
        verifyColumn(defined(max, 'max')[0], panels[3].items[0]);
      });

      it('should select the first item of the value and category panels for kpi', () => {
        const panels: Panel[] = [
          {
            name: 'value',
            items: [
              {
                jaql: jaqlMock.costAggregated,
              },
              {
                jaql: jaqlMock.formula,
              },
            ],
          },
          {
            name: 'category',
            items: [
              {
                jaql: jaqlMock.date,
              },
              {
                jaql: jaqlMock.category,
              },
            ],
          },
        ];

        const dataOptions = extractDataOptions('kpi', panels, styleMock);
        const { value, category } = dataOptions as KpiChartDataOptions;

        verifyColumn(value, panels[0].items[0]);
        verifyColumn(defined(category, 'category'), panels[1].items[0]);
      });

      it.each([true, false])(
        "should read the kpi value item's format.nullzero %s as treatNullDataAsZeros",
        (nullzero) => {
          const panels: Panel[] = [
            { name: 'value', items: [{ jaql: jaqlMock.costAggregated, format: { nullzero } }] },
            { name: 'category', items: [{ jaql: jaqlMock.date }] },
          ];

          const { value } = extractDataOptions('kpi', panels, styleMock) as KpiChartDataOptions;

          expect((value as StyledMeasureColumn).treatNullDataAsZeros).toBe(nullzero);
        },
      );

      it('should leave treatNullDataAsZeros unset when the kpi value item has no nullzero', () => {
        const panels: Panel[] = [{ name: 'value', items: [{ jaql: jaqlMock.costAggregated }] }];

        const { value } = extractDataOptions('kpi', panels, styleMock) as KpiChartDataOptions;

        expect(value).not.toHaveProperty('treatNullDataAsZeros');
      });

      it('should omit category from kpi data options when the panel is empty', () => {
        const panels: Panel[] = [
          {
            name: 'value',
            items: [
              {
                jaql: jaqlMock.costAggregated,
              },
            ],
          },
          { name: 'category', items: [] },
        ];

        const dataOptions = extractDataOptions('kpi', panels, styleMock);
        const { value, category } = dataOptions as KpiChartDataOptions;

        verifyColumn(value, panels[0].items[0]);
        expect(category).toBeUndefined();
      });

      it('should return a target comparison for the kpi/goal subtype', () => {
        const panels: Panel[] = [
          { name: 'value', items: [{ jaql: jaqlMock.costAggregated }] },
          { name: 'target', items: [{ jaql: jaqlMock.formula }] },
        ];

        const dataOptions = extractDataOptions('kpi', panels, styleMock, undefined, 'kpi/goal');
        const { comparison } = dataOptions as KpiChartDataOptions;

        expect(comparison?.type).toBe('target');
        if (comparison?.type === 'target' && typeof comparison.target !== 'number') {
          verifyColumn(comparison.target, panels[1].items[0]);
        }
      });

      it('should return a delta comparison for the kpi/trend subtype', () => {
        const panels: Panel[] = [
          { name: 'value', items: [{ jaql: jaqlMock.costAggregated }] },
          { name: 'comparisonValue', items: [{ jaql: jaqlMock.formula }] },
        ];

        const dataOptions = extractDataOptions('kpi', panels, styleMock, undefined, 'kpi/trend');
        const { comparison } = dataOptions as KpiChartDataOptions;

        expect(comparison?.type).toBe('delta');
        if (comparison?.type === 'delta') {
          verifyColumn(comparison.value, panels[1].items[0]);
        }
      });

      it('should omit comparison for kpi/goal when the target panel is empty', () => {
        const panels: Panel[] = [
          { name: 'value', items: [{ jaql: jaqlMock.costAggregated }] },
          { name: 'target', items: [] },
        ];

        const dataOptions = extractDataOptions('kpi', panels, styleMock, undefined, 'kpi/goal');
        const { comparison } = dataOptions as KpiChartDataOptions;

        expect(comparison).toBeUndefined();
      });

      it('should omit comparison for kpi/trend when the comparisonValue panel is empty', () => {
        const panels: Panel[] = [
          { name: 'value', items: [{ jaql: jaqlMock.costAggregated }] },
          { name: 'comparisonValue', items: [] },
        ];

        const dataOptions = extractDataOptions('kpi', panels, styleMock, undefined, 'kpi/trend');
        const { comparison } = dataOptions as KpiChartDataOptions;

        expect(comparison).toBeUndefined();
      });

      it('should return a plain value comparison for the kpi/value subtype', () => {
        const panels: Panel[] = [
          { name: 'value', items: [{ jaql: jaqlMock.costAggregated }] },
          { name: 'comparisonValue', items: [{ jaql: jaqlMock.formula }] },
        ];

        const dataOptions = extractDataOptions('kpi', panels, styleMock, undefined, 'kpi/value');
        const { comparison } = dataOptions as KpiChartDataOptions;

        expect(comparison?.type).toBe('value');
        if (comparison?.type === 'value') {
          verifyColumn(comparison.value, panels[1].items[0]);
        }
      });

      it('should read the same panel for kpi/trend and kpi/value, differing only in type', () => {
        // Sharing `comparisonValue` is what lets a user switch between the two subtypes without
        // re-picking the measure, so the two readings must stay in step.
        const panels: Panel[] = [
          { name: 'value', items: [{ jaql: jaqlMock.costAggregated }] },
          { name: 'comparisonValue', items: [{ jaql: jaqlMock.formula }] },
        ];

        const asTrend = extractDataOptions('kpi', panels, styleMock, undefined, 'kpi/trend');
        const asValue = extractDataOptions('kpi', panels, styleMock, undefined, 'kpi/value');
        const trendComparison = (asTrend as KpiChartDataOptions).comparison;
        const valueComparison = (asValue as KpiChartDataOptions).comparison;

        expect(trendComparison?.type).toBe('delta');
        expect(valueComparison?.type).toBe('value');
        // Compared whole rather than narrowing to `.value` first: the claim is that the two
        // readings differ *only* in the discriminant, which this states directly — and it
        // needs no type guard, so the assertion can never be skipped.
        expect(trendComparison).toEqual({ ...valueComparison, type: 'delta' });
      });

      it('should omit comparison for kpi/value when the comparisonValue panel is empty', () => {
        const panels: Panel[] = [
          { name: 'value', items: [{ jaql: jaqlMock.costAggregated }] },
          { name: 'comparisonValue', items: [] },
        ];

        const dataOptions = extractDataOptions('kpi', panels, styleMock, undefined, 'kpi/value');

        expect((dataOptions as KpiChartDataOptions).comparison).toBeUndefined();
      });

      it('should return a previous-period comparison for the kpi/previous-period subtype', () => {
        const panels: Panel[] = [
          { name: 'value', items: [{ jaql: jaqlMock.costAggregated }] },
          { name: 'category', items: [{ jaql: jaqlMock.date }] },
        ];

        const dataOptions = extractDataOptions(
          'kpi',
          panels,
          styleMock,
          undefined,
          'kpi/previous-period',
        );
        const { comparison } = dataOptions as KpiChartDataOptions;

        expect(comparison).toEqual({ type: 'previous-period' });
      });

      it('should keep the previous-period comparison when the category panel is empty', () => {
        // The baseline comes from the category, but an empty panel is not an error here: the
        // data layer resolves the comparison to nothing and the card falls back to a plain
        // value, so the subtype stays intact rather than being silently rewritten.
        const panels: Panel[] = [
          { name: 'value', items: [{ jaql: jaqlMock.costAggregated }] },
          { name: 'category', items: [] },
        ];

        const dataOptions = extractDataOptions(
          'kpi',
          panels,
          styleMock,
          undefined,
          'kpi/previous-period',
        );
        const { category, comparison } = dataOptions as KpiChartDataOptions;

        expect(category).toBeUndefined();
        expect(comparison).toEqual({ type: 'previous-period' });
      });

      it('should ignore comparison panels for the kpi/previous-period subtype', () => {
        const panels: Panel[] = [
          { name: 'value', items: [{ jaql: jaqlMock.costAggregated }] },
          { name: 'category', items: [{ jaql: jaqlMock.date }] },
          { name: 'target', items: [{ jaql: jaqlMock.formula }] },
          { name: 'comparisonValue', items: [{ jaql: jaqlMock.formula }] },
        ];

        const dataOptions = extractDataOptions(
          'kpi',
          panels,
          styleMock,
          undefined,
          'kpi/previous-period',
        );
        const { comparison } = dataOptions as KpiChartDataOptions;

        expect(comparison).toEqual({ type: 'previous-period' });
      });

      it('should read valueMode from the widget style', () => {
        const panels: Panel[] = [
          { name: 'value', items: [{ jaql: jaqlMock.costAggregated }] },
          { name: 'category', items: [{ jaql: jaqlMock.date }] },
        ];
        const style = { valueMode: 'total' } as WidgetStyle;

        const dataOptions = extractDataOptions('kpi', panels, style, undefined, 'kpi/standard');

        expect((dataOptions as KpiChartDataOptions).valueMode).toBe('total');
      });

      it('should omit valueMode when the widget style does not set it', () => {
        // Left unset rather than defaulted to 'last' here, so the chart's own default applies.
        const panels: Panel[] = [
          { name: 'value', items: [{ jaql: jaqlMock.costAggregated }] },
          { name: 'category', items: [{ jaql: jaqlMock.date }] },
        ];

        const dataOptions = extractDataOptions('kpi', panels, styleMock, undefined, 'kpi/standard');

        expect('valueMode' in (dataOptions as KpiChartDataOptions)).toBe(false);
      });

      it('should omit comparison for the kpi/standard subtype regardless of panels', () => {
        const panels: Panel[] = [
          { name: 'value', items: [{ jaql: jaqlMock.costAggregated }] },
          { name: 'target', items: [{ jaql: jaqlMock.formula }] },
        ];

        const dataOptions = extractDataOptions('kpi', panels, styleMock, undefined, 'kpi/standard');
        const { comparison } = dataOptions as KpiChartDataOptions;

        expect(comparison).toBeUndefined();
      });

      it('should return correct data options for scatter chart', () => {
        const panels: Panel[] = [
          {
            name: 'x-axis',
            items: [
              {
                jaql: jaqlMock.date,
              },
            ],
          },
          {
            name: 'y-axis',
            items: [
              {
                jaql: jaqlMock.costAggregated,
              },
            ],
          },
          {
            name: 'point',
            items: [
              {
                jaql: jaqlMock.ageRange,
              },
            ],
          },
          {
            name: 'Break By / Color',
            items: [
              {
                jaql: jaqlMock.formula,
              },
            ],
          },
          {
            name: 'size',
            items: [
              {
                jaql: jaqlMock.costAggregated,
              },
            ],
          },
        ];

        const dataOptions = extractDataOptions('chart/scatter', panels, styleMock);
        const { x, y, breakByPoint, breakByColor, size } = dataOptions as ScatterChartDataOptions;

        verifyColumn(defined(x, 'x'), panels[0].items[0]);
        verifyColumn(defined(y, 'y'), panels[1].items[0]);
        verifyColumn(defined(breakByPoint, 'breakByPoint'), panels[2].items[0]);
        verifyColumn(defined(breakByColor, 'breakByColor'), panels[3].items[0]);
        verifyColumn(defined(size, 'size'), panels[4].items[0]);
      });

      it('should return correct data options for boxplot chart', () => {
        const panels: Panel[] = [
          {
            name: 'category',
            items: [
              {
                jaql: jaqlMock.date,
              },
            ],
          },
          {
            name: 'value',
            items: [
              {
                jaql: jaqlMock.cost,
              },
            ],
          },
        ];
        const style = {
          outliers: {
            enabled: true,
          },
        } as BoxplotWidgetStyle;

        const dataOptions = extractDataOptions('chart/boxplot', panels, style);
        const { category, value, boxType } = dataOptions as BoxplotChartDataOptions;

        verifyColumn(defined(category[0], 'category column'), panels[0].items[0]);
        verifyColumn(value[0], panels[1].items[0]);
        // `boxType` is required, so a style with no whisker option selected reads as the default.
        expect(boxType).toBe('iqr');
      });

      // Not a duplicate of the case above: that one reads a style with no `whisker` key at all
      // through `extractDataOptions`; this one reads a whisker object whose flags are all false,
      // and pins the fallback to the default the manifest declares.
      it('reads the box type of a boxplot with no whisker option selected as the declared default', () => {
        const style = {
          whisker: { 'whisker/iqr': false, 'whisker/extremums': false, 'whisker/deviation': false },
          outliers: { enabled: false },
        } as BoxplotWidgetStyle;
        const { boxType: declaredDefault } = settingDefaultsOf(
          getWidgetMetadata().find(({ key }) => key === 'boxplot')?.dataPanel?.config?.settings,
        );

        // The read default and the manifest's declared default are the same box type.
        expect(declaredDefault).toBe('iqr');
        expect(extractBoxplotBoxType(style)).toBe(declaredDefault);
      });

      it('should return sankey seriesToColorMap for multi-column hand-picked colors', () => {
        const sumRevenue = measureFactory.sum(Commerce.Revenue, 'Total Revenue');
        const originalDataOptions: SankeyChartDataOptions = {
          category: [Commerce.AgeRange, Commerce.Condition],
          value: sumRevenue,
          seriesToColorMap: {
            AgeRange: { '65+': '#ff0000', '0-18': '#00ff00' },
            Condition: { New: '#0000ff' },
          },
        };
        const panels = toSankeyPanels(originalDataOptions);

        const dataOptions = extractDataOptions(
          'sankey',
          panels,
          styleMock,
        ) as SankeyChartDataOptions;

        expect(dataOptions.seriesToColorMap).toEqual(originalDataOptions.seriesToColorMap);
      });

      it('should return sankey seriesToColorMap for flat hand-picked colors', () => {
        const sumRevenue = measureFactory.sum(Commerce.Revenue, 'Total Revenue');
        const originalDataOptions: SankeyChartDataOptions = {
          category: [Commerce.AgeRange, Commerce.Condition],
          value: sumRevenue,
          seriesToColorMap: {
            '65+': '#ff0000',
            New: '#0000ff',
          },
        };
        const panels = toSankeyPanels(originalDataOptions);

        const dataOptions = extractDataOptions(
          'sankey',
          panels,
          styleMock,
        ) as SankeyChartDataOptions;

        expect(dataOptions.seriesToColorMap).toEqual(originalDataOptions.seriesToColorMap);
      });

      it('should return correct data options for chart with "measured value" formula', () => {
        const panels: Panel[] = [
          {
            name: 'categories',
            items: [
              {
                jaql: jaqlMock.category,
              },
            ],
          },
          {
            name: 'values',
            items: [
              {
                jaql: {
                  formula: '([Total Cost], [Age Range Filter])',
                  title: 'Measured Value',
                  context: {
                    '[Total Cost]': jaqlMock.costAggregated,
                    '[Age Range Filter]': {
                      ...jaqlMock.ageRange,
                      filter: {
                        members: ['0-18', '19-24'],
                      },
                    },
                  },
                },
              },
            ],
          },
        ];

        const dataOptions = extractDataOptions('chart/column', panels, styleMock);
        const { category, value } = dataOptions as CartesianChartDataOptions;

        verifyColumn(category[0], panels[0].items[0]);
        verifyColumn(value[0], panels[1].items[0]);
      });

      it('should apply numberFormat for count aggregation on text dimensions', () => {
        const panels: Panel[] = [
          {
            name: 'values',
            items: [
              {
                jaql: {
                  table: 'Commerce',
                  column: 'Brand',
                  dim: '[Commerce.Brand]',
                  datatype: 'text',
                  agg: 'count',
                  title: '# of unique Brand',
                },
                format: {
                  mask: {
                    abbreviations: {
                      t: false,
                      b: false,
                      m: false,
                      k: true,
                    },
                  },
                },
              },
            ],
          },
        ];

        const dataOptions = extractDataOptions('chart/column', panels, styleMock);
        const { value } = dataOptions as CartesianChartDataOptions;

        console.log('value', value);

        expect(value[0]).toHaveProperty('numberFormatConfig');
        expect((value[0] as StyledMeasureColumn).numberFormatConfig?.kilo).toBe(true);
      });

      it('should return correct data options for pivot table', () => {
        const panels: Panel[] = [
          {
            name: 'rows',
            items: [
              {
                jaql: {
                  ...jaqlMock.date,
                  sort: undefined,
                  sortDetails: {
                    dir: 'asc',
                  } as PivotJaql['sortDetails'],
                },
              },
            ],
          },
          {
            name: 'columns',
            items: [
              {
                jaql: {
                  ...jaqlMock.date,
                  sort: undefined,
                },
              },
            ],
          },
          {
            name: 'values',
            items: [
              {
                // a pivot value is a measure; a dimension there throws (see below)
                jaql: {
                  ...jaqlMock.costAggregated,
                  sort: undefined,
                },
              },
            ],
          },
        ];
        const style = {
          rowsGrandTotal: true,
          columnsGrandTotal: true,
        };

        const dataOptions = extractDataOptions('pivot2', panels, style);
        const { rows, columns, values } = dataOptions as PivotTableDataOptions;

        verifyColumn(defined(rows, 'rows')[0], panels[0].items[0]);
        verifyColumn(defined(columns, 'columns')[0], panels[1].items[0]);
        verifyColumn(defined(values, 'values')[0], panels[2].items[0]);
      });

      it('should throw for a pivot table with a measure in columns', () => {
        const panels: Panel[] = [
          { name: 'rows', items: [{ jaql: jaqlMock.category }] },
          { name: 'columns', items: [{ jaql: jaqlMock.costAggregated }] },
          { name: 'values', items: [{ jaql: jaqlMock.costAggregated }] },
        ];

        expect(() => extractDataOptions('pivot2', panels, {})).toThrow(
          'errors.unsupportedDimensionalElement',
        );
      });

      it('should throw for a pivot table with a dimension in values', () => {
        const panels: Panel[] = [
          { name: 'rows', items: [{ jaql: jaqlMock.category }] },
          { name: 'values', items: [{ jaql: jaqlMock.cost }] },
        ];

        expect(() => extractDataOptions('pivot2', panels, {})).toThrow(
          'errors.unsupportedDimensionalElement',
        );
      });

      it('should throw for a pivot table with a measure in rows', () => {
        const panels: Panel[] = [
          { name: 'rows', items: [{ jaql: jaqlMock.costAggregated }] },
          { name: 'values', items: [{ jaql: jaqlMock.costAggregated }] },
        ];

        expect(() => extractDataOptions('pivot2', panels, {})).toThrow(
          'errors.unsupportedDimensionalElement',
        );
      });
    });
  });

  describe('translate widget custom data options from customPanels', () => {
    describe('createDataOptionsFromPanels', () => {
      it('should extract data options for table chart correctly', () => {
        const panels = [
          {
            name: 'columns',
            items: [
              {
                jaql: {
                  table: 'Commerce',
                  column: 'Gender',
                  dim: '[Commerce.Gender]',
                  datatype: 'text',
                  title: 'Gender',
                },
              },
            ],
          },
        ] as Panel[];

        const dataOptions = createDataOptionsFromPanels(panels, ['red', 'blue', 'green']);

        expect(
          (dataOptions.columns[0] as StyledColumn).column instanceof DimensionalAttribute,
        ).toBeTruthy();
        verifyColumn(dataOptions.columns[0], panels[0].items[0]);
      });

      it('should return correct data options for cartesian chart', () => {
        const { sort, ...costAggregatedWithoutSort } = jaqlMock.costAggregated;
        const panels: Panel[] = [
          {
            name: 'categories',
            items: [
              {
                jaql: jaqlMock.category,
              },
            ],
          },
          {
            name: 'values',
            items: [
              {
                jaql: costAggregatedWithoutSort,
                categoriesSorting: JaqlSortDirection.DESC,
              },
            ],
          },
          {
            name: 'break by',
            items: [
              {
                jaql: jaqlMock.ageRange,
              },
            ],
          },
        ];

        const dataOptions = createDataOptionsFromPanels(panels, ['red', 'blue', 'green']);
        verifyColumn(dataOptions.categories[0], panels[0].items[0]);
        verifyColumn(dataOptions.values[0], panels[1].items[0]);
        verifyColumn(dataOptions.breakBy[0], panels[2].items[0]);
      });
    });
  });

  describe('createPanelItem', () => {
    const paletteColors = ['red', 'blue', 'green'];

    describe('a datetime calculated dimension at a date level', () => {
      // As Fusion stores it on a widget panel item. The JAQL type has no date level fields and the
      // mask type lists every level, while Fusion stores a partial mask, so both are asserted; the
      // level fields and the mask entries are typed.
      const cdItem = (levelFields: DateLevelJaql, mask: Partial<DatetimeMask>): PanelItem => ({
        jaql: {
          ...jaqlMock.calculatedDimension,
          formula: 'AddMonths([A1],[B2])',
          context: {
            '[A1]': { dim: '[Commerce.Date]', datatype: 'datetime', title: 'Date' },
            '[B2]': { dim: '[Commerce.Quantity]', datatype: 'numeric', title: 'Quantity' },
          },
          datatype: 'datetime',
          ...levelFields,
        } as unknown as PanelItem['jaql'],
        format: { mask: mask as DatetimeMask },
      });

      it('reads the level and mask, acts as a date level and writes them back', () => {
        const item = cdItem({ level: 'years' }, { years: 'yyyy', months: 'MM/yyyy' });
        const styledColumn = createDataColumn(item) as StyledColumn;
        const column = styledColumn.column as LevelAttribute;

        expect(isLevelAttribute(column)).toBe(true);
        expect(MetadataTypes.isCalculatedAttribute(column)).toBe(true);
        expect(column.type).toBe(MetadataTypes.DateLevel);
        expect(column.granularity).toBe(DateLevels.Years);
        expect(column.getFormat()).toBe('yyyy');

        // the save path normalizes the column first, as for a date column
        const roundTripped = createPanelItem(normalizeColumn(styledColumn));
        expect(roundTripped.jaql).toMatchObject({ type: 'calculated_dimension', level: 'years' });
        expect(roundTripped.format?.mask).toMatchObject({ years: 'yyyy' });
      });

      it('reads an Hours level with its minutes mask key and writes it back', () => {
        const item = cdItem({ dateTimeLevel: 'minutes', bucket: '60' }, { minutes: 'HH:mm' });
        const styledColumn = createDataColumn(item) as StyledColumn;

        expect((styledColumn.column as LevelAttribute).granularity).toBe(DateLevels.Hours);
        expect((styledColumn.column as LevelAttribute).getFormat()).toBe('HH:mm');

        const roundTripped = createPanelItem(normalizeColumn(styledColumn));
        expect(roundTripped.jaql).toMatchObject({ dateTimeLevel: 'minutes', bucket: '60' });
        expect(roundTripped.format?.mask).toMatchObject({ minutes: 'HH:mm' });
      });

      it('writes a sub-day mask under `dateAndTime` too, the key Fusion draws it with', () => {
        // Fusion keys an item whose jaql carries `dateTimeLevel` under `dateAndTime`, not under
        // the granularity. The granularity key stays so widgets the SDK already wrote keep their
        // format; the reader falls back to it when a mask has no `dateAndTime`.
        const item = cdItem({ dateTimeLevel: 'minutes', bucket: '60' }, { minutes: 'HH:mm' });
        const styledColumn = createDataColumn(item) as StyledColumn;

        const roundTripped = createPanelItem(normalizeColumn(styledColumn));
        expect(roundTripped.format?.mask).toMatchObject({
          minutes: 'HH:mm',
          dateAndTime: 'HH:mm',
        });
      });

      it('keeps a datetime calculated dimension with no level as a plain one', () => {
        const item = cdItem({}, { years: 'yyyy' });
        const styledColumn = createDataColumn(item) as StyledColumn;

        expect(isLevelAttribute(styledColumn.column as Attribute)).toBe(false);
        const roundTripped = createPanelItem(normalizeColumn(styledColumn));
        expect(roundTripped.jaql).not.toHaveProperty('level');
        expect(roundTripped.format?.mask).toBeUndefined();
      });
    });

    it('round-trips attribute column with sort, isColored, subtotals, width, continuous, color, panel', () => {
      const panelItem: PanelItem = {
        jaql: {
          ...jaqlMock.category,
          sort: 'desc',
        },
        format: {
          subtotal: true,
          width: 120,
          continuous: true,
          color: { type: 'color', color: '#ff0000' },
        },
        isColored: true,
        panel: 'columns',
      };

      const styledColumn = createDataColumn(panelItem, paletteColors) as StyledColumn;
      const roundTripped = createPanelItem(styledColumn);

      expect(roundTripped.jaql.sort).toBe('desc');
      expect(roundTripped.isColored).toBe(true);
      expect(roundTripped.format?.subtotal).toBe(true);
      expect(roundTripped.format?.width).toBe(120);
      expect(roundTripped.format?.continuous).toBe(true);
      expect(roundTripped.format?.color).toBeDefined();
      expect(roundTripped.panel).toBe('columns');
    });

    it('round-trips measure column with sort, number format, singleSeriesType, subtotalAgg, dataBars, dataBarsColor, width', () => {
      const panelItem: PanelItem = {
        jaql: {
          ...jaqlMock.costAggregated,
          datatype: 'numeric',
          sort: 'asc',
          subtotalAgg: 'sum',
        },
        panel: 'measures',
        y2: true,
        singleSeriesType: 'line',
        format: {
          mask: {
            abbreviations: { k: true, m: false, b: false, t: false },
            decimals: 'auto',
          },
          databars: true,
          colorSecond: { type: 'color', color: '#00ff00' },
          width: 100,
        },
      };

      const styledMeasure = createDataColumn(panelItem, paletteColors) as StyledMeasureColumn;
      const roundTripped = createPanelItem(styledMeasure);

      expect(roundTripped.jaql.sort).toBe('asc');
      expect(roundTripped.panel).toBe('measures');
      expect(roundTripped.y2).toBe(true);
      expect(roundTripped.singleSeriesType).toBe('line');
      expect((roundTripped.jaql as { subtotalAgg?: string }).subtotalAgg).toBe('sum');
      expect(roundTripped.format?.databars).toBe(true);
      expect(roundTripped.format?.colorSecond).toBeDefined();
      expect(roundTripped.format?.width).toBe(100);
      expect(roundTripped.format?.mask).toMatchObject({
        abbreviations: { k: true, m: false, b: false, t: false },
        decimals: 'auto',
      });
    });

    it('keeps uniform and conditional data bars colors and drops a range one', () => {
      const measureItem = (colorSecond: NonNullable<PanelItem['format']>['colorSecond']) =>
        createDataColumn({ jaql: jaqlMock.costAggregated, format: { colorSecond } });

      expect(measureItem({ type: 'color', color: '#00ff00' })).toMatchObject({
        dataBarsColor: { type: 'uniform', color: '#00ff00' },
      });
      expect(
        measureItem({
          type: 'condition',
          conditions: [{ color: '#ff0000', expression: '1', operator: '>' }],
        }),
      ).toMatchObject({ dataBarsColor: { type: 'conditional' } });
      // pivot data bars draw nothing for a range color, so it is not kept
      expect(
        measureItem({ type: 'range', steps: 3, rangeMode: 'auto', min: '#000000', max: '#ffffff' }),
      ).not.toHaveProperty('dataBarsColor');
    });

    it('does not write sort when sortType is sortNone', () => {
      const panelItem: PanelItem = {
        jaql: { ...jaqlMock.category },
      };
      delete (panelItem.jaql as BaseJaql).sort;

      const styledColumn = createDataColumn(panelItem, paletteColors) as StyledColumn;
      const roundTripped = createPanelItem(styledColumn);

      expect(roundTripped.jaql.sort).toBeUndefined();
    });

    it('restores currency number format', () => {
      const panelItem: PanelItem = {
        jaql: { ...jaqlMock.costAggregated, datatype: 'numeric' },
        panel: 'measures',
        format: {
          mask: {
            currency: { symbol: '$', position: CurrencyPosition.PRE },
            decimals: 2,
          },
        },
      };

      const styledMeasure = createDataColumn(panelItem, paletteColors) as StyledMeasureColumn;
      const roundTripped = createPanelItem(styledMeasure);

      expect(roundTripped.format?.mask).toMatchObject({
        currency: { symbol: '$', position: CurrencyPosition.PRE },
        decimals: 2,
      });
    });

    it('restores percent number format', () => {
      const panelItem: PanelItem = {
        jaql: { ...jaqlMock.costAggregated, datatype: 'numeric' },
        panel: 'measures',
        format: {
          mask: {
            percent: true,
            type: 'percent',
            decimals: 1,
          },
        },
      };

      const styledMeasure = createDataColumn(panelItem, paletteColors) as StyledMeasureColumn;
      const roundTripped = createPanelItem(styledMeasure);

      expect(roundTripped.format?.mask).toMatchObject({
        percent: true,
        type: 'percent',
        decimals: 1,
      });
    });
  });
});

describe('a Fusion date measure, which is always a formula', () => {
  // verbatim from a stored Sample ECommerce widget: the level lives in the context operand, and
  // the item itself carries no level at all
  const lastSaleContext: Record<string, BaseJaql> = {
    '[60D6C-DEB]': {
      table: 'Commerce',
      column: 'Date',
      dim: '[Commerce.Date (Calendar)]',
      datatype: 'datetime',
      merged: true,
      level: 'days',
      title: 'Days in Date',
    },
  };
  const lastSaleItem: PanelItem = {
    jaql: {
      type: 'measure',
      formula: 'max([60D6C-DEB])',
      context: lastSaleContext,
      datatype: 'datetime',
      title: 'Last sale',
    },
    format: {
      mask: {
        years: 'yyyy',
        quarters: 'yyyy Q',
        months: 'MM/yyyy',
        weeks: 'ww yyyy',
        days: 'shortDate',
        dateAndTime: 'MM/dd/yyyy HH:mm',
        isdefault: true,
      },
    },
  };
  // the control widget: a date operand, but the formula answers a number of days
  const customerLifetimeItem: PanelItem = {
    jaql: {
      type: 'measure',
      formula: 'sum(ddiff(max([0D504-8FF]),min([0D504-8FF])))',
      context: {
        '[0D504-8FF]': {
          table: 'Commerce',
          column: 'Date',
          dim: '[Commerce.Date (Calendar)]',
          datatype: 'datetime',
          level: 'days',
          title: 'Days in Date',
        },
      },
      title: 'Formula',
      datatype: 'numeric',
    },
    format: { mask: { type: 'number', decimals: 'auto', separated: true, isdefault: true } },
  };

  it('takes the mask of its operand level, not the dateAndTime fallback', () => {
    const column = createDataColumn(lastSaleItem) as StyledMeasureColumn;

    expect(column.dateFormat).toBe('shortDate');
  });

  it('is not given a number format, because its saved mask is a date mask', () => {
    const column = createDataColumn(lastSaleItem) as StyledMeasureColumn;

    expect(column.numberFormatConfig).toBeUndefined();
  });

  it('writes the mask back, so reading a widget and saving it does not lose it', () => {
    const column = createDataColumn(lastSaleItem) as StyledMeasureColumn;
    const item = createPanelItem(column);

    expect((item.format?.mask as Record<string, string>)?.days).toBe('shortDate');
  });

  // the same widget with nothing stamped: the bare MAX formula is what marks it as a date
  const inferredDateItem: PanelItem = {
    ...lastSaleItem,
    jaql: {
      type: 'measure',
      formula: 'max([60D6C-DEB])',
      context: lastSaleContext,
      title: 'Last sale',
    },
  };

  it('gives an inferred date formula no number format, though its saved item has no datatype', () => {
    const column = createDataColumn(inferredDateItem) as StyledMeasureColumn;

    expect(column.numberFormatConfig).toBeUndefined();
    expect(column.dateFormat).toBe('shortDate');
  });

  it('saves an inferred date formula with the date mask only, never a mixed one', () => {
    const column = createDataColumn(inferredDateItem) as StyledMeasureColumn;
    const mask = createPanelItem(column).format?.mask as Record<string, unknown>;

    expect(mask.days).toBe('shortDate');
    expect(mask.decimals).toBeUndefined();
    expect(mask.abbreviations).toBeUndefined();
  });

  it('leaves the numeric control on its number format, with no date format', () => {
    const column = createDataColumn(customerLifetimeItem) as StyledMeasureColumn;

    expect(column.dateFormat).toBeUndefined();
    expect(column.numberFormatConfig).toBeDefined();
  });
});

describe('a Days & Time item read from a Fusion-saved mask', () => {
  // Fusion draws an item whose own jaql carries `dateTimeLevel` with `dateAndTime`; the `minutes`
  // key of the same mask is the hour-of-day format, `HH:mm`
  const formatOf = (item: PanelItem) =>
    ((createDataColumn(item) as StyledColumn).column as LevelAttribute).getFormat();

  it.each([
    ['Hours, default mask', daysAndTimeItems.hoursDefault, 'MM/dd/yyyy HH:mm'],
    ['15 minutes, custom format', daysAndTimeItems.fifteenMinutesUserMask, 'dd.MM.yyyy HH:mm'],
    ['Seconds, default mask', daysAndTimeItems.secondsDefault, 'MM/dd/yyyy HH:mm:ss'],
    ['Seconds, custom format', daysAndTimeItems.secondsUserMask, 'dd.MM.yyyy HH:mm:ss'],
    ['hour of day, default mask', daysAndTimeItems.hourOfDayDefault, 'HH:mm'],
    [
      'calculated dimension at Hours, default mask',
      daysAndTimeItems.calculatedHoursDefault,
      'MM/dd/yyyy HH:mm',
    ],
    [
      'calculated dimension at 15 minutes, custom format',
      daysAndTimeItems.calculatedFifteenMinutesUserMask,
      'dd.MM.yyyy HH:mm',
    ],
  ])('formats %s with the format Fusion draws', (_, item, expected) => {
    expect(formatOf(item)).toBe(expected);
  });

  it('keeps reading `minutes` when the mask has no `dateAndTime`, as older SDK saves left it', () => {
    expect(formatOf(hoursItemWithMask({ minutes: 'HH:mm' }))).toBe('HH:mm');
    expect(formatOf(hoursItemWithMask({ minutes: 'MMM d, yyyy HH:mm' }))).toBe('MMM d, yyyy HH:mm');
  });

  describe('readDatetimeMaskFormat', () => {
    it('reads the level key first on every item without `dateTimeLevel: minutes`', () => {
      const daysJaql = { ...daysAndTimeItems.hourOfDayDefault.jaql, level: 'days' };
      expect(readDatetimeMaskFormat(daysJaql as PanelItem['jaql'], defaultDaysAndTimeMask)).toBe(
        'shortDate',
      );
    });

    it('keeps the `dateAndTime` fallback for a level the mask has no key for', () => {
      // a `dateTimeLevel: 'hours'` item: no writer is known, and it reads as it did before
      const hoursJaql = { ...daysAndTimeItems.hoursDefault.jaql, dateTimeLevel: 'hours' };
      expect(readDatetimeMaskFormat(hoursJaql as PanelItem['jaql'], defaultDaysAndTimeMask)).toBe(
        'MM/dd/yyyy HH:mm',
      );
    });

    it('returns undefined when the mask holds no format for the item', () => {
      const { jaql } = daysAndTimeItems.hoursDefault;
      expect(readDatetimeMaskFormat(jaql, undefined)).toBeUndefined();
      expect(readDatetimeMaskFormat(jaql, { years: 'yyyy', dateAndTime: '' })).toBeUndefined();
    });
  });
});

describe('the number format a measure is saved with', () => {
  const totalRevenue = measureFactory.sum(Commerce.Revenue, 'Total Revenue');
  const maskOf = (numberFormatConfig: NumberFormatConfig) =>
    createPanelItem({ column: totalRevenue, numberFormatConfig }).format?.mask;

  it('saves a partial currency format with the abbreviations it is drawn with, and no number mask', () => {
    // A number mask is read before a currency one, so it would drop the currency symbol.
    expect(
      maskOf({ name: 'Currency', symbol: '$', prefix: true, decimalScale: 0, kilo: true }),
    ).toEqual({
      abbreviations: { k: true, m: true, b: true, t: true },
      decimals: 0,
      currency: { symbol: '$', position: 'pre' },
    });
  });

  it('saves a currency format with the separator and no symbol as a currency mask only, with the default symbol', () => {
    // The thousand separator must not bring a number mask in, which would drop the symbol.
    expect(maskOf({ name: 'Currency', thousandSeparator: true })).toEqual({
      abbreviations: { k: true, m: true, b: true, t: true },
      decimals: 'auto',
      currency: { symbol: '$', position: 'pre' },
    });
  });

  it('saves a currency symbol drawn after the value as a post position', () => {
    expect(maskOf({ name: 'Currency', symbol: '€', prefix: false })).toMatchObject({
      currency: { symbol: '€', position: 'post' },
    });
  });

  it('saves a measure loaded with a default mask without abbreviations, as it was drawn', () => {
    const loaded = createDataColumn({
      jaql: { ...jaqlMock.costAggregated, datatype: 'numeric' },
      panel: 'measures',
      format: { mask: { type: 'number', decimals: 'auto', separated: true, isdefault: true } },
    }) as StyledMeasureColumn;
    const saved = createPanelItem(loaded).format?.mask;
    const abbreviations = saved && 'abbreviations' in saved ? saved.abbreviations : undefined;
    expect(Object.values(abbreviations ?? {})).not.toContain(true);
    expect(saved).toMatchObject({ number: { separated: true } });
  });

  it('saves a partial number format as a number mask, so it is not drawn as the raw value', () => {
    expect(maskOf({ decimalScale: 2 })).toEqual({
      abbreviations: { k: true, m: true, b: true, t: true },
      decimals: 2,
      number: { separated: true },
      separated: true,
    });
  });

  it('keeps abbreviations and the separator the format turns off', () => {
    expect(
      maskOf({
        name: 'Numbers',
        kilo: false,
        million: false,
        billion: false,
        trillion: false,
        thousandSeparator: false,
        decimalScale: 2,
      }),
    ).toEqual({
      abbreviations: { k: false, m: false, b: false, t: false },
      decimals: 2,
      number: { separated: false },
      separated: false,
    });
  });

  it('saves a percent format as a percent mask only', () => {
    const mask = maskOf({ name: 'Percent', decimalScale: 1 });
    expect(mask).toMatchObject({ percent: true, type: 'percent', decimals: 1 });
    expect(mask).not.toHaveProperty('number');
    expect(mask).not.toHaveProperty('currency');
  });

  it('reads back the format the measure is drawn with', () => {
    const partial: NumberFormatConfig = {
      name: 'Currency',
      symbol: '$',
      decimalScale: 0,
      kilo: true,
    };
    const item = createPanelItem({ column: totalRevenue, numberFormatConfig: partial });
    const readBack = (createDataColumn(item) as StyledMeasureColumn).numberFormatConfig;
    const drawn = getCompleteNumberFormatConfig(partial);
    expect(readBack).toMatchObject({
      name: drawn.name,
      decimalScale: drawn.decimalScale,
      kilo: drawn.kilo,
      million: drawn.million,
      billion: drawn.billion,
      trillion: drawn.trillion,
      symbol: drawn.symbol,
      prefix: drawn.prefix,
    });
  });
});
