/** @vitest-environment jsdom */
import type { Filter } from '@sisense/sdk-data';
import { filterFactory, Sort } from '@sisense/sdk-data';
import { screen, within } from '@testing-library/react';

import { setup, setupI18nMock } from '@/__test-helpers__';
import * as DM from '@/__test-helpers__/sample-ecommerce';

import { FilterEditorContextProvider } from '../../filter-editor-context';
import { MembersListSelect } from './members-list-select';

setupI18nMock();

const mockLoadMore = vi.fn();
let mockIsAllItemsLoaded = false;
const { useGetFilterMembersMock } = vi.hoisted(() => ({
  useGetFilterMembersMock: vi.fn<(params: { parentFilters?: Filter[]; filter?: Filter }) => void>(),
}));

// Mocked at the hook boundary: the behaviour under test is only that
// `isAllItemsLoaded` reaches the select as `allItemsLoaded`.
vi.mock('@/domains/filters/hooks/use-get-filter-members', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useGetFilterMembers: (params: { parentFilters?: Filter[]; filter?: Filter }) => {
    useGetFilterMembersMock(params);
    return {
      data: {
        allMembers: [
          { key: 'Alpha', title: 'Alpha' },
          { key: 'Beta', title: 'Beta title' },
        ],
        selectedMembers: [],
        excludeMembers: false,
        enableMultiSelection: true,
        hasBackgroundFilter: false,
      },
      isLoading: false,
      isError: false,
      loadMore: mockLoadMore,
      isAllItemsLoaded: mockIsAllItemsLoaded,
    };
  },
}));

async function setupOpened() {
  const { user } = setup(
    <MembersListSelect
      attribute={DM.Commerce.AgeRange}
      selectedMembers={[]}
      onChange={vi.fn()}
      multiSelect={true}
    />,
  );

  await user.click(screen.getByLabelText('Searchable multi-select'));
  const content = await screen.findByLabelText('Searchable multi-select content');

  return { user, selectAll: within(content).getByText('Select All') };
}

describe('MembersListSelect', () => {
  it('should disable "Select All" when the members query has more pages to load', async () => {
    mockIsAllItemsLoaded = false;

    const { selectAll } = await setupOpened();

    expect(selectAll).toBeDisabled();
  });

  it('should enable "Select All" when the members query has loaded every member', async () => {
    mockIsAllItemsLoaded = true;

    const { selectAll } = await setupOpened();

    expect(selectAll).toBeEnabled();
  });

  it('should narrow the members query by the parent filters from the filter editor context', () => {
    const parentFilter = filterFactory.members(DM.Commerce.Gender, ['Female']);

    setup(
      <FilterEditorContextProvider
        value={{
          defaultDataSource: null,
          dataSources: [],
          parentFilters: [parentFilter],
          membersOnlyMode: true,
          rankingVisible: true,
        }}
      >
        <MembersListSelect
          attribute={DM.Commerce.AgeRange}
          selectedMembers={[]}
          onChange={vi.fn()}
          multiSelect={true}
        />
      </FilterEditorContextProvider>,
    );

    // The member search is still applied on top of the parent filters
    expect(useGetFilterMembersMock).toHaveBeenLastCalledWith(
      expect.objectContaining({
        parentFilters: [parentFilter, expect.objectContaining({ attribute: DM.Commerce.AgeRange })],
      }),
    );
  });

  it('should display queried members by their title and pinned selected members via formatMember', async () => {
    const { user } = setup(
      <MembersListSelect
        attribute={DM.Commerce.AgeRange}
        selectedMembers={['Gamma']}
        onChange={vi.fn()}
        multiSelect={true}
        formatMember={(member) => `formatted ${member}`}
      />,
    );

    await user.click(screen.getByLabelText('Searchable multi-select'));
    const content = await screen.findByLabelText('Searchable multi-select content');

    expect(within(content).getByText('formatted Gamma')).toBeInTheDocument();
    expect(within(content).getByText('Beta title')).toBeInTheDocument();
  });

  it('should query members with the given sort', () => {
    setup(
      <MembersListSelect
        attribute={DM.Commerce.Date.Years}
        selectedMembers={[]}
        onChange={vi.fn()}
        sort={Sort.Descending}
      />,
    );

    expect(useGetFilterMembersMock.mock.lastCall?.[0].filter?.attribute.getSort()).toBe(
      Sort.Descending,
    );
  });

  it('should apply an explicit Sort.None over the attribute sort', () => {
    setup(
      <MembersListSelect
        attribute={DM.Commerce.Date.Years.sort(Sort.Descending)}
        selectedMembers={[]}
        onChange={vi.fn()}
        sort={Sort.None}
      />,
    );

    expect(useGetFilterMembersMock.mock.lastCall?.[0].filter?.attribute.getSort()).toBe(Sort.None);
  });

  it('should not narrow the members query by a search condition when search is hidden', () => {
    const parentFilter = filterFactory.members(DM.Commerce.Gender, ['Female']);

    setup(
      <FilterEditorContextProvider
        value={{
          defaultDataSource: null,
          dataSources: [],
          parentFilters: [parentFilter],
          membersOnlyMode: true,
          rankingVisible: true,
        }}
      >
        <MembersListSelect
          attribute={DM.Commerce.Date.Years}
          selectedMembers={[]}
          onChange={vi.fn()}
          showSearch={false}
        />
      </FilterEditorContextProvider>,
    );

    expect(useGetFilterMembersMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ parentFilters: [parentFilter] }),
    );
  });
});

describe('MembersListSelect inactive members', () => {
  it('should dim only the members passed as inactive', async () => {
    const { user } = setup(
      <MembersListSelect
        attribute={DM.Commerce.AgeRange}
        selectedMembers={['Alpha', 'Beta']}
        inactiveMembers={['Beta']}
        onChange={vi.fn()}
        multiSelect={true}
      />,
    );

    await user.click(screen.getByLabelText('Searchable multi-select'));
    const content = await screen.findByLabelText('Searchable multi-select content');

    expect(within(content).getByText('Beta')).toHaveAttribute('data-inactive', 'true');
    expect(within(content).getByText('Alpha')).not.toHaveAttribute('data-inactive');
  });

  it('should not dim an inactive member that is not selected', async () => {
    const { user } = setup(
      <MembersListSelect
        attribute={DM.Commerce.AgeRange}
        selectedMembers={['Alpha']}
        inactiveMembers={['Alpha', 'Beta']}
        onChange={vi.fn()}
        multiSelect={true}
      />,
    );

    await user.click(screen.getByLabelText('Searchable multi-select'));
    const content = await screen.findByLabelText('Searchable multi-select content');

    expect(within(content).getByText('Alpha')).toHaveAttribute('data-inactive', 'true');
    expect(within(content).getByText('Beta title')).not.toHaveAttribute('data-inactive');
  });

  it('should dim the inactive member in single-select mode', async () => {
    const { user } = setup(
      <MembersListSelect
        attribute={DM.Commerce.AgeRange}
        selectedMembers={['Beta']}
        inactiveMembers={['Beta']}
        onChange={vi.fn()}
        multiSelect={false}
      />,
    );

    await user.click(screen.getByLabelText('Searchable single-select'));

    expect(await screen.findByText('Beta', { selector: '[data-inactive]' })).toHaveStyle({
      opacity: '0.5',
    });
  });
  it('should not dim an inactive member beyond the single selection', async () => {
    const { user } = setup(
      <MembersListSelect
        attribute={DM.Commerce.AgeRange}
        selectedMembers={['Alpha', 'Beta']}
        inactiveMembers={['Beta']}
        onChange={vi.fn()}
        multiSelect={false}
      />,
    );

    await user.click(screen.getByLabelText('Searchable single-select'));
    const content = await screen.findByLabelText('Searchable single-select content');

    expect(within(content).getByText('Beta')).not.toHaveAttribute('data-inactive');
  });
});
