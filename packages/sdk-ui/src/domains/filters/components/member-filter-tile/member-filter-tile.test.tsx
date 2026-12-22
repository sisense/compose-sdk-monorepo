import { attributeFactory, filterFactory, type MembersFilter } from '@sisense/sdk-data';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setTimeout } from 'timers/promises';
import { expect } from 'vitest';

import * as jaqlAgeRange from '@/__mocks__/data/mock-jaql-age-range.json';
import * as jaqlCategoryId from '@/__mocks__/data/mock-jaql-category-id.json';
import { mockToken, mockUrl, server } from '@/__mocks__/msw';
import * as DM from '@/__test-helpers__/sample-ecommerce';
import type { SisenseContextProviderProps } from '@/index';
import { SisenseContextProvider } from '@/infra/contexts/sisense-context/sisense-context-provider';

import { MemberFilterTile } from './member-filter-tile.js';

const contextProviderProps: SisenseContextProviderProps = {
  url: mockUrl,
  token: mockToken,
  appConfig: {
    queryCacheConfig: { enabled: false },
    trackingConfig: { enabled: false },
  },
};

describe('MemberFilterTile', () => {
  it('should render a MemberFilterTile component', async () => {
    expect.assertions(3);

    // Rendering a MemberFilterTile requires 3 fetches
    server.use(
      http.post('*/api/datasources/:dataSource/jaql', () => HttpResponse.json(jaqlAgeRange)),
    );

    const filterTitle = 'Member Filter Title';
    const filter = filterFactory.members(DM.Commerce.AgeRange, ['0-18', '65+']) as MembersFilter;
    render(
      <SisenseContextProvider {...contextProviderProps}>
        <MemberFilterTile
          title={filterTitle}
          dataSource={'Some datasource'}
          attribute={DM.Commerce.AgeRange}
          filter={filter}
          onChange={() => {}}
        />
      </SisenseContextProvider>,
    );

    expect(await screen.findByText(filterTitle)).toBeInTheDocument();

    await Promise.all(
      filter.members.map(async (member: string) =>
        expect(await screen.findByText(member)).toBeInTheDocument(),
      ),
    );
  });

  it('shows an error box for a calculated dimension once expanded', async () => {
    // A calculated dimension cannot back a filter; the tile shows an error instead of members
    const calcDim = attributeFactory.customFormula('Bucket', "IF([rev] > 1000, 'A', 'B')", {
      rev: DM.Commerce.Revenue,
    });
    const filterTitle = 'Calc Dim Filter';

    render(
      <SisenseContextProvider {...contextProviderProps}>
        <MemberFilterTile
          title={filterTitle}
          dataSource={'Some datasource'}
          attribute={calcDim}
          filter={null}
          onChange={() => {}}
        />
      </SisenseContextProvider>,
    );
    // The members query runs on the first expand; its error box replaces the members list
    fireEvent.click(await screen.findByTestId('expand-collapse-button'));

    expect(await screen.findByLabelText('error-box')).toBeInTheDocument();
  });

  it('should render a MemberFilterTile component with excluded members', async () => {
    expect.assertions(3);

    // Rendering a MemberFilterTile requires 3 fetches
    server.use(
      http.post('*/api/datasources/:dataSource/jaql', () => HttpResponse.json(jaqlAgeRange)),
    );

    const filterTitle = 'Member Filter Title';
    const filter = filterFactory.members(DM.Commerce.AgeRange, ['0-18', '65+'], {
      guid: 'id-123',
      excludeMembers: true,
    }) as MembersFilter;
    render(
      <SisenseContextProvider {...contextProviderProps}>
        <MemberFilterTile
          title={filterTitle}
          dataSource={'Some datasource'}
          attribute={DM.Commerce.AgeRange}
          filter={filter}
          onChange={() => {}}
        />
      </SisenseContextProvider>,
    );

    expect(await screen.findByText(filterTitle)).toBeInTheDocument();

    await Promise.all(
      filter.members.map(async (member: string) =>
        expect(await screen.findByText(member)).toBeInTheDocument(),
      ),
    );
  });

  it('should render a MemberFilterTile component with numeric attribute', async () => {
    expect.assertions(3);

    // Rendering a MemberFilterTile requires 3 fetches
    server.use(
      http.post('*/api/datasources/:dataSource/jaql', () => HttpResponse.json(jaqlCategoryId)),
    );

    const filterTitle = 'Member Filter Title';
    const filter = filterFactory.members(DM.Commerce.CategoryID, ['1', '2']) as MembersFilter;
    render(
      <SisenseContextProvider {...contextProviderProps}>
        <MemberFilterTile
          title={filterTitle}
          dataSource={'Some datasource'}
          attribute={DM.Commerce.CategoryID}
          filter={filter}
          onChange={() => {}}
        />
      </SisenseContextProvider>,
    );

    expect(await screen.findByText(filterTitle)).toBeInTheDocument();

    await Promise.all(
      filter.members.map(async (member: string) =>
        expect(await screen.findByText(member)).toBeInTheDocument(),
      ),
    );
  });

  it('should render a MemberFilterTile component with disabled multiSelection', async () => {
    // Rendering a MemberFilterTile requires 3 fetches
    server.use(
      http.post('*/api/datasources/:dataSource/jaql', () => HttpResponse.json(jaqlAgeRange)),
    );

    const filterTitle = 'Member Filter Title';
    const filter = filterFactory.members(DM.Commerce.AgeRange, ['0-18'], {
      guid: 'id-123',
      enableMultiSelection: false,
    }) as MembersFilter;
    const { container } = render(
      <SisenseContextProvider {...contextProviderProps}>
        <MemberFilterTile
          title={filterTitle}
          dataSource={'Some datasource'}
          attribute={DM.Commerce.AgeRange}
          filter={filter}
          onChange={() => {}}
        />
      </SisenseContextProvider>,
    );

    expect(await screen.findByText(filterTitle)).toBeInTheDocument();

    // open members list
    const arrow = container.querySelector('header svg');
    if (arrow) fireEvent.click(arrow);

    // With allowMissingMembers the list briefly contains only the selected member
    // before JAQL returns. Wait until all queried members are present — asserting
    // radio count too early flakes under CI load (1 instead of all members).
    await waitFor(() => {
      expect(container.querySelectorAll('input[type="radio"]').length).toBe(
        jaqlAgeRange.values.length,
      );
    });

    const radio = container.querySelectorAll('input[type="radio"]');

    // select second radio button
    if (radio[1] && radio[1].parentElement) fireEvent.click(radio[1].parentElement);
    if (arrow) fireEvent.click(arrow);

    // check that only one selected pill is rendered and it is the second one
    const pills = container.querySelectorAll('main button');
    expect(pills.length).toBe(1);
    expect(pills[0].textContent).toBe(jaqlAgeRange.values[1][0].text);
  });

  // Regression test: when the members query fails (e.g. for a
  // cascading filter level whose dimension is missing from the data model), the
  // tile must surface the error gracefully. Two `useCallback` hooks used to be
  // declared *after* an `if (isError) return` early return, so flipping into the
  // error state skipped them and React threw "Rendered fewer hooks than expected".
  // The error is now shown in a contained error box while the tile keeps its header.
  it('should surface the query error in a contained error box without crashing', async () => {
    // Set failed jaql response
    server.use(
      http.post(
        '*/api/datasources/:dataSource/jaql',
        () => new HttpResponse('Internal error', { status: 500 }),
      ),
    );

    const filterTitle = 'Member Filter Title';
    const filter = filterFactory.members(DM.Commerce.AgeRange, ['0-18', '65+']) as MembersFilter;
    render(
      <SisenseContextProvider {...contextProviderProps}>
        <MemberFilterTile
          title={filterTitle}
          dataSource={'Some datasource'}
          attribute={DM.Commerce.AgeRange}
          filter={filter}
          onChange={() => {}}
        />
      </SisenseContextProvider>,
    );
    // The members query runs on the first expand
    fireEvent.click(await screen.findByTestId('expand-collapse-button'));

    // The tile renders a contained error box and keeps its header, rather than
    // crashing (a thrown hooks-order error would replace the whole tile).
    const errorBox = await screen.findByLabelText('error-box');
    expect(screen.getByText(filterTitle)).toBeInTheDocument();

    fireEvent.mouseEnter(errorBox);
    expect(errorBox.textContent ?? '').not.toMatch(/Rendered fewer hooks|early return statement/i);
  });

  it('shows which members apply on a linked tile, and keeps the pills read-only', async () => {
    const onChange = vi.fn();
    const filter = filterFactory.members(DM.Commerce.AgeRange, ['0-18', '65+'], {
      deactivatedMembers: ['65+'],
    }) as MembersFilter;
    render(
      <SisenseContextProvider {...contextProviderProps}>
        <MemberFilterTile
          title="Age Range"
          dataSource={'Some datasource'}
          attribute={DM.Commerce.AgeRange}
          filter={filter}
          onChange={onChange}
          linked
        />
      </SisenseContextProvider>,
    );

    const applied = await screen.findByRole('button', { name: '0-18' });
    const turnedOff = screen.getByRole('button', { name: '65+' });
    expect(getComputedStyle(applied).backgroundColor).not.toBe(
      getComputedStyle(turnedOff).backgroundColor,
    );
    // the tile is inert, so a user's click never reaches the pill
    await expect(userEvent.setup().click(applied)).rejects.toThrow(/pointer-events: none/);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('should not have a delete button by default', () => {
    const filterTitle = 'Member Filter Title';
    const filter = filterFactory.members(DM.Commerce.AgeRange, ['0-18', '65+']) as MembersFilter;
    const { queryByTestId } = render(
      <SisenseContextProvider {...contextProviderProps}>
        <MemberFilterTile
          title={filterTitle}
          dataSource={'Some datasource'}
          attribute={DM.Commerce.AgeRange}
          filter={filter}
          onChange={() => {}}
        />
      </SisenseContextProvider>,
    );
    const deleteButton = queryByTestId('filter-delete-button');
    expect(deleteButton).not.toBeInTheDocument();
  });

  it('should render a MemberFilterTile with delete button', async () => {
    // Rendering a MemberFilterTile requires 3 fetches
    server.use(
      http.post('*/api/datasources/:dataSource/jaql', () => HttpResponse.json(jaqlAgeRange)),
    );
    const filterTitle = 'Member Filter Title';
    const filter = filterFactory.members(DM.Commerce.AgeRange, ['0-18', '65+']) as MembersFilter;
    const { findByTestId } = render(
      <SisenseContextProvider {...contextProviderProps}>
        <MemberFilterTile
          title={filterTitle}
          dataSource={'Some datasource'}
          attribute={DM.Commerce.AgeRange}
          filter={filter}
          onChange={() => {}}
          onDelete={() => {}}
        />
      </SisenseContextProvider>,
    );

    const deleteButton = await findByTestId('filter-delete-button');
    expect(deleteButton).toBeInTheDocument();
  });

  it('should call onDelete when delete button is clicked', async () => {
    // Rendering a MemberFilterTile requires 3 fetches
    server.use(
      http.post('*/api/datasources/:dataSource/jaql', () => HttpResponse.json(jaqlAgeRange)),
    );
    const filterTitle = 'Member Filter Title';
    const filter = filterFactory.members(DM.Commerce.AgeRange, ['0-18', '65+']) as MembersFilter;
    const onDelete = vi.fn();
    const { findByTestId } = render(
      <SisenseContextProvider {...contextProviderProps}>
        <MemberFilterTile
          title={filterTitle}
          dataSource={'Some datasource'}
          attribute={DM.Commerce.AgeRange}
          filter={filter}
          onChange={() => {}}
          onDelete={onDelete}
        />
      </SisenseContextProvider>,
    );

    const deleteButton = await findByTestId('filter-delete-button');
    if (deleteButton) fireEvent.click(deleteButton);

    expect(onDelete).toHaveBeenCalled();
  });

  it('should call "onEdit" when edit button is clicked', async () => {
    // Rendering a MemberFilterTile requires 3 fetches
    server.use(
      http.post('*/api/datasources/:dataSource/jaql', () => HttpResponse.json(jaqlAgeRange)),
    );
    const filterTitle = 'Member Filter Title';
    const filter = filterFactory.members(DM.Commerce.AgeRange, ['0-18', '65+']) as MembersFilter;
    const onEditMock = vi.fn();
    const { findByTestId } = render(
      <SisenseContextProvider {...contextProviderProps}>
        <MemberFilterTile
          title={filterTitle}
          dataSource={'Some datasource'}
          attribute={DM.Commerce.AgeRange}
          filter={filter}
          onChange={() => {}}
          onEdit={onEditMock}
        />
      </SisenseContextProvider>,
    );

    const editButton = await findByTestId('filter-edit-button');
    if (editButton) fireEvent.click(editButton);

    expect(onEditMock).toHaveBeenCalled();
  });

  it('shows menu in tile when lock action is enabled in config', async () => {
    server.use(
      http.post('*/api/datasources/:dataSource/jaql', () => HttpResponse.json(jaqlAgeRange)),
    );
    const filterTitle = 'Member Filter Title';
    const filter = filterFactory.members(DM.Commerce.AgeRange, ['0-18', '65+']) as MembersFilter;
    const config = { actions: { lockFilter: { enabled: true } } };
    render(
      <SisenseContextProvider {...contextProviderProps}>
        <MemberFilterTile
          title={filterTitle}
          dataSource={'Some datasource'}
          attribute={DM.Commerce.AgeRange}
          filter={filter}
          onChange={() => {}}
          config={config}
        />
      </SisenseContextProvider>,
    );
    expect(await screen.findByLabelText('Filter tile menu')).toBeInTheDocument();
  });

  describe('members query', () => {
    let jaqlRequestCount: number;
    beforeEach(() => {
      jaqlRequestCount = 0;
      server.use(
        http.post('*/api/datasources/:dataSource/jaql', () => {
          jaqlRequestCount += 1;
          return HttpResponse.json(jaqlAgeRange);
        }),
      );
    });

    const renderTile = (filter: MembersFilter) =>
      render(
        <SisenseContextProvider {...contextProviderProps}>
          <MemberFilterTile
            title="Age Range"
            dataSource={'Some datasource'}
            attribute={DM.Commerce.AgeRange}
            filter={filter}
            onChange={() => {}}
          />
        </SisenseContextProvider>,
      );

    it('runs on the first expand only and keeps the members afterwards', async () => {
      renderTile(filterFactory.members(DM.Commerce.AgeRange, ['0-18', '65+']) as MembersFilter);

      // The collapsed tile shows the selected members without the query
      expect(await screen.findByText('65+')).toBeInTheDocument();
      await setTimeout(100);
      expect(jaqlRequestCount).toBe(0);

      const expandButton = screen.getByTestId('expand-collapse-button');
      fireEvent.click(expandButton);
      expect(await screen.findByText('19-24')).toBeInTheDocument();

      fireEvent.click(expandButton);
      fireEvent.click(expandButton);
      expect(await screen.findByText('19-24')).toBeInTheDocument();
      await setTimeout(100);
      expect(jaqlRequestCount).toBe(1);
    });

    it('runs on mount for a tile saved as expanded', async () => {
      renderTile(
        filterFactory.members(DM.Commerce.AgeRange, ['0-18'], {
          collapsed: false,
        }) as MembersFilter,
      );

      expect(await screen.findByText('19-24')).toBeInTheDocument();
      expect(jaqlRequestCount).toBe(1);
    });

    it('shows the background filter icon only when the filter has a background filter', async () => {
      const { unmount } = renderTile(
        filterFactory.members(DM.Commerce.AgeRange, ['0-18'], {
          backgroundFilter: filterFactory.members(DM.Commerce.Gender, ['Male']),
        }) as MembersFilter,
      );
      expect(await screen.findByTestId('background-filter-icon')).toBeInTheDocument();
      unmount();

      renderTile(filterFactory.members(DM.Commerce.AgeRange, ['0-18']) as MembersFilter);
      await screen.findByText('0-18');
      expect(screen.queryByTestId('background-filter-icon')).not.toBeInTheDocument();
    });

    it('does not mutate the design options it is given', async () => {
      const tileDesignOptions = { header: { hasBorder: true } };
      render(
        <SisenseContextProvider {...contextProviderProps}>
          <MemberFilterTile
            title="Age Range"
            dataSource={'Some datasource'}
            attribute={DM.Commerce.AgeRange}
            filter={
              filterFactory.members(DM.Commerce.AgeRange, ['0-18'], {
                backgroundFilter: filterFactory.members(DM.Commerce.Gender, ['Male']),
              }) as MembersFilter
            }
            onChange={() => {}}
            tileDesignOptions={tileDesignOptions}
          />
        </SisenseContextProvider>,
      );
      expect(await screen.findByTestId('background-filter-icon')).toBeInTheDocument();
      expect(tileDesignOptions).toEqual({ header: { hasBorder: true } });
    });

    it('lets the caller suppress the background filter icon', async () => {
      render(
        <SisenseContextProvider {...contextProviderProps}>
          <MemberFilterTile
            title="Age Range"
            dataSource={'Some datasource'}
            attribute={DM.Commerce.AgeRange}
            filter={
              filterFactory.members(DM.Commerce.AgeRange, ['0-18'], {
                backgroundFilter: filterFactory.members(DM.Commerce.Gender, ['Male']),
              }) as MembersFilter
            }
            onChange={() => {}}
            tileDesignOptions={{ header: { hasBackgroundFilterIcon: false } }}
          />
        </SisenseContextProvider>,
      );
      await screen.findByText('0-18');
      expect(screen.queryByTestId('background-filter-icon')).not.toBeInTheDocument();
    });
  });
});
