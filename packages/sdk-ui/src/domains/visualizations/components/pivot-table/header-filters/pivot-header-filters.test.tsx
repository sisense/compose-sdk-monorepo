/** @vitest-environment jsdom */
import type { Filter, MembersFilter } from '@sisense/sdk-data';
import { filterFactory, measureFactory } from '@sisense/sdk-data';
import { act, renderHook, screen, within } from '@testing-library/react';

import { setup, setupI18nMock } from '@/__test-helpers__';
import * as DM from '@/__test-helpers__/sample-ecommerce';
import type { PivotTableDataOptionsInternal } from '@/domains/visualizations/core/chart-data-options/types';
import { extractWidgetFilters } from '@/domains/widgets/components/widget-by-id/translate-widget-filters';

import {
  usePivotHeaderFilters,
  type UsePivotHeaderFiltersParams,
} from './use-pivot-header-filters';

setupI18nMock();

const { useGetFilterMembersMock } = vi.hoisted(() => ({
  useGetFilterMembersMock: vi.fn<(params: { parentFilters?: Filter[]; filter?: Filter }) => void>(),
}));

vi.mock('@/domains/filters/hooks/use-get-filter-members', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useGetFilterMembers: (params: { parentFilters?: Filter[]; filter?: Filter }) => {
    useGetFilterMembersMock(params);
    return {
      data: {
        allMembers: [
          { key: 'New', title: 'New' },
          { key: 'Used', title: 'Used' },
          { key: 'Refurbished', title: 'Refurbished' },
        ],
        selectedMembers: [],
        excludeMembers: false,
        enableMultiSelection: true,
        hasBackgroundFilter: false,
      },
      isLoading: false,
      isError: false,
      loadMore: vi.fn(),
      isAllItemsLoaded: true,
    };
  },
}));

// the popover's header names the data source; the label needs no server here
vi.mock('@/shared/hooks/use-data-source-label-resolver', () => ({
  useDataSourceLabelResolver: () => (dataSource: { title?: string } | string) =>
    typeof dataSource === 'string' ? dataSource : dataSource.title ?? '',
}));

const dataOptions: PivotTableDataOptionsInternal = {
  rows: [{ column: DM.Commerce.Condition }, { column: DM.Commerce.AgeRange }],
  columns: [{ column: DM.Commerce.Gender }],
  values: [{ column: measureFactory.sum(DM.Commerce.Revenue) }],
};

const conditionFilter = filterFactory.members(DM.Commerce.Condition, ['New'], {
  guid: 'condition-filter',
});
const genderFilter = filterFactory.members(DM.Commerce.Gender, ['Female'], {
  guid: 'gender-filter',
});
const categoryFilter = filterFactory.members(DM.Category.Category, ['Cameras']);

/** The open editor of the hook's result; fails the test when none is open. */
const openedEditor = (result: { current: { editor: JSX.Element | null } }) => {
  const { editor } = result.current;
  if (!editor) {
    throw new Error('Expected an open header filter editor');
  }
  return editor;
};

const renderHeaderFilters = (overrides: Partial<UsePivotHeaderFiltersParams> = {}) => {
  const onFiltersChange = vi.fn();
  const params: UsePivotHeaderFiltersParams = {
    dataOptions,
    queryFilters: [conditionFilter, genderFilter, categoryFilter],
    widgetFilters: [conditionFilter, genderFilter, categoryFilter],
    allowHeaderFilters: true,
    onFiltersChange,
    dataSource: DM.DataSource,
    ...overrides,
  };
  const hook = renderHook((props: UsePivotHeaderFiltersParams) => usePivotHeaderFilters(props), {
    initialProps: params,
  });
  return { ...hook, params, onFiltersChange };
};

/** Elements a test puts in the document itself; removed after each test. */
const fixtures: HTMLElement[] = [];
const appendFixture = <T extends HTMLElement>(element: T): T => {
  fixtures.push(element);
  document.body.append(element);
  return element;
};
afterEach(() => {
  fixtures.splice(0).forEach((element) => element.remove());
});

/** Opens the editor of a field from a trigger in the document, and renders it. */
const openEditor = (
  result: { current: ReturnType<typeof usePivotHeaderFilters> },
  jaqlIndex: number,
) => {
  const trigger = appendFixture(document.createElement('button'));
  act(() => result.current.headerFilterOptions?.onOpen(jaqlIndex, trigger));
  const utils = setup(openedEditor(result));
  return { ...utils, trigger };
};

/** The section of the open editor with the given name, such as "Members section". */
const editorSection = (name: string) =>
  within(screen.getByTestId('csdk-filter-editor-popover-root')).getByLabelText(name);

/** The members the "Members section" list offers, opened. */
const openMembersList = async (user: ReturnType<typeof setup>['user']) => {
  await user.click(
    within(editorSection('Members section')).getByLabelText('Searchable multi-select'),
  );
  return screen.findByLabelText('Searchable multi-select content');
};

const lastFiltersChange = (onFiltersChange: ReturnType<typeof vi.fn>) =>
  onFiltersChange.mock.calls[onFiltersChange.mock.calls.length - 1][0] as Filter[];

describe('usePivotHeaderFilters', () => {
  describe('permission (AC-19)', () => {
    it.each([
      ['header filtering is not allowed', { allowHeaderFilters: false }],
      ['header filtering is not set', { allowHeaderFilters: undefined }],
      ['there is no callback', { onFiltersChange: undefined }],
    ])('draws no filter button when %s', (_, overrides) => {
      const { result } = renderHeaderFilters(overrides);

      expect(result.current.headerFilterOptions).toBeUndefined();
      expect(result.current.editor).toBeNull();
    });

    it('draws a filter button on each Rows and Columns field when allowed (edit mode too)', () => {
      const { result } = renderHeaderFilters();
      const options = result.current.headerFilterOptions;

      expect(options?.getState(0)).toEqual({
        label: 'Filter Condition, filtered',
        isFiltered: true,
        isOpen: false,
      });
      expect(options?.getState(1)).toEqual({
        label: 'Filter Age Range',
        isFiltered: false,
        isOpen: false,
      });
      expect(options?.getState(2)).toEqual(expect.objectContaining({ isFiltered: true }));
      // a measure has no filter button
      expect(options?.getState(3)).toBeNull();
    });
  });

  it('does not count a disabled filter as filtering its field', () => {
    const disabled = filterFactory.members(DM.Commerce.AgeRange, ['65+'], { disabled: true });
    const { result } = renderHeaderFilters({ widgetFilters: [disabled] });

    expect(result.current.headerFilterOptions?.getState(1)).toEqual(
      expect.objectContaining({ isFiltered: false, label: 'Filter Age Range' }),
    );
  });

  it('opens the editor of a field and marks its button open', () => {
    const { result } = renderHeaderFilters();
    const trigger = document.createElement('button');

    act(() => result.current.headerFilterOptions?.onOpen(0, trigger));

    expect(result.current.editor).not.toBeNull();
    expect(result.current.headerFilterOptions?.getState(0)?.isOpen).toBe(true);
    expect(result.current.headerFilterOptions?.getState(1)?.isOpen).toBe(false);
  });

  it("opens the same editor of a Columns field from any member's button, under that button", () => {
    const { result } = renderHeaderFilters();
    const femaleButton = document.createElement('button');
    const maleButton = document.createElement('button');

    act(() => result.current.headerFilterOptions?.onOpen(2, femaleButton));
    const fromFemale = openedEditor(result);
    act(() => result.current.headerFilterOptions?.onOpen(2, maleButton));
    const fromMale = openedEditor(result);

    expect(fromMale.key).toBe(fromFemale.key);
    expect(fromMale.props.filter).toEqual(fromFemale.props.filter);
    expect(fromMale.props.filter.attribute.expression).toBe(DM.Commerce.Gender.expression);
    expect(fromFemale.props.position.anchorEl).toBe(femaleButton);
    expect(fromMale.props.position.anchorEl).toBe(maleButton);
    expect(result.current.headerFilterOptions?.getState(2)?.isOpen).toBe(true);
  });

  it('passes the theme colors to the filter buttons', () => {
    const colors = { icon: '#70747d', activeFill: '#ffcb05', activeStroke: '#5b6372' };
    const { result } = renderHeaderFilters({ colors });

    expect(result.current.headerFilterOptions?.colors).toBe(colors);
  });

  it('closes the editor for good when header filtering is turned off', () => {
    const { result, rerender, params } = renderHeaderFilters();
    act(() => result.current.headerFilterOptions?.onOpen(0, document.createElement('button')));

    rerender({ ...params, allowHeaderFilters: false });
    expect(result.current.editor).toBeNull();
    rerender(params);

    expect(result.current.editor).toBeNull();
    expect(result.current.headerFilterOptions?.getState(0)?.isOpen).toBe(false);
  });

  it('closes the editor for good when its field leaves the pivot', () => {
    const { result, rerender, params } = renderHeaderFilters();
    act(() => result.current.headerFilterOptions?.onOpen(0, document.createElement('button')));

    rerender({
      ...params,
      dataOptions: { ...dataOptions, rows: [{ column: DM.Commerce.AgeRange }] },
    });
    rerender(params);

    expect(result.current.editor).toBeNull();
  });

  it('follows the open field when the fields are reordered', () => {
    const { result, rerender, params } = renderHeaderFilters();
    act(() => result.current.headerFilterOptions?.onOpen(0, document.createElement('button')));

    // Condition moves from index 0 to index 1
    rerender({
      ...params,
      dataOptions: { ...dataOptions, rows: [...(dataOptions.rows ?? [])].reverse() },
    });

    expect(result.current.headerFilterOptions?.getState(0)?.isOpen).toBe(false);
    expect(result.current.headerFilterOptions?.getState(1)?.isOpen).toBe(true);
    expect(openedEditor(result).props.filter.attribute.expression).toBe(
      DM.Commerce.Condition.expression,
    );
  });
});

describe('header filter editor', () => {
  it("opens the filter editor popover on the field's members, with the parent filters (AC-1)", async () => {
    const { result } = renderHeaderFilters({ widgetFilters: [genderFilter] });
    const { user } = openEditor(result, 0);

    expect(screen.getByTestId('filter-editor-popover-header-attribute')).toHaveTextContent(
      'Condition',
    );
    // no filter on the field: the editor opens on "Include all"
    expect(
      within(editorSection('Include all section')).getByLabelText('Select button'),
    ).toBeChecked();
    const list = await openMembersList(user);

    expect(within(list).getByText('Used')).toBeInTheDocument();
    expect(useGetFilterMembersMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ parentFilters: expect.arrayContaining([genderFilter]) }),
    );
  });

  it('opens the editor below its filter button, left-aligned to it, not at the page edge', () => {
    // the live case: a 700px editor for a button near the left of a 1440px wide page
    const innerWidth = vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(1440);
    const innerHeight = vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(900);
    const offsetWidth = vi
      .spyOn(HTMLElement.prototype, 'offsetWidth', 'get')
      .mockImplementation(function (this: HTMLElement) {
        return this.classList.contains('MuiPopover-paper') ? 700 : 0;
      });
    const offsetHeight = vi
      .spyOn(HTMLElement.prototype, 'offsetHeight', 'get')
      .mockImplementation(function (this: HTMLElement) {
        return this.classList.contains('MuiPopover-paper') ? 500 : 0;
      });
    try {
      const { result } = renderHeaderFilters();
      const trigger = appendFixture(document.createElement('button'));
      vi.spyOn(trigger, 'getBoundingClientRect').mockReturnValue(
        DOMRect.fromRect({ x: 372, y: 87, width: 16, height: 16 }),
      );
      act(() => result.current.headerFilterOptions?.onOpen(0, trigger));
      setup(openedEditor(result));

      const paper = document.querySelector<HTMLElement>('.MuiPopover-paper');
      expect(paper?.style.left).toBe('372px');
      expect(paper?.style.top).toBe('103px');
    } finally {
      [innerWidth, innerHeight, offsetWidth, offsetHeight].forEach((spy) => spy.mockRestore());
    }
  });

  describe('a locked dashboard filter', () => {
    const lockedConditionFilter = filterFactory.members(DM.Commerce.Condition, ['Used'], {
      guid: 'locked-dashboard-filter',
      locked: true,
    });

    it("opens its field's editor read-only, still showing the widget's filter on it", () => {
      const { result, onFiltersChange } = renderHeaderFilters({
        lockedFilters: [lockedConditionFilter],
      });
      expect(result.current.headerFilterOptions?.getState(0)).toMatchObject({
        isFiltered: true,
      });
      openEditor(result, 0);

      expect(screen.getByTestId('filter-editor-popover-read-only-note')).toHaveTextContent(
        'Locked by the dashboard owner',
      );
      expect(screen.getByTestId('csdk-filter-editor-apply-button')).toBeDisabled();
      // set on the element itself: React 18, which some hosts run, drops an `inert` prop
      const content = screen.getByTestId('filter-editor-popover-read-only-content');
      expect(content.inert).toBe(true);
      expect(content).toHaveAttribute('inert');
      // nothing applies it either: neither a change nor "Include all"
      act(() => {
        openedEditor(result).props.onChange(filterFactory.members(DM.Commerce.Condition, ['New']));
        openedEditor(result).props.onChange(filterFactory.members(DM.Commerce.Condition, []));
      });
      expect(onFiltersChange).not.toHaveBeenCalled();
    });

    it('keeps the pointer off its controls: neither "Include all" nor the member list react', async () => {
      const { result } = renderHeaderFilters({ lockedFilters: [lockedConditionFilter] });
      const { user } = openEditor(result, 0);
      const includeAll = within(editorSection('Include all section')).getByLabelText(
        'Select button',
      );
      const members = within(editorSection('Members section')).getByLabelText(
        'Searchable multi-select',
      );
      const wasIncludeAll = (includeAll as HTMLInputElement).checked;

      await expect(user.click(includeAll)).rejects.toThrow(/pointer-events: none/);
      await expect(user.click(members)).rejects.toThrow(/pointer-events: none/);

      expect((includeAll as HTMLInputElement).checked).toBe(wasIncludeAll);
      expect(screen.queryByLabelText('Searchable multi-select content')).not.toBeInTheDocument();
    });

    it('leaves the editor of another field editable', async () => {
      const { result, onFiltersChange } = renderHeaderFilters({
        lockedFilters: [lockedConditionFilter],
      });
      const { user } = openEditor(result, 2);

      expect(screen.queryByTestId('filter-editor-popover-read-only-note')).not.toBeInTheDocument();
      await user.click(screen.getByTestId('csdk-filter-editor-apply-button'));

      expect(onFiltersChange).toHaveBeenCalled();
    });

    it('opens a date field read-only when another date level of its column is locked', () => {
      const lockedMonth = filterFactory.members(DM.Commerce.Date.Months, ['2012-03-01T00:00:00'], {
        guid: 'locked-month',
        locked: true,
      });
      const { result, onFiltersChange } = renderHeaderFilters({
        dataOptions: { rows: [{ column: DM.Commerce.Date.Years }], columns: [], values: [] },
        widgetFilters: [genderFilter],
        lockedFilters: [lockedMonth],
      });
      act(() => result.current.headerFilterOptions?.onOpen(0, document.createElement('button')));

      expect(openedEditor(result).props.readOnlyNote).toBe('Locked by the dashboard owner');
      // the editor moved to Months would replace the locked filter in the query
      act(() => {
        openedEditor(result).props.onChange(
          filterFactory.dateRelativeTo(DM.Commerce.Date.Months, 0, 170),
        );
      });
      expect(onFiltersChange).not.toHaveBeenCalled();
    });

    it('never applies a filter that would replace a locked filter', () => {
      const { result, onFiltersChange } = renderHeaderFilters({
        lockedFilters: [lockedConditionFilter],
      });
      openEditor(result, 2);

      act(() => {
        openedEditor(result).props.onChange(filterFactory.members(DM.Commerce.Condition, ['New']));
      });

      expect(onFiltersChange).not.toHaveBeenCalled();
    });

    it('leaves the editor editable without locked filters', () => {
      const { result } = renderHeaderFilters();
      openEditor(result, 0);

      expect(screen.queryByTestId('filter-editor-popover-read-only-note')).not.toBeInTheDocument();
      expect(screen.getByTestId('csdk-filter-editor-apply-button')).toBeEnabled();
    });
  });

  // as the Fusion widget editor edits a filter with a background filter
  describe('a widget filter saved with a background filter', () => {
    // loading reads it as two filters with one id: the filter and its background filter
    const [savedCondition, savedBackground] = extractWidgetFilters([
      {
        name: 'filters',
        items: [
          {
            instanceid: 'saved-condition',
            jaql: {
              table: 'Commerce',
              column: 'Condition',
              dim: '[Commerce.Condition]',
              datatype: 'text',
              title: 'Condition',
              filter: { members: ['New'], filter: { members: ['New', 'Used'] } },
            },
          },
        ],
      },
    ]);
    const widgetFilters = [savedCondition, savedBackground, genderFilter];

    const applyCondition = (members: string[]) => {
      const { result, onFiltersChange } = renderHeaderFilters({ widgetFilters });
      openEditor(result, 0);
      act(() => {
        openedEditor(result).props.onChange(
          filterFactory.members(DM.Commerce.Condition, members, {
            backgroundFilter: savedBackground,
          }),
        );
      });
      return lastFiltersChange(onFiltersChange);
    };

    it('opens its members only, within its background filter, still showing it as filtered', () => {
      const { result } = renderHeaderFilters({ widgetFilters });
      expect(result.current.headerFilterOptions?.getState(0)).toMatchObject({
        isFiltered: true,
      });
      openEditor(result, 0);

      const { filter, config } = openedEditor(result).props as {
        filter: MembersFilter;
        config: object;
      };
      expect(config).toHaveProperty('membersOnlyMode', true);
      expect(filter.members).toEqual(['New']);
      expect(filter.config.backgroundFilter).toBe(savedBackground);
      expect(screen.queryByTestId('filter-editor-popover-read-only-note')).not.toBeInTheDocument();
    });

    it('keeps the background filter after the edited filter, which keeps its id', () => {
      const filters = applyCondition(['Used']);

      expect(filters).toHaveLength(3);
      expect(filters[0].config.guid).toBe(savedCondition.config.guid);
      expect((filters[0] as MembersFilter).config.backgroundFilter).toBeUndefined();
      expect(filters[0].jaql().jaql.filter).toEqual({ members: ['Used'] });
      expect(filters[1]).toBe(savedBackground);
      expect(filters[2]).toBe(genderFilter);
    });

    it('keeps the background filter when every member is included', () => {
      const filters = applyCondition([]);

      expect(filters).toHaveLength(3);
      expect(filters[0].jaql().jaql.filter).toEqual({ members: [] });
      expect(filters[1]).toBe(savedBackground);
    });
  });

  it('replaces a disabled filter on the field, keeping its id', async () => {
    const disabledCondition = filterFactory.members(DM.Commerce.Condition, ['Refurbished'], {
      guid: 'disabled-condition',
      disabled: true,
    });
    const { result, onFiltersChange } = renderHeaderFilters({
      widgetFilters: [disabledCondition, genderFilter],
    });
    expect(result.current.headerFilterOptions?.getState(0)?.isFiltered).toBe(false);
    const { user } = openEditor(result, 0);

    await user.click(within(editorSection('Members section')).getByLabelText('Select button'));
    const list = await openMembersList(user);
    await user.click(within(list).getByText('Used'));
    await user.click(screen.getByRole('button', { name: 'Apply' }));

    const filters = lastFiltersChange(onFiltersChange);
    expect(filters).toHaveLength(2);
    expect(filters[0].config.guid).toBe('disabled-condition');
    expect(filters[0].config.disabled).toBe(false);
    expect(filters[0].jaql().jaql.filter).toEqual({ members: ['Used'] });
    expect(filters[1]).toBe(genderFilter);
  });

  it('opens a members filter with a background filter set in code to its members only', () => {
    const withBackground = filterFactory.members(DM.Commerce.Condition, ['New'], {
      guid: 'condition-filter',
      backgroundFilter: filterFactory.members(DM.Commerce.Condition, ['New', 'Used']),
    });
    const { result } = renderHeaderFilters({ widgetFilters: [withBackground, genderFilter] });
    act(() => result.current.headerFilterOptions?.onOpen(0, document.createElement('button')));

    expect(openedEditor(result).props.config).toMatchObject({ membersOnlyMode: true });
    expect(openedEditor(result).props.readOnlyNote).toBeUndefined();
  });

  it('opens a members filter without a background filter with every condition', () => {
    const { result } = renderHeaderFilters();
    act(() => result.current.headerFilterOptions?.onOpen(0, document.createElement('button')));

    expect(openedEditor(result).props.config).not.toHaveProperty('membersOnlyMode');
  });

  it('opens a members filter on the field in the members tab, multi-select (AC-18)', () => {
    const { result } = renderHeaderFilters();
    openEditor(result, 0);

    expect(within(editorSection('Members section')).getByLabelText('Select button')).toBeChecked();
    expect(screen.getByLabelText('Allow multiselect for lists')).toBeChecked();
  });

  it('opens a filter on the field that is not a members filter in its own tab', () => {
    const textFilter = filterFactory.contains(DM.Commerce.Condition, 'e', { guid: 'text' });
    const { result } = renderHeaderFilters({ widgetFilters: [textFilter] });
    openEditor(result, 0);

    const section = editorSection('Text condition section');
    expect(within(section).getByLabelText('Select button')).toBeChecked();
    expect(within(section).getByLabelText<HTMLInputElement>('Value input').value).toBe('e');
  });

  it('reports the full new list with the field filter replaced in place, same id (AC-12)', async () => {
    const { result, onFiltersChange } = renderHeaderFilters();
    const { user } = openEditor(result, 0);

    const list = await openMembersList(user);
    await user.click(within(list).getByText('Used'));
    await user.click(screen.getByRole('button', { name: 'Apply' }));

    const filters = lastFiltersChange(onFiltersChange);
    expect(filters).toHaveLength(3);
    expect(filters[0].config.guid).toBe('condition-filter');
    expect(filters[0].jaql().jaql.filter).toEqual({ members: ['New', 'Used'] });
    expect(filters.slice(1)).toEqual([genderFilter, categoryFilter]);
    expect(result.current.editor).toBeNull();
  });

  it('replaces a filter of another kind on the field, keeping its id (AC-25)', async () => {
    const textFilter = filterFactory.contains(DM.Commerce.Condition, 'e', { guid: 'text' });
    const { result, onFiltersChange } = renderHeaderFilters({
      widgetFilters: [textFilter, genderFilter],
    });
    const { user } = openEditor(result, 0);

    await user.click(within(editorSection('Members section')).getByLabelText('Select button'));
    const list = await openMembersList(user);
    await user.click(within(list).getByText('Refurbished'));
    await user.click(screen.getByRole('button', { name: 'Apply' }));

    const filters = lastFiltersChange(onFiltersChange);
    expect(filters).toHaveLength(2);
    expect(filters[0].config.guid).toBe('text');
    expect(filters[0].jaql().jaql.filter).toEqual({ members: ['Refurbished'] });
    expect(filters[1]).toBe(genderFilter);
  });

  it('replaces the filter on its old date level when the editor applies another level', () => {
    const years = filterFactory.members(DM.Commerce.Date.Years, ['2012-01-01T00:00:00'], {
      guid: 'years-filter',
    });
    const oldMonths = filterFactory.members(DM.Commerce.Date.Months, ['2011-05-01T00:00:00']);
    const { result, onFiltersChange, rerender, params } = renderHeaderFilters({
      dataOptions: { rows: [{ column: DM.Commerce.Date.Years }], columns: [], values: [] },
      widgetFilters: [genderFilter, years, oldMonths],
    });
    act(() => result.current.headerFilterOptions?.onOpen(0, document.createElement('button')));
    const months = filterFactory.members(DM.Commerce.Date.Months, ['2012-03-01T00:00:00']);

    // the datetime editor's level select moved the filter from Years to Months
    act(() => openedEditor(result).props.onChange(months));

    const filters = lastFiltersChange(onFiltersChange);
    expect(filters).toHaveLength(2);
    expect(filters[0]).toBe(genderFilter);
    expect(filters[1].attribute.expression).toBe(DM.Commerce.Date.Months.expression);
    expect(filters[1].jaql().jaql.filter).toEqual({ members: ['2012-03-01T00:00:00'] });
    expect(filters[1].config.guid).toBe('years-filter');
    // the filter is now on Months, another level of the Years header's column: it stays its filter
    rerender({ ...params, widgetFilters: filters });
    expect(result.current.headerFilterOptions?.getState(0)?.isFiltered).toBe(true);
  });

  // as the Fusion widget editor matches a filter to a field: by column, whatever its date level
  describe('a widget filter on another date level of the field', () => {
    const yearsRows: PivotTableDataOptionsInternal = {
      rows: [{ column: DM.Commerce.Date.Years }],
      columns: [],
      values: [],
    };
    const last170Months = filterFactory.dateRelativeTo(DM.Commerce.Date.Months, 0, 170, undefined, {
      guid: 'last-170-months',
    });
    const renderYears = () =>
      renderHeaderFilters({ dataOptions: yearsRows, widgetFilters: [genderFilter, last170Months] });

    it('shows the field as filtered and opens its editor on that filter', () => {
      const { result } = renderYears();
      expect(result.current.headerFilterOptions?.getState(0)?.isFiltered).toBe(true);
      act(() => result.current.headerFilterOptions?.onOpen(0, document.createElement('button')));

      expect(openedEditor(result).props.filter).toBe(last170Months);
    });

    it('clears it with "Include all"', () => {
      const { result, onFiltersChange } = renderYears();
      act(() => result.current.headerFilterOptions?.onOpen(0, document.createElement('button')));

      act(() =>
        openedEditor(result).props.onChange(filterFactory.members(DM.Commerce.Date.Years, [])),
      );

      expect(lastFiltersChange(onFiltersChange)).toEqual([genderFilter]);
    });

    it('replaces it with a filter on the field, keeping its id', () => {
      const { result, onFiltersChange } = renderYears();
      act(() => result.current.headerFilterOptions?.onOpen(0, document.createElement('button')));

      act(() =>
        openedEditor(result).props.onChange(
          filterFactory.members(DM.Commerce.Date.Years, ['2013-01-01T00:00:00']),
        ),
      );

      const filters = lastFiltersChange(onFiltersChange);
      expect(filters).toHaveLength(2);
      expect(filters[0]).toBe(genderFilter);
      expect(filters[1].attribute.expression).toBe(DM.Commerce.Date.Years.expression);
      expect(filters[1].config.guid).toBe('last-170-months');
    });

    it("leaves the filter on that level out of the field's member list", () => {
      const { result } = renderHeaderFilters({
        dataOptions: yearsRows,
        queryFilters: [genderFilter, last170Months],
        widgetFilters: [genderFilter, last170Months],
      });
      act(() => result.current.headerFilterOptions?.onOpen(0, document.createElement('button')));

      expect(openedEditor(result).props.parentFilters).toEqual([genderFilter]);
    });
  });

  it('adds a filter on a field without one at the end', async () => {
    const { result, onFiltersChange } = renderHeaderFilters();
    const { user } = openEditor(result, 1);

    await user.click(within(editorSection('Members section')).getByLabelText('Select button'));
    const list = await openMembersList(user);
    await user.click(within(list).getByText('Used'));
    await user.click(screen.getByRole('button', { name: 'Apply' }));

    const filters = lastFiltersChange(onFiltersChange);
    expect(filters.slice(0, 3)).toEqual([conditionFilter, genderFilter, categoryFilter]);
    expect(filters[3].attribute.name).toBe(DM.Commerce.AgeRange.name);
  });

  it('clears the field when "Include all" is applied (AC-5)', async () => {
    const { result, onFiltersChange } = renderHeaderFilters();
    const { user } = openEditor(result, 0);

    await user.click(within(editorSection('Include all section')).getByLabelText('Select button'));
    await user.click(screen.getByRole('button', { name: 'Apply' }));

    expect(onFiltersChange).toHaveBeenCalledWith([genderFilter, categoryFilter]);
  });

  it('clears the field on Clear all then Apply, and draws its button unfiltered', async () => {
    const { result, rerender, params, onFiltersChange } = renderHeaderFilters();
    const { user } = openEditor(result, 0);

    const list = await openMembersList(user);
    await user.click(within(list).getByText('Clear All'));
    const apply = screen.getByRole('button', { name: 'Apply' });
    expect(apply).toBeEnabled();
    await user.click(apply);

    expect(onFiltersChange).toHaveBeenCalledWith([genderFilter, categoryFilter]);
    rerender({ ...params, widgetFilters: lastFiltersChange(onFiltersChange) });
    expect(result.current.headerFilterOptions?.getState(0)).toEqual(
      expect.objectContaining({ isFiltered: false, label: 'Filter Condition' }),
    );
  });

  it('keeps the background filter of the field on Clear all then Apply', async () => {
    const background = filterFactory.members(DM.Commerce.Condition, ['New', 'Used']);
    const withBackground = filterFactory.members(DM.Commerce.Condition, ['New'], {
      guid: 'condition-filter',
      backgroundFilter: background,
    });
    const { result, onFiltersChange } = renderHeaderFilters({
      widgetFilters: [withBackground, genderFilter],
    });
    const { user } = openEditor(result, 0);

    const list = await openMembersList(user);
    await user.click(within(list).getByText('Clear All'));
    await user.click(screen.getByRole('button', { name: 'Apply' }));

    const [kept, ...rest] = lastFiltersChange(onFiltersChange);
    expect(kept.config.guid).toBe('condition-filter');
    expect((kept as MembersFilter).config.backgroundFilter).toBe(background);
    expect(kept.jaql().jaql.filter).toEqual({
      and: [{ members: [] }, { members: ['New', 'Used'] }],
    });
    expect(rest).toEqual([genderFilter]);
  });

  it('changes nothing when "Include all" is applied on a field without a filter', async () => {
    const { result, onFiltersChange } = renderHeaderFilters();
    const { user } = openEditor(result, 1);

    await user.click(screen.getByRole('button', { name: 'Apply' }));

    expect(onFiltersChange).not.toHaveBeenCalled();
    expect(result.current.editor).toBeNull();
  });
});
