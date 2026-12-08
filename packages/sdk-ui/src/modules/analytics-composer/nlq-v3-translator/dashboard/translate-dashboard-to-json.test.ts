import {
  createAttribute,
  createFilterFromJaql,
  type Filter,
  filterFactory,
  type FilterJaql,
  type JaqlDataSourceForDto,
} from '@sisense/sdk-data';

import type { DashboardProps } from '@/domains/dashboarding/types.js';
import type { WidgetProps } from '@/domains/widgets/components/widget/types.js';

import {
  MOCK_CUSTOM_WIDGET_TYPE,
  MOCK_CUSTOM_WIDGET_VIEW,
} from '../../__mocks__/mock-custom-widget-metadata.js';
import {
  MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
  MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
} from '../../__mocks__/mock-data-sources.js';
import { CustomSuperJSON } from '../../common/custom-superjson.js';
import type { NormalizedTable } from '../../types.js';
import { asCustomWidgetJSON } from '../__test-helpers__/custom-widget.js';
import { getSuccessData } from '../shared/utils/translation-helpers.js';
import { type DashboardJSON, isDashboardFilterWithDataSource, type WidgetJSON } from '../types.js';
import { translateDashboardFromJSON } from './translate-dashboard-from-json.js';
import {
  translateDashboardToJSON,
  translateDashboardToPartialJSON,
} from './translate-dashboard-to-json.js';

const ecommerceContext = {
  dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
  tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
};

const context = [ecommerceContext];

const MOCK_DATA_SOURCE_SAMPLE_RETAIL: JaqlDataSourceForDto = {
  title: 'Sample Retail',
  address: 'LocalHost',
  id: 'localhost_aSampleIAAaRetail',
  live: false,
};

const MOCK_NORMALIZED_TABLES_SAMPLE_RETAIL: NormalizedTable[] = [
  {
    name: 'Store',
    columns: [
      {
        name: 'Region',
        dataType: 'text',
        expression: '[Store.Region]',
        description: 'Store.Region',
      },
      {
        name: 'Sales',
        dataType: 'numeric',
        expression: '[Store.Sales]',
        description: 'Store.Sales',
      },
      {
        name: 'Quantity',
        dataType: 'numeric',
        expression: '[Store.Quantity]',
        description: 'Store.Quantity',
      },
    ],
  },
];

const retailContext = {
  dataSource: MOCK_DATA_SOURCE_SAMPLE_RETAIL,
  tables: MOCK_NORMALIZED_TABLES_SAMPLE_RETAIL,
};

const dashboardJSON: DashboardJSON = {
  id: 'dash-1',
  title: 'ECommerce Overview',
  filters: [
    {
      function: 'filterFactory.members',
      args: ['DM.Commerce.Date.Years', ['2013-01-01T00:00:00']],
    },
  ],
  widgets: [
    {
      widgetType: 'chart',
      id: 'w-col',
      title: 'Revenue by Month',
      chartType: 'column',
      dataOptions: {
        category: ['DM.Commerce.Date.Years'],
        value: [{ function: 'measureFactory.sum', args: ['DM.Commerce.Revenue', 'Total Revenue'] }],
        breakBy: ['DM.Commerce.Gender'],
      },
    },
    {
      widgetType: 'pivot',
      id: 'w-pivot',
      title: 'Revenue by Category',
      dataOptions: {
        rows: ['DM.Category.Category'],
        columns: ['DM.Commerce.Gender'],
        values: [
          { function: 'measureFactory.sum', args: ['DM.Commerce.Revenue', 'Total Revenue'] },
        ],
        grandTotals: { rows: true, columns: true },
      },
    },
  ],
};

describe('translateDashboardToJSON — round-trip', () => {
  it('preserves dashboard id, title, and widget count', () => {
    const fromResult = translateDashboardFromJSON({ data: dashboardJSON, context });
    expect(fromResult.success).toBe(true);
    const dashboardProps = getSuccessData(fromResult);

    const toResult = translateDashboardToJSON(dashboardProps);
    expect(toResult.success).toBe(true);
    const roundTripped = getSuccessData(toResult);

    expect(roundTripped.id).toBe('dash-1');
    expect(roundTripped.title).toBe('ECommerce Overview');
    expect(roundTripped.widgets).toHaveLength(2);
  });

  it('preserves widget ids, widgetTypes, and titles', () => {
    const dashboardProps = getSuccessData(
      translateDashboardFromJSON({ data: dashboardJSON, context }),
    );
    const roundTripped = getSuccessData(translateDashboardToJSON(dashboardProps));

    const col = roundTripped.widgets[0] as Extract<WidgetJSON, { widgetType: 'chart' }>;
    expect(col.widgetType).toBe('chart');
    expect(col.id).toBe('w-col');
    expect(col.title).toBe('Revenue by Month');
    expect(col.chartType).toBe('column');

    const pivot = roundTripped.widgets[1] as Extract<WidgetJSON, { widgetType: 'pivot' }>;
    expect(pivot.widgetType).toBe('pivot');
    expect(pivot.id).toBe('w-pivot');
    expect(pivot.title).toBe('Revenue by Category');
    expect(pivot.dataOptions.rows).toHaveLength(1);
  });

  it('round-trips dashboard-level filters', () => {
    const dashboardProps = getSuccessData(
      translateDashboardFromJSON({ data: dashboardJSON, context }),
    );
    const roundTripped = getSuccessData(translateDashboardToJSON(dashboardProps));
    expect(roundTripped.filters).toBeDefined();
    expect(roundTripped.filters).toHaveLength(1);
  });

  it('round-trips a dashboard that holds a narrative widget next to query widgets', () => {
    const withNarrative: DashboardJSON = {
      ...dashboardJSON,
      widgets: [
        {
          widgetType: 'narrative',
          id: 'w-narrative',
          title: 'Dashboard Narrative',
          styleOptions: { isAutoHeight: true },
          config: { header: { menu: { enabled: false } } },
          dashboardId: 'dash-1',
        },
        ...dashboardJSON.widgets,
      ],
    };
    const dashboardProps = getSuccessData(
      translateDashboardFromJSON({ data: withNarrative, context }),
    );
    const toResult = translateDashboardToJSON(dashboardProps);
    expect(toResult.success).toBe(true);
    const roundTripped = getSuccessData(toResult);
    expect(roundTripped.widgets.map((w) => w.widgetType)).toEqual(['narrative', 'chart', 'pivot']);
    expect(roundTripped.widgets[0]).toEqual({
      widgetType: 'narrative',
      id: 'w-narrative',
      title: 'Dashboard Narrative',
      styleOptions: { isAutoHeight: true },
      config: { header: { menu: { enabled: false } } },
      dashboardId: 'dash-1',
    });
  });

  it('serializes CSDK elements in custom widget dataOptions to plain JSON', () => {
    const country = createAttribute({
      name: 'Country',
      type: 'text-attribute',
      expression: '[Country.Country]',
    });
    const result = translateDashboardToJSON({
      id: 'dash-blox',
      title: 'BloX Dashboard',
      widgets: [
        {
          widgetType: 'custom',
          customWidgetType: 'BloX',
          id: 'w-blox',
          dataOptions: { items: [{ column: country }] },
        },
      ],
    });

    expect(result.success).toBe(true);
    const json = getSuccessData(result);
    const [widget] = json.widgets;
    if (widget.widgetType !== 'custom') throw new Error('Expected a custom widget');
    const [item] = widget.dataOptions?.items as Array<{ column: object }>;
    expect(Object.getPrototypeOf(item.column)).toBe(Object.prototype);
    expect(item.column).toEqual(country.serialize());
    expect(JSON.parse(JSON.stringify(json))).toEqual(json);
    expect(() => CustomSuperJSON.serialize(json)).not.toThrow();
  });

  it('handles empty widgets array', () => {
    const result = translateDashboardToJSON({ id: 'empty-dash', widgets: [], title: 'Empty' });
    expect(result.success).toBe(true);
    const json = getSuccessData(result);
    expect(json.id).toBe('empty-dash');
    expect(json.widgets).toHaveLength(0);
    expect(json.title).toBe('Empty');
  });

  it('round-trips dashboard layout, config, defaultDataSource, styleOptions, and widgetsOptions', () => {
    const dashboardProps = getSuccessData(
      translateDashboardFromJSON({ data: dashboardJSON, context }),
    );
    const enriched = {
      ...dashboardProps,
      layoutOptions: {
        widgetsPanel: {
          columns: [
            {
              widthPercentage: 100,
              rows: [{ cells: [{ widgetId: 'w-col', widthPercentage: 100 }] }],
            },
          ],
        },
      },
      config: { toolbar: { visible: false } },
      defaultDataSource: {
        title: 'Sample ECommerce',
        type: 'elasticube' as const,
        id: 'ds-id',
      },
      styleOptions: { backgroundColor: '#eee' },
      widgetsOptions: {
        'w-col': {
          filtersOptions: { applyMode: 'filter' as const, shouldAffectFilters: false },
        },
      },
    };

    const roundTripped = getSuccessData(translateDashboardToJSON(enriched));

    expect(roundTripped.layoutOptions).toEqual(enriched.layoutOptions);
    expect(roundTripped.config).toEqual(enriched.config);
    expect(roundTripped.defaultDataSource).toBe('Sample ECommerce');
    expect(roundTripped.styleOptions).toEqual(enriched.styleOptions);
    expect(roundTripped.widgetsOptions).toEqual({
      'w-col': { filtersOptions: { applyMode: 'filter', shouldAffectFilters: false } },
    });
  });

  describe('multi-source dashboard filters', () => {
    const multiSourceDashboardJSON: DashboardJSON = {
      id: 'dash-multi',
      title: 'Multi-Source Dashboard',
      defaultDataSource: 'Sample ECommerce',
      filters: [
        {
          function: 'filterFactory.members',
          args: ['DM.Commerce.Date.Years', ['2013-01-01T00:00:00']],
        },
        {
          dataSource: 'Sample Retail',
          filter: { function: 'filterFactory.members', args: ['DM.Store.Region', ['West']] },
        },
      ],
      widgets: [],
    };

    it('round-trips a tagged filter back to the same dataSource-tagged shape', () => {
      const dashboardProps = getSuccessData(
        translateDashboardFromJSON({
          data: multiSourceDashboardJSON,
          context: [ecommerceContext, retailContext],
        }),
      );
      const roundTripped = getSuccessData(translateDashboardToJSON(dashboardProps));

      expect(roundTripped.filters).toHaveLength(2);
      const retailFilter = roundTripped.filters?.[1];
      if (!isDashboardFilterWithDataSource(retailFilter)) {
        throw new Error('Expected the retail filter to be tagged with a dataSource');
      }
      expect(retailFilter.dataSource).toBe('Sample Retail');
      expect(retailFilter.filter.args[0]).toBe('DM.Store.Region');
    });

    it('round-trips a filter matching defaultDataSource back to a bare FunctionCall', () => {
      const dashboardProps = getSuccessData(
        translateDashboardFromJSON({
          data: multiSourceDashboardJSON,
          context: [ecommerceContext, retailContext],
        }),
      );
      const roundTripped = getSuccessData(translateDashboardToJSON(dashboardProps));

      const ecommerceFilter = roundTripped.filters?.[0];
      expect(ecommerceFilter).toMatchObject({ function: 'filterFactory.members' });
      expect(ecommerceFilter && 'dataSource' in ecommerceFilter).toBe(false);
    });

    it('preserves an OR relation from a later filter tile instead of silently flattening it to AND', () => {
      const dashboardWithSingleSourceRelations: DashboardJSON = {
        id: 'dash-or',
        title: 'Single-Source OR Dashboard',
        defaultDataSource: 'Sample Retail',
        filters: [
          {
            function: 'filterFactory.measureGreaterThan',
            args: [
              { function: 'measureFactory.sum', args: ['DM.Store.Quantity', 'Total Quantity'] },
              10,
            ],
          },
          {
            function: 'filterFactory.logic.or',
            args: [
              { function: 'filterFactory.members', args: ['DM.Store.Region', ['East']] },
              {
                function: 'filterFactory.measureGreaterThan',
                args: [
                  { function: 'measureFactory.sum', args: ['DM.Store.Sales', 'Total Sales'] },
                  100,
                ],
              },
            ],
          },
        ],
        widgets: [],
      };

      const dashboardProps = getSuccessData(
        translateDashboardFromJSON({
          data: dashboardWithSingleSourceRelations,
          context: [retailContext],
        }),
      );

      // A single combined FilterRelations tree serializes as one JSON entry — if the OR had been
      // silently flattened to an implicit AND, this would come back as 3 separate bare entries.
      const roundTripped = getSuccessData(translateDashboardToJSON(dashboardProps));
      expect(roundTripped.filters).toHaveLength(1);
      expect(JSON.stringify(roundTripped.filters)).toContain('filterFactory.logic.or');
    });

    it('rejects serializing a combined filter expression whose leaves target different data sources', () => {
      const dashboardWithMixedSourceRelations: DashboardJSON = {
        id: 'dash-mixed',
        title: 'Mixed-Source Dashboard',
        defaultDataSource: 'Sample ECommerce',
        filters: [
          {
            function: 'filterFactory.members',
            args: ['DM.Commerce.Date.Years', ['2013-01-01T00:00:00']],
          },
          {
            dataSource: 'Sample Retail',
            filter: {
              function: 'filterFactory.logic.or',
              args: [
                { function: 'filterFactory.members', args: ['DM.Store.Region', ['West']] },
                {
                  function: 'filterFactory.measureGreaterThan',
                  args: [
                    { function: 'measureFactory.sum', args: ['DM.Store.Sales', 'Total Sales'] },
                    100,
                  ],
                },
              ],
            },
          },
        ],
        widgets: [],
      };

      const dashboardProps = getSuccessData(
        translateDashboardFromJSON({
          data: dashboardWithMixedSourceRelations,
          context: [ecommerceContext, retailContext],
        }),
      );

      const result = translateDashboardToJSON(dashboardProps);
      expect(result.success).toBe(false);
      if (result.success) return;

      expect(result.errors.some((error) => error.message.includes('different data sources'))).toBe(
        true,
      );
    });
  });
});

describe('translateDashboardToJSON — widget metadata options', () => {
  const years = createAttribute({
    name: 'Years',
    type: 'datelevel',
    expression: '[Commerce.Date]',
    granularity: 'Years',
  });
  const country = createAttribute({
    name: 'Country',
    type: 'text-attribute',
    expression: '[Country.Country]',
  });
  const dashboardWithPlugin: DashboardProps = {
    title: 'With a plugin',
    widgets: [
      {
        widgetType: 'custom' as const,
        id: 'w-plugin',
        customWidgetType: MOCK_CUSTOM_WIDGET_TYPE,
        dataOptions: { category: [{ column: years }] },
      },
      {
        widgetType: 'custom' as const,
        id: 'w-plugin-2',
        customWidgetType: MOCK_CUSTOM_WIDGET_TYPE,
        dataOptions: { category: [{ column: country }] },
      },
    ],
  };

  it('passes the options to every widget, not the first alone', () => {
    const json = getSuccessData(
      translateDashboardToJSON(dashboardWithPlugin, { widgetMetadata: MOCK_CUSTOM_WIDGET_VIEW }),
    );
    // Item JSON, not the serialized attribute the pass-through writes: the options reached each
    // widget. Only the keys the props hold are written.
    expect(asCustomWidgetJSON(json.widgets[0]).dataOptions).toEqual({
      category: ['DM.Commerce.Date.Years'],
    });
    expect(asCustomWidgetJSON(json.widgets[1]).dataOptions).toEqual({
      category: ['DM.Country.Country'],
    });
  });

  it('writes the custom dataOptions of every widget as opaque JSON without the options', () => {
    const json = getSuccessData(translateDashboardToJSON(dashboardWithPlugin));
    expect(asCustomWidgetJSON(json.widgets[0]).dataOptions).toEqual(
      JSON.parse(JSON.stringify({ category: [{ column: years }] })) as Record<string, unknown>,
    );
    expect(asCustomWidgetJSON(json.widgets[1]).dataOptions).toEqual(
      JSON.parse(JSON.stringify({ category: [{ column: country }] })) as Record<string, unknown>,
    );
  });
});

describe('translateDashboardToPartialJSON', () => {
  const loadDashboard = (): DashboardProps =>
    getSuccessData(translateDashboardFromJSON({ data: dashboardJSON, context }));

  /** A column chart whose category has no compose code: translateWidgetToJSON rejects it. */
  const brokenWidget = (id = 'w-broken'): WidgetProps => {
    const ageRange = createAttribute({
      name: 'Age Range',
      type: 'text-attribute',
      expression: '[Commerce.Age Range]',
    });
    ageRange.composeCode = undefined;
    return {
      widgetType: 'chart',
      id,
      title: 'Broken',
      chartType: 'column',
      dataOptions: { category: [ageRange], value: [], breakBy: [] },
    };
  };

  /** A chart widget whose dataOptions throw on read: translateWidgetToJSON throws. */
  const throwingWidget = (): WidgetProps => {
    const widget: WidgetProps = {
      widgetType: 'chart',
      id: 'w-throwing',
      chartType: 'column',
      dataOptions: { category: [], value: [], breakBy: [] },
    };
    Object.defineProperty(widget, 'dataOptions', {
      enumerable: true,
      get: () => {
        throw new Error('boom');
      },
    });
    return widget;
  };

  /** Clears the filter's compose code in place; every caller passes a filter it just built. */
  const clearComposeCode = (filter: Filter): Filter => {
    filter.composeCode = undefined;
    return filter;
  };

  it('returns the same document as translateDashboardToJSON when everything translates', () => {
    const dashboard = loadDashboard();
    const partial = translateDashboardToPartialJSON(dashboard);

    expect(partial.untranslatedWidgets).toEqual([]);
    expect(partial.untranslatedFilters).toEqual([]);
    expect(partial.data).toEqual(getSuccessData(translateDashboardToJSON(dashboard)));
  });

  it('keeps the other widgets and names the one it could not translate', () => {
    const dashboard = loadDashboard();
    const broken = brokenWidget('w-broken');
    dashboard.widgets = [dashboard.widgets[0], broken, dashboard.widgets[1]];
    dashboard.layoutOptions = {
      widgetsPanel: {
        columns: [
          {
            widthPercentage: 100,
            rows: [{ cells: [{ widgetId: 'w-broken', widthPercentage: 100 }] }],
          },
        ],
      },
    };

    const partial = translateDashboardToPartialJSON(dashboard);

    expect(partial.data.widgets.map((widget) => widget.id)).toEqual(['w-col', 'w-pivot']);
    expect(partial.data.filters).toHaveLength(1);
    // Kept as given, though it names the left-out widget.
    expect(partial.data.layoutOptions).toEqual(dashboard.layoutOptions);
    expect(partial.untranslatedWidgets).toHaveLength(1);
    expect(partial.untranslatedWidgets[0].index).toBe(1);
    expect(partial.untranslatedWidgets[0].widget).toBe(broken);
    expect(partial.untranslatedWidgets[0].errors[0].path).toMatch(/^widgets\[1\]\./);
  });

  it('reports a widget whose translation throws as untranslated', () => {
    const dashboard = loadDashboard();
    const throwing = throwingWidget();
    dashboard.widgets = [...dashboard.widgets, throwing];

    const partial = translateDashboardToPartialJSON(dashboard);

    expect(partial.data.widgets).toHaveLength(2);
    expect(partial.untranslatedWidgets).toEqual([
      {
        index: 2,
        widget: throwing,
        errors: [
          {
            path: 'widgets[2]',
            input: throwing,
            message: 'Failed to translate the widget: boom',
          },
        ],
      },
    ]);
  });

  it('keeps every other field when no widget translates', () => {
    const dashboard = loadDashboard();
    dashboard.widgets = [brokenWidget('w-broken'), throwingWidget()];
    dashboard.widgetsOptions = { 'w-broken': { filtersOptions: { applyMode: 'filter' } } };

    const partial = translateDashboardToPartialJSON(dashboard);

    expect(partial.data.widgets).toEqual([]);
    expect(partial.data.id).toBe('dash-1');
    expect(partial.data.title).toBe('ECommerce Overview');
    expect(partial.data.filters).toHaveLength(1);
    expect(partial.data.widgetsOptions).toEqual({
      'w-broken': { filtersOptions: { applyMode: 'filter' } },
    });
    expect(partial.untranslatedWidgets.map((widget) => widget.index)).toEqual([0, 1]);
  });

  it('keeps the other dashboard filters and names the one it could not translate', () => {
    const dashboard = loadDashboard();
    const [years] = dashboard.filters as Filter[];
    const gender = filterFactory.members(
      createAttribute({ name: 'Gender', type: 'text-attribute', expression: '[Commerce.Gender]' }),
      ['Female'],
    );
    const broken = clearComposeCode(
      filterFactory.members(
        createAttribute({ name: 'Age', type: 'text-attribute', expression: '[Commerce.Age]' }),
        ['65+'],
      ),
    );
    dashboard.filters = [years, broken, gender];

    const partial = translateDashboardToPartialJSON(dashboard);

    expect(partial.data.filters).toHaveLength(2);
    expect(partial.data.widgets).toHaveLength(2);
    expect(partial.untranslatedFilters).toHaveLength(1);
    expect(partial.untranslatedFilters[0].index).toBe(1);
    expect(partial.untranslatedFilters[0].filter).toBe(broken);
    expect(partial.untranslatedFilters[0].errors[0].path).toBe('filters[1]');
  });

  it('writes a saved filter the SDK cannot classify as a custom JAQL filter on its dimension', () => {
    const dashboard = loadDashboard();
    // JAQL no filter type matches: read back as a pass-through filter without compose code.
    const passThrough = createFilterFromJaql({
      datasource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
      table: 'Brand',
      column: 'Brand',
      dim: '[Brand.Brand]',
      datatype: 'text',
      title: 'Brand',
      filter: { mystery: true },
    } as unknown as FilterJaql);
    dashboard.filters = [...(dashboard.filters as Filter[]), passThrough];

    const partial = translateDashboardToPartialJSON(dashboard);

    expect(partial.untranslatedFilters).toEqual([]);
    // Tagged with its data source, read from its saved JAQL, as its sibling filters are.
    expect(partial.data.filters).toContainEqual({
      dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE.title,
      filter: {
        function: 'filterFactory.customFilter',
        args: ['DM.Brand.Brand', { mystery: true }],
      },
    });
  });

  it('leaves out every occurrence of a failing filter object and keeps the rest', () => {
    const dashboard = loadDashboard();
    const [years] = dashboard.filters as Filter[];
    const broken = clearComposeCode(
      filterFactory.members(
        createAttribute({ name: 'Age', type: 'text-attribute', expression: '[Commerce.Age]' }),
        ['65+'],
      ),
    );
    dashboard.filters = [broken, years, broken];

    const partial = translateDashboardToPartialJSON(dashboard);

    expect(partial.data.filters).toHaveLength(1);
    expect(partial.untranslatedFilters.map(({ index }) => index)).toEqual([0, 2]);
  });

  it('names a saved filter by its position when its JAQL has neither title nor dim', () => {
    const dashboard = loadDashboard();
    const passThrough = createFilterFromJaql({
      datasource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
      formula: 'SUM([Revenue])',
      filter: { mystery: true },
    } as unknown as FilterJaql);
    dashboard.filters = [...(dashboard.filters as Filter[]), passThrough];

    const partial = translateDashboardToPartialJSON(dashboard);

    expect(partial.untranslatedFilters).toHaveLength(1);
    const { message } = partial.untranslatedFilters[0].errors[0];
    expect(message).not.toContain('undefined');
    expect(message).toMatch(/^Filter at index 1 \(.+\) is missing composeCode$/);
  });

  it('leaves out a filter-relations tree whole when it cannot be translated', () => {
    const dashboard = loadDashboard();
    const [years] = dashboard.filters as Filter[];
    const gender = filterFactory.members(
      createAttribute({ name: 'Gender', type: 'text-attribute', expression: '[Commerce.Gender]' }),
      ['Female'],
    );
    const relations = filterFactory.logic.or(years, gender);
    relations.composeCode = undefined;
    dashboard.filters = relations;

    const partial = translateDashboardToPartialJSON(dashboard);

    expect(partial.data.filters).toBeUndefined();
    expect(partial.data.widgets).toHaveLength(2);
    expect(partial.untranslatedFilters).toHaveLength(1);
    expect(partial.untranslatedFilters[0].index).toBeUndefined();
    expect(partial.untranslatedFilters[0].filter).toBe(relations);
    expect(partial.untranslatedFilters[0].errors[0].message).toMatch(
      /^FilterRelations is missing composeCode/,
    );
  });
});

describe('translateDashboardToJSON — failures', () => {
  it('fails with every widget and filter error, in dashboard order', () => {
    const dashboard = getSuccessData(translateDashboardFromJSON({ data: dashboardJSON, context }));
    const [years] = dashboard.filters as Filter[];
    years.composeCode = undefined;
    const ageRange = createAttribute({
      name: 'Age Range',
      type: 'text-attribute',
      expression: '[Commerce.Age Range]',
    });
    ageRange.composeCode = undefined;
    dashboard.widgets = [
      ...dashboard.widgets,
      {
        widgetType: 'chart',
        id: 'w-broken',
        chartType: 'column',
        dataOptions: { category: [ageRange], value: [], breakBy: [] },
      },
    ];

    const result = translateDashboardToJSON(dashboard);

    expect(result.success).toBe(false);
    const paths = result.success ? [] : result.errors.map((error) => error.path);
    expect(paths[0]).toMatch(/^widgets\[2\]\./);
    expect(paths.at(-1)).toBe('filters[0]');
  });
});
