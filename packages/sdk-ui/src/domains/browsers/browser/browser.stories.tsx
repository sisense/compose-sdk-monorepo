import { useState } from 'react';

import type { Meta, StoryObj } from '@storybook/react-vite';

import { Browser } from './browser';
import { BrowserItem } from './browser-item';
import type { BrowserListColumn, BrowserProps, BrowserView } from './types';

type CatalogEntry = {
  readonly id: string;
  readonly title: string;
  readonly owner: string;
  readonly dataSource: string;
  readonly modified: string;
};

const BASE_ENTRIES: readonly CatalogEntry[] = [
  {
    id: 'sales',
    title: 'Sales overview',
    owner: 'Ann',
    dataSource: 'Sample ECommerce',
    modified: '2 days ago',
  },
  {
    id: 'costs',
    title: 'Costs breakdown',
    owner: 'Bob',
    dataSource: 'Sample Healthcare',
    modified: '1 week ago',
  },
  {
    id: 'traffic',
    title: 'Traffic',
    owner: 'Cleo',
    dataSource: 'Sample ECommerce',
    modified: 'Yesterday',
  },
  {
    id: 'returns',
    title: 'Returns by region',
    owner: 'Dan',
    dataSource: 'Sample Retail',
    modified: '3 weeks ago',
  },
  {
    id: 'churn',
    title: 'Customer churn',
    owner: 'Eve',
    dataSource: 'Sample Retail',
    modified: 'Today',
  },
];

/** Enough entries for three pages at the default 12 rows per page. */
const MANY_ENTRIES: readonly CatalogEntry[] = Array.from({ length: 30 }, (_, index) => {
  const base = BASE_ENTRIES[index % BASE_ENTRIES.length];
  return { ...base, id: `${base.id}-${index + 1}`, title: `${base.title} ${index + 1}` };
});

const LIST_COLUMNS: readonly BrowserListColumn[] = [
  { id: 'owner', header: 'Owner', width: '120px' },
  { id: 'dataSource', header: 'Data source' },
  { id: 'modified', header: 'Last modified', width: '140px' },
];

const meta: Meta<typeof Browser> = {
  title: 'Browser/Browser',
  component: Browser,
  decorators: [
    (Story) => (
      <div style={{ height: 640 }}>
        <Story />
      </div>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'Presentational browser shell with search, a grid/list view toggle, client-side paging, ' +
          '`filters`, `sort` and `summary` slots, a replaceable empty state, and a footer with the ' +
          'selection count and Clear selection that only renders when `onConfirmItemsSelection` ' +
          'or `onCancel` is supplied.',
      },
    },
  },
};
export default meta;

type Story = StoryObj<typeof Browser>;

const renderItems = (entries: readonly CatalogEntry[] = BASE_ENTRIES) =>
  entries.map(({ id, title, owner, dataSource, modified }) => (
    <BrowserItem key={id} id={id} title={title} listCells={{ owner, dataSource, modified }}>
      <div style={{ padding: 8, fontSize: 12 }}>
        {dataSource} · {owner}
      </div>
    </BrowserItem>
  ));

const StatefulBrowser = ({
  initialView,
  entries,
  ...props
}: Omit<BrowserProps, 'children'> & {
  initialView: BrowserView;
  entries?: readonly CatalogEntry[];
}) => {
  const [view, setView] = useState<BrowserView>(initialView);
  return (
    <Browser {...props} view={view} onViewChange={setView} listColumns={LIST_COLUMNS}>
      {renderItems(entries)}
    </Browser>
  );
};

const noop = () => undefined;

export const Grid: Story = {
  render: () => <StatefulBrowser initialView="grid" title="Catalog" />,
};

export const List: Story = {
  render: () => <StatefulBrowser initialView="list" title="Catalog" />,
};

/** One item in a tall browser: the card keeps its preset height instead of filling the body. */
export const SingleItem: Story = {
  render: () => (
    <Browser title="Catalog" itemSize="default">
      {renderItems().slice(0, 1)}
    </Browser>
  ),
};

/** Hover a row to see the light hover tint; the selected rows keep readable text on a stronger tint. */
export const ListWithSelectedRows: Story = {
  render: () => (
    <StatefulBrowser
      initialView="list"
      title="Catalog"
      initiallySelectedIds={['costs', 'returns']}
      onConfirmItemsSelection={noop}
      onCancel={noop}
    />
  ),
};

export const WithSortAndSummary: Story = {
  render: () => (
    <StatefulBrowser
      initialView="list"
      title="Catalog"
      sort={
        <select aria-label="Sort by" defaultValue="recent">
          <option value="recent">Recent</option>
          <option value="name">Name</option>
        </select>
      }
      summary={`${BASE_ENTRIES.length} results`}
    />
  ),
};

/**
 * Thirty items over three pages. Picks are kept across pages and searches; Select all in the
 * list header picks the current page only; Clear selection empties every page.
 */
export const PagedPicker: Story = {
  render: () => (
    <StatefulBrowser
      initialView="list"
      title="Add from catalog"
      entries={MANY_ENTRIES}
      pageRangeLabel={({ from, to, total }) => `${from}–${to} of ${total} widgets`}
      selectedCountLabel={(count) => `${count} ${count === 1 ? 'widget' : 'widgets'} selected`}
      confirmButtonLabel="Add"
      onConfirmItemsSelection={noop}
      onCancel={noop}
    />
  ),
};

/** The caller's own empty state, for when its filters or the search leave nothing. */
export const CustomEmptyState: Story = {
  render: () => (
    <Browser
      title="Catalog"
      renderEmptyState={({ searchQuery, clearSearch }) =>
        searchQuery ? (
          <button type="button" onClick={clearSearch}>
            Nothing called “{searchQuery}” here. Show everything
          </button>
        ) : (
          'The catalog is empty'
        )
      }
      onConfirmItemsSelection={noop}
    >
      {[]}
    </Browser>
  ),
};

export const BrowseWithoutFooter: Story = {
  render: () => <StatefulBrowser initialView="grid" title="Browse" />,
};

export const PickerFooterWithCountLabel: Story = {
  render: () => (
    <StatefulBrowser
      initialView="grid"
      title="Add from catalog"
      initiallySelectedIds={['sales', 'traffic']}
      confirmButtonLabel={(count) => `Add ${count} widgets`}
      onConfirmItemsSelection={noop}
      onCancel={noop}
    />
  ),
};
