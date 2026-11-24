import { useState } from 'react';

import { type Filter, filterFactory, type LevelAttribute } from '@sisense/sdk-data';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { setTimeout } from 'timers/promises';

import * as jaqlDates from '@/__mocks__/data/mock-jaql-dates.json';
import { mockToken, mockUrl, server } from '@/__mocks__/msw';
import { setup } from '@/__test-helpers__';
import * as DM from '@/__test-helpers__/sample-ecommerce';
import { cloneFilterAndSetCollapsed } from '@/domains/filters/shared/filter-tile-collapsed';
import { SisenseContextProvider } from '@/infra/contexts/sisense-context/sisense-context-provider';

import { DateRangeFilterTile } from './date-range-filter-tile.js';

// The date limits load on the first expand; a loaded CI runner can exceed the 1 s default wait
const QUERY_WAIT = { timeout: 3000 };

describe('DateRangeFilterTile', () => {
  it.skip('should render DateRangeFilterTile', async () => {
    expect.assertions(2);

    server.use(http.post('*/api/datasources/:dataSource/jaql', () => HttpResponse.json(jaqlDates)));

    const dateRangeFilter = filterFactory.dateRange(DM.Commerce.Date.Years);

    const { container } = render(
      <SisenseContextProvider
        url={mockUrl}
        token={mockToken}
        appConfig={{ trackingConfig: { enabled: false } }}
      >
        <DateRangeFilterTile
          title="Date Range"
          dataSource={DM.DataSource}
          attribute={DM.Commerce.Date.Years}
          filter={dateRangeFilter}
          onChange={() => {}}
        />
      </SisenseContextProvider>,
    );

    expect(await screen.findByText('2009-01-01')).toBeInTheDocument();

    const dateButton = container.querySelector('.h-button') || container;
    fireEvent.click(dateButton);
    // TODO: fix unstable snapshot of complete DOM, rewrite test for stable validation
    expect(dateButton).toMatchSnapshot();
  });

  it('should render a DateRangeFilterTile component with jaql error', async () => {
    expect.assertions(1);

    // Set failed jaql response
    server.use(
      http.post(
        '*/api/datasources/:dataSource/jaql',
        () => new HttpResponse('Internal error', { status: 500 }),
      ),
    );

    const dateRangeFilter = filterFactory.dateRange(DM.Commerce.Date.Years);

    const { findByLabelText, findByText } = render(
      <SisenseContextProvider
        url={mockUrl}
        token={mockToken}
        appConfig={{ trackingConfig: { enabled: false } }}
      >
        <DateRangeFilterTile
          title="Date Range"
          dataSource={DM.DataSource}
          attribute={DM.Commerce.Date.Years}
          filter={dateRangeFilter}
          onChange={() => {}}
        />
      </SisenseContextProvider>,
    );

    const errorBoxContainer = await findByLabelText('error-box', {}, QUERY_WAIT);
    fireEvent.mouseEnter(errorBoxContainer);
    const errorBoxText = await findByText(/Error/);

    expect(errorBoxText).toBeTruthy();
  });

  it('should render a tiled version of DateRangeFilterTile', async () => {
    expect.assertions(2);

    server.use(http.post('*/api/datasources/:dataSource/jaql', () => HttpResponse.json(jaqlDates)));

    const dateRangeFilter = filterFactory.dateRange(DM.Commerce.Date.Years, '2009-01-01');

    render(
      <SisenseContextProvider
        url={mockUrl}
        token={mockToken}
        appConfig={{ trackingConfig: { enabled: false } }}
      >
        <DateRangeFilterTile
          title="Date Range"
          dataSource={DM.DataSource}
          attribute={DM.Commerce.Date.Years}
          filter={dateRangeFilter}
          onChange={() => {}}
          tiled
        />
      </SisenseContextProvider>,
    );

    expect(await screen.findByText('From 2009-01-01')).toBeInTheDocument();

    const expandFilterButton = screen.getByLabelText('arrow-down');
    fireEvent.click(expandFilterButton);
    expect(await screen.findByLabelText('date range filter', {}, QUERY_WAIT)).toBeInTheDocument();
  });

  it('starts from the saved expand state and reports toggles through onChange', async () => {
    server.use(http.post('*/api/datasources/:dataSource/jaql', () => HttpResponse.json(jaqlDates)));
    const onChange = vi.fn();
    const dateRangeFilter = cloneFilterAndSetCollapsed(
      filterFactory.dateRange(DM.Commerce.Date.Years, '2009-01-01'),
      false,
    );

    const { user } = setup(
      <SisenseContextProvider
        url={mockUrl}
        token={mockToken}
        appConfig={{ trackingConfig: { enabled: false } }}
      >
        <DateRangeFilterTile
          title="Date Range"
          dataSource={DM.DataSource}
          attribute={DM.Commerce.Date.Years}
          filter={dateRangeFilter}
          onChange={onChange}
          tiled
        />
      </SisenseContextProvider>,
    );
    expect(await screen.findByLabelText('date range filter', {}, QUERY_WAIT)).toBeInTheDocument();

    await user.click(screen.getByLabelText('arrow-down'));

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ config: expect.objectContaining({ collapsed: true }) }),
    );
  });

  it('queries the date limits on the first expand only, also when fed back a cloned filter', async () => {
    let jaqlRequestCount = 0;
    server.use(
      http.post('*/api/datasources/:dataSource/jaql', () => {
        jaqlRequestCount += 1;
        return HttpResponse.json(jaqlDates);
      }),
    );
    // Feeds every change back like a dashboard does: each toggle hands the tile a deep clone
    const ControlledTile = () => {
      const [filter, setFilter] = useState<Filter>(
        filterFactory.dateRange(DM.Commerce.Date.Years, '2009-01-01'),
      );
      return (
        <DateRangeFilterTile
          title="Date Range"
          dataSource={DM.DataSource}
          attribute={filter.attribute as LevelAttribute}
          filter={filter}
          onChange={setFilter}
          tiled
        />
      );
    };

    render(
      <SisenseContextProvider
        url={mockUrl}
        token={mockToken}
        appConfig={{ trackingConfig: { enabled: false } }}
      >
        <ControlledTile />
      </SisenseContextProvider>,
    );

    expect(await screen.findByText('From 2009-01-01')).toBeInTheDocument();
    await setTimeout(100);
    expect(jaqlRequestCount).toBe(0);

    const expandButton = screen.getByTestId('expand-collapse-button');
    fireEvent.click(expandButton);
    expect(await screen.findByLabelText('date range filter', {}, QUERY_WAIT)).toBeInTheDocument();

    fireEvent.click(expandButton);
    fireEvent.click(expandButton);
    expect(await screen.findByLabelText('date range filter')).toBeInTheDocument();
    await setTimeout(100);
    expect(jaqlRequestCount).toBe(1);
  });

  it('shows a loader, not the collapsed text, while the first expand loads the date limits', async () => {
    let receiveRequest: () => void = () => undefined;
    const requestReceived = new Promise<void>((resolve) => {
      receiveRequest = resolve;
    });
    let releaseResponse: () => void = () => undefined;
    const responseReleased = new Promise<void>((resolve) => {
      releaseResponse = resolve;
    });
    server.use(
      http.post('*/api/datasources/:dataSource/jaql', async () => {
        receiveRequest();
        await responseReleased;
        return HttpResponse.json(jaqlDates);
      }),
    );

    render(
      <SisenseContextProvider
        url={mockUrl}
        token={mockToken}
        appConfig={{ trackingConfig: { enabled: false } }}
      >
        <DateRangeFilterTile
          title="Date Range"
          dataSource={DM.DataSource}
          attribute={DM.Commerce.Date.Years}
          filter={filterFactory.dateRange(DM.Commerce.Date.Years, '2009-01-01')}
          onChange={() => {}}
          tiled
        />
      </SisenseContextProvider>,
    );
    expect(await screen.findByText('From 2009-01-01')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('expand-collapse-button'));
    // The date limits query is in flight and held until released
    await requestReceived;
    expect(screen.queryByText('From 2009-01-01')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('date range filter')).not.toBeInTheDocument();

    releaseResponse();
    expect(await screen.findByLabelText('date range filter', {}, QUERY_WAIT)).toBeInTheDocument();
  });

  it('queries the date limits again when the attribute changes', async () => {
    const requestedLevels: string[] = [];
    server.use(
      http.post('*/api/datasources/:dataSource/jaql', async ({ request }) => {
        const body = (await request.json()) as { metadata: { jaql: { level: string } }[] };
        requestedLevels.push(body.metadata[0].jaql.level);
        return HttpResponse.json(jaqlDates);
      }),
    );
    const appConfig = { trackingConfig: { enabled: false } };
    const renderTile = (attribute: LevelAttribute) => (
      <SisenseContextProvider url={mockUrl} token={mockToken} appConfig={appConfig}>
        <DateRangeFilterTile
          title="Date Range"
          dataSource={DM.DataSource}
          attribute={attribute}
          filter={cloneFilterAndSetCollapsed(
            filterFactory.dateRange(attribute, '2009-01-01'),
            false,
          )}
          onChange={() => {}}
          tiled
        />
      </SisenseContextProvider>
    );

    const { rerender } = render(renderTile(DM.Commerce.Date.Years));
    await waitFor(() => expect(requestedLevels).toEqual(['years']));

    rerender(renderTile(DM.Commerce.Date.Months));
    await waitFor(() => expect(requestedLevels).toEqual(['years', 'months']));
  });

  it('should not have delete button in tiled mode by default', () => {
    server.use(http.post('*/api/datasources/:dataSource/jaql', () => HttpResponse.json(jaqlDates)));

    const dateRangeFilter = filterFactory.dateRange(DM.Commerce.Date.Years, '2009-01-01');

    const { queryByTestId } = render(
      <SisenseContextProvider
        url={mockUrl}
        token={mockToken}
        appConfig={{ trackingConfig: { enabled: false } }}
      >
        <DateRangeFilterTile
          title="Date Range"
          dataSource={DM.DataSource}
          attribute={DM.Commerce.Date.Years}
          filter={dateRangeFilter}
          onChange={() => {}}
          tiled={true}
        />
      </SisenseContextProvider>,
    );
    const deleteButton = queryByTestId('filter-delete-button');
    expect(deleteButton).not.toBeInTheDocument();
  });

  it('should have delete button in tiled mode if onDelete is provided', async () => {
    server.use(http.post('*/api/datasources/:dataSource/jaql', () => HttpResponse.json(jaqlDates)));

    const dateRangeFilter = filterFactory.dateRange(DM.Commerce.Date.Years, '2009-01-01');

    const { findByTestId } = render(
      <SisenseContextProvider
        url={mockUrl}
        token={mockToken}
        appConfig={{ trackingConfig: { enabled: false } }}
      >
        <DateRangeFilterTile
          title="Date Range"
          attribute={DM.Commerce.Date.Years}
          dataSource={DM.DataSource}
          filter={dateRangeFilter}
          onChange={() => {}}
          onDelete={() => {}}
          tiled={true}
        />
      </SisenseContextProvider>,
    );
    const deleteButton = await findByTestId('filter-delete-button');
    expect(deleteButton).toBeInTheDocument();
  });

  it('should execute onDelete callback when delete button is clicked', async () => {
    server.use(http.post('*/api/datasources/:dataSource/jaql', () => HttpResponse.json(jaqlDates)));

    const dateRangeFilter = filterFactory.dateRange(DM.Commerce.Date.Years, '2009-01-01');

    const onDelete = vi.fn();
    const { findByTestId } = render(
      <SisenseContextProvider
        url={mockUrl}
        token={mockToken}
        appConfig={{ trackingConfig: { enabled: false } }}
      >
        <DateRangeFilterTile
          title="Date Range"
          attribute={DM.Commerce.Date.Years}
          dataSource={DM.DataSource}
          filter={dateRangeFilter}
          onChange={() => {}}
          onDelete={onDelete}
          tiled={true}
        />
      </SisenseContextProvider>,
    );
    const deleteButton = await findByTestId('filter-delete-button');
    fireEvent.click(deleteButton);
    expect(onDelete).toHaveBeenCalled();
  });

  it('should execute "onEdit" callback when edit button is clicked', async () => {
    server.use(http.post('*/api/datasources/:dataSource/jaql', () => HttpResponse.json(jaqlDates)));

    const dateRangeFilter = filterFactory.dateRange(DM.Commerce.Date.Years, '2009-01-01');

    const onEditMock = vi.fn();
    const { findByTestId } = render(
      <SisenseContextProvider
        url={mockUrl}
        token={mockToken}
        appConfig={{ trackingConfig: { enabled: false } }}
      >
        <DateRangeFilterTile
          title="Date Range"
          attribute={DM.Commerce.Date.Years}
          dataSource={DM.DataSource}
          filter={dateRangeFilter}
          onChange={() => {}}
          onEdit={onEditMock}
          tiled={true}
        />
      </SisenseContextProvider>,
    );
    const editButton = await findByTestId('filter-edit-button');
    fireEvent.click(editButton);
    expect(onEditMock).toHaveBeenCalled();
  });

  it('shows menu in tile when lock action is enabled in config', async () => {
    server.use(http.post('*/api/datasources/:dataSource/jaql', () => HttpResponse.json(jaqlDates)));

    const dateRangeFilter = filterFactory.dateRange(DM.Commerce.Date.Years, '2009-01-01');
    const config = { actions: { lockFilter: { enabled: true } } };

    render(
      <SisenseContextProvider
        url={mockUrl}
        token={mockToken}
        appConfig={{ trackingConfig: { enabled: false } }}
      >
        <DateRangeFilterTile
          title="Date Range"
          attribute={DM.Commerce.Date.Years}
          dataSource={DM.DataSource}
          filter={dateRangeFilter}
          onChange={() => {}}
          tiled
          config={config}
        />
      </SisenseContextProvider>,
    );

    expect(await screen.findByLabelText('Filter tile menu')).toBeInTheDocument();
  });

  it('renders linked indicator and disables controls when linked to a FilterWidget', async () => {
    server.use(http.post('*/api/datasources/:dataSource/jaql', () => HttpResponse.json(jaqlDates)));

    const dateRangeFilter = filterFactory.dateRange(DM.Commerce.Date.Years, '2009-01-01');

    render(
      <SisenseContextProvider
        url={mockUrl}
        token={mockToken}
        appConfig={{ trackingConfig: { enabled: false } }}
      >
        <DateRangeFilterTile
          title="Date Range"
          attribute={DM.Commerce.Date.Years}
          dataSource={DM.DataSource}
          filter={dateRangeFilter}
          onChange={() => {}}
          onDelete={vi.fn()}
          tiled
          linked
        />
      </SisenseContextProvider>,
    );

    expect(await screen.findByTestId('filter-tile-linked-indicator')).toBeInTheDocument();
    expect(screen.getByTestId('filter-delete-button')).toBeDisabled();
    expect(screen.getByRole('switch', { name: 'Enable/disable filter' })).toBeDisabled();
    // The expand toggle is disabled too — a linked tile can never reach its own editable
    // From/To buttons through the collapsed display in this arrangement (vertical, gated by
    // `FilterTileContainer`'s own `disabled={linked}` on the arrow). The non-tiled branch
    // below has no such gate, which is what the next test exercises instead.
    expect(screen.getByRole('button', { name: 'arrow-down' })).toBeDisabled();
  });

  it('disables the editable From/To buttons when linked to a FilterWidget (non-tiled — no collapse gate)', async () => {
    server.use(http.post('*/api/datasources/:dataSource/jaql', () => HttpResponse.json(jaqlDates)));

    const dateRangeFilter = filterFactory.dateRange(DM.Commerce.Date.Years, '2009-01-01');

    render(
      <SisenseContextProvider
        url={mockUrl}
        token={mockToken}
        appConfig={{ trackingConfig: { enabled: false } }}
      >
        <DateRangeFilterTile
          title="Date Range"
          attribute={DM.Commerce.Date.Years}
          dataSource={DM.DataSource}
          filter={dateRangeFilter}
          onChange={() => {}}
          linked
        />
      </SisenseContextProvider>,
    );

    // CodeRabbit review finding: this branch renders straight to `EditableDateRangeFilter`
    // with no `FilterTileContainer` collapse gate in front of it, so it was the one place a
    // linked filter's date buttons stayed genuinely reachable and clickable.
    const dateButtons = await screen.findAllByLabelText('DateRangeFieldButton');
    expect(dateButtons).toHaveLength(2);
    dateButtons.forEach((button) => expect(button).toBeDisabled());
  });
});
