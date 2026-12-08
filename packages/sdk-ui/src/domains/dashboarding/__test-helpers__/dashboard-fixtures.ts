import { filterFactory, measureFactory } from '@sisense/sdk-data';

import * as DM from '@/__test-helpers__/sample-ecommerce';
import type { DashboardProps } from '@/domains/dashboarding/types';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';

/** A single-column layout with one full-width row per widget id. */
export const singleColumnLayout = (widgetIds: readonly string[]) => ({
  columns: [
    {
      widthPercentage: 100,
      rows: widgetIds.map((widgetId) => ({ cells: [{ widthPercentage: 100, widgetId }] })),
    },
  ],
});

const pieWidget = (id: string): WidgetProps => ({
  id,
  widgetType: 'chart',
  chartType: 'pie',
  dataOptions: {
    category: [DM.Commerce.AgeRange],
    value: [measureFactory.sum(DM.Commerce.Revenue)],
  },
});

/**
 * Three chart widgets (`w-indicator`, `w-pie`, `w-line`) in an explicit 2-column layout: the
 * indicator and the pie share the first row of column 1, the line chart fills column 2.
 * `w-pie` carries dashboard-level widget options.
 *
 * @returns Dashboard props.
 */
export function simpleDashboardProps(): DashboardProps {
  return {
    title: 'Simple dashboard',
    defaultDataSource: DM.DataSource,
    widgets: [
      {
        id: 'w-indicator',
        widgetType: 'chart',
        chartType: 'indicator',
        dataOptions: { value: [measureFactory.sum(DM.Commerce.Cost)] },
      },
      pieWidget('w-pie'),
      {
        id: 'w-line',
        widgetType: 'chart',
        chartType: 'line',
        dataOptions: {
          category: [DM.Commerce.Date.Years],
          value: [measureFactory.sum(DM.Commerce.Revenue)],
          breakBy: [],
        },
      },
    ],
    widgetsOptions: { 'w-pie': { filtersOptions: { applyMode: 'filter' } } },
    layoutOptions: {
      widgetsPanel: {
        columns: [
          {
            widthPercentage: 50,
            rows: [
              {
                cells: [
                  { widthPercentage: 50, widgetId: 'w-indicator' },
                  { widthPercentage: 50, widgetId: 'w-pie' },
                ],
              },
            ],
          },
          {
            widthPercentage: 50,
            rows: [{ cells: [{ widthPercentage: 100, widgetId: 'w-line' }] }],
          },
        ],
      },
    },
    filters: [],
  };
}

/**
 * One chart (`w-chart`) and one FilterWidget (`w-filter`) linked through
 * `widgetsOptions['w-filter'].filterWidgetOptions.filterId` to the members filter in `filters`.
 *
 * @returns Dashboard props.
 */
export function filterWidgetDashboardProps(): DashboardProps {
  const linkedFilter = filterFactory.members(DM.Commerce.Gender, ['Female']);
  return {
    title: 'FilterWidget dashboard',
    defaultDataSource: DM.DataSource,
    widgets: [
      pieWidget('w-chart'),
      {
        id: 'w-filter',
        widgetType: 'filter',
        attribute: DM.Commerce.Gender,
        filterType: 'members',
      },
    ],
    filters: [linkedFilter],
    widgetsOptions: {
      'w-filter': { filterWidgetOptions: { filterId: linkedFilter.config.guid } },
    },
    layoutOptions: { widgetsPanel: singleColumnLayout(['w-filter', 'w-chart']) },
  };
}

/**
 * A tabber widget (`w-tabber`) with two tabs: tab 0 shows `w-chart-a`, tab 1 shows `w-chart-b`,
 * wired through `config.tabbers`.
 *
 * @returns Dashboard props.
 */
export function tabberDashboardProps(): DashboardProps {
  return {
    title: 'Tabber dashboard',
    defaultDataSource: DM.DataSource,
    widgets: [
      {
        id: 'w-tabber',
        widgetType: 'custom',
        customWidgetType: 'tabber-buttons',
        dataOptions: {},
        customOptions: { tabNames: ['Tab A', 'Tab B'], activeTab: 0 },
      },
      pieWidget('w-chart-a'),
      pieWidget('w-chart-b'),
    ],
    filters: [],
    layoutOptions: { widgetsPanel: singleColumnLayout(['w-tabber', 'w-chart-a', 'w-chart-b']) },
    config: {
      tabbers: {
        'w-tabber': {
          tabs: [{ displayWidgetIds: ['w-chart-a'] }, { displayWidgetIds: ['w-chart-b'] }],
        },
      },
    },
  };
}

/**
 * One custom (plugin) widget (`w-custom`) with nested `customOptions` and plugin-owned
 * (opaque to CSDK) `styleOptions`.
 *
 * @returns Dashboard props.
 */
export function customWidgetDashboardProps(): DashboardProps {
  return {
    title: 'Custom widget dashboard',
    defaultDataSource: DM.DataSource,
    widgets: [
      {
        id: 'w-custom',
        widgetType: 'custom',
        customWidgetType: 'my-plugin',
        dataOptions: {},
        customOptions: { page: 1, view: { mode: 'grid', density: 'compact' } },
        styleOptions: { pluginTheme: { accent: '#ff0000' } },
      },
    ],
    filters: [],
    layoutOptions: { widgetsPanel: singleColumnLayout(['w-custom']) },
  };
}
