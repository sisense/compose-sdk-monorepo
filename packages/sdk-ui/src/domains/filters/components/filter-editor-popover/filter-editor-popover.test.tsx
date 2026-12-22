/** @vitest-environment jsdom */
import type { MembersFilter } from '@sisense/sdk-data';
import { filterFactory, measureFactory } from '@sisense/sdk-data';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';

import * as jaqlAgeRange from '@/__mocks__/data/mock-jaql-age-range.json';
import { mockToken, mockUrl, server } from '@/__mocks__/msw';
import { setup } from '@/__test-helpers__';
import { defined } from '@/__test-helpers__/defined';
import * as DM from '@/__test-helpers__/sample-ecommerce';
import { SisenseContextProvider } from '@/infra/contexts/sisense-context/sisense-context-provider';
import type { SisenseContextProviderProps } from '@/props';
import { useDataSourceLabelResolver } from '@/shared/hooks/use-data-source-label-resolver';

import { FilterEditorPopover } from './filter-editor-popover.js';

const contextProviderProps: SisenseContextProviderProps = {
  url: mockUrl,
  token: mockToken,
  appConfig: {
    queryCacheConfig: { enabled: false },
    trackingConfig: { enabled: false },
  },
};

const filter = filterFactory.members(DM.Commerce.AgeRange, ['0-18']);

describe('FilterEditorPopover', () => {
  beforeEach(() => {
    server.use(
      http.post('*/api/datasources/:dataSource/jaql', () => HttpResponse.json(jaqlAgeRange)),
    );
  });
  it('should render filter editor popover', async () => {
    setup(
      <SisenseContextProvider {...contextProviderProps}>
        <FilterEditorPopover
          filter={filter}
          position={{ anchorEl: document.body }}
          defaultDataSource={''}
        />
      </SisenseContextProvider>,
    );
    const filterEditorPopover = await screen.findByLabelText('Filter editor popover');
    expect(filterEditorPopover).toBeInTheDocument();
  });

  it('opens read-only with a note: its controls inert and Apply disabled', async () => {
    const onChange = vi.fn();
    setup(
      <SisenseContextProvider {...contextProviderProps}>
        <FilterEditorPopover
          filter={filter}
          position={{ anchorEl: document.body }}
          defaultDataSource={''}
          onChange={onChange}
          readOnlyNote="Locked by the dashboard owner"
        />
      </SisenseContextProvider>,
    );

    expect(await screen.findByTestId('filter-editor-popover-read-only-note')).toHaveTextContent(
      'Locked by the dashboard owner',
    );
    // set on the element itself: React 18, which some hosts run, drops an `inert` prop
    expect(screen.getByTestId('filter-editor-popover-read-only-content').inert).toBe(true);
    const apply = screen.getByTestId('csdk-filter-editor-apply-button');
    expect(apply).toBeDisabled();
    fireEvent.click(apply);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('opens editable without a read-only note', async () => {
    setup(
      <SisenseContextProvider {...contextProviderProps}>
        <FilterEditorPopover
          filter={filter}
          position={{ anchorEl: document.body }}
          defaultDataSource={''}
        />
      </SisenseContextProvider>,
    );

    await screen.findByLabelText('Filter editor popover');
    expect(screen.queryByTestId('filter-editor-popover-read-only-note')).not.toBeInTheDocument();
    expect(screen.queryByTestId('filter-editor-popover-read-only-content')).not.toBeInTheDocument();
  });

  it('should contain valid filter information in header', async () => {
    setup(
      <SisenseContextProvider {...contextProviderProps}>
        <FilterEditorPopover
          filter={filter}
          position={{ anchorEl: document.body }}
          defaultDataSource={''}
        />
      </SisenseContextProvider>,
    );
    const headerAttribute = await screen.findByTestId('filter-editor-popover-header-attribute');
    const headerDatasource = await screen.findByTestId('filter-editor-popover-header-datasource');
    expect(headerAttribute).toHaveTextContent(filter.attribute.title);
    expect(headerDatasource).toHaveTextContent(
      defined(filter.attribute.dataSource, 'filter data source').title,
    );
  });

  it('should execute "onChange" callback when apply button is clicked', async () => {
    const onChangeMock = vi.fn();
    const { user } = setup(
      <SisenseContextProvider {...contextProviderProps}>
        <FilterEditorPopover
          filter={filter}
          position={{ anchorEl: document.body }}
          onChange={onChangeMock}
          defaultDataSource={''}
        />
      </SisenseContextProvider>,
    );
    const applyButton = await screen.findByText('Apply');
    await user.click(applyButton);
    expect(onChangeMock).toHaveBeenCalled();
  });

  describe('Clear all in the members list', () => {
    const clearAllMembers = async (
      props: { emptyMembersIncludeAll?: boolean; onChange?: () => void } = {},
    ) => {
      const { user } = setup(
        <SisenseContextProvider {...contextProviderProps}>
          <FilterEditorPopover
            filter={filter}
            position={{ anchorEl: document.body }}
            defaultDataSource={''}
            {...props}
          />
        </SisenseContextProvider>,
      );
      const members = await screen.findByLabelText('Members section');
      await user.click(within(members).getByLabelText('Searchable multi-select'));
      await user.click(await screen.findByText('Clear All'));
      return user;
    };

    it('should disable Apply with no member selected', async () => {
      await clearAllMembers();

      await waitFor(() =>
        expect(screen.getByTestId('csdk-filter-editor-apply-button')).toBeDisabled(),
      );
    });

    it('should apply an "Include all" filter that keeps the config when asked to', async () => {
      const onChange = vi.fn();
      const user = await clearAllMembers({ emptyMembersIncludeAll: true, onChange });

      const apply = screen.getByTestId('csdk-filter-editor-apply-button');
      expect(apply).toBeEnabled();
      await user.click(apply);

      const applied = onChange.mock.calls[0][0] as MembersFilter;
      expect(applied.members).toEqual([]);
      expect(applied.config.guid).toBe(filter.config.guid);
    });
  });

  it('should render existing top ranking filter in condition section', async () => {
    const rankingFilter = filterFactory.topRanking(
      DM.Commerce.AgeRange,
      measureFactory.sum(DM.Commerce.Revenue),
      5,
    );
    setup(
      <SisenseContextProvider {...contextProviderProps}>
        <FilterEditorPopover
          filter={rankingFilter}
          position={{ anchorEl: document.body }}
          defaultDataSource={DM.DataSource}
          dataSources={[DM.DataSource]}
        />
      </SisenseContextProvider>,
    );
    expect(await screen.findByLabelText('Ranking count input')).toHaveValue(5);
    expect(screen.queryByLabelText('Not supported section')).not.toBeInTheDocument();
  });

  it('should honor an explicitly empty dataSources list', async () => {
    const rankingFilter = filterFactory.topRanking(
      DM.Commerce.AgeRange,
      measureFactory.sum(DM.Commerce.Revenue),
      5,
    );
    setup(
      <SisenseContextProvider {...contextProviderProps}>
        <FilterEditorPopover
          filter={rankingFilter}
          position={{ anchorEl: document.body }}
          defaultDataSource={DM.DataSource}
          dataSources={[]}
        />
      </SisenseContextProvider>,
    );

    expect(await screen.findByLabelText('Select ranked by measure')).toBeDisabled();
  });

  describe('footer description', () => {
    const renderPopover = (popoverFilter: typeof filter) =>
      setup(
        <SisenseContextProvider {...contextProviderProps}>
          <FilterEditorPopover
            filter={popoverFilter}
            position={{ anchorEl: document.body }}
            defaultDataSource={''}
          />
        </SisenseContextProvider>,
      );

    it('should show how many members are selected', async () => {
      renderPopover(filterFactory.members(DM.Commerce.AgeRange, ['0-18', '19-24']));

      expect(await screen.findByTestId('csdk-filter-editor-description')).toHaveTextContent(
        '2 selected',
      );
    });

    it('should format the range bounds for the active locale', async () => {
      renderPopover(filterFactory.between(DM.Commerce.Revenue, 1234.5, 20000));

      expect(await screen.findByTestId('csdk-filter-editor-description')).toHaveTextContent(
        'From 1,234.5 to 20,000',
      );
    });

    it('should show nothing when every value is included', async () => {
      renderPopover(filterFactory.members(DM.Commerce.AgeRange, []));

      await screen.findByTestId('csdk-filter-editor-apply-button');
      expect(screen.queryByTestId('csdk-filter-editor-description')).not.toBeInTheDocument();
    });

    it('should introduce a date condition as what the filter shows', async () => {
      renderPopover(
        filterFactory.members(DM.Commerce.Date.Years, ['2013-01-01T00:00:00'], {
          excludeMembers: true,
        }),
      );

      expect(await screen.findByTestId('csdk-filter-editor-description')).toHaveTextContent(
        'Showing:According to the condition',
      );
    });
  });

  it('should execute "onClose" callback when cancel button is clicked', async () => {
    const onCloseMock = vi.fn();
    const { user } = setup(
      <SisenseContextProvider {...contextProviderProps}>
        <FilterEditorPopover
          filter={filter}
          position={{ anchorEl: document.body }}
          onClose={onCloseMock}
          defaultDataSource={''}
        />
      </SisenseContextProvider>,
    );
    const cancelButton = await screen.findByText('Cancel');
    await user.click(cancelButton);
    expect(onCloseMock).toHaveBeenCalled();
  });

  describe('data source label in header', () => {
    // Display names are cached per Sisense URL, so each test uses its own URL
    let testIndex = 0;
    // Shares the display names query with the header. Once it shows its display name,
    // the loaded display names have reached every consumer, including the header.
    const probeDataSource = 'Probe Data Source';
    const DisplayNamesLoadedProbe = () => (
      <span data-testid="display-names-probe">{useDataSourceLabelResolver()(probeDataSource)}</span>
    );
    const waitForDisplayNames = () =>
      waitFor(() => expect(screen.getByTestId('display-names-probe')).toHaveTextContent('loaded'));

    const renderWithDisplayName = (displayName: string | null) => {
      testIndex += 1;
      server.use(
        http.get('*/api/datasources/', () =>
          HttpResponse.json([
            {
              title: DM.DataSource,
              fullname: `localhost/${DM.DataSource}`,
              live: false,
              displayName,
            },
            {
              title: probeDataSource,
              fullname: `localhost/${probeDataSource}`,
              live: false,
              displayName: 'loaded',
            },
          ]),
        ),
      );
      return setup(
        <SisenseContextProvider {...contextProviderProps} url={`http://fake-url-${testIndex}/`}>
          <FilterEditorPopover
            filter={filter}
            position={{ anchorEl: document.body }}
            defaultDataSource={''}
          />
          <DisplayNamesLoadedProbe />
        </SisenseContextProvider>,
      );
    };

    it('should show the data source display name', async () => {
      renderWithDisplayName('Online Store');

      const headerDatasource = await screen.findByTestId('filter-editor-popover-header-datasource');
      await waitFor(() => expect(headerDatasource).toHaveTextContent('Online Store'));
    });

    it('should show the data source title when the display name is missing', async () => {
      renderWithDisplayName(null);
      await waitForDisplayNames();

      const headerDatasource = screen.getByTestId('filter-editor-popover-header-datasource');
      expect(headerDatasource).toHaveTextContent(DM.DataSource);
    });

    it('should render a hostile display name as plain text', async () => {
      const hostile = '<img src=x onerror="alert(1)">';
      renderWithDisplayName(hostile);

      const headerDatasource = await screen.findByTestId('filter-editor-popover-header-datasource');
      await waitFor(() => expect(headerDatasource).toHaveTextContent(hostile));
      expect(headerDatasource.querySelector('img')).toBeNull();
    });

    it('should refresh a stale display name when the popover opens again', async () => {
      testIndex += 1;
      let displayName = 'Online Store';
      const onRequest = vi.fn(() =>
        HttpResponse.json([
          {
            title: DM.DataSource,
            fullname: `localhost/${DM.DataSource}`,
            live: false,
            displayName,
          },
        ]),
      );
      server.use(http.get('*/api/datasources/', onRequest));
      const url = `http://fake-url-${testIndex}/`;
      const renderPopover = (filterToEdit: typeof filter | null) => (
        <SisenseContextProvider {...contextProviderProps} url={url}>
          <FilterEditorPopover
            filter={filterToEdit}
            position={{ anchorEl: document.body }}
            defaultDataSource={''}
          />
        </SisenseContextProvider>
      );

      const { rerender } = setup(renderPopover(filter));
      const headerDatasource = await screen.findByTestId('filter-editor-popover-header-datasource');
      await waitFor(() => expect(headerDatasource).toHaveTextContent('Online Store'));

      rerender(renderPopover(null));
      expect(screen.queryByTestId('filter-editor-popover-header-datasource')).toBeNull();

      displayName = 'Renamed Store';
      const loadedAt = Date.now();
      const dateNow = vi.spyOn(Date, 'now').mockReturnValue(loadedAt + 61_000);
      try {
        rerender(renderPopover(filter));

        await waitFor(() =>
          expect(screen.getByTestId('filter-editor-popover-header-datasource')).toHaveTextContent(
            'Renamed Store',
          ),
        );
        expect(onRequest).toHaveBeenCalledTimes(2);
      } finally {
        dateNow.mockRestore();
      }
    });
  });
});
