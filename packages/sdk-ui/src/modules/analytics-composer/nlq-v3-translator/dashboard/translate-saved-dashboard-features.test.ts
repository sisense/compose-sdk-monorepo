import {
  createAttribute,
  createDimensionalElementFromJaql,
  createFilterFromJaql,
  DimensionalLevelAttribute,
  filterFactory,
  type FilterJaql,
  type Jaql,
  measureFactory,
  MetadataTypes,
} from '@sisense/sdk-data';

import {
  SAMPLE_RETAIL_DATA_SOURCE,
  SAMPLE_RETAIL_TABLES,
} from '@/__mocks__/nlq-v3-translator/data-schemas.js';
import { jumpToDashboardConfigFromWidgetDto } from '@/domains/dashboarding/dashboard-model/translate-dashboard-utils.js';
import type { DashboardProps } from '@/domains/dashboarding/types.js';
import type { WidgetDto } from '@/domains/widgets/components/widget-by-id/types.js';
import type { WidgetProps } from '@/domains/widgets/components/widget/types.js';

import {
  MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
  MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
} from '../../__mocks__/mock-data-sources.js';
import { translateFiltersFromJSONWithSchemaIndex } from '../constructs/filters/translate-filters-from-json.js';
import {
  translateFiltersToJSON,
  translateHighlightsToJSON,
} from '../constructs/filters/translate-filters-to-json.js';
import { createSchemaIndex } from '../shared/utils/schema-index.js';
import { getSuccessData } from '../shared/utils/translation-helpers.js';
import type { DashboardJSON } from '../types.js';
import { translateWidgetFromJSON } from '../widget/translate-widget-from-json.js';
import { translateWidgetToJSON } from '../widget/translate-widget-to-json.js';
import { translateDashboardFromJSON } from './translate-dashboard-from-json.js';
import {
  translateDashboardToJSON,
  translateDashboardToPartialJSON,
} from './translate-dashboard-to-json.js';

const context = {
  dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
  tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
};
const filterContext = {
  dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
  schemaIndex: createSchemaIndex(MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE),
};

// Filter JAQL built from this below is cast to `FilterJaql` on purpose: it holds filters CSDK
// cannot classify (`{ mystery: true }`, OR conditions), the shapes these tests are about.
const brandJaql: Jaql = {
  datasource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
  table: 'Brand',
  column: 'Brand',
  dim: '[Brand.Brand]',
  datatype: 'text',
  title: 'Brand',
};

/** Props → JSON → props → JSON, for a dashboard of the given widgets, options and filters. */
const roundTripDashboard = (props: DashboardProps) => {
  const json = getSuccessData(translateDashboardToJSON(props));
  const back = getSuccessData(translateDashboardFromJSON({ data: json, context: [context] }));
  return { json, back, jsonAgain: getSuccessData(translateDashboardToJSON(back)) };
};

const revenueByBrandChart = (id = 'w-chart'): Extract<WidgetProps, { widgetType: 'chart' }> => ({
  widgetType: 'chart',
  id,
  chartType: 'column',
  dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE.title,
  dataOptions: {
    category: [createDimensionalElementFromJaql(brandJaql)],
    value: [
      measureFactory.sum(
        createAttribute({
          name: 'Revenue',
          type: 'numeric-attribute',
          expression: '[Commerce.Revenue]',
        }),
        'Total Revenue',
      ),
    ],
    breakBy: [],
  },
});

describe('advanced and pass-through JAQL filters', () => {
  it('reads a custom JAQL filter back from JSON', () => {
    const custom = filterFactory.customFilter(
      createAttribute({ name: 'Brand', type: 'text-attribute', expression: '[Brand.Brand]' }),
      { contains: 'Ap' },
    );

    const json = getSuccessData(translateFiltersToJSON([custom]));
    const back = getSuccessData(
      translateFiltersFromJSONWithSchemaIndex({ data: json, context: filterContext }),
    );

    expect(json).toEqual([
      { function: 'filterFactory.customFilter', args: ['DM.Brand.Brand', { contains: 'Ap' }] },
    ]);
    expect(Array.isArray(back) && back[0].jaql().jaql.filter).toEqual({ contains: 'Ap' });
  });

  it.each([
    [
      'an OR of conditions Fusion saves as an advanced filter',
      { or: [{ contains: 'a' }, { members: ['ABC'] }] },
    ],
    ['JAQL no filter type matches', { mystery: true }],
  ])('carries %s as the same filter JAQL', (_name, filterJaql) => {
    const saved = createFilterFromJaql({
      ...brandJaql,
      filter: filterJaql,
    } as unknown as FilterJaql);
    expect(saved.composeCode).toBeUndefined();

    const json = getSuccessData(translateFiltersToJSON([saved]));
    const back = getSuccessData(
      translateFiltersFromJSONWithSchemaIndex({ data: json, context: filterContext }),
    );

    expect(json).toEqual([
      { function: 'filterFactory.customFilter', args: ['DM.Brand.Brand', filterJaql] },
    ]);
    expect(Array.isArray(back) && back[0].jaql().jaql).toMatchObject({
      dim: '[Brand.Brand]',
      filter: filterJaql,
    });
  });

  it('still refuses a pass-through filter on a formula, which has no dimension', () => {
    const saved = createFilterFromJaql({
      datasource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
      formula: 'SUM([Revenue])',
      filter: { mystery: true },
    } as unknown as FilterJaql);

    expect(translateFiltersToJSON([saved]).success).toBe(false);
  });
});

describe('drilldown options', () => {
  const years = new DimensionalLevelAttribute(
    'Years in Date',
    '[Commerce.Date (Calendar)]',
    'Years',
    'yyyy',
  );
  const months = new DimensionalLevelAttribute(
    'Months in Date',
    '[Commerce.Date (Calendar)]',
    'Months',
    'yyyy-MM',
  );
  const ageRange = createAttribute({
    name: 'Age Range',
    type: 'text-attribute',
    expression: '[Commerce.Age Range]',
  });

  it('round-trips a chart drilled once, with dimension, hierarchy id and hierarchy paths', () => {
    const chart: WidgetProps = {
      ...revenueByBrandChart(),
      drilldownOptions: {
        drilldownPaths: [
          ageRange,
          'my-hierarchy-id',
          { title: 'Calendar Hierarchy', levels: [years, months] },
        ],
        drilldownSelections: [
          {
            points: [{ categoryValue: 'ABC', categoryDisplayValue: 'ABC' }],
            nextDimension: ageRange,
          },
        ],
      },
    };

    const json = getSuccessData(translateWidgetToJSON(chart));
    const back = getSuccessData(translateWidgetFromJSON({ data: json, context }));

    expect(json).toMatchObject({
      drilldownOptions: {
        drilldownPaths: [
          'DM.Commerce.Age Range',
          { hierarchyId: 'my-hierarchy-id' },
          {
            title: 'Calendar Hierarchy',
            levels: ['DM.Commerce.Date.Years', 'DM.Commerce.Date.Months'],
          },
        ],
        drilldownSelections: [
          {
            points: [{ categoryValue: 'ABC', categoryDisplayValue: 'ABC' }],
            nextDimension: 'DM.Commerce.Age Range',
          },
        ],
      },
    });
    expect(getSuccessData(translateWidgetToJSON(back))).toEqual(json);
  });

  it('round-trips a pivot drilled from a row dimension', () => {
    const pivot: WidgetProps = {
      widgetType: 'pivot',
      id: 'w-pivot',
      dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE.title,
      dataOptions: {
        rows: [ageRange],
        values: [
          measureFactory.sum(
            createAttribute({
              name: 'Revenue',
              type: 'numeric-attribute',
              expression: '[Commerce.Revenue]',
            }),
            'Total Revenue',
          ),
        ],
      },
      drilldownOptions: {
        drilldownPaths: [years],
        drilldownTarget: ageRange,
        drilldownSelections: [{ points: [{ categoryValue: '25-34' }], nextDimension: years }],
      },
    };

    const json = getSuccessData(translateWidgetToJSON(pivot));
    const back = getSuccessData(translateWidgetFromJSON({ data: json, context }));

    expect(json).toMatchObject({
      drilldownOptions: { drilldownTarget: 'DM.Commerce.Age Range' },
    });
    expect(getSuccessData(translateWidgetToJSON(back))).toEqual(json);
  });

  it('leaves out the empty drilldown options every saved widget carries', () => {
    const chart: WidgetProps = {
      ...revenueByBrandChart(),
      drilldownOptions: { drilldownPaths: [], drilldownSelections: [] },
    };

    expect(getSuccessData(translateWidgetToJSON(chart))).not.toHaveProperty('drilldownOptions');
  });
});

describe('Jump to Dashboard config', () => {
  /** A widget DTO with Jump to Dashboard set, as Fusion saves it. */
  const jtdWidgetDto = (overrides: Partial<WidgetDto>): WidgetDto =>
    ({
      oid: 'w-chart',
      type: 'chart/column',
      metadata: { panels: [] },
      drillToDashboardConfig: {
        version: '1.0.0',
        enabled: true,
        dashboardIds: [{ id: 'target-dashboard', caption: 'Brand details' }],
        drillToDashboardNavigateTypeCharts: 2,
        displayToolbarRow: true,
        displayFilterPane: false,
        modalWindowMeasurement: 'px',
        modalWindowWidth: 1000,
        modalWindowHeight: 700,
        showJTDIcon: true,
        drillToDashboardRightMenuCaption: 'Jump to ',
      },
      ...overrides,
    } as unknown as WidgetDto);

  it('round-trips the config Fusion saves on a chart', () => {
    const jtdConfig = jumpToDashboardConfigFromWidgetDto(jtdWidgetDto({}));
    expect(jtdConfig).toBeDefined();

    const { json, back, jsonAgain } = roundTripDashboard({
      widgets: [revenueByBrandChart()],
      widgetsOptions: { 'w-chart': { jtdConfig } },
    });

    expect(json.widgetsOptions?.['w-chart'].jtdConfig).toMatchObject({
      enabled: true,
      targets: [{ id: 'target-dashboard', caption: 'Brand details' }],
      interaction: { triggerMethod: 'click' },
      modal: { width: 1000, height: 700, measurementUnit: 'px' },
    });
    expect(back.widgetsOptions?.['w-chart'].jtdConfig).toEqual(jtdConfig);
    expect(jsonAgain).toEqual(json);
  });

  it('round-trips the per-dimension targets Fusion saves on a pivot', () => {
    const pivotDto = jtdWidgetDto({
      oid: 'w-pivot',
      type: 'pivot2',
      metadata: {
        panels: [
          {
            name: 'rows',
            items: [{ instanceid: 'row-brand', jaql: brandJaql }],
          },
        ],
      },
      drillToDashboardConfig: {
        version: '1.0.0',
        enabled: true,
        dashboardIds: [
          { id: 'target-dashboard', caption: 'Brand details', pivotDimensions: ['row-brand'] },
        ],
        drillToDashboardNavigateTypePivot: 2,
      },
    } as unknown as Partial<WidgetDto>);
    const jtdConfig = jumpToDashboardConfigFromWidgetDto(pivotDto);
    const pivot: WidgetProps = {
      widgetType: 'pivot',
      id: 'w-pivot',
      dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE.title,
      dataOptions: { rows: [createDimensionalElementFromJaql(brandJaql)] },
    };

    const { json, back, jsonAgain } = roundTripDashboard({
      widgets: [pivot],
      widgetsOptions: { 'w-pivot': { jtdConfig } },
    });

    expect(json.widgetsOptions?.['w-pivot'].jtdConfig?.targets).toEqual([
      {
        dimension: 'DM.Brand.Brand',
        location: 'row',
        targets: [{ id: 'target-dashboard', caption: 'Brand details' }],
      },
    ]);
    const backTargets = back.widgetsOptions?.['w-pivot'].jtdConfig?.targets;
    expect(backTargets).toBeInstanceOf(Map);
    expect(jsonAgain).toEqual(json);
  });

  it('writes extra filters as filter JSON', () => {
    const { json, jsonAgain } = roundTripDashboard({
      widgets: [revenueByBrandChart()],
      widgetsOptions: {
        'w-chart': {
          jtdConfig: {
            targets: [{ id: 'target-dashboard', caption: 'Brand details' }],
            filtering: {
              extraFilters: [
                filterFactory.members(
                  createAttribute({
                    name: 'Gender',
                    type: 'text-attribute',
                    expression: '[Commerce.Gender]',
                  }),
                  ['Female'],
                ),
              ],
              mergeWithTargetFilters: true,
            },
          },
        },
      },
    });

    expect(json.widgetsOptions?.['w-chart'].jtdConfig?.filtering).toEqual({
      extraFilters: [
        { function: 'filterFactory.members', args: ['DM.Commerce.Gender', ['Female']] },
      ],
      mergeWithTargetFilters: true,
    });
    expect(jsonAgain).toEqual(json);
  });

  it('keeps a widget whose target holds dashboard props, leaving out only its config', () => {
    const props: DashboardProps = {
      widgets: [revenueByBrandChart()],
      widgetsOptions: {
        'w-chart': {
          jtdConfig: { targets: [{ caption: 'Inline', dashboard: { widgets: [] } }] },
        },
      },
    };

    const partial = translateDashboardToPartialJSON(props);

    expect(partial.untranslatedWidgets).toEqual([]);
    expect(partial.data.widgets.map((widget) => widget.id)).toEqual(['w-chart']);
    expect(partial.data.widgetsOptions?.['w-chart']).toBeUndefined();
    expect(partial.untranslatedSettings).toMatchObject([
      { widgetId: 'w-chart', setting: 'jtdConfig' },
    ]);
    expect(partial.untranslatedSettings[0].errors[0].path).toBe(
      'widgetsOptions.w-chart.jtdConfig.targets[0]',
    );
    expect(translateDashboardToJSON(props).success).toBe(true);
  });

  it('reads an empty pivot config back as a pivot config', () => {
    const pivot: WidgetProps = {
      widgetType: 'pivot',
      id: 'w-pivot',
      dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE.title,
      dataOptions: { rows: [createDimensionalElementFromJaql(brandJaql)] },
    };

    const { json, back } = roundTripDashboard({
      widgets: [pivot],
      widgetsOptions: { 'w-pivot': { jtdConfig: { enabled: true, targets: new Map() } } },
    });

    expect(json.widgetsOptions?.['w-pivot'].jtdConfig?.targets).toEqual([]);
    expect(back.widgetsOptions?.['w-pivot'].jtdConfig?.targets).toBeInstanceOf(Map);
  });

  it.each<[string, unknown, string]>([
    [
      'targets that are not a list',
      { targets: 'dash-1' },
      'widgetsOptions.w-chart.jtdConfig.targets',
    ],
    [
      'a target that is not an object',
      { targets: [null] },
      'widgetsOptions.w-chart.jtdConfig.targets[0]',
    ],
    [
      'extra filters that are not a list',
      { targets: [], filtering: { extraFilters: {} } },
      'widgetsOptions.w-chart.jtdConfig.filtering.extraFilters',
    ],
  ])('returns an error for %s', (_name, jtdConfig, path) => {
    const json = {
      widgets: [getSuccessData(translateWidgetToJSON(revenueByBrandChart()))],
      widgetsOptions: { 'w-chart': { jtdConfig } },
    } as unknown as DashboardJSON;

    const result = translateDashboardFromJSON({ data: json, context: [context] });

    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.errors.map((error) => error.path)).toContain(path);
  });

  it('reads a dashboard JSON whose widget has no Jump to Dashboard config unchanged', () => {
    const json: DashboardJSON = {
      widgets: [getSuccessData(translateWidgetToJSON(revenueByBrandChart()))],
      widgetsOptions: { 'w-chart': { filtersOptions: { applyMode: 'filter' } } },
    };

    const back = getSuccessData(translateDashboardFromJSON({ data: json, context: [context] }));

    expect(back.widgetsOptions).toEqual({ 'w-chart': { filtersOptions: { applyMode: 'filter' } } });
  });
});

describe('drilldown options that cannot be carried', () => {
  it('keeps a drilled widget whose next dimension cannot be written, without its drilldown', () => {
    const unnamed = createAttribute({
      name: 'Age',
      type: 'text-attribute',
      expression: '[Commerce.Age]',
    });
    unnamed.composeCode = undefined;
    const props: DashboardProps = {
      widgets: [
        {
          ...revenueByBrandChart(),
          drilldownOptions: {
            drilldownSelections: [{ points: [{ categoryValue: 'ABC' }], nextDimension: unnamed }],
          },
        },
      ],
    };

    const partial = translateDashboardToPartialJSON(props);

    expect(partial.untranslatedWidgets).toEqual([]);
    expect(partial.data.widgets[0]).not.toHaveProperty('drilldownOptions');
    expect(partial.untranslatedSettings).toMatchObject([
      { widgetId: 'w-chart', setting: 'drilldownOptions' },
    ]);
  });

  it.each<[string, unknown, string]>([
    ['a null path', { drilldownPaths: [null] }, 'drilldownOptions.drilldownPaths[0]'],
    [
      'paths that are not a list',
      { drilldownPaths: 'DM.Commerce.Gender' },
      'drilldownOptions.drilldownPaths',
    ],
    [
      'hierarchy levels that are not a list',
      { drilldownPaths: [{ title: 'Calendar', levels: 'DM.Commerce.Date.Years' }] },
      'drilldownOptions.drilldownPaths[0]',
    ],
    [
      'selections that are not a list',
      { drilldownSelections: {} },
      'drilldownOptions.drilldownSelections',
    ],
    ['a null drilldown target', { drilldownTarget: null }, 'drilldownOptions.drilldownTarget'],
    [
      'a data option location with an unknown name',
      { drilldownTarget: { dataOptionName: 'not-a-slot', dataOptionIndex: 0 } },
      'drilldownOptions.drilldownTarget',
    ],
    [
      'a data option location with a negative index',
      { drilldownTarget: { dataOptionName: 'rows', dataOptionIndex: -1 } },
      'drilldownOptions.drilldownTarget',
    ],
    [
      'a point that is a bare value',
      { drilldownSelections: [{ points: ['25-34'], nextDimension: 'DM.Commerce.Gender' }] },
      'drilldownOptions.drilldownSelections[0].points[0]',
    ],
    [
      'a null point',
      { drilldownSelections: [{ points: [null], nextDimension: 'DM.Commerce.Gender' }] },
      'drilldownOptions.drilldownSelections[0].points[0]',
    ],
    [
      'a point without a categoryValue',
      {
        drilldownSelections: [
          { points: [{ value: '25-34' }], nextDimension: 'DM.Commerce.Gender' },
        ],
      },
      'drilldownOptions.drilldownSelections[0].points[0]',
    ],
  ])('returns an error for %s', (_name, drilldownOptions, path) => {
    const json = {
      ...getSuccessData(translateWidgetToJSON(revenueByBrandChart())),
      drilldownOptions,
    } as unknown as Parameters<typeof translateWidgetFromJSON>[0]['data'];

    const result = translateWidgetFromJSON({ data: json, context });

    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.errors.map((error) => error.path)).toContain(path);
  });
});

describe('a disabled or locked pass-through filter', () => {
  it('keeps its state through the JSON', () => {
    const saved = createFilterFromJaql({
      ...brandJaql,
      filter: { mystery: true },
    } as unknown as FilterJaql);
    saved.config.disabled = true;
    saved.config.locked = true;

    const json = getSuccessData(translateFiltersToJSON([saved]));
    const back = getSuccessData(
      translateFiltersFromJSONWithSchemaIndex({ data: json, context: filterContext }),
    );

    expect(json[0].args[2]).toEqual({ disabled: true, locked: true });
    expect(Array.isArray(back) && back[0].config).toMatchObject({ disabled: true, locked: true });
  });
});

describe('pass-through filters that stay refused, and highlights', () => {
  it('refuses a saved measure filter, which has no dimension to rebuild on', () => {
    const saved = createFilterFromJaql({
      ...brandJaql,
      agg: 'count',
      filter: { mystery: true },
    } as unknown as FilterJaql);
    saved.composeCode = undefined;

    expect(translateFiltersToJSON([saved]).success).toBe(false);
  });

  it('refuses a pass-through filter with a background filter', () => {
    const saved = createFilterFromJaql({
      ...brandJaql,
      filter: { mystery: true },
    } as unknown as FilterJaql);
    (saved.config as { backgroundFilter?: unknown }).backgroundFilter = filterFactory.members(
      createAttribute({ name: 'Brand', type: 'text-attribute', expression: '[Brand.Brand]' }),
      ['ABC'],
    );

    expect(translateFiltersToJSON([saved]).success).toBe(false);
  });

  it('writes a pass-through highlight as a custom JAQL filter', () => {
    const saved = createFilterFromJaql({
      ...brandJaql,
      filter: { mystery: true },
    } as unknown as FilterJaql);

    expect(getSuccessData(translateHighlightsToJSON([saved]))).toEqual([
      { function: 'filterFactory.customFilter', args: ['DM.Brand.Brand', { mystery: true }] },
    ]);
  });
});

describe('pivot Jump to Dashboard targets keyed by a measure or a bare dimension', () => {
  it('round-trips a values-panel measure and a dimension outside rows and columns', () => {
    const revenueJaql = {
      table: 'Commerce',
      column: 'Revenue',
      dim: '[Commerce.Revenue]',
      datatype: 'numeric',
      agg: 'sum',
      title: 'Total Revenue',
    };
    const pivotDto = {
      oid: 'w-pivot',
      type: 'pivot2',
      metadata: {
        panels: [
          { name: 'rows', items: [{ instanceid: 'row-brand', jaql: brandJaql }] },
          { name: 'values', items: [{ instanceid: 'value-revenue', jaql: revenueJaql }] },
          { name: 'filters', items: [{ instanceid: 'filter-brand', jaql: brandJaql }] },
        ],
      },
      drillToDashboardConfig: {
        version: '1.0.0',
        enabled: true,
        dashboardIds: [
          { id: 'revenue-dashboard', caption: 'Revenue', pivotDimensions: ['value-revenue'] },
          { id: 'brand-dashboard', caption: 'Brand', pivotDimensions: ['filter-brand'] },
        ],
        drillToDashboardNavigateTypePivot: 2,
      },
    } as unknown as WidgetDto;
    const jtdConfig = jumpToDashboardConfigFromWidgetDto(pivotDto);
    const pivot: WidgetProps = {
      widgetType: 'pivot',
      id: 'w-pivot',
      dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE.title,
      dataOptions: { rows: [createDimensionalElementFromJaql(brandJaql)] },
    };

    const { json, back, jsonAgain } = roundTripDashboard({
      widgets: [pivot],
      widgetsOptions: { 'w-pivot': { jtdConfig } },
    });

    expect(json.widgetsOptions?.['w-pivot'].jtdConfig?.targets).toEqual([
      {
        measure: { function: 'measureFactory.sum', args: ['DM.Commerce.Revenue', 'Total Revenue'] },
        targets: [{ id: 'revenue-dashboard', caption: 'Revenue' }],
      },
      { dimension: 'DM.Brand.Brand', targets: [{ id: 'brand-dashboard', caption: 'Brand' }] },
    ]);
    const keys = [
      ...(back.widgetsOptions?.['w-pivot'].jtdConfig?.targets as Map<object, unknown>).keys(),
    ];
    expect(MetadataTypes.isMeasure(keys[0])).toBe(true);
    expect(MetadataTypes.isAttribute(keys[1])).toBe(true);
    expect(jsonAgain).toEqual(json);
  });
});

describe('a pass-through filter on another data source', () => {
  it('is tagged with the data source of its saved JAQL and read back against it', () => {
    const retailContext = { dataSource: SAMPLE_RETAIL_DATA_SOURCE, tables: SAMPLE_RETAIL_TABLES };
    const saved = createFilterFromJaql({
      datasource: SAMPLE_RETAIL_DATA_SOURCE,
      table: 'DimCountries',
      column: 'Region',
      dim: '[DimCountries.Region]',
      datatype: 'text',
      title: 'Region',
      filter: { mystery: true },
    } as unknown as FilterJaql);
    const props: DashboardProps = {
      widgets: [revenueByBrandChart()],
      defaultDataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE.title,
      filters: [saved],
    };

    const json = getSuccessData(translateDashboardToJSON(props));
    const back = translateDashboardFromJSON({ data: json, context: [context, retailContext] });

    expect(json.filters).toEqual([
      {
        dataSource: 'Sample Retail',
        filter: {
          function: 'filterFactory.customFilter',
          args: ['DM.DimCountries.Region', { mystery: true }],
        },
      },
    ]);
    expect(back.success).toBe(true);
  });
});

describe('drilldown selection values', () => {
  it('keeps a point value that looks like a delimited name, and still normalizes dimensions', () => {
    const ageRange = createAttribute({
      name: 'Age Range',
      type: 'text-attribute',
      expression: '[Commerce.Age Range]',
    });
    const chart: WidgetProps = {
      ...revenueByBrandChart(),
      drilldownOptions: {
        drilldownPaths: [ageRange],
        drilldownSelections: [{ points: [{ categoryValue: '[[ABC]]' }], nextDimension: ageRange }],
      },
    };

    const json = getSuccessData(translateWidgetToJSON(chart));
    const back = getSuccessData(translateWidgetFromJSON({ data: json, context }));

    expect(json).toMatchObject({
      drilldownOptions: {
        drilldownPaths: ['DM.Commerce.Age Range'],
        drilldownSelections: [
          { points: [{ categoryValue: '[[ABC]]' }], nextDimension: 'DM.Commerce.Age Range' },
        ],
      },
    });
    expect(
      back.widgetType === 'chart' && back.drilldownOptions?.drilldownSelections?.[0].points[0],
    ).toMatchObject({ categoryValue: '[[ABC]]' });
  });

  it('accepts a valid data option location as the drilldown target', () => {
    const json = {
      ...getSuccessData(translateWidgetToJSON(revenueByBrandChart())),
      drilldownOptions: { drilldownTarget: { dataOptionName: 'category', dataOptionIndex: 0 } },
    } as unknown as Parameters<typeof translateWidgetFromJSON>[0]['data'];

    expect(translateWidgetFromJSON({ data: json, context }).success).toBe(true);
  });
});
