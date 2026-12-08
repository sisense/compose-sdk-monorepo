import type { DashboardJSON } from '@/modules/analytics-composer/index-node.js';

import { SAMPLE_ECOMMERCE_DATA_SOURCE_TITLE, SAMPLE_WIDGET_CONFIG } from './example-widgets.js';

/** Title-only data source reference for the Sample Retail examples below. */
const SAMPLE_RETAIL_DATA_SOURCE_TITLE = 'Sample Retail';

/**
 * ECommerce overview dashboard — column chart + pivot table with a year filter.
 */
export const SAMPLE_ECOMMERCE_DASHBOARD_OVERVIEW: DashboardJSON = {
  id: 'dashboard-overview',
  title: 'ECommerce Overview',
  defaultDataSource: SAMPLE_ECOMMERCE_DATA_SOURCE_TITLE,
  layoutOptions: {
    widgetsPanel: {
      columns: [
        {
          widthPercentage: 100,
          rows: [
            {
              cells: [
                { widgetId: 'widget-col-chart', widthPercentage: 50 },
                { widgetId: 'widget-pivot', widthPercentage: 50 },
              ],
            },
          ],
        },
      ],
    },
  },
  config: {
    toolbar: { visible: true },
    filtersPanel: { visible: true, collapsedInitially: false },
  },
  styleOptions: {
    backgroundColor: '#f8f9fa',
    dividerLineWidth: 1,
    dividerLineColor: '#e0e0e0',
  },
  widgetsOptions: {
    'widget-col-chart': {
      filtersOptions: { applyMode: 'filter', shouldAffectFilters: true },
    },
    'widget-pivot': {
      filtersOptions: { applyMode: 'highlight', shouldAffectFilters: false },
    },
  },
  filters: [
    {
      function: 'filterFactory.members',
      args: ['DM.Commerce.Date.Years', ['2013-01-01T00:00:00']],
    },
  ],
  widgets: [
    {
      widgetType: 'chart',
      id: 'widget-col-chart',
      title: 'Revenue by Month',
      description: 'Monthly revenue breakdown by gender',
      dataSource: SAMPLE_ECOMMERCE_DATA_SOURCE_TITLE,
      config: SAMPLE_WIDGET_CONFIG,
      highlightSelectionDisabled: true,
      chartType: 'column',
      dataOptions: {
        category: ['DM.Commerce.Date.Months'],
        value: [
          {
            function: 'measureFactory.sum',
            args: ['DM.Commerce.Revenue', 'Total Revenue'],
          },
        ],
        breakBy: ['DM.Commerce.Gender'],
      },
      styleOptions: {
        legend: { enabled: true, position: 'bottom' },
      },
    },
    {
      widgetType: 'pivot',
      id: 'widget-pivot',
      title: 'Revenue by Category × Gender',
      description: 'Pivot table with grand totals',
      dataSource: SAMPLE_ECOMMERCE_DATA_SOURCE_TITLE,
      config: SAMPLE_WIDGET_CONFIG,
      dataOptions: {
        rows: ['DM.Category.Category'],
        columns: ['DM.Commerce.Gender'],
        values: [
          {
            function: 'measureFactory.sum',
            args: ['DM.Commerce.Revenue', 'Total Revenue'],
          },
        ],
        grandTotals: { rows: true, columns: true },
      },
      styleOptions: {
        alternatingRowsColor: true,
        alternatingColumnsColor: false,
      },
    },
  ],
};

/**
 * Multi-chart dashboard — line chart + bar chart + indicator, no dashboard-level filter.
 */
export const SAMPLE_ECOMMERCE_DASHBOARD_MULTI_CHART: DashboardJSON = {
  id: 'dashboard-multi-chart',
  title: 'Sales Overview',
  defaultDataSource: SAMPLE_ECOMMERCE_DATA_SOURCE_TITLE,
  config: {
    toolbar: { visible: true },
  },
  styleOptions: {
    backgroundColor: '#ffffff',
    dividerLineWidth: 2,
  },
  layoutOptions: {
    widgetsPanel: {
      columns: [
        {
          widthPercentage: 100,
          rows: [
            {
              cells: [
                { widgetId: 'widget-line', widthPercentage: 100 },
                { widgetId: 'widget-bar', widthPercentage: 100 },
                { widgetId: 'widget-indicator', widthPercentage: 100 },
              ],
            },
          ],
        },
      ],
    },
  },
  widgetsOptions: {
    'widget-line': {
      filtersOptions: { applyMode: 'filter' },
    },
  },
  widgets: [
    {
      widgetType: 'chart',
      id: 'widget-line',
      title: 'Revenue Trend',
      dataSource: SAMPLE_ECOMMERCE_DATA_SOURCE_TITLE,
      chartType: 'line',
      dataOptions: {
        category: [{ column: 'DM.Commerce.Date.Months', dateFormat: 'yy-MM' }],
        value: [
          {
            column: {
              function: 'measureFactory.sum',
              args: ['DM.Commerce.Revenue', 'Revenue'],
            },
            trend: { modelType: 'advancedSmoothing' },
            forecast: { modelType: 'auto', forecastHorizon: 6 },
          },
        ],
        breakBy: [],
      },
    },
    {
      widgetType: 'chart',
      id: 'widget-bar',
      title: 'Revenue by Category',
      dataSource: SAMPLE_ECOMMERCE_DATA_SOURCE_TITLE,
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
    },
    {
      widgetType: 'chart',
      id: 'widget-indicator',
      title: 'Total Revenue',
      dataSource: SAMPLE_ECOMMERCE_DATA_SOURCE_TITLE,
      chartType: 'indicator',
      dataOptions: {
        value: [
          {
            function: 'measureFactory.sum',
            args: ['DM.Commerce.Revenue', 'Total Revenue'],
          },
        ],
        secondary: [],
        min: [],
        max: [],
      },
    },
  ],
};

/**
 * Multi-source dashboard — an ECommerce widget and a Retail widget side by side, a bare
 * dashboard-level filter (resolved against `defaultDataSource`), and a filter tile explicitly
 * tagged with `dataSource: 'Sample Retail'`. Demonstrates that each widget and each filter tile is
 * translated against the data schema context matching its own data source.
 */
export const SAMPLE_MULTI_SOURCE_DASHBOARD: DashboardJSON = {
  id: 'dashboard-multi-source',
  title: 'ECommerce + Retail Overview',
  defaultDataSource: SAMPLE_ECOMMERCE_DATA_SOURCE_TITLE,
  layoutOptions: {
    widgetsPanel: {
      columns: [
        {
          widthPercentage: 100,
          rows: [
            {
              cells: [
                { widgetId: 'widget-ecommerce-revenue', widthPercentage: 50 },
                { widgetId: 'widget-retail-sales', widthPercentage: 50 },
              ],
            },
          ],
        },
      ],
    },
  },
  filters: [
    {
      function: 'filterFactory.members',
      args: ['DM.Commerce.Date.Years', ['2013-01-01T00:00:00']],
    },
    {
      dataSource: SAMPLE_RETAIL_DATA_SOURCE_TITLE,
      filter: {
        function: 'filterFactory.members',
        args: ['DM.Fact_Sale_orders.Region', ['USA']],
      },
    },
  ],
  widgets: [
    {
      widgetType: 'chart',
      id: 'widget-ecommerce-revenue',
      title: 'ECommerce Revenue by Month',
      description: 'Monthly revenue from the Sample ECommerce data source',
      dataSource: SAMPLE_ECOMMERCE_DATA_SOURCE_TITLE,
      chartType: 'column',
      dataOptions: {
        category: ['DM.Commerce.Date.Months'],
        value: [
          {
            function: 'measureFactory.sum',
            args: ['DM.Commerce.Revenue', 'Total Revenue'],
          },
        ],
        breakBy: [],
      },
    },
    {
      widgetType: 'pivot',
      id: 'widget-retail-sales',
      title: 'Retail Sales by Region',
      description: 'Sales order revenue from the Sample Retail data source',
      dataSource: SAMPLE_RETAIL_DATA_SOURCE_TITLE,
      dataOptions: {
        rows: ['DM.Fact_Sale_orders.Region'],
        values: [
          {
            function: 'measureFactory.sum',
            args: ['DM.Fact_Sale_orders.OrderRevenue', 'Total Sales'],
          },
        ],
        grandTotals: { rows: true, columns: true },
      },
    },
  ],
};

/** A layout cell for a filter widget: a short, fixed-height control. */
const filterWidgetCell = (widgetId: string, widthPercentage: number) => ({
  widgetId,
  widthPercentage,
  height: 96,
});

/**
 * Filter widgets dashboard — one filter widget per common filter type above a chart they filter.
 * The Gender chips and the Years calendar start with a selection, held in the dashboard filters on
 * their attributes; the other widgets start empty. Brand ranks by revenue.
 */
export const SAMPLE_ECOMMERCE_DASHBOARD_FILTER_WIDGETS: DashboardJSON = {
  id: 'dashboard-filter-widgets',
  title: 'Filter Widgets',
  defaultDataSource: SAMPLE_ECOMMERCE_DATA_SOURCE_TITLE,
  config: {
    toolbar: { visible: true },
    filtersPanel: { visible: true, collapsedInitially: false },
  },
  layoutOptions: {
    widgetsPanel: {
      columns: [
        {
          widthPercentage: 100,
          rows: [
            {
              cells: [
                filterWidgetCell('fw-gender', 25),
                filterWidgetCell('fw-age-range', 25),
                filterWidgetCell('fw-years', 25),
                filterWidgetCell('fw-brand-rank', 25),
              ],
            },
            {
              cells: [filterWidgetCell('fw-time-frame', 50), filterWidgetCell('fw-condition', 50)],
            },
            {
              cells: [
                { widgetId: 'widget-revenue-by-age', widthPercentage: 60 },
                { widgetId: 'widget-revenue-by-brand', widthPercentage: 40 },
              ],
            },
          ],
        },
      ],
    },
  },
  filters: [
    { function: 'filterFactory.members', args: ['DM.Commerce.Gender', ['Female']] },
    {
      function: 'filterFactory.members',
      args: ['DM.Commerce.Date.Years', ['2013-01-01T00:00:00']],
    },
  ],
  widgets: [
    {
      widgetType: 'filter',
      id: 'fw-gender',
      title: 'Gender',
      dataSource: SAMPLE_ECOMMERCE_DATA_SOURCE_TITLE,
      attribute: 'DM.Commerce.Gender',
      filterType: 'chips',
    },
    {
      widgetType: 'filter',
      id: 'fw-age-range',
      title: 'Age Range',
      dataSource: SAMPLE_ECOMMERCE_DATA_SOURCE_TITLE,
      attribute: 'DM.Commerce.Age Range',
      filterType: 'members',
      isMultiselect: true,
    },
    {
      widgetType: 'filter',
      id: 'fw-years',
      title: 'Years',
      dataSource: SAMPLE_ECOMMERCE_DATA_SOURCE_TITLE,
      attribute: 'DM.Commerce.Date.Years',
      filterType: 'calendar',
    },
    {
      widgetType: 'filter',
      id: 'fw-brand-rank',
      title: 'Top Brands by Revenue',
      dataSource: SAMPLE_ECOMMERCE_DATA_SOURCE_TITLE,
      attribute: 'DM.Brand.Brand',
      filterType: 'rank',
      rankBy: { function: 'measureFactory.sum', args: ['DM.Commerce.Revenue', 'Total Revenue'] },
    },
    {
      widgetType: 'filter',
      id: 'fw-time-frame',
      title: 'Time Frame',
      dataSource: SAMPLE_ECOMMERCE_DATA_SOURCE_TITLE,
      attribute: 'DM.Commerce.Date.Months',
      filterType: 'period',
      showAsChips: true,
    },
    {
      widgetType: 'filter',
      id: 'fw-condition',
      title: 'Condition (new or used only)',
      dataSource: SAMPLE_ECOMMERCE_DATA_SOURCE_TITLE,
      attribute: 'DM.Commerce.Condition',
      filterType: 'members',
      filters: [
        { function: 'filterFactory.members', args: ['DM.Commerce.Condition', ['New', 'Used']] },
      ],
    },
    {
      widgetType: 'chart',
      id: 'widget-revenue-by-age',
      title: 'Revenue by Age Range',
      dataSource: SAMPLE_ECOMMERCE_DATA_SOURCE_TITLE,
      chartType: 'column',
      dataOptions: {
        category: ['DM.Commerce.Age Range'],
        value: [{ function: 'measureFactory.sum', args: ['DM.Commerce.Revenue', 'Total Revenue'] }],
        breakBy: ['DM.Commerce.Gender'],
      },
    },
    {
      widgetType: 'chart',
      id: 'widget-revenue-by-brand',
      title: 'Revenue by Brand',
      dataSource: SAMPLE_ECOMMERCE_DATA_SOURCE_TITLE,
      chartType: 'bar',
      dataOptions: {
        category: ['DM.Brand.Brand'],
        value: [{ function: 'measureFactory.sum', args: ['DM.Commerce.Revenue', 'Total Revenue'] }],
        breakBy: [],
      },
    },
  ],
};

/**
 * Multi-dimension filter widget dashboard — one filter widget holding a row of three labelled
 * filters, each its own dashboard filter, above a pivot table.
 */
export const SAMPLE_ECOMMERCE_DASHBOARD_MULTI_DIMENSION_FILTER_WIDGET: DashboardJSON = {
  id: 'dashboard-multi-dimension-filter-widget',
  title: 'Multi-Dimension Filter Widget',
  defaultDataSource: SAMPLE_ECOMMERCE_DATA_SOURCE_TITLE,
  config: {
    toolbar: { visible: true },
    filtersPanel: { visible: true, collapsedInitially: false },
  },
  layoutOptions: {
    widgetsPanel: {
      columns: [
        {
          widthPercentage: 100,
          rows: [
            { cells: [filterWidgetCell('fw-row', 100)] },
            { cells: [{ widgetId: 'widget-pivot-by-category', widthPercentage: 100 }] },
          ],
        },
      ],
    },
  },
  filters: [{ function: 'filterFactory.members', args: ['DM.Commerce.Condition', ['New']] }],
  widgets: [
    {
      widgetType: 'filter',
      id: 'fw-row',
      title: 'Shopper filters',
      dataSource: SAMPLE_ECOMMERCE_DATA_SOURCE_TITLE,
      showTitleInViewMode: true,
      dimensions: [
        { attribute: 'DM.Commerce.Gender', label: 'Gender', filterType: 'chips' },
        { attribute: 'DM.Commerce.Age Range', label: 'Age', filterType: 'members' },
        { attribute: 'DM.Commerce.Condition', label: 'Condition', filterType: 'chips' },
      ],
    },
    {
      widgetType: 'pivot',
      id: 'widget-pivot-by-category',
      title: 'Revenue by Category and Gender',
      dataSource: SAMPLE_ECOMMERCE_DATA_SOURCE_TITLE,
      dataOptions: {
        rows: ['DM.Category.Category'],
        columns: ['DM.Commerce.Gender'],
        values: [
          { function: 'measureFactory.sum', args: ['DM.Commerce.Revenue', 'Total Revenue'] },
        ],
      },
    },
  ],
};

/**
 * Saved dashboard features — what a Fusion dashboard carries beyond widgets and member filters:
 * an advanced (custom JAQL) dashboard filter, a chart drilled from Age Range into Gender, a pivot
 * with a calendar drilldown hierarchy, and Jump to Dashboard on the chart and on the pivot's rows.
 * The Jump to Dashboard targets are placeholders; point them at dashboards on your instance to try
 * the jump.
 */
export const SAMPLE_ECOMMERCE_DASHBOARD_SAVED_FEATURES: DashboardJSON = {
  id: 'dashboard-saved-features',
  title: 'Saved Dashboard Features',
  defaultDataSource: SAMPLE_ECOMMERCE_DATA_SOURCE_TITLE,
  config: {
    toolbar: { visible: true },
    filtersPanel: { visible: true, collapsedInitially: false },
  },
  layoutOptions: {
    widgetsPanel: {
      columns: [
        {
          widthPercentage: 100,
          rows: [
            {
              cells: [
                { widgetId: 'widget-drilled-chart', widthPercentage: 50 },
                { widgetId: 'widget-pivot-jtd', widthPercentage: 50 },
              ],
            },
          ],
        },
      ],
    },
  },
  filters: [
    {
      function: 'filterFactory.customFilter',
      args: ['DM.Brand.Brand', { or: [{ startsWith: 'A' }, { startsWith: 'B' }] }],
    },
  ],
  widgetsOptions: {
    'widget-drilled-chart': {
      jtdConfig: {
        enabled: true,
        targets: [{ id: 'replace-with-a-dashboard-oid', caption: 'Revenue details' }],
        interaction: { triggerMethod: 'rightclick', captionPrefix: 'Jump to', showIcon: true },
        modal: { width: 85, height: 85, measurementUnit: '%' },
      },
    },
    'widget-pivot-jtd': {
      jtdConfig: {
        enabled: true,
        targets: [
          {
            dimension: 'DM.Category.Category',
            location: 'row',
            targets: [{ id: 'replace-with-a-dashboard-oid', caption: 'Category details' }],
          },
        ],
        interaction: { triggerMethod: 'click' },
      },
    },
  },
  widgets: [
    {
      widgetType: 'chart',
      id: 'widget-drilled-chart',
      title: 'Revenue by Age Range, drilled into 25-34',
      dataSource: SAMPLE_ECOMMERCE_DATA_SOURCE_TITLE,
      chartType: 'column',
      dataOptions: {
        category: ['DM.Commerce.Age Range'],
        value: [{ function: 'measureFactory.sum', args: ['DM.Commerce.Revenue', 'Total Revenue'] }],
        breakBy: [],
      },
      drilldownOptions: {
        drilldownPaths: ['DM.Commerce.Gender', 'DM.Commerce.Condition'],
        drilldownSelections: [
          {
            points: [{ categoryValue: '25-34', categoryDisplayValue: '25-34' }],
            nextDimension: 'DM.Commerce.Gender',
          },
        ],
      },
    },
    {
      widgetType: 'pivot',
      id: 'widget-pivot-jtd',
      title: 'Revenue by Category (click a row to jump)',
      dataSource: SAMPLE_ECOMMERCE_DATA_SOURCE_TITLE,
      dataOptions: {
        rows: ['DM.Category.Category'],
        values: [
          { function: 'measureFactory.sum', args: ['DM.Commerce.Revenue', 'Total Revenue'] },
        ],
      },
      drilldownOptions: {
        drilldownPaths: [
          {
            title: 'Calendar Hierarchy',
            levels: [
              'DM.Commerce.Date.Years',
              'DM.Commerce.Date.Quarters',
              'DM.Commerce.Date.Months',
            ],
          },
        ],
      },
    },
  ],
};
