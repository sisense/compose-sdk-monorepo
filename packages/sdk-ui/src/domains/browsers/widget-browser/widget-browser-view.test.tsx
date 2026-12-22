import { type Attribute, filterFactory, measureFactory } from '@sisense/sdk-data';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { MockedSisenseContextProvider } from '@/__test-helpers__';
import * as DM from '@/__test-helpers__/sample-ecommerce';
import type { QueryDefinitionProps } from '@/domains/visualizations/core/query-definition/query-definition';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';
import { Widget } from '@/domains/widgets/components/widget/widget';

import type { WidgetBrowserItemProps, WidgetBrowserViewProps } from './types';
import { WidgetBrowserView } from './widget-browser-view';

vi.mock('@/domains/widgets/components/widget/widget', () => ({
  Widget: vi.fn((props: WidgetProps) => <div data-testid={`widget-${props.id}`} />),
}));

vi.mock('@/domains/visualizations/core/query-definition/query-definition', () => ({
  QueryDefinition: ({ query, overflow, pillSize }: QueryDefinitionProps) => {
    const {
      measures = [],
      dimensions = [],
      filters,
    } = query as {
      measures?: { name: string }[];
      dimensions?: { name: string }[];
      filters?: unknown;
    };
    return (
      <div
        data-testid="query-definition"
        data-overflow={overflow}
        data-pill-size={pillSize}
        data-has-filters={filters !== undefined}
      >
        {[...measures, ...dimensions].map(({ name }) => name).join(' | ')}
      </div>
    );
  },
}));

const ownFilter = filterFactory.members(DM.Category.Category, ['Bikes']);

const chartWidget = (
  id: string,
  title: string,
  extras: Partial<WidgetBrowserItemProps> = {},
): WidgetBrowserItemProps =>
  ({
    id,
    title,
    widgetType: 'chart',
    chartType: 'column',
    dataSource: DM.DataSource,
    dataOptions: {
      category: [DM.Category.Category],
      value: [measureFactory.sum(DM.Commerce.Revenue, 'Total Revenue')],
      breakBy: [],
    },
    filters: [ownFilter],
    ...extras,
  } as WidgetBrowserItemProps);

const ITEMS: readonly WidgetBrowserItemProps[] = [
  chartWidget('sales', 'Sales', {
    dashboardOid: 'd1',
    dashboardTitle: 'Revenue Overview',
    author: 'Ada',
    lastModified: '2025-03-14T09:30:00Z',
  }),
  chartWidget('costs', 'Costs', {
    dashboardOid: 'd1',
    dashboardTitle: 'Revenue Overview',
    author: 'Grace',
    lastModified: '2025-05-02T16:45:00Z',
  }),
  chartWidget('traffic', 'Traffic', { dashboardOid: 'd2', dashboardTitle: 'Web' }),
];

/** Widgets named `Widget 1` … `Widget <count>`. */
const numberedWidgets = (count: number) =>
  Array.from({ length: count }, (_, index) => chartWidget(`w${index + 1}`, `Widget ${index + 1}`));

const renderView = (props: Partial<WidgetBrowserViewProps> = {}) => {
  const onConfirmItemsSelection = vi.fn();
  const onItemSelection = vi.fn();
  render(
    <MockedSisenseContextProvider>
      <WidgetBrowserView
        title="Browse widgets"
        items={ITEMS}
        confirmButtonLabel="Add"
        onConfirmItemsSelection={onConfirmItemsSelection}
        onItemSelection={onItemSelection}
        onCancel={vi.fn()}
        {...props}
      />
    </MockedSisenseContextProvider>,
  );
  return { onConfirmItemsSelection, onItemSelection };
};

const card = (title: string): HTMLElement => {
  const element = screen.getByRole('checkbox', { name: title }).closest('[data-browser-item-id]');
  if (!(element instanceof HTMLElement)) throw new Error(`No card named ${title}`);
  return element;
};

const widgetMock = vi.mocked(Widget);

/** @returns The names of the list's rows, top to bottom. */
const rowNames = () =>
  screen
    .getAllByRole('listitem')
    .map((row) => within(row).getAllByRole('checkbox')[0].getAttribute('aria-label'));

describe('WidgetBrowserView', () => {
  const user = userEvent.setup();

  beforeEach(() => {
    widgetMock.mockClear();
  });

  describe('cards', () => {
    it('shows one card per widget, named by its title', () => {
      renderView();

      expect(screen.getByRole('checkbox', { name: 'Sales' })).toBeInTheDocument();
      expect(screen.getByRole('checkbox', { name: 'Costs' })).toBeInTheDocument();
      expect(screen.getByTestId('widget-traffic')).toBeInTheDocument();
    });

    it("draws the preview from the widget's own props, with its own filters only", () => {
      renderView({ items: [ITEMS[0]] });

      const previewProps = widgetMock.mock.calls[0][0] as WidgetProps & Record<string, unknown>;
      expect(previewProps.filters).toEqual([ownFilter]);
      expect(previewProps).not.toHaveProperty('dashboardOid');
      expect(previewProps).not.toHaveProperty('dashboardTitle');
      expect(previewProps).not.toHaveProperty('author');
      expect(previewProps).not.toHaveProperty('lastModified');
    });

    it('hides the widget header and its click handlers in the preview', () => {
      const onDataPointClick = vi.fn();
      renderView({ items: [chartWidget('sales', 'Sales', { onDataPointClick })] });

      const previewProps = widgetMock.mock.calls[0][0];
      expect(previewProps).toHaveProperty('styleOptions.header.hidden', true);
      expect(previewProps).not.toHaveProperty('onDataPointClick');
    });

    it('shows the measures by the dimensions on one row, then the dashboard and the data source', () => {
      renderView({ items: [ITEMS[0]] });

      const details = within(card('Sales'));
      const pills = details.getByTestId('query-definition');
      expect(pills).toHaveTextContent('Total Revenue | Category');
      expect(pills).toHaveAttribute('data-overflow', 'collapse');
      expect(pills).toHaveAttribute('data-has-filters', 'false');
      expect(details.getByText('Revenue Overview')).toBeInTheDocument();
      expect(details.getByText('Sample ECommerce')).toBeInTheDocument();
    });

    it('picks and unpicks a widget with a click anywhere on its card, and opens nothing', async () => {
      const { onItemSelection } = renderView();

      await user.click(screen.getByTestId('widget-sales'));
      expect(screen.getByRole('checkbox', { name: 'Sales' })).toHaveAttribute(
        'aria-checked',
        'true',
      );
      expect(onItemSelection).toHaveBeenLastCalledWith(ITEMS[0], true);

      await user.click(within(card('Sales')).getByText('Revenue Overview'));
      expect(screen.getByRole('checkbox', { name: 'Sales' })).toHaveAttribute(
        'aria-checked',
        'false',
      );
      expect(onItemSelection).toHaveBeenLastCalledWith(ITEMS[0], false);
      expect(within(card('Sales')).queryByRole('link')).not.toBeInTheDocument();
    });
  });

  describe('selection', () => {
    it('hands back the picked widgets in the order picked', async () => {
      const { onConfirmItemsSelection } = renderView();

      await user.click(screen.getByRole('checkbox', { name: 'Traffic' }));
      await user.click(screen.getByRole('checkbox', { name: 'Sales' }));
      await user.click(screen.getByRole('button', { name: 'Add' }));

      expect(onConfirmItemsSelection).toHaveBeenCalledWith([ITEMS[2], ITEMS[0]]);
    });

    it('tells apart widgets with the same id on different dashboards', async () => {
      const first = chartWidget('same', 'On the first', { dashboardOid: 'a' });
      const second = chartWidget('same', 'On the second', { dashboardOid: 'b' });
      const { onConfirmItemsSelection } = renderView({ items: [first, second] });

      await user.click(screen.getByRole('checkbox', { name: 'On the second' }));
      await user.click(screen.getByRole('button', { name: 'Add' }));

      expect(screen.getByRole('checkbox', { name: 'On the first' })).toHaveAttribute(
        'aria-checked',
        'false',
      );
      expect(onConfirmItemsSelection).toHaveBeenCalledWith([second]);
    });

    it('keeps the picks across pages and searches', async () => {
      const items = numberedWidgets(30);
      const { onConfirmItemsSelection } = renderView({ items });

      await user.click(screen.getByRole('checkbox', { name: 'Widget 2' }));
      await user.click(screen.getByRole('button', { name: 'Next' }));
      await user.click(screen.getByRole('checkbox', { name: 'Widget 14' }));
      await user.type(screen.getByRole('searchbox', { name: 'Search' }), 'Widget 3');
      await user.click(screen.getByRole('checkbox', { name: 'Widget 30' }));

      expect(screen.getByText('3 widgets selected')).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Add' }));
      expect(onConfirmItemsSelection).toHaveBeenCalledWith([items[1], items[13], items[29]]);
    });

    it('counts the picks in widgets', async () => {
      renderView();

      expect(screen.getByText('Nothing selected')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Add' })).toBeDisabled();

      await user.click(screen.getByRole('checkbox', { name: 'Sales' }));
      expect(screen.getByText('1 widget selected')).toBeInTheDocument();

      await user.click(screen.getByRole('checkbox', { name: 'Costs' }));
      expect(screen.getByText('2 widgets selected')).toBeInTheDocument();
    });
  });

  describe('pager', () => {
    it('counts the widgets in its range, 12 to a page at first', () => {
      renderView({ items: numberedWidgets(30) });

      expect(screen.getByText('1–12 of 30 widgets')).toBeInTheDocument();
      expect(screen.getAllByTestId(/^widget-w/)).toHaveLength(12);
    });

    it('reads a single widget as one', () => {
      renderView({ items: numberedWidgets(1) });

      expect(screen.getByText('1–1 of 1 widget')).toBeInTheDocument();
    });
  });

  describe('empty states', () => {
    it('says there are no widgets, and Add stays disabled', () => {
      renderView({ items: [] });

      expect(screen.getByText('No widgets to show')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Add' })).toBeDisabled();
    });

    it('names the search that matched no title, and clears it', async () => {
      renderView();
      const search = screen.getByRole('searchbox', { name: 'Search' });

      await user.type(search, 'revenue');
      expect(screen.getByText('Nothing matches “revenue”')).toBeInTheDocument();

      const clearButtons = screen.getAllByRole('button', { name: 'Clear search' });
      await user.click(clearButtons[clearButtons.length - 1]);
      expect(search).toHaveValue('');
      expect(screen.getByRole('checkbox', { name: 'Sales' })).toBeInTheDocument();
    });

    it('matches a part of a title whatever its case', async () => {
      renderView();

      await user.type(screen.getByRole('searchbox', { name: 'Search' }), 'OST');

      expect(screen.getByRole('checkbox', { name: 'Costs' })).toBeInTheDocument();
      expect(screen.queryByRole('checkbox', { name: 'Sales' })).not.toBeInTheDocument();
    });
  });

  describe('list view', () => {
    it('shows the columns Name, Dimensions, Measures, Dashboard, Data Source, Author and Modified', () => {
      renderView({ view: 'list' });

      for (const name of ['Name', 'Dimensions', 'Measures', 'Dashboard', 'Data Source', 'Author']) {
        expect(screen.getByRole('button', { name })).toBeInTheDocument();
      }
      expect(screen.getByRole('button', { name: 'Modified' })).toBeInTheDocument();
    });

    it("fills a row with the widget's details", () => {
      renderView({ view: 'list', items: [ITEMS[0]] });

      const row = within(screen.getByRole('listitem'));
      expect(row.getByText('Total Revenue')).toBeInTheDocument();
      expect(row.getByText('Category')).toBeInTheDocument();
      expect(row.getByText('Revenue Overview')).toBeInTheDocument();
      expect(row.getByText('Sample ECommerce')).toBeInTheDocument();
      expect(row.getByText('Ada')).toBeInTheDocument();
      expect(row.getByText('Mar 14, 2025')).toBeInTheDocument();
    });

    it('sorts the rows by a column, and the other way round on a second click', async () => {
      renderView({ view: 'list' });
      expect(rowNames()).toEqual(['Sales', 'Costs', 'Traffic']);

      await user.click(screen.getByRole('button', { name: 'Name' }));
      expect(rowNames()).toEqual(['Costs', 'Sales', 'Traffic']);

      await user.click(screen.getByRole('button', { name: 'Name sorted ascending' }));
      expect(rowNames()).toEqual(['Traffic', 'Sales', 'Costs']);
    });

    it('sorts by Modified starting with the newest, widgets without a date last', async () => {
      renderView({ view: 'list' });

      await user.click(screen.getByRole('button', { name: 'Modified' }));

      expect(rowNames()).toEqual(['Costs', 'Sales', 'Traffic']);
    });

    it('sorts by Dimensions both ways, widgets without dimensions last', async () => {
      const withCategories = (id: string, title: string, category: Attribute[]) =>
        chartWidget(id, title, {
          dataOptions: {
            category,
            value: [measureFactory.sum(DM.Commerce.Revenue, 'Total Revenue')],
            breakBy: [],
          },
        });
      renderView({
        view: 'list',
        items: [
          withCategories('alpha', 'Alpha', [DM.Category.Category]),
          withCategories('beta', 'Beta', []),
          withCategories('gamma', 'Gamma', [DM.Brand.Brand]),
        ],
      });

      await user.click(screen.getByRole('button', { name: 'Dimensions' }));
      expect(rowNames()).toEqual(['Gamma', 'Alpha', 'Beta']);

      await user.click(screen.getByRole('button', { name: 'Dimensions sorted ascending' }));
      expect(rowNames()).toEqual(['Alpha', 'Gamma', 'Beta']);
    });

    it('keeps the picks when the order changes', async () => {
      renderView({ view: 'list' });

      await user.click(screen.getByRole('checkbox', { name: 'Traffic' }));
      await user.click(screen.getByRole('button', { name: 'Name' }));

      expect(screen.getByRole('checkbox', { name: 'Traffic' })).toHaveAttribute(
        'aria-checked',
        'true',
      );
    });

    it('lets every column be resized', () => {
      renderView({ view: 'list' });

      expect(screen.getAllByRole('separator')).toHaveLength(7);
      expect(
        screen.getByRole('separator', { name: 'Resize the Dimensions column' }),
      ).toBeInTheDocument();
    });

    it('picks a widget with a click anywhere on its row', async () => {
      renderView({ view: 'list' });

      await user.click(screen.getAllByText('Revenue Overview')[0]);

      expect(screen.getByRole('checkbox', { name: 'Sales' })).toHaveAttribute(
        'aria-checked',
        'true',
      );
    });
  });

  describe('toolbar', () => {
    const filter = (name: string) => screen.getByRole('combobox', { name });
    const pickInFilter = async (name: string, value: string) => {
      await user.click(filter(name));
      await user.click(screen.getByRole('option', { name: value }));
      await user.keyboard('{Escape}');
    };
    const listedValues = (name: string) =>
      within(screen.getByRole('listbox', { name }))
        .getAllByRole('option')
        .map((option) => option.textContent);
    const cardNames = () =>
      screen
        .queryAllByRole('checkbox')
        .map((box) => box.getAttribute('aria-label'))
        .filter((name) => name !== 'Select all on this page');

    it('holds the search, the five filters, the sort and the view switch', () => {
      renderView();

      expect(screen.getByRole('searchbox', { name: 'Search' })).toBeInTheDocument();
      for (const name of ['Data source', 'Dashboard', 'Widget type', 'Chart type', 'Author']) {
        expect(filter(name)).toBeInTheDocument();
      }
      expect(filter('Sort by: Recent')).toBeInTheDocument();
      expect(screen.getByRole('group', { name: 'View' })).toBeInTheDocument();
    });

    it("offers each filter's values from the widgets, in their own words", async () => {
      renderView();

      await user.click(filter('Dashboard'));
      expect(listedValues('Dashboard')).toEqual(['Revenue Overview', 'Web']);
      await user.keyboard('{Escape}');

      await user.click(filter('Chart type'));
      expect(screen.getByRole('option', { name: 'Column' })).toBeInTheDocument();
    });

    it('shows only the widgets that pass every filter', async () => {
      renderView();

      await pickInFilter('Dashboard', 'Revenue Overview');
      expect(cardNames()).toEqual(['Sales', 'Costs']);

      await pickInFilter('Author', 'Grace');
      expect(cardNames()).toEqual(['Costs']);
      expect(filter('Dashboard (1)')).toBeInTheDocument();
    });

    it('keeps the picks hidden by a filter, and hands them back', async () => {
      const { onConfirmItemsSelection } = renderView();

      await user.click(screen.getByRole('checkbox', { name: 'Sales' }));
      await pickInFilter('Dashboard', 'Web');
      await user.click(screen.getByRole('checkbox', { name: 'Traffic' }));

      expect(screen.queryByRole('checkbox', { name: 'Sales' })).not.toBeInTheDocument();
      expect(screen.getByText('2 widgets selected')).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Add' }));
      expect(onConfirmItemsSelection).toHaveBeenCalledWith([ITEMS[0], ITEMS[2]]);
    });

    it('says when the filters leave no widget, and Clear filters brings them back', async () => {
      renderView();

      await pickInFilter('Author', 'Ada');
      await pickInFilter('Dashboard', 'Web');
      expect(screen.getByText('No widgets fit these filters')).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: 'Clear filters' }));
      expect(cardNames()).toEqual(['Sales', 'Costs', 'Traffic']);
      expect(filter('Author')).toBeInTheDocument();
      expect(filter('Dashboard')).toBeInTheDocument();
    });

    it('shows Chart type only while the widget types picked include charts', async () => {
      const notes = {
        id: 'notes',
        title: 'Notes',
        widgetType: 'text',
        styleOptions: { html: '<p>Notes</p>', vAlign: 'valign-top', bgColor: '#fff' },
        dashboardOid: 'd2',
        dashboardTitle: 'Web',
      } as WidgetBrowserItemProps;
      renderView({ items: [...ITEMS, notes] });

      await pickInFilter('Chart type', 'Column');
      expect(cardNames()).toEqual(['Sales', 'Costs', 'Traffic']);

      await pickInFilter('Widget type', 'Text');
      expect(screen.queryByRole('combobox', { name: /Chart type/ })).not.toBeInTheDocument();
      expect(cardNames()).toEqual(['Notes']);

      await pickInFilter('Widget type (1)', 'Chart');
      expect(filter('Chart type')).toBeInTheDocument();
    });

    describe('filterOptions', () => {
      it('hides a filter', () => {
        renderView({ filterOptions: { owner: { hidden: true }, chartType: { hidden: true } } });

        expect(screen.queryByRole('combobox', { name: 'Author' })).not.toBeInTheDocument();
        expect(screen.queryByRole('combobox', { name: 'Chart type' })).not.toBeInTheDocument();
        expect(filter('Dashboard')).toBeInTheDocument();
      });

      it('starts a filter on its values, which the user can change', async () => {
        renderView({ filterOptions: { dashboard: { defaultValue: ['d2'] } } });

        expect(cardNames()).toEqual(['Traffic']);
        await user.click(screen.getByRole('button', { name: 'Clear Dashboard' }));
        expect(cardNames()).toEqual(['Sales', 'Costs', 'Traffic']);
      });

      it('locks a filter on its values, and the others offer only what it lets through', async () => {
        renderView({ filterOptions: { owner: { defaultValue: ['Ada'], disabled: true } } });

        expect(cardNames()).toEqual(['Sales']);
        expect(filter('Author (1)')).toHaveAttribute('aria-disabled', 'true');
        expect(screen.queryByRole('button', { name: 'Clear Author' })).not.toBeInTheDocument();

        await user.click(filter('Dashboard'));
        expect(listedValues('Dashboard')).toEqual(['Revenue Overview']);
      });

      it('names a starting widget type no widget has in words', async () => {
        renderView({ filterOptions: { widgetType: { defaultValue: ['pivot'] } } });

        await user.click(filter('Widget type (1)'));
        expect(listedValues('Widget type')).toContain('Pivot table');
      });

      it('names a picked dashboard by its title when a locked filter rules its widgets out', async () => {
        renderView({
          filterOptions: {
            owner: { defaultValue: ['Ada'], disabled: true },
            dashboard: { defaultValue: ['d2'] },
          },
        });

        await user.click(filter('Dashboard (1)'));
        expect(listedValues('Dashboard')).toEqual(['Revenue Overview', 'Web']);
      });

      it('says there are no widgets, not that the filters fit none, when there are none', () => {
        renderView({ items: [], filterOptions: { owner: { defaultValue: ['Ada'] } } });

        expect(screen.getByText('No widgets to show')).toBeInTheDocument();
        expect(screen.queryByText('No widgets fit these filters')).not.toBeInTheDocument();
      });

      it('keeps a hidden filter narrowing the widgets when another one is cleared', async () => {
        renderView({ filterOptions: { dashboard: { hidden: true, defaultValue: ['d1'] } } });
        expect(cardNames()).toEqual(['Sales', 'Costs']);

        await pickInFilter('Author', 'Grace');
        expect(cardNames()).toEqual(['Costs']);

        await user.click(screen.getByRole('button', { name: 'Clear Author' }));
        expect(cardNames()).toEqual(['Sales', 'Costs']);
      });
    });

    describe('sort', () => {
      const pickSort = async (current: string, order: string) => {
        await user.click(filter(`Sort by: ${current}`));
        await user.click(screen.getByRole('option', { name: order }));
      };

      it('orders the widgets, and turns the order round when it is picked again', async () => {
        renderView({ view: 'list' });

        await pickSort('Recent', 'Name');
        expect(rowNames()).toEqual(['Costs', 'Sales', 'Traffic']);
        expect(screen.getByRole('button', { name: 'Name sorted ascending' })).toBeInTheDocument();

        await pickSort('Name', 'Name');
        expect(rowNames()).toEqual(['Traffic', 'Sales', 'Costs']);

        await pickSort('Name', 'Recent');
        expect(rowNames()).toEqual(['Sales', 'Costs', 'Traffic']);
      });

      it('starts Last modified with the newest', async () => {
        renderView({ view: 'list' });

        await pickSort('Recent', 'Last modified');

        expect(rowNames()).toEqual(['Costs', 'Sales', 'Traffic']);
      });

      it('follows an order picked from a column header', async () => {
        renderView({ view: 'list' });

        await user.click(screen.getByRole('button', { name: 'Author' }));
        expect(filter('Sort by: Author')).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Dimensions' }));
        expect(filter('Sort by: Dimensions')).toBeInTheDocument();
      });

      it('orders the cards of the gallery too', async () => {
        renderView();

        await pickSort('Recent', 'Name');

        expect(cardNames()).toEqual(['Costs', 'Sales', 'Traffic']);
      });
    });
  });
});
