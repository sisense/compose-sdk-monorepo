import { useState } from 'react';

import { createAttribute, measureFactory } from '@sisense/sdk-data';
import type { Meta, StoryObj } from '@storybook/react-vite';

import * as DM from '@/__test-helpers__/sample-ecommerce';
import { SisenseContextProvider } from '@/infra/contexts/sisense-context/sisense-context-provider';

import type { BrowserView } from '../browser/types';
import type { WidgetBrowserItemProps, WidgetBrowserViewProps } from './types';
import { WidgetBrowserView } from './widget-browser-view';

const meta: Meta<typeof WidgetBrowserView> = {
  title: 'Browser/WidgetBrowserView',
  component: WidgetBrowserView,
  decorators: [
    (Story) => (
      <SisenseContextProvider
        url={import.meta.env.VITE_APP_SISENSE_URL ?? ''}
        token={import.meta.env.VITE_APP_SISENSE_TOKEN}
      >
        <div style={{ height: 640 }}>
          <Story />
        </div>
      </SisenseContextProvider>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'The widget browser over the widgets it is given. Cards show the preview, the measures ' +
          'by the dimensions (extra pills as "+N"), the dashboard and the data source; the list ' +
          'shows Name, Dimensions, Measures, Dashboard, Data Source, Author and Modified, each ' +
          'sortable from its header and resizable from its edge.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<typeof WidgetBrowserView>;

const textAttribute = (name: string) =>
  createAttribute({ name, type: 'text-attribute', expression: `[Commerce.${name}]` });

const numericAttribute = (name: string) =>
  createAttribute({ name, type: 'numeric-attribute', expression: `[Commerce.${name}]` });

const items: readonly WidgetBrowserItemProps[] = [
  {
    id: 'revenue-by-category',
    title: 'Revenue by Category',
    widgetType: 'chart',
    chartType: 'bar',
    dataSource: DM.DataSource,
    dataOptions: {
      category: [DM.Category.Category],
      value: [measureFactory.sum(DM.Commerce.Revenue, 'Total Revenue')],
      breakBy: [],
    },
    dashboardOid: 'revenue-overview',
    dashboardTitle: 'Revenue Overview',
    author: 'Ada Lovelace',
    lastModified: '2025-03-14T09:30:00Z',
  },
  {
    id: 'cost-by-category',
    title: 'Cost by Category',
    widgetType: 'chart',
    chartType: 'column',
    dataSource: DM.DataSource,
    dataOptions: {
      category: [DM.Category.Category],
      value: [measureFactory.sum(DM.Commerce.Cost, 'Total Cost')],
      breakBy: [],
    },
    dashboardOid: 'cost-analysis',
    dashboardTitle: 'Cost Analysis',
    author: 'Grace Hopper',
    lastModified: '2025-05-02T16:45:00Z',
  },
  {
    id: 'revenue-by-age-range',
    title: 'Revenue by Age Range',
    widgetType: 'chart',
    chartType: 'pie',
    dataSource: DM.DataSource,
    dataOptions: {
      category: [DM.Commerce.AgeRange],
      value: [measureFactory.sum(DM.Commerce.Revenue, 'Total Revenue')],
    },
    dashboardOid: 'customer-insights',
    dashboardTitle: 'Customer Insights',
    author: 'Alan Turing',
    lastModified: '2025-06-21T11:10:00Z',
  },
  {
    id: 'revenue-breakdown',
    title: 'Revenue breakdown',
    widgetType: 'chart',
    chartType: 'column',
    dataSource: DM.DataSource,
    dataOptions: {
      category: [textAttribute('Country'), textAttribute('Months in Admission_Time')],
      value: [
        measureFactory.sum(numericAttribute('Revenue'), 'Total revenue'),
        measureFactory.average(numericAttribute('Revenue'), 'Average revenue'),
        measureFactory.max(numericAttribute('Revenue'), 'Max revenue'),
      ],
      breakBy: [],
    },
    dashboardOid: 'revenue-overview',
    dashboardTitle: 'Revenue Overview',
    author: 'Ada Lovelace',
    lastModified: '2025-07-01T08:00:00Z',
  },
];

/** Enough widgets for three pages at the default 12 to a page. */
const manyItems: readonly WidgetBrowserItemProps[] = Array.from({ length: 30 }, (_, index) => {
  const base = items[index % items.length];
  const title = (base as { title?: string }).title ?? base.id;
  return { ...base, id: `${base.id}-${index + 1}`, title: `${title} ${index + 1}` };
});

const StatefulBrowser = ({
  initialView,
  ...props
}: WidgetBrowserViewProps & { initialView: BrowserView }) => {
  const [view, setView] = useState<BrowserView>(initialView);
  return (
    <WidgetBrowserView
      title="Browse widgets"
      confirmButtonLabel="Add"
      onConfirmItemsSelection={() => undefined}
      onCancel={() => undefined}
      {...props}
      view={view}
      onViewChange={setView}
    />
  );
};

export const Grid: Story = {
  render: () => <StatefulBrowser initialView="grid" items={items} />,
};

/** Every column, each sortable from its header and resizable from its edge. */
export const List: Story = {
  render: () => <StatefulBrowser initialView="list" items={items} />,
};

/** Three pages: the picks stay when the page, the search or the sort changes. */
export const Paged: Story = {
  render: () => <StatefulBrowser initialView="grid" items={manyItems} />,
};

/** Nothing to show. */
export const NoWidgets: Story = {
  render: () => <StatefulBrowser initialView="grid" items={[]} />,
};
