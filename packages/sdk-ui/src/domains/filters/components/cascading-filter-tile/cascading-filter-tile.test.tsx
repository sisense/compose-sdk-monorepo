import type { CascadingFilter, Filter, MembersFilter } from '@sisense/sdk-data';
import { createFilterFromJaql, filterFactory, isCascadingFilter } from '@sisense/sdk-data';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setTimeout } from 'timers/promises';

import * as jaqlAgeRange from '@/__mocks__/data/mock-jaql-age-range.json';
import { mockToken, mockUrl, server } from '@/__mocks__/msw';
import * as DM from '@/__test-helpers__/sample-ecommerce';
import type { SisenseContextProviderProps } from '@/index';
import { SisenseContextProvider } from '@/infra/contexts/sisense-context/sisense-context-provider';

import { CascadingFilterTile } from './cascading-filter-tile.js';

const contextProviderProps: SisenseContextProviderProps = {
  url: mockUrl,
  token: mockToken,
  defaultDataSource: 'Sample ECommerce',
  appConfig: {
    queryCacheConfig: { enabled: false },
    trackingConfig: { enabled: false },
  },
};

describe('CascadingFilterTile', () => {
  let cascadingFilter: Filter;
  beforeEach(() => {
    server.resetHandlers();
    server.use(
      http.post('*/api/datasources/:dataSource/jaql', () => HttpResponse.json(jaqlAgeRange)),
    );
    const topFilter = filterFactory.members(DM.Commerce.Gender, ['Unspecified']);
    const bottomFilter = filterFactory.members(DM.Commerce.AgeRange, ['0-18']);

    cascadingFilter = filterFactory.cascading([topFilter, bottomFilter]);
  });
  it('should render a CascadingFilterTile component', async () => {
    server.use(
      http.post('*/api/datasources/:dataSource/jaql', () => HttpResponse.json(jaqlAgeRange)),
    );

    if (!isCascadingFilter(cascadingFilter)) {
      throw new Error('Expected cascading filter');
    }

    render(
      <SisenseContextProvider {...contextProviderProps}>
        <CascadingFilterTile filter={cascadingFilter} onChange={() => {}} />
      </SisenseContextProvider>,
    );

    await setTimeout(200);

    await Promise.all(
      cascadingFilter.filters.map(async (filter) =>
        expect(await screen.findByText(filter.attribute.title)).toBeInTheDocument(),
      ),
    );
  });

  it('should render a locked CascadingFilterTile component', async () => {
    server.use(
      http.post('*/api/datasources/:dataSource/jaql', () => HttpResponse.json(jaqlAgeRange)),
    );

    const config = { locked: true };
    const topFilter = filterFactory.members(DM.Commerce.Gender, ['Unspecified'], {
      ...config,
      guid: 'member1',
    });
    const bottomFilter = filterFactory.members(DM.Commerce.AgeRange, ['0-18'], {
      ...config,
      guid: 'member2',
    });
    const lockedCascadingFilter = filterFactory.cascading([topFilter, bottomFilter], {
      ...config,
      guid: 'cascading1',
    });

    if (!isCascadingFilter(cascadingFilter)) {
      throw new Error('Expected cascading filter');
    }

    const { container } = render(
      <SisenseContextProvider {...contextProviderProps}>
        <CascadingFilterTile filter={lockedCascadingFilter} onChange={() => {}} />
      </SisenseContextProvider>,
    );

    await setTimeout(200);

    await Promise.all(
      cascadingFilter.filters.map(async (filter) =>
        expect(await screen.findByText(filter.attribute.title)).toBeInTheDocument(),
      ),
    );
    expect(container).toMatchSnapshot();
  });

  it('should be able to disable whole cascading filter', async () => {
    let updatedFilter: CascadingFilter | undefined;
    render(
      <SisenseContextProvider {...contextProviderProps}>
        <CascadingFilterTile
          filter={cascadingFilter}
          onChange={(newCascadingFilter) => {
            updatedFilter = newCascadingFilter as CascadingFilter;
          }}
        />
      </SisenseContextProvider>,
    );

    // disable filter with toggle
    const toggle = await screen.findByRole('switch');
    toggle.click();
    // check if cascading filter and all internal filters are disabled
    expect(updatedFilter && updatedFilter.config.disabled).toBe(true);
    updatedFilter?.filters.forEach((filter) => {
      expect(filter.config.disabled).toBe(true);
    });
  });

  it('keeps the lower levels when a level is expanded', async () => {
    const fusionLevel = (column: string, member: string) =>
      createFilterFromJaql(
        {
          table: 'Commerce',
          column,
          dim: `[Commerce.${column}]`,
          datatype: 'text',
          title: column,
          filter: { members: [member] },
          collapsed: true,
        },
        column,
      );
    const fusionCascadingFilter = filterFactory.cascading([
      fusionLevel('Gender', 'Unspecified'),
      fusionLevel('Age Range', '0-18'),
    ]);
    let updatedFilter: CascadingFilter | undefined;
    render(
      <SisenseContextProvider {...contextProviderProps}>
        <CascadingFilterTile
          filter={fusionCascadingFilter}
          onChange={(newCascadingFilter) => {
            updatedFilter = newCascadingFilter as CascadingFilter;
          }}
        />
      </SisenseContextProvider>,
    );

    const [topExpandButton] = await screen.findAllByTestId('expand-collapse-button');
    await userEvent.click(topExpandButton);

    const [topLevel, bottomLevel] = (updatedFilter?.filters ?? []) as MembersFilter[];
    expect(topLevel.config.collapsed).toBe(false);
    expect(bottomLevel.members).toEqual(['0-18']);
  });

  it('queries the members of a level once that level is expanded', async () => {
    let jaqlRequestCount = 0;
    server.use(
      http.post('*/api/datasources/:dataSource/jaql', () => {
        jaqlRequestCount += 1;
        return HttpResponse.json(jaqlAgeRange);
      }),
    );
    render(
      <SisenseContextProvider {...contextProviderProps}>
        <CascadingFilterTile filter={cascadingFilter} onChange={() => {}} />
      </SisenseContextProvider>,
    );

    const [topExpandButton] = await screen.findAllByTestId('expand-collapse-button');
    await setTimeout(100);
    expect(jaqlRequestCount).toBe(0);

    await userEvent.click(topExpandButton);
    expect(await screen.findByText('19-24')).toBeInTheDocument();
    expect(jaqlRequestCount).toBe(1);
  });

  it('shows menu in tile when lock action is enabled in config', async () => {
    const config = { actions: { lockFilter: { enabled: true } } };
    render(
      <SisenseContextProvider {...contextProviderProps}>
        <CascadingFilterTile filter={cascadingFilter} onChange={() => {}} config={config} />
      </SisenseContextProvider>,
    );

    await setTimeout(200);

    const menuButtons = await screen.findAllByLabelText('Filter tile menu');
    expect(menuButtons.length).toBeGreaterThanOrEqual(1);
  });

  it('renders a numeric level as a criteria tile, not as an unsupported filter', async () => {
    const numericCascadingFilter = filterFactory.cascading([
      filterFactory.members(DM.Commerce.Gender, ['Unspecified']),
      filterFactory.greaterThan(DM.Commerce.Cost, 100),
    ]);
    render(
      <SisenseContextProvider {...contextProviderProps}>
        <CascadingFilterTile filter={numericCascadingFilter} onChange={() => {}} />
      </SisenseContextProvider>,
    );

    expect(await screen.findByText(DM.Commerce.Cost.name)).toBeInTheDocument();
    expect(screen.queryByText(/Unsupported Filter/)).not.toBeInTheDocument();
  });
});
