/** @vitest-environment jsdom */
import {
  type Attribute,
  createAttribute,
  DateLevels,
  type DimensionalLevelAttribute,
  type Filter,
  filterFactory,
  isLevelAttribute,
  isRankingFilter,
  measureFactory,
  type MembersFilter,
  Sort,
} from '@sisense/sdk-data';
import { act, fireEvent, render, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { defined } from '@/__test-helpers__/defined';
import * as DM from '@/__test-helpers__/sample-ecommerce';
import { withMembersFilterSelection } from '@/domains/filters/shared/members-filter-selection';
import { createLevelAttribute } from '@/shared/utils/create-level-attribute';

import {
  asSingleSelectionMembers,
  FilterWidgetDropdown,
  getEffectiveMultiselect,
} from './filter-widget-dropdown.js';
import { timeFrameToFilter } from './time-frame';

describe('asSingleSelectionMembers', () => {
  it('keeps the alphabetically-first member when more than one is selected', () => {
    expect(asSingleSelectionMembers(['Italy', 'France', 'Germany'])).toEqual(['France']);
  });

  it('returns the members (as a new array) when at most one is selected', () => {
    const one = ['Italy'];
    expect(asSingleSelectionMembers(one)).toEqual(['Italy']);
    expect(asSingleSelectionMembers(one)).not.toBe(one);

    const empty: string[] = [];
    expect(asSingleSelectionMembers(empty)).toEqual([]);
    expect(asSingleSelectionMembers(empty)).not.toBe(empty);
  });

  it('returns a new array and does not mutate the input', () => {
    const members = ['Italy', 'France'];
    const result = asSingleSelectionMembers(members);
    expect(members).toEqual(['Italy', 'France']);
    expect(result).not.toBe(members);
  });
});

describe('getEffectiveMultiselect', () => {
  it('is multi when the widget is configured multiselect', () => {
    expect(getEffectiveMultiselect(true, 0)).toBe(true);
  });

  it('is single when the widget is single and holds one member', () => {
    expect(getEffectiveMultiselect(false, 1)).toBe(false);
  });

  it('is single with zero members in a single-select widget', () => {
    expect(getEffectiveMultiselect(false, 0)).toBe(false);
  });

  /* The one thing that overrides the widget's own setting: a selection that really does
     hold several members, so cross-filtering is shown rather than truncated. */
  it('is multi when the selection holds more than one member', () => {
    expect(getEffectiveMultiselect(false, 3)).toBe(true);
  });

  /**
   * A single-select widget stays single whatever the filter's own `enableMultiSelection`
   * says, because that flag is not a signal: a members filter does not serialise
   * `multiSelection` into JAQL and the parser defaults it to `true`, so every
   * filter arriving through Fusion claims multi. Honouring it turned each reopened widget
   * editor multi. One member is a perfectly ordinary single-select state.
   */
  it('does not take the filter’s own flag into account at all', () => {
    expect(getEffectiveMultiselect).toHaveLength(2);
    expect(getEffectiveMultiselect(false, 1)).toBe(false);
  });
});

// ── Render tests ─────────────────────────────────────────────────────────────
// Mock the member query hook and FilterSelect so the dropdown's own
// branching (single vs multi vs date, selection handlers, scroll-load, placeholder)
// is exercised without a live query or the heavy select UI.

const mockLoadMore = vi.fn();
let mockMembersData: {
  selectedMembers: { key: string; title: string; inactive: boolean }[];
  allMembers: { key: string; title: string }[];
  excludeMembers: boolean;
  enableMultiSelection: boolean;
} | null = null;
let mockMembersLoading = false;
let mockMembersFailed = false;
let mockAllItemsLoaded = true;
let mockTotalMembersCount: number | undefined;

// Structural subset of GetFilterMembersParams covering the fields these tests assert.
// Typing the mock at its boundary lets `mock.calls` be consumed via inference (no casts).
type MembersHookParams = { filter: MembersFilter; enabled?: boolean };

const mockUseGetFilterMembers = vi.fn((_params: MembersHookParams) => ({
  // A failed members query returns no data, as `useGetFilterMembersInternal` does.
  data: mockMembersFailed ? undefined : mockMembersData,
  isError: mockMembersFailed,
  loadMore: mockLoadMore,
  isLoading: mockMembersLoading,
  isAllItemsLoaded: mockAllItemsLoaded,
  totalMembersCount: mockTotalMembersCount,
}));

vi.mock('@/domains/filters/hooks/use-get-filter-members', () => ({
  useGetFilterMembersInternal: (params: MembersHookParams) => mockUseGetFilterMembers(params),
}));

/**
 * Returns the filters of the member queries that actually ran. The dropdown holds two — the
 * committed level's and the date panel's drafted one — and keeps the idle one disabled,
 * so the `enabled` flag is what separates a real request from a parked hook call.
 * @returns The filters of every enabled member query.
 */
function activeMemberQueries(): MembersFilter[] {
  return mockUseGetFilterMembers.mock.calls
    .filter(([{ enabled }]) => enabled === true)
    .map(([{ filter }]) => filter);
}

vi.mock('react-i18next', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-i18next')>();
  return {
    ...actual,
    // Reports the key, and the column when it was interpolated into one — enough to see
    // whether a level attribute was named through i18n or left as a bare column name.
    useTranslation: () => ({
      t: (key: string, options?: { columnName?: string }) =>
        options?.columnName ? `${key}(${options.columnName})` : key,
      // The calendar resolves the reader's date format from the active language.
      i18n: { language: 'en-US' },
    }),
  };
});

type ConditionFilterStubPayload = {
  __serializable: string;
  filterType: string;
  filterJaql: () => Record<string, unknown>;
  config: unknown;
  operatorA?: string;
  valueA?: string | number;
  members?: undefined;
  attribute?: { granularity: string; expression: string };
};

let conditionFilterStubPayload: ConditionFilterStubPayload | undefined;

vi.mock('./components', () => ({
  FilterSelect: ({
    selectedMembers,
    excludeMembers,
    enableMultiSelection,
    onSelectMember,
    onSelectAll,
    onClearAll,
    onListScroll,
    onSearchValueChange,
    size,
    radius,
    controlStyle,
    disabled,
  }: // eslint-disable-next-line @typescript-eslint/no-explicit-any -- test stub only reads the props it renders
  any) => (
    <div data-testid="filter-select-mock" data-disabled={String(Boolean(disabled))}>
      <div data-testid={enableMultiSelection ? 'multi-select' : 'single-select'} />
      <div data-testid="select-design">{JSON.stringify({ size, radius, controlStyle })}</div>
      <div data-testid="select-value">
        {selectedMembers.length === 0
          ? excludeMembers
            ? 'includeAll'
            : ''
          : selectedMembers.map((m: { key: string }) => m.key).join(',')}
      </div>
      <button
        data-testid="multi-change"
        onClick={() => onSelectMember({ key: 'France', title: 'France' }, true)}
      />
      <button data-testid="select-all" onClick={() => onSelectAll()} />
      <button data-testid="clear-all" onClick={() => onClearAll()} />
      <button
        data-testid="single-change"
        onClick={() => onSelectMember({ key: 'France', title: 'France' }, true)}
      />
      <button
        data-testid="multi-scroll"
        // Optional, as on the real control: Chips' fallback passes none — it never pages.
        onClick={() => onListScroll?.({ top: 0.9, direction: 'down' })}
      />
      <button data-testid="multi-search" onClick={() => onSearchValueChange?.('fra')} />
    </div>
  ),
  // The date drill-in. Stubbed to the same depth as FilterSelect: the level it is
  // showing, and buttons for each edit and each way out of the panel.
  PeriodFilter: ({
    level,
    levelItems,
    selectedMembers,
    excludeMembers,
    onLevelChange,
    onSelectMember,
    onSelectAll,
    onClearAll,
    onClearFilter,
    onListScroll,
    onSearchValueChange,
    onApply,
    onCancel,
    size,
    radius,
    controlStyle,
    disabled,
  }: // eslint-disable-next-line @typescript-eslint/no-explicit-any -- test stub only reads the props it renders
  any) => (
    <div data-testid="period-filter-mock" data-disabled={String(Boolean(disabled))}>
      <div data-testid="date-select" />
      <div data-testid="date-design">{JSON.stringify({ size, radius, controlStyle })}</div>
      <div data-testid="granularity-value">{level ?? ''}</div>
      <div data-testid="granularity-options">
        {(levelItems ?? []).map((item: { id: string }) => item.id).join(',')}
      </div>
      <div data-testid="date-select-value">
        {selectedMembers.length === 0
          ? excludeMembers
            ? 'includeAll'
            : ''
          : selectedMembers.map((m: { key: string }) => m.key).join(',')}
      </div>
      <button data-testid="granularity-change" onClick={() => onLevelChange('Months')} />
      <button
        data-testid="date-change"
        onClick={() => onSelectMember({ key: '2024-01', title: '2024-01' }, true)}
      />
      <button data-testid="date-select-all" onClick={() => onSelectAll()} />
      <button data-testid="date-clear-all" onClick={() => onClearAll()} />
      <button data-testid="date-clear-filter" onClick={() => onClearFilter()} />
      <button data-testid="date-search" onClick={() => onSearchValueChange?.('2012')} />
      <button
        data-testid="date-scroll"
        onClick={() => onListScroll({ top: 0.9, direction: 'down' })}
      />
      <button data-testid="date-apply" onClick={() => onApply()} />
      <button data-testid="date-cancel" onClick={() => onCancel()} />
    </div>
  ),
  Selector: ({
    placeholder,
    dataTestId,
  }: // eslint-disable-next-line @typescript-eslint/no-explicit-any -- test stub only reads the props it renders
  any) => <div data-testid={dataTestId || 'selector-stub'}>{placeholder}</div>,
  ConditionFilter: ({
    filter,
    conditionKind,
    onFilterUpdate,
    disabled,
  }: // eslint-disable-next-line @typescript-eslint/no-explicit-any -- test stub only reads the props it renders
  any) => {
    conditionFilterStubPayload =
      conditionKind === 'date'
        ? {
            __serializable: 'DateRangeFilter',
            filterType: 'dateRange',
            attribute: { granularity: 'Days', expression: '[Commerce.Date (Calendar)]' },
            filterJaql: () => ({ to: '2026-09-14' }),
            config: filter?.config,
          }
        : {
            __serializable: conditionKind === 'numeric' ? 'NumericFilter' : 'TextFilter',
            filterType: conditionKind === 'numeric' ? 'numeric' : 'text',
            operatorA: conditionKind === 'numeric' ? 'fromNotEqual' : 'contains',
            valueA: conditionKind === 'numeric' ? 100 : 'cardio',
            members: undefined,
            filterJaql: () =>
              conditionKind === 'numeric' ? { fromNotEqual: 100 } : { contains: 'cardio' },
            config: filter?.config,
          };
    return (
      <div
        data-testid="condition-filter-mock"
        data-disabled={String(Boolean(disabled))}
        data-condition-kind={conditionKind ?? 'text'}
        data-filter-guid={filter?.config?.guid ?? ''}
      >
        <button
          data-testid="condition-apply"
          onClick={() => onFilterUpdate(conditionFilterStubPayload)}
        />
        <button
          data-testid="condition-apply-same-grain"
          onClick={() =>
            onFilterUpdate({
              ...conditionFilterStubPayload,
              attribute: { granularity: 'Years', expression: '[Commerce.Date (Calendar)]' },
            })
          }
        />
      </div>
    );
  },
  // The Rank control. Stubbed to what it is handed and what it reports back, so the
  // dropdown's own seed rule and publish path are what the tests exercise.
  RankFilter: ({
    attribute,
    rankBy,
    filter,
    onFilterUpdate,
    disabled,
  }: // eslint-disable-next-line @typescript-eslint/no-explicit-any -- test stub only reads the props it renders
  any) => (
    <div
      data-testid="rank-filter-mock"
      data-disabled={String(Boolean(disabled))}
      data-ranked-by={rankBy?.name ?? ''}
      data-filter-type={filter?.filterType ?? ''}
      data-attribute-level={attribute?.granularity ?? ''}
    >
      <button
        data-testid="rank-apply"
        onClick={() => onFilterUpdate(filterFactory.topRanking(attribute, rankBy, 5))}
      />
      <button
        data-testid="rank-apply-months"
        onClick={() =>
          onFilterUpdate(
            filterFactory.topRanking(createLevelAttribute(attribute, DateLevels.Months), rankBy, 5),
          )
        }
      />
      <button data-testid="rank-clear" onClick={() => onFilterUpdate(null)} />
    </div>
  ),
  // The calendar. Stubbed to what it reports back and the bounds it was handed, so the
  // dropdown's own publish path is what the tests exercise.
  DatePickerFilter: ({
    value,
    multiselect,
    earliestData,
    latestData,
    onChange,
    disabled,
  }: // eslint-disable-next-line @typescript-eslint/no-explicit-any -- test stub only reads the props it renders
  any) => (
    <div
      data-testid="date-picker-mock"
      data-multiselect={String(multiselect)}
      data-disabled={String(Boolean(disabled))}
    >
      <div data-testid="date-picker-value">{(value ?? []).join(',')}</div>
      <div data-testid="date-picker-bounds">
        {[earliestData, latestData].map((date) => (date ? date.toISOString() : '')).join('|')}
      </div>
      <button data-testid="date-picker-pick" onClick={() => onChange(['09/15/2026'])} />
      <button
        data-testid="date-picker-pick-many"
        onClick={() => onChange(['09/20/2026', '09/15/2026'])}
      />
      <button data-testid="date-picker-clear" onClick={() => onChange([])} />
    </div>
  ),
  // Range. Stubbed to what it reports back and the bounds it was handed, so the
  // dropdown's own publish path (level move, isRangeMode overwrite guard) is what the
  // tests exercise, not the picker's own draft/Apply mechanics (covered separately).
  NumberRangeFilter: ({ disabled }: { disabled?: boolean }) => (
    <div data-testid="number-range-filter-mock" data-disabled={String(Boolean(disabled))} />
  ),
  DateRangePickerFilter: ({
    filter,
    earliestData,
    latestData,
    onFilterUpdate,
    disabled,
  }: // eslint-disable-next-line @typescript-eslint/no-explicit-any -- test stub only reads the props it renders
  any) => (
    <div data-testid="date-range-picker-mock" data-disabled={String(Boolean(disabled))}>
      <div data-testid="date-range-picker-filter">{filter ? 'set' : 'none'}</div>
      <div data-testid="date-range-picker-bounds">
        {[earliestData, latestData].map((date) => (date ? date.toISOString() : '')).join('|')}
      </div>
      <button
        data-testid="date-range-picker-apply"
        onClick={() =>
          onFilterUpdate({
            __serializable: 'DateRangeFilter',
            filterType: 'dateRange',
            attribute: { granularity: 'Days', expression: '[Commerce.Date (Calendar)]' },
            filterJaql: () => ({ from: '2026-09-01', to: '2026-09-30' }),
            config: filter?.config,
          })
        }
      />
    </div>
  ),
}));

let mockDayStats: { count: number; min: string; max: string } | undefined;
const mockUseGetAttributeStats = vi.fn(
  (_params: { attribute: { granularity?: string }; enabled?: boolean }) => ({
    data: mockDayStats,
    isLoading: false,
    isError: false,
    isSuccess: true,
    error: undefined,
  }),
);

vi.mock('@/domains/filters/components/filter-editor-popover/hooks/use-get-attribute-stats', () => ({
  useGetAttributeStats: (params: { attribute: { granularity?: string }; enabled?: boolean }) =>
    mockUseGetAttributeStats(params),
}));

// Tests read the hook mocks' calls, and not every describe below clears them after itself.
beforeEach(() => {
  vi.clearAllMocks();
});

const textAttribute = createAttribute({
  name: 'Country',
  expression: '[Country.Country]',
  type: 'text',
});

describe('FilterWidgetDropdown', () => {
  beforeEach(() => {
    conditionFilterStubPayload = undefined;
    mockMembersData = {
      selectedMembers: [],
      allMembers: [
        { key: 'France', title: 'France' },
        { key: 'Italy', title: 'Italy' },
      ],
      excludeMembers: false,
      enableMultiSelection: false,
    };
    mockMembersLoading = false;
    mockMembersFailed = false;
    mockAllItemsLoaded = true;
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('is ready in Time Frame mode, which runs no members query', () => {
    const onReady = vi.fn();

    render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Quarters}
        filterType="period"
        onReady={onReady}
      />,
    );

    // Time Frame publishes its own filter and asks for no members, so the drawn control is
    // terminal at once — like Condition, Rank and the two Range modes.
    expect(activeMemberQueries()).toEqual([]);
    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it('is ready when the members request fails and it renders without them', () => {
    mockMembersFailed = true;
    const onReady = vi.fn();

    render(<FilterWidgetDropdown attribute={textAttribute} onReady={onReady} />);

    // The failure is rendered inline — an empty list, no error box and no `onError` — so this
    // drawn state is terminal and the host must not keep waiting for it.
    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it('does not report readiness from the previous dimension’s failed members query', () => {
    mockMembersFailed = true;
    const onReady = vi.fn();
    const onFilterUpdate = vi.fn();
    const otherAttribute = createAttribute({
      name: 'Brand',
      expression: '[Brand.Brand]',
      type: 'text',
    });

    const { rerender } = render(
      <FilterWidgetDropdown
        attribute={textAttribute}
        onFilterUpdate={onFilterUpdate}
        onReady={onReady}
      />,
    );
    // The failure on the first dimension is a drawn, terminal state.
    expect(onReady).toHaveBeenCalledTimes(1);

    /* The host picks another dimension. The members hook keeps the previous failure — `isError`
       with `isLoading` false — until its own effect starts the query for the new dimension, and
       the widget's filter is rebuilt from the new attribute first, so there is a render where the
       query counts as aligned while the only failure in hand is the previous dimension's. */
    rerender(
      <FilterWidgetDropdown
        attribute={otherAttribute}
        onFilterUpdate={onFilterUpdate}
        onReady={onReady}
      />,
    );
    const lastMembersCall = mockUseGetFilterMembers.mock.calls.at(-1);
    expect(lastMembersCall?.[0].filter.attribute.expression).toBe('[Brand.Brand]');
    expect(onReady).toHaveBeenCalledTimes(1);

    // The new query starts: nothing terminal is on screen.
    mockMembersFailed = false;
    mockMembersLoading = true;
    rerender(
      <FilterWidgetDropdown
        attribute={otherAttribute}
        onFilterUpdate={onFilterUpdate}
        onReady={onReady}
      />,
    );
    expect(onReady).toHaveBeenCalledTimes(1);

    // It resolves, and only now is the new dimension drawn.
    mockMembersLoading = false;
    rerender(
      <FilterWidgetDropdown
        attribute={otherAttribute}
        onFilterUpdate={onFilterUpdate}
        onReady={onReady}
      />,
    );
    expect(onReady).toHaveBeenCalledTimes(2);
  });

  /* The drawn state is the same one throughout: a failed members list the reader picks from.
     A host that counts readiness signals must get exactly one. */
  it('reports a failed members query as ready once across a selection change', () => {
    mockMembersFailed = true;
    const onReady = vi.fn();
    const onFilterUpdate = vi.fn();

    const { getByTestId, rerender } = render(
      <FilterWidgetDropdown
        attribute={textAttribute}
        onFilterUpdate={onFilterUpdate}
        onReady={onReady}
      />,
    );
    expect(onReady).toHaveBeenCalledTimes(1);

    /* Picking a member rebuilds the filter the member query is assembled from, but asks the same
       dimension for the same members under the same scopes — nothing the query runs with moved,
       so the failure in hand is still this query's and the drawn state has not changed. */
    fireEvent.click(getByTestId('multi-change'));
    expect(onFilterUpdate).toHaveBeenCalled();

    // Any later render, with the rebuilt filter now the previous one as well.
    rerender(
      <FilterWidgetDropdown
        attribute={textAttribute}
        onFilterUpdate={onFilterUpdate}
        onReady={onReady}
      />,
    );
    expect(onReady).toHaveBeenCalledTimes(1);
  });

  /* The render where the dimension has moved but the widget's filter has not: the members hook
     still holds the previous dimension's failure, and alignment is the only thing that says the
     two are out of step — `membersQueryJustChanged` sees no change, because the query the filter
     is assembled from has not been rebuilt yet. */
  it('does not report readiness from a failed query while the filter still lags the dimension', () => {
    mockMembersLoading = true;
    const onReady = vi.fn();
    const onFilterUpdate = vi.fn();
    const otherAttribute = createAttribute({
      name: 'Brand',
      expression: '[Brand.Brand]',
      type: 'text',
    });

    const { rerender } = render(
      <FilterWidgetDropdown
        attribute={textAttribute}
        onFilterUpdate={onFilterUpdate}
        onReady={onReady}
      />,
    );
    // Nothing terminal yet: the first dimension's members are still loading.
    expect(onReady).toHaveBeenCalledTimes(0);

    // That query fails just as the host picks another dimension.
    mockMembersLoading = false;
    mockMembersFailed = true;
    rerender(
      <FilterWidgetDropdown
        attribute={otherAttribute}
        onFilterUpdate={onFilterUpdate}
        onReady={onReady}
      />,
    );
    expect(onReady).toHaveBeenCalledTimes(0);

    // The new dimension's query runs and succeeds — only that is a drawn state.
    mockMembersFailed = false;
    rerender(
      <FilterWidgetDropdown
        attribute={otherAttribute}
        onFilterUpdate={onFilterUpdate}
        onReady={onReady}
      />,
    );
    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it('is ready in both empty states, which draw at once and query nothing', () => {
    const empty = createAttribute({ name: 'x', expression: '', type: 'text' });
    const onReadyGuide = vi.fn();
    const onReadySetup = vi.fn();

    // The editor's illustration: no `emptyState`, no `onSetup`. It is drawn and terminal, so a
    // host waiting on the declared readiness ability must not be left waiting on it.
    const { getByTestId } = render(
      <FilterWidgetDropdown attribute={empty} onReady={onReadyGuide} />,
    );
    expect(getByTestId('filter-widget-no-dimension')).toBeInTheDocument();
    expect(activeMemberQueries()).toEqual([]);
    expect(onReadyGuide).toHaveBeenCalledTimes(1);

    // The dashboard canvas's compact button, the other empty state, reports the same.
    const setup = render(
      <FilterWidgetDropdown attribute={empty} emptyState="setupButton" onReady={onReadySetup} />,
    );
    expect(setup.getByTestId('filter-widget-setup')).toBeInTheDocument();
    expect(onReadySetup).toHaveBeenCalledTimes(1);
  });

  it('renders the placeholder when the attribute has no expression', () => {
    const empty = createAttribute({ name: 'x', expression: '', type: 'text' });
    const { queryByTestId, getByText, getByTestId } = render(
      <FilterWidgetDropdown attribute={empty} />,
    );
    expect(queryByTestId('multi-select')).toBeNull();
    expect(queryByTestId('single-select')).toBeNull();
    expect(queryByTestId('filter-widget-setup')).toBeNull();
    expect(getByTestId('filter-widget-no-dimension')).toBeInTheDocument();
    expect(getByText('filterWidget.setupTitle')).toBeInTheDocument();
    expect(getByText('filterWidget.setupSubtitle')).toBeInTheDocument();
  });

  it('renders the Set up filter button when onSetup is provided and no dimension is picked', async () => {
    const empty = createAttribute({ name: 'x', expression: '', type: 'text' });
    const onSetup = vi.fn();
    const user = userEvent.setup();
    const { queryByTestId, getByTestId, getByRole } = render(
      <FilterWidgetDropdown attribute={empty} onSetup={onSetup} />,
    );
    expect(queryByTestId('filter-widget-no-dimension')).toBeNull();
    expect(getByTestId('filter-widget-setup')).toBeInTheDocument();
    const setupButton = getByRole('button', { name: 'filterWidget.emptySetup' });
    const setupIcon = setupButton.querySelector('use');
    expect(setupIcon?.getAttribute('href') ?? setupIcon?.getAttribute('xlink:href')).toBe(
      '#filter-widget-setup',
    );
    await user.click(setupButton);
    expect(onSetup).toHaveBeenCalledTimes(1);
  });

  it('renders the Set up filter button when emptyState is setupButton', () => {
    const empty = createAttribute({ name: 'x', expression: '', type: 'text' });
    const { queryByTestId, getByTestId } = render(
      <FilterWidgetDropdown attribute={empty} emptyState="setupButton" />,
    );
    expect(queryByTestId('filter-widget-no-dimension')).toBeNull();
    expect(getByTestId('filter-widget-setup-button')).toBeDisabled();
    const setupIcon = getByTestId('filter-widget-setup-button').querySelector('use');
    expect(setupIcon?.getAttribute('href') ?? setupIcon?.getAttribute('xlink:href')).toBe(
      '#filter-widget-setup',
    );
  });

  it('exposes the resolved attribute value type on the root (text / numeric / datetime)', () => {
    const { getByTestId, rerender } = render(
      <FilterWidgetDropdown attribute={textAttribute} isMultiselect={true} />,
    );
    expect(
      getByTestId('filter-widget-dropdown').getAttribute('data-filter-attribute-value-type'),
    ).toBe('text');

    rerender(<FilterWidgetDropdown attribute={DM.Commerce.Revenue} isMultiselect={true} />);
    expect(
      getByTestId('filter-widget-dropdown').getAttribute('data-filter-attribute-value-type'),
    ).toBe('numeric');

    rerender(<FilterWidgetDropdown attribute={DM.Commerce.Date.Years} isMultiselect={true} />);
    expect(
      getByTestId('filter-widget-dropdown').getAttribute('data-filter-attribute-value-type'),
    ).toBe('datetime');
  });

  it('exposes the value type on the no-dimension placeholder as well', () => {
    const empty = createAttribute({ name: 'x', expression: '', type: 'text' });
    const { getByTestId } = render(<FilterWidgetDropdown attribute={empty} />);
    expect(
      getByTestId('filter-widget-no-dimension').getAttribute('data-filter-attribute-value-type'),
    ).toBe('text');
  });

  it('exposes the value type on the setup button as well', () => {
    const empty = createAttribute({ name: 'x', expression: '', type: 'text' });
    const { getByTestId } = render(
      <FilterWidgetDropdown attribute={empty} emptyState="setupButton" />,
    );
    expect(
      getByTestId('filter-widget-setup').getAttribute('data-filter-attribute-value-type'),
    ).toBe('text');
  });

  it('renders ConditionFilter when filterType is condition on a text attribute', () => {
    const { getByTestId, queryByTestId } = render(
      <FilterWidgetDropdown attribute={textAttribute} filterType="condition" />,
    );
    const root = getByTestId('filter-widget-condition');
    expect(root.getAttribute('data-filter-type')).toBe('condition');
    expect(root.getAttribute('data-filter-attribute-value-type')).toBe('text');
    expect(getByTestId('condition-filter-mock')).toHaveAttribute('data-condition-kind', 'text');
    expect(queryByTestId('multi-select')).toBeNull();
    expect(queryByTestId('filter-widget-dropdown')).toBeNull();
    expect(mockUseGetFilterMembers.mock.calls.every(([{ enabled }]) => enabled !== true)).toBe(
      true,
    );
  });

  it('renders ConditionFilter when filterType is condition on a numeric attribute', () => {
    const { getByTestId, queryByTestId } = render(
      <FilterWidgetDropdown attribute={DM.Commerce.Revenue} filterType="condition" />,
    );
    const root = getByTestId('filter-widget-condition');
    expect(root.getAttribute('data-filter-type')).toBe('condition');
    expect(root.getAttribute('data-filter-attribute-value-type')).toBe('numeric');
    expect(getByTestId('condition-filter-mock')).toHaveAttribute('data-condition-kind', 'numeric');
    expect(queryByTestId('filter-widget-condition-unsupported')).toBeNull();
    expect(mockUseGetFilterMembers.mock.calls.every(([{ enabled }]) => enabled !== true)).toBe(
      true,
    );
  });

  it('renders ConditionFilter when filterType is condition on a date attribute', () => {
    const { getByTestId, queryByTestId } = render(
      <FilterWidgetDropdown attribute={DM.Commerce.Date.Years} filterType="condition" />,
    );
    const root = getByTestId('filter-widget-condition');
    expect(root.getAttribute('data-filter-type')).toBe('condition');
    expect(root.getAttribute('data-filter-attribute-value-type')).toBe('datetime');
    expect(getByTestId('condition-filter-mock')).toHaveAttribute('data-condition-kind', 'date');
    expect(queryByTestId('filter-widget-condition-unsupported')).toBeNull();
  });

  it('shows unsupported copy when the linked condition filter is not representable', () => {
    const nested = filterFactory.intersection([
      filterFactory.contains(textAttribute, 'a'),
      filterFactory.intersection([
        filterFactory.contains(textAttribute, 'b'),
        filterFactory.contains(textAttribute, 'c'),
      ]),
    ]);
    const { getByTestId, queryByTestId } = render(
      <FilterWidgetDropdown attribute={textAttribute} filterType="condition" filter={nested} />,
    );
    expect(getByTestId('filter-widget-condition-unsupported')).toBeInTheDocument();
    expect(queryByTestId('condition-filter-mock')).toBeNull();
  });

  it('treats include-all members as an empty Condition seed, not unsupported', () => {
    const includeAll = filterFactory.members(textAttribute, []);
    const { getByTestId, queryByTestId } = render(
      <FilterWidgetDropdown attribute={textAttribute} filterType="condition" filter={includeAll} />,
    );
    expect(queryByTestId('filter-widget-condition-unsupported')).toBeNull();
    expect(getByTestId('condition-filter-mock')).toHaveAttribute('data-condition-kind', 'text');
  });

  it('treats include-all members as an empty numeric Condition seed, not unsupported', () => {
    const includeAll = filterFactory.members(DM.Commerce.Revenue, []);
    const { getByTestId, queryByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Revenue}
        filterType="condition"
        filter={includeAll}
      />,
    );
    expect(queryByTestId('filter-widget-condition-unsupported')).toBeNull();
    expect(getByTestId('condition-filter-mock')).toHaveAttribute('data-condition-kind', 'numeric');
  });

  /* The date Condition remembers an unfinished draft (Before with no date) under the linked
     filter's guid. A cleared filter comes back as include-all, so the date Condition has to get
     that background — and its guid — rather than the null seed text / numeric get. */
  it('hands a date Condition the include-all background with its guid', () => {
    const includeAll = filterFactory.members(DM.Commerce.Date.Years, [], { guid: 'linked-guid' });
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Years}
        filterType="condition"
        filter={includeAll}
      />,
    );
    expect(getByTestId('condition-filter-mock')).toHaveAttribute('data-filter-guid', 'linked-guid');
  });

  it('still seeds a text Condition with null over an include-all background', () => {
    const includeAll = filterFactory.members(textAttribute, [], { guid: 'linked-guid' });
    const { getByTestId } = render(
      <FilterWidgetDropdown attribute={textAttribute} filterType="condition" filter={includeAll} />,
    );
    expect(getByTestId('condition-filter-mock')).toHaveAttribute('data-filter-guid', '');
  });

  it('treats leftover List members as an empty Condition seed, not unsupported', () => {
    const listMembers = filterFactory.members(textAttribute, ['Apple', 'Sony']);
    const { getByTestId, queryByTestId } = render(
      <FilterWidgetDropdown
        attribute={textAttribute}
        filterType="condition"
        filter={listMembers}
      />,
    );
    expect(queryByTestId('filter-widget-condition-unsupported')).toBeNull();
    expect(getByTestId('condition-filter-mock')).toHaveAttribute('data-condition-kind', 'text');
  });

  it('treats leftover List members as an empty numeric Condition seed, not unsupported', () => {
    const listMembers = filterFactory.members(DM.Commerce.Revenue, ['100', '200']);
    const { getByTestId, queryByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Revenue}
        filterType="condition"
        filter={listMembers}
      />,
    );
    expect(queryByTestId('filter-widget-condition-unsupported')).toBeNull();
    expect(getByTestId('condition-filter-mock')).toHaveAttribute('data-condition-kind', 'numeric');
  });

  it('shows unsupported when a numeric linked filter is not representable', () => {
    const nested = filterFactory.intersection([
      filterFactory.greaterThan(DM.Commerce.Revenue, 100),
      filterFactory.intersection([
        filterFactory.greaterThan(DM.Commerce.Revenue, 200),
        filterFactory.lessThan(DM.Commerce.Revenue, 500),
      ]),
    ]);
    const { getByTestId, queryByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Revenue}
        filterType="condition"
        filter={nested}
      />,
    );
    expect(getByTestId('filter-widget-condition-unsupported')).toBeInTheDocument();
    expect(queryByTestId('condition-filter-mock')).toBeNull();
  });

  it('wires onFilterUpdate through to ConditionFilter for numeric', () => {
    const onFilterUpdate = vi.fn();
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Revenue}
        filterType="condition"
        onFilterUpdate={onFilterUpdate}
      />,
    );
    fireEvent.click(getByTestId('condition-apply'));
    expect(onFilterUpdate).toHaveBeenCalledWith(conditionFilterStubPayload);
    expect(conditionFilterStubPayload?.filterJaql?.()).toEqual({ fromNotEqual: 100 });
  });

  it('wires onFilterUpdate through to ConditionFilter', () => {
    const onFilterUpdate = vi.fn();
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={textAttribute}
        filterType="condition"
        onFilterUpdate={onFilterUpdate}
      />,
    );
    fireEvent.click(getByTestId('condition-apply'));
    expect(onFilterUpdate).toHaveBeenCalledWith(conditionFilterStubPayload);
  });

  /* Date Condition Apply publishes the filter first. When the grain differs from the
     widget attribute, `dateLevel/changed` follows — never precedes — so Angular remount
     keeps the Apply already stored in common filters. Same-grain Apply stays quiet. */
  it('publishes a same-grain date Condition filter without a dateLevel event', () => {
    const onDateLevelChange = vi.fn();
    const onFilterUpdate = vi.fn();
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Years}
        filterType="condition"
        onDateLevelChange={onDateLevelChange}
        onFilterUpdate={onFilterUpdate}
      />,
    );

    fireEvent.click(getByTestId('condition-apply-same-grain'));

    expect(onDateLevelChange).not.toHaveBeenCalled();
    expect(onFilterUpdate).toHaveBeenCalledTimes(1);
  });

  it('reports dateLevel after filter when Condition Apply moves grain', () => {
    const order: string[] = [];
    const onDateLevelChange = vi.fn<(attribute: Attribute) => void>(() => {
      order.push('level');
    });
    const onFilterUpdate = vi.fn(() => {
      order.push('filter');
    });
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Years}
        filterType="condition"
        onDateLevelChange={onDateLevelChange}
        onFilterUpdate={onFilterUpdate}
      />,
    );

    fireEvent.click(getByTestId('condition-apply'));

    expect(onFilterUpdate).toHaveBeenCalledTimes(1);
    expect(onDateLevelChange).toHaveBeenCalledTimes(1);
    const leveled = onDateLevelChange.mock.calls[0][0];
    expect(isLevelAttribute(leveled) && leveled.granularity).toBe('Days');
    expect(order).toEqual(['filter', 'level']);
  });

  describe('filter-widget-rank.unit:dropdown', () => {
    const rankBy = measureFactory.customFormula('Weighted Revenue', 'SUM([rev]) * 2', {
      rev: DM.Commerce.Revenue,
    });
    const numericAttribute = createAttribute({
      name: 'Quantity',
      expression: '[Commerce.Quantity]',
      type: 'numeric',
    });

    it.each([
      ['text', textAttribute],
      ['numeric', numericAttribute],
      ['datetime', DM.Commerce.Date.Years],
    ])('renders the Rank control for a %s attribute', (_kind, attribute) => {
      const { getByTestId, queryByTestId } = render(
        <FilterWidgetDropdown attribute={attribute} filterType="rank" rankBy={rankBy} />,
      );

      expect(getByTestId('filter-widget-rank').getAttribute('data-filter-type')).toBe('rank');
      expect(getByTestId('rank-filter-mock')).toBeInTheDocument();
      expect(queryByTestId('filter-widget-dropdown')).toBeNull();
      expect(queryByTestId('filter-widget-condition')).toBeNull();
    });

    it('hands the control the measure to rank by', () => {
      const { getByTestId } = render(
        <FilterWidgetDropdown attribute={textAttribute} filterType="rank" rankBy={rankBy} />,
      );

      expect(getByTestId('rank-filter-mock').getAttribute('data-ranked-by')).toBe(
        'Weighted Revenue',
      );
    });

    it('follows the level of an applied ranking when the attribute lags behind it', () => {
      const { getByTestId } = render(
        <FilterWidgetDropdown
          attribute={DM.Commerce.Date.Years}
          filterType="rank"
          rankBy={rankBy}
          filter={filterFactory.topRanking(DM.Commerce.Date.Months, rankBy, 3)}
        />,
      );

      expect(getByTestId('rank-filter-mock').getAttribute('data-attribute-level')).toBe('Months');
    });

    it('asks for no members and is ready at once', () => {
      const onReady = vi.fn();
      render(
        <FilterWidgetDropdown
          attribute={textAttribute}
          filterType="rank"
          rankBy={rankBy}
          onReady={onReady}
        />,
      );

      expect(activeMemberQueries()).toEqual([]);
      expect(onReady).toHaveBeenCalledTimes(1);
    });

    it('ignores multi-select', () => {
      const { getByTestId, queryByTestId } = render(
        <FilterWidgetDropdown
          attribute={textAttribute}
          filterType="rank"
          rankBy={rankBy}
          isMultiselect={false}
        />,
      );

      expect(getByTestId('rank-filter-mock')).toBeInTheDocument();
      expect(queryByTestId('single-select')).toBeNull();
      expect(queryByTestId('multi-select')).toBeNull();
    });

    it('publishes a ranking filter on Apply and include-all on clear', () => {
      const onFilterUpdate = vi.fn();
      const { getByTestId } = render(
        <FilterWidgetDropdown
          attribute={textAttribute}
          filterType="rank"
          rankBy={rankBy}
          onFilterUpdate={onFilterUpdate}
        />,
      );

      fireEvent.click(getByTestId('rank-apply'));
      fireEvent.click(getByTestId('rank-clear'));

      expect(onFilterUpdate).toHaveBeenCalledTimes(2);
      expect(isRankingFilter(onFilterUpdate.mock.calls[0]?.[0])).toBe(true);
      expect(onFilterUpdate.mock.calls[1]?.[0]).toBeNull();
    });

    it('reports dateLevel after filter when Apply moves the level', () => {
      const order: string[] = [];
      const onDateLevelChange = vi.fn<(attribute: Attribute) => void>(() => {
        order.push('level');
      });
      const onFilterUpdate = vi.fn(() => {
        order.push('filter');
      });
      const { getByTestId } = render(
        <FilterWidgetDropdown
          attribute={DM.Commerce.Date.Years}
          filterType="rank"
          rankBy={rankBy}
          onDateLevelChange={onDateLevelChange}
          onFilterUpdate={onFilterUpdate}
        />,
      );

      fireEvent.click(getByTestId('rank-apply-months'));

      expect(order).toEqual(['filter', 'level']);
      const leveled = onDateLevelChange.mock.calls[0]?.[0];
      expect(leveled && isLevelAttribute(leveled) && leveled.granularity).toBe('Months');
    });

    it('does not report a level change when Apply stays on the host level', () => {
      const onDateLevelChange = vi.fn();
      const { getByTestId } = render(
        <FilterWidgetDropdown
          attribute={DM.Commerce.Date.Years}
          filterType="rank"
          rankBy={rankBy}
          onDateLevelChange={onDateLevelChange}
          onFilterUpdate={vi.fn()}
        />,
      );

      fireEvent.click(getByTestId('rank-apply'));

      expect(onDateLevelChange).not.toHaveBeenCalled();
    });

    it('reads a leftover members selection or include-all as a blank seed', () => {
      const members = filterFactory.members(textAttribute, ['France']);
      const { getByTestId } = render(
        <FilterWidgetDropdown
          attribute={textAttribute}
          filterType="rank"
          rankBy={rankBy}
          filter={members}
        />,
      );

      expect(getByTestId('rank-filter-mock').getAttribute('data-filter-type')).toBe('');
    });

    it('hands an applied ranking filter to the control', () => {
      const ranking = filterFactory.topRanking(textAttribute, rankBy, 3);
      const { getByTestId } = render(
        <FilterWidgetDropdown
          attribute={textAttribute}
          filterType="rank"
          rankBy={rankBy}
          filter={ranking}
        />,
      );

      expect(getByTestId('rank-filter-mock').getAttribute('data-filter-type')).toBe('ranking');
    });

    it('shows a note, not an empty control, for a filter it cannot read', () => {
      const { getByTestId, queryByTestId } = render(
        <FilterWidgetDropdown
          attribute={textAttribute}
          filterType="rank"
          rankBy={rankBy}
          filter={filterFactory.contains(textAttribute, 'fra')}
        />,
      );

      expect(getByTestId('filter-widget-rank-unsupported')).toBeInTheDocument();
      expect(queryByTestId('rank-filter-mock')).toBeNull();
    });
  });

  it('keeps the members List UI when filterType is members (default)', () => {
    const { getByTestId, queryByTestId } = render(
      <FilterWidgetDropdown attribute={textAttribute} isMultiselect={true} />,
    );
    expect(getByTestId('filter-widget-dropdown').getAttribute('data-filter-type')).toBe('members');
    expect(queryByTestId('filter-widget-condition')).toBeNull();
  });

  it('renders the multi-select control for a multiselect widget', () => {
    const { getByTestId, queryByTestId } = render(
      <FilterWidgetDropdown attribute={textAttribute} isMultiselect={true} />,
    );
    expect(getByTestId('multi-select')).toBeInTheDocument();
    expect(queryByTestId('single-select')).toBeNull();
  });

  it('renders the single-select control for a single-select widget with one member', () => {
    defined(mockMembersData, 'mock members data').selectedMembers = [
      { key: 'France', title: 'France', inactive: false },
    ];
    const { getByTestId, queryByTestId } = render(
      <FilterWidgetDropdown attribute={textAttribute} isMultiselect={false} />,
    );
    expect(getByTestId('single-select')).toBeInTheDocument();
    expect(queryByTestId('multi-select')).toBeNull();
  });

  it('reflects the filter: renders multi control even when single-select but filter has >1 member', () => {
    defined(mockMembersData, 'mock members data').selectedMembers = [
      { key: 'France', title: 'France', inactive: false },
      { key: 'Italy', title: 'Italy', inactive: false },
    ];
    const { getByTestId, queryByTestId } = render(
      <FilterWidgetDropdown attribute={textAttribute} isMultiselect={false} />,
    );
    expect(getByTestId('multi-select')).toBeInTheDocument();
    expect(queryByTestId('single-select')).toBeNull();
  });

  it('calls onFilterUpdate with the selected member on a multi change', () => {
    const onFilterUpdate = vi.fn();
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={textAttribute}
        isMultiselect={true}
        onFilterUpdate={onFilterUpdate}
      />,
    );
    fireEvent.click(getByTestId('multi-change'));
    expect(onFilterUpdate).toHaveBeenCalled();
    const updated = onFilterUpdate.mock.calls[0][0];
    expect(updated.members).toEqual(['France']);
    expect(updated.config.excludeMembers).toBe(false);
  });

  it('select-all emits empty exclusions (inverted select-all)', () => {
    const onFilterUpdate = vi.fn();
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={textAttribute}
        isMultiselect={true}
        onFilterUpdate={onFilterUpdate}
      />,
    );
    fireEvent.click(getByTestId('select-all'));
    expect(onFilterUpdate).toHaveBeenCalledTimes(1);
    const updated = onFilterUpdate.mock.calls[0][0];
    expect(updated.members).toEqual([]);
    expect(updated.config.excludeMembers).toBe(true);
  });

  it('clear-all emits empty inclusions', () => {
    const onFilterUpdate = vi.fn();
    defined(mockMembersData, 'mock members data').excludeMembers = true;
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={textAttribute}
        isMultiselect={true}
        onFilterUpdate={onFilterUpdate}
      />,
    );
    fireEvent.click(getByTestId('clear-all'));
    expect(onFilterUpdate).toHaveBeenCalledTimes(1);
    const updated = onFilterUpdate.mock.calls[0][0];
    expect(updated.members).toEqual([]);
    expect(updated.config.excludeMembers).toBe(false);
  });

  it('calls onFilterUpdate with a single member on a single change', () => {
    defined(mockMembersData, 'mock members data').selectedMembers = [
      { key: 'France', title: 'France', inactive: false },
    ];
    const onFilterUpdate = vi.fn();
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={textAttribute}
        isMultiselect={false}
        onFilterUpdate={onFilterUpdate}
      />,
    );
    fireEvent.click(getByTestId('single-change'));
    expect(onFilterUpdate).toHaveBeenCalledTimes(1);
    expect(onFilterUpdate.mock.calls[0][0].members).toEqual(['France']);
  });

  it('loads more members when the list is scrolled near the bottom', () => {
    const { getByTestId } = render(
      <FilterWidgetDropdown attribute={textAttribute} isMultiselect={true} />,
    );
    fireEvent.click(getByTestId('multi-scroll'));
    expect(mockLoadMore).toHaveBeenCalled();
  });

  it('does not load more while members are loading', () => {
    mockMembersLoading = true;
    const { getByTestId } = render(
      <FilterWidgetDropdown attribute={textAttribute} isMultiselect={true} />,
    );
    fireEvent.click(getByTestId('multi-scroll'));
    expect(mockLoadMore).not.toHaveBeenCalled();
  });

  it('renders one date control for a date attribute, not a separate level select', () => {
    const { getByTestId, queryByTestId } = render(
      <FilterWidgetDropdown attribute={DM.Commerce.Date.Years} />,
    );
    expect(getByTestId('date-select')).toBeInTheDocument();
    expect(queryByTestId('members-filter-select')).not.toBeInTheDocument();
  });

  /**
   * Date periods read newest-first, so the query has to say so. Inheriting the order from
   * whatever attribute the filter arrives with is not enough: a level attribute built for a
   * newly picked level carries no sort at all, and the engine then defaults to oldest-first.
   */
  it('asks for date members newest-first', () => {
    render(<FilterWidgetDropdown attribute={DM.Commerce.Date.Years} isMultiselect={true} />);

    const queries = activeMemberQueries();
    expect(queries.length).toBeGreaterThan(0);
    queries.forEach((filter) => expect(filter.attribute.getSort()).toBe(Sort.Descending));
  });

  it('asks for the drafted level members newest-first as well', () => {
    const { getByTestId } = render(
      <FilterWidgetDropdown attribute={DM.Commerce.Date.Years} isMultiselect={true} />,
    );

    mockUseGetFilterMembers.mockClear();
    fireEvent.click(getByTestId('granularity-change'));

    const drafted = activeMemberQueries().filter(
      (filter) => (filter.attribute as DimensionalLevelAttribute).granularity === 'Months',
    );
    expect(drafted.length).toBeGreaterThan(0);
    drafted.forEach((filter) => expect(filter.attribute.getSort()).toBe(Sort.Descending));
  });

  // Only dates are newest-first; reversing a text list would put Zimbabwe above Albania.
  it('leaves a text dimension member order to the engine', () => {
    render(<FilterWidgetDropdown attribute={textAttribute} isMultiselect={true} />);

    const queries = activeMemberQueries();
    expect(queries.length).toBeGreaterThan(0);
    queries.forEach((filter) => expect(filter.attribute.getSort()).toBe(Sort.None));
  });

  /**
   * The order is the widget's own way of reading the dimension, not part of the filter the
   * dashboard is filtered by — so it must not reach the host, whose linked-filter lookups
   * and persisted jaql are keyed on the attribute.
   */
  it('keeps the sort out of the filter it publishes', () => {
    const onFilterUpdate = vi.fn();
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Years}
        isMultiselect={true}
        onFilterUpdate={onFilterUpdate}
      />,
    );

    fireEvent.click(getByTestId('granularity-change'));
    fireEvent.click(getByTestId('date-select-all'));
    onFilterUpdate.mockClear();
    fireEvent.click(getByTestId('date-apply'));

    expect(onFilterUpdate).toHaveBeenCalledTimes(1);
    expect(onFilterUpdate.mock.calls[0][0].attribute.getSort()).toBe(Sort.None);
  });

  // The date panel is a transaction: on a live dashboard every publish re-queries every
  // widget, so edits must buffer until Apply rather than landing one at a time.
  it('does not publish a date member edit until Apply', () => {
    const onFilterUpdate = vi.fn();
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Years}
        isMultiselect={true}
        onFilterUpdate={onFilterUpdate}
      />,
    );

    fireEvent.click(getByTestId('date-change'));
    fireEvent.click(getByTestId('date-select-all'));

    expect(onFilterUpdate).not.toHaveBeenCalled();
  });

  it('reflects a buffered date edit in the control without publishing it', () => {
    const onFilterUpdate = vi.fn();
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Years}
        isMultiselect={true}
        onFilterUpdate={onFilterUpdate}
      />,
    );

    fireEvent.click(getByTestId('date-select-all'));

    expect(getByTestId('date-select-value').textContent).toBe('includeAll');
    expect(onFilterUpdate).not.toHaveBeenCalled();
  });

  it('publishes the buffered date selection once on Apply', () => {
    const onFilterUpdate = vi.fn();
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Years}
        isMultiselect={true}
        onFilterUpdate={onFilterUpdate}
      />,
    );

    fireEvent.click(getByTestId('date-select-all'));
    fireEvent.click(getByTestId('date-apply'));

    expect(onFilterUpdate).toHaveBeenCalledTimes(1);
    const updated = onFilterUpdate.mock.calls[0][0];
    expect(updated.members).toEqual([]);
    expect(updated.config.excludeMembers).toBe(true);
  });

  it('publishes nothing on Cancel and puts the members back', () => {
    const onFilterUpdate = vi.fn();
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Years}
        isMultiselect={true}
        onFilterUpdate={onFilterUpdate}
      />,
    );

    fireEvent.click(getByTestId('date-select-all'));
    fireEvent.click(getByTestId('date-cancel'));

    expect(onFilterUpdate).not.toHaveBeenCalled();
    expect(getByTestId('date-select-value').textContent).toBe('');
  });

  // Rule: nothing inside the open panel may reach the dashboard before Apply — not a
  // member edit, and not a level change either.
  it('does not publish a level change made inside the open panel', () => {
    const onFilterUpdate = vi.fn();
    const onDateLevelChange = vi.fn();
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Years}
        isMultiselect={true}
        onFilterUpdate={onFilterUpdate}
        onDateLevelChange={onDateLevelChange}
      />,
    );

    onFilterUpdate.mockClear();
    fireEvent.click(getByTestId('granularity-change'));

    // The panel shows the drafted level, but nothing left the widget.
    expect(getByTestId('granularity-value').textContent).toBe('Months');
    expect(onFilterUpdate).not.toHaveBeenCalled();
    expect(onDateLevelChange).not.toHaveBeenCalled();
  });

  it('restores the level on Cancel without publishing anything', () => {
    const onFilterUpdate = vi.fn();
    const onDateLevelChange = vi.fn();
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Years}
        isMultiselect={true}
        onFilterUpdate={onFilterUpdate}
        onDateLevelChange={onDateLevelChange}
      />,
    );

    fireEvent.click(getByTestId('granularity-change'));
    fireEvent.click(getByTestId('date-select-all'));
    onFilterUpdate.mockClear();

    fireEvent.click(getByTestId('date-cancel'));

    expect(getByTestId('granularity-value').textContent).toBe(DateLevels.Years);
    expect(getByTestId('date-select-value').textContent).toBe('');
    expect(onFilterUpdate).not.toHaveBeenCalled();
    expect(onDateLevelChange).not.toHaveBeenCalled();
  });

  it('publishes the drafted level and its members together on Apply', () => {
    const onFilterUpdate = vi.fn();
    const onDateLevelChange = vi.fn();
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Years}
        isMultiselect={true}
        onFilterUpdate={onFilterUpdate}
        onDateLevelChange={onDateLevelChange}
      />,
    );

    fireEvent.click(getByTestId('granularity-change'));
    fireEvent.click(getByTestId('date-select-all'));
    onFilterUpdate.mockClear();

    fireEvent.click(getByTestId('date-apply'));

    // One update carrying both halves, not one per half.
    expect(onFilterUpdate).toHaveBeenCalledTimes(1);
    const published = onFilterUpdate.mock.calls[0][0];
    expect((published.attribute as DimensionalLevelAttribute).granularity).toBe('Months');
    expect(published.members).toEqual([]);
    expect(published.config.excludeMembers).toBe(true);
    // The host hears about the level only now, when it has actually taken effect.
    expect(onDateLevelChange).toHaveBeenCalledTimes(1);
    expect(onDateLevelChange.mock.calls[0][0].granularity).toBe('Months');
  });

  /**
   * Order matters to a host that rewrites dimension granularity on level change and
   * discards any selection captured against the old level: a filter published first
   * would be deleted by the level event behind it. The host also needs the level
   * first to resolve the previous linked filter by its old dim+level key.
   */
  it('reports the level before the filter when Apply commits both', () => {
    const order: string[] = [];
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Years}
        isMultiselect={true}
        onFilterUpdate={() => order.push('filter')}
        onDateLevelChange={() => order.push('level')}
      />,
    );

    fireEvent.click(getByTestId('granularity-change'));
    fireEvent.click(getByTestId('date-select-all'));
    order.length = 0;
    fireEvent.click(getByTestId('date-apply'));

    expect(order).toEqual(['level', 'filter']);
  });

  /**
   * A host may echo its own widget metadata back a moment after a commit, and that
   * echo can still carry the level the widget just left. The widget must hold the
   * level it committed: following the stale echo re-published the members it had
   * just committed AT THE OLD LEVEL, so a Years selection of 2009 came back as
   * `Q1 2009` — the year's key read as a quarter.
   */
  it('holds the level it committed when the host echoes back the old one', () => {
    const onFilterUpdate = vi.fn();
    const seeded = filterFactory.members(DM.Commerce.Date.Years, ['2013-01-01T00:00:00'], {
      guid: 'linked-guid',
      enableMultiSelection: true,
    }) as MembersFilter;
    const { getByTestId, rerender } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Years}
        isMultiselect={true}
        filter={seeded}
        onFilterUpdate={onFilterUpdate}
      />,
    );

    // Commit a level change: the stub drafts Months, Apply publishes it.
    fireEvent.click(getByTestId('granularity-change'));
    fireEvent.click(getByTestId('date-apply'));
    const committed = defined(
      onFilterUpdate.mock.calls.at(-1),
      'last onFilterUpdate call',
    )[0] as MembersFilter;
    expect((committed.attribute as DimensionalLevelAttribute).granularity).toBe(DateLevels.Months);

    // The host applies the filter but echoes the widget back at its previous level.
    onFilterUpdate.mockClear();
    rerender(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Years}
        isMultiselect={true}
        filter={committed}
        onFilterUpdate={onFilterUpdate}
      />,
    );

    expect(getByTestId('granularity-value').textContent).toBe(DateLevels.Months);
    onFilterUpdate.mock.calls.forEach(([published]) => {
      expect((published.attribute as DimensionalLevelAttribute).granularity).toBe(
        DateLevels.Months,
      );
    });
  });

  /**
   * The level the widget works at is its FILTER's, not its attribute's. A host can leave the
   * widget's own metadata behind — some bridges drop the level event entirely — and reading
   * the level from the attribute undid the commit: the widget came back at the old level and
   * re-published the new level's member keys under it, so a Years selection of 2009 turned
   * into `Q1 2009`.
   */
  it('works at the level its filter carries, not the one the host still names', () => {
    const onFilterUpdate = vi.fn();
    const committedAtYears = filterFactory.members(DM.Commerce.Date.Years, [
      '2009-01-01T00:00:00',
    ]) as MembersFilter;
    const hostStillAtQuarters = createLevelAttribute(
      DM.Commerce.Date.Years as DimensionalLevelAttribute,
      DateLevels.Quarters,
    );

    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={hostStillAtQuarters}
        isMultiselect={true}
        filter={committedAtYears}
        onFilterUpdate={onFilterUpdate}
      />,
    );

    expect(getByTestId('granularity-value').textContent).toBe(DateLevels.Years);

    // And it keeps publishing at that level rather than dragging the filter back.
    fireEvent.click(getByTestId('date-select-all'));
    fireEvent.click(getByTestId('date-apply'));
    const published = defined(
      onFilterUpdate.mock.calls.at(-1),
      'last onFilterUpdate call',
    )[0] as MembersFilter;
    expect((published.attribute as DimensionalLevelAttribute).granularity).toBe(DateLevels.Years);
  });

  /**
   * A granularity another FilterWidget or dashboard filter already uses on the same field is
   * "busy": it must not be offered at all. The host derives the list (e.g.
   * `withExcludedDateLevels`) and the panel must honour it — the requirement the
   * two-dropdown control satisfied before this one. The widget's current level is still
   * surfaced even when excluded, so a List parked on a busy grain can name where it is.
   */
  it('does not offer a granularity another filter already claims', () => {
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Quarters}
        isMultiselect={true}
        onFilterUpdate={vi.fn()}
        excludedDateLevels={[DateLevels.Years, DateLevels.Months]}
      />,
    );

    const offered = defined(
      getByTestId('granularity-options').textContent,
      'granularity-options text',
    ).split(',');
    expect(offered).not.toContain(DateLevels.Years);
    expect(offered).not.toContain(DateLevels.Months);
    // Everything else the widget supports is still on offer, its own level included.
    expect(offered).toEqual([
      DateLevels.Quarters,
      DateLevels.Weeks,
      DateLevels.Days,
      DateLevels.AggHours,
      DateLevels.AggMinutesRoundTo15,
    ]);
  });

  it('still names the current level when that level is excluded as claimed by another filter', () => {
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Weeks}
        isMultiselect={true}
        onFilterUpdate={vi.fn()}
        excludedDateLevels={[DateLevels.Weeks, DateLevels.Years]}
      />,
    );

    expect(getByTestId('granularity-value').textContent).toBe(DateLevels.Weeks);
    const offered = defined(
      getByTestId('granularity-options').textContent,
      'granularity-options text',
    ).split(',');
    expect(offered[0]).toBe(DateLevels.Weeks);
    expect(offered).not.toContain(DateLevels.Years);
  });

  it('does not offer a Time Frame preset on a level another filter already claims', () => {
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Quarters}
        filterType="period"
        onFilterUpdate={vi.fn()}
        excludedDateLevels={[DateLevels.Years, DateLevels.Days]}
      />,
    );

    fireEvent.click(getByTestId('filter-widget-time-frame-trigger'));
    const keys = within(getByTestId('filter-widget-time-frame-list'))
      .getAllByRole('option')
      .map((row) =>
        (row.getAttribute('data-testid') ?? '').replace('filter-widget-time-frame-row-', ''),
      );
    expect(keys.some((key) => key.endsWith(':Year'))).toBe(false);
    expect(keys.some((key) => key.endsWith(':Day'))).toBe(false);
    expect(keys).toContain('this:1:Quarter');
  });

  it('does not offer presets on its own level while another filter claims it and nothing is picked', () => {
    // A fresh widget has no linked filter yet, so a dashboard filter on its level is not its own.
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Years}
        filterType="period"
        onFilterUpdate={vi.fn()}
        excludedDateLevels={[DateLevels.Years]}
      />,
    );

    fireEvent.click(getByTestId('filter-widget-time-frame-trigger'));
    const keys = within(getByTestId('filter-widget-time-frame-list'))
      .getAllByRole('option')
      .map((row) =>
        (row.getAttribute('data-testid') ?? '').replace('filter-widget-time-frame-row-', ''),
      );
    expect(keys.some((key) => key.endsWith(':Year'))).toBe(false);
  });

  it('disables Time Frame when every offered preset sits on a claimed level', () => {
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Quarters}
        filterType="period"
        onFilterUpdate={vi.fn()}
        timeFrames={['this:1:Year', 'last:1:Year']}
        excludedDateLevels={[DateLevels.Years]}
      />,
    );

    expect(getByTestId('filter-widget-time-frame-trigger')).toBeDisabled();
  });

  it('offers every level the widget supports when nothing is claimed', () => {
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Years}
        isMultiselect={true}
        onFilterUpdate={vi.fn()}
      />,
    );

    expect(
      defined(getByTestId('granularity-options').textContent, 'granularity-options text').split(
        ',',
      ),
    ).toEqual([
      DateLevels.Years,
      DateLevels.Quarters,
      DateLevels.Months,
      DateLevels.Weeks,
      DateLevels.Days,
      DateLevels.AggHours,
      DateLevels.AggMinutesRoundTo15,
    ]);
  });

  it('leaves the host alone on Apply when the level never moved', () => {
    const onDateLevelChange = vi.fn();
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Years}
        isMultiselect={true}
        onFilterUpdate={vi.fn()}
        onDateLevelChange={onDateLevelChange}
      />,
    );

    fireEvent.click(getByTestId('date-select-all'));
    fireEvent.click(getByTestId('date-apply'));

    expect(onDateLevelChange).not.toHaveBeenCalled();
  });

  /**
   * The ✕ on the closed trigger is not a panel edit — no panel is open, so no Apply is
   * coming to commit it. It used to route to the draft, which blanked the box while the
   * dashboard stayed filtered by values the widget no longer showed.
   */
  it('publishes at once when the closed date trigger is cleared', () => {
    const onFilterUpdate = vi.fn();
    defined(mockMembersData, 'mock members data').selectedMembers = [
      { key: '2010-04-01T00:00:00', title: 'Q2 2010', inactive: false },
    ];

    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Years}
        isMultiselect={true}
        onFilterUpdate={onFilterUpdate}
      />,
    );

    fireEvent.click(getByTestId('date-clear-filter'));

    expect(onFilterUpdate).toHaveBeenCalledTimes(1);
    const published = onFilterUpdate.mock.calls[0][0];
    expect(published.members).toEqual([]);
    expect(published.config.excludeMembers).toBe(false);
  });

  it('clears the date filter the same way the flat control does', () => {
    const dateUpdate = vi.fn();
    defined(mockMembersData, 'mock members data').selectedMembers = [
      { key: 'France', title: 'France', inactive: false },
    ];

    const dateRender = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Years}
        isMultiselect={true}
        onFilterUpdate={dateUpdate}
      />,
    );
    fireEvent.click(dateRender.getByTestId('date-clear-filter'));
    const fromDate = dateUpdate.mock.calls[0][0];
    dateRender.unmount();

    const flatUpdate = vi.fn();
    const flatRender = render(
      <FilterWidgetDropdown
        attribute={textAttribute}
        isMultiselect={true}
        onFilterUpdate={flatUpdate}
      />,
    );
    fireEvent.click(flatRender.getByTestId('clear-all'));
    const fromFlat = flatUpdate.mock.calls[0][0];

    expect(fromDate.members).toEqual(fromFlat.members);
    expect(fromDate.config.excludeMembers).toBe(fromFlat.config.excludeMembers);
  });

  it('keeps Clear inside the panel — members emptied, level kept, nothing published', () => {
    const onFilterUpdate = vi.fn();
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Years}
        isMultiselect={true}
        onFilterUpdate={onFilterUpdate}
      />,
    );

    fireEvent.click(getByTestId('granularity-change'));
    fireEvent.click(getByTestId('date-select-all'));
    onFilterUpdate.mockClear();

    fireEvent.click(getByTestId('date-clear-all'));

    expect(getByTestId('date-select-value').textContent).toBe('');
    // Clear resets the members only — the level the reader chose stays chosen.
    expect(getByTestId('granularity-value').textContent).toBe('Months');
    expect(onFilterUpdate).not.toHaveBeenCalled();
  });

  it('drops a buffered date edit when the level changes, since periods belong to a level', () => {
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Years}
        isMultiselect={true}
        onFilterUpdate={vi.fn()}
      />,
    );

    fireEvent.click(getByTestId('date-select-all'));
    fireEvent.click(getByTestId('granularity-change'));

    expect(getByTestId('date-select-value').textContent).toBe('');
  });

  // A level change used to emit this immediately. It no longer can: inside the panel the
  // level is a draft, and telling the host about a level the reader may cancel would put
  // the host's dimension metadata out of step with the filter. The level reaches the host on
  // Apply — asserted by "publishes the drafted level and its members together on Apply"
  // and "leaves the host alone on Apply when the level never moved".
  it('does not emit the level to the host while it is only drafted', () => {
    const onDateLevelChange = vi.fn();
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Years}
        onFilterUpdate={vi.fn()}
        onDateLevelChange={onDateLevelChange}
      />,
    );

    fireEvent.click(getByTestId('granularity-change'));

    expect(onDateLevelChange).not.toHaveBeenCalled();
  });

  it('re-queries members with a contains filter after a debounced search', () => {
    vi.useFakeTimers();
    try {
      const { getByTestId } = render(
        <FilterWidgetDropdown attribute={textAttribute} isMultiselect={true} />,
      );
      const callsBefore = mockUseGetFilterMembers.mock.calls.length;
      fireEvent.click(getByTestId('multi-search'));
      act(() => {
        vi.advanceTimersByTime(400);
      });
      expect(mockUseGetFilterMembers.mock.calls.length).toBeGreaterThan(callsBefore);
    } finally {
      vi.useRealTimers();
    }
  });

  /**
   * The date panel offers a search box over its value list. The widget used to skip the
   * text-search filter for date dimensions — a leftover from the two-dropdown UI, which had
   * no search box — so typing there updated the input and filtered nothing.
   */
  it('re-queries members when the date panel is searched', () => {
    vi.useFakeTimers();
    try {
      const { getByTestId } = render(
        <FilterWidgetDropdown attribute={DM.Commerce.Date.Years} isMultiselect={true} />,
      );
      const callsBefore = mockUseGetFilterMembers.mock.calls.length;

      fireEvent.click(getByTestId('date-search'));
      act(() => {
        vi.advanceTimersByTime(400);
      });

      expect(mockUseGetFilterMembers.mock.calls.length).toBeGreaterThan(callsBefore);
    } finally {
      vi.useRealTimers();
    }
  });

  // The date Apply path builds its filter by hand, because it has to carry a level the
  // committed filter does not have yet. That is exactly where the parts of a filter that
  // nothing on screen shows — the guid a dashboard identifies it by, the deactivated
  // members, the background filter — would be dropped without anyone noticing.
  it('preserves guid, deactivated members and background filter through a date Apply', () => {
    const onFilterUpdate = vi.fn();
    const background = filterFactory.members(DM.Commerce.Date.Years, ['2013-01-01T00:00:00']);
    const seeded = filterFactory.members(DM.Commerce.Date.Years, ['2010-01-01T00:00:00'], {
      guid: 'date-filter-guid',
      deactivatedMembers: ['2011-01-01T00:00:00'],
      backgroundFilter: background,
      enableMultiSelection: true,
    });

    // What the members query reports back for that seeded filter: the deactivated member
    // arrives as an inactive selection, which is how it survives a round trip.
    defined(mockMembersData, 'mock members data').selectedMembers = [
      { key: '2010-01-01T00:00:00', title: '2010', inactive: false },
      { key: '2011-01-01T00:00:00', title: '2011', inactive: true },
    ];

    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Years}
        isMultiselect={true}
        filter={seeded as MembersFilter}
        onFilterUpdate={onFilterUpdate}
      />,
    );

    onFilterUpdate.mockClear();
    fireEvent.click(getByTestId('date-apply'));

    expect(onFilterUpdate).toHaveBeenCalledTimes(1);
    const published = onFilterUpdate.mock.calls[0][0];
    expect(published.config.guid).toBe('date-filter-guid');
    expect(published.config.backgroundFilter).toBe(background);
    expect(published.config.enableMultiSelection).toBe(true);
    expect(published.config.deactivatedMembers).toEqual(['2011-01-01T00:00:00']);
  });

  /* The published attribute's name travels with the filter: it becomes the jaql title, so a
     host that syncs tile titles from the filter reads it as the linked filter tile's name.
     Left as the bare column name, the tile was renamed from `Years in Date` to `Date` the
     moment a value was picked. List Apply, Calendar Apply, and date Condition Apply all
     must pass `t` into createLevelAttribute for the same reason. */
  it('names the level attribute it publishes the way every date level is named', () => {
    const onFilterUpdate = vi.fn();
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Years}
        isMultiselect={true}
        onFilterUpdate={onFilterUpdate}
      />,
    );

    onFilterUpdate.mockClear();
    // The stub's level change drafts Months; Apply commits it with the selection.
    fireEvent.click(getByTestId('granularity-change'));
    fireEvent.click(getByTestId('date-apply'));

    const published = onFilterUpdate.mock.calls[0][0];
    expect(published.attribute.name).toBe('attribute.datetimeName.months(Date)');
  });

  // Not a pass-through: the deactivated list is re-derived from the selection, so an
  // inactive member has to move out of `members` and into `deactivatedMembers` on its own.
  it('re-derives deactivated members from the selection on a date Apply', () => {
    const onFilterUpdate = vi.fn();
    defined(mockMembersData, 'mock members data').selectedMembers = [
      { key: '2010-01-01T00:00:00', title: '2010', inactive: false },
      { key: '2011-01-01T00:00:00', title: '2011', inactive: true },
    ];

    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Years}
        isMultiselect={true}
        onFilterUpdate={onFilterUpdate}
      />,
    );

    fireEvent.click(getByTestId('date-apply'));

    const published = onFilterUpdate.mock.calls[0][0];
    expect(published.members).toEqual(['2010-01-01T00:00:00']);
    expect(published.config.deactivatedMembers).toEqual(['2011-01-01T00:00:00']);
  });

  // The date Apply must emit exactly what the flat control emits for the same selection —
  // same helper, same derivation — or the two halves of one widget would disagree about
  // what a filter is.
  it('emits the same payload as the flat control for the same selection', () => {
    const dateUpdate = vi.fn();
    defined(mockMembersData, 'mock members data').selectedMembers = [
      { key: '2010-01-01T00:00:00', title: '2010', inactive: false },
    ];

    const dateRender = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Years}
        isMultiselect={true}
        onFilterUpdate={dateUpdate}
      />,
    );
    fireEvent.click(dateRender.getByTestId('date-apply'));
    const fromDate = dateUpdate.mock.calls[0][0];
    dateRender.unmount();

    const flatUpdate = vi.fn();
    // A text dimension, because that is what renders the flat control at all — the
    // comparison is of the config the two publish paths build, not of the attribute.
    const flatRender = render(
      <FilterWidgetDropdown
        attribute={textAttribute}
        isMultiselect={true}
        onFilterUpdate={flatUpdate}
      />,
    );
    fireEvent.click(flatRender.getByTestId('multi-change'));
    const fromFlat = flatUpdate.mock.calls[0][0];

    expect(fromDate.config.enableMultiSelection).toBe(fromFlat.config.enableMultiSelection);
    expect(fromDate.config.deactivatedMembers).toEqual(fromFlat.config.deactivatedMembers);
    expect(Object.keys(fromDate.config).sort()).toEqual(Object.keys(fromFlat.config).sort());
  });

  it('seeds the dropdown from the provided filter', () => {
    const filter = filterFactory.members(textAttribute, ['Italy']);
    defined(mockMembersData, 'mock members data').selectedMembers = [
      { key: 'Italy', title: 'Italy', inactive: false },
    ];
    const { getByTestId } = render(
      <FilterWidgetDropdown attribute={textAttribute} isMultiselect={false} filter={filter} />,
    );
    expect(getByTestId('select-value').textContent).toBe('Italy');
  });

  it('drops the selection to a single member when switching from multi to single', () => {
    const onFilterUpdate = vi.fn();
    const multiFilter = filterFactory.members(textAttribute, ['France', 'Italy'], {
      enableMultiSelection: true,
    });
    const { rerender } = render(
      <FilterWidgetDropdown
        attribute={textAttribute}
        isMultiselect={true}
        filter={multiFilter}
        onFilterUpdate={onFilterUpdate}
      />,
    );
    onFilterUpdate.mockClear();

    rerender(
      <FilterWidgetDropdown
        attribute={textAttribute}
        isMultiselect={false}
        filter={multiFilter}
        onFilterUpdate={onFilterUpdate}
      />,
    );

    expect(onFilterUpdate).toHaveBeenCalledTimes(1);
    const emitted = onFilterUpdate.mock.calls[0][0];
    expect(emitted.members).toHaveLength(1);
    expect(emitted.config.enableMultiSelection).toBe(false);
  });

  const getMembersHookCalls = (fromIndex = 0): MembersHookParams[] =>
    mockUseGetFilterMembers.mock.calls.slice(fromIndex).map(([params]) => params);

  it('queries members for the new attribute after mounting with an empty one (editor flow)', () => {
    const empty = createAttribute({ name: '', expression: '', type: 'text' });
    const onFilterUpdate = vi.fn();
    const { rerender } = render(
      <FilterWidgetDropdown
        attribute={empty}
        isMultiselect={true}
        onFilterUpdate={onFilterUpdate}
      />,
    );
    const callsBeforeSwap = mockUseGetFilterMembers.mock.calls.length;

    rerender(
      <FilterWidgetDropdown
        attribute={textAttribute}
        isMultiselect={true}
        onFilterUpdate={onFilterUpdate}
      />,
    );

    const callsAfterSwap = getMembersHookCalls(callsBeforeSwap);
    const enabledCalls = callsAfterSwap.filter((params) => params.enabled);
    expect(enabledCalls.length).toBeGreaterThan(0);
    enabledCalls.forEach((params) => {
      expect(params.filter.attribute.expression).toBe('[Country.Country]');
    });
  });

  it('queries members at the prop granularity after mounting empty then receiving a non-Years date level', () => {
    const empty = createAttribute({ name: '', expression: '', type: 'text' });
    const quarters = createLevelAttribute(
      DM.Commerce.Date.Years as DimensionalLevelAttribute,
      DateLevels.Quarters,
    );
    const onFilterUpdate = vi.fn();
    const { rerender, getByTestId } = render(
      <FilterWidgetDropdown
        attribute={empty}
        isMultiselect={true}
        onFilterUpdate={onFilterUpdate}
      />,
    );
    const callsBeforeSwap = mockUseGetFilterMembers.mock.calls.length;

    rerender(
      <FilterWidgetDropdown
        attribute={quarters}
        isMultiselect={true}
        onFilterUpdate={onFilterUpdate}
      />,
    );

    expect(getByTestId('granularity-value').textContent).toBe(DateLevels.Quarters);

    const enabledCalls = getMembersHookCalls(callsBeforeSwap).filter((params) => params.enabled);
    expect(enabledCalls.length).toBeGreaterThan(0);
    enabledCalls.forEach((params) => {
      expect(params.filter.attribute.expression).toBe(quarters.expression);
      expect(isLevelAttribute(params.filter.attribute)).toBe(true);
      expect((params.filter.attribute as DimensionalLevelAttribute).granularity).toBe(
        DateLevels.Quarters,
      );
    });
  });

  it('queries members at the new level after a same-expression Years to Quarters prop update', () => {
    const years = DM.Commerce.Date.Years;
    const quarters = createLevelAttribute(years as DimensionalLevelAttribute, DateLevels.Quarters);
    const onFilterUpdate = vi.fn();
    const { rerender, getByTestId } = render(
      <FilterWidgetDropdown
        attribute={years}
        isMultiselect={true}
        onFilterUpdate={onFilterUpdate}
      />,
    );
    expect(getByTestId('granularity-value').textContent).toBe(DateLevels.Years);
    const callsBeforeSwap = mockUseGetFilterMembers.mock.calls.length;

    rerender(
      <FilterWidgetDropdown
        attribute={quarters}
        isMultiselect={true}
        onFilterUpdate={onFilterUpdate}
      />,
    );

    expect(getByTestId('granularity-value').textContent).toBe(DateLevels.Quarters);

    const enabledCalls = getMembersHookCalls(callsBeforeSwap).filter((params) => params.enabled);
    expect(enabledCalls.length).toBeGreaterThan(0);
    enabledCalls.forEach((params) => {
      expect(params.filter.attribute.expression).toBe(quarters.expression);
      expect(isLevelAttribute(params.filter.attribute)).toBe(true);
      expect((params.filter.attribute as DimensionalLevelAttribute).granularity).toBe(
        DateLevels.Quarters,
      );
    });
  });

  it('disables the member query while no dimension is picked (empty attribute)', () => {
    const empty = createAttribute({ name: '', expression: '', type: 'text' });
    render(<FilterWidgetDropdown attribute={empty} isMultiselect={true} />);

    getMembersHookCalls().forEach((params) => {
      expect(params.enabled).toBe(false);
    });
  });

  it('queries members for the new attribute after a dimension swap', () => {
    const onFilterUpdate = vi.fn();
    const brand = createAttribute({ name: 'Brand', expression: '[Brand.Brand]', type: 'text' });
    const { rerender } = render(
      <FilterWidgetDropdown
        attribute={textAttribute}
        isMultiselect={true}
        onFilterUpdate={onFilterUpdate}
      />,
    );
    onFilterUpdate.mockClear();
    const callsBeforeSwap = mockUseGetFilterMembers.mock.calls.length;

    rerender(
      <FilterWidgetDropdown
        attribute={brand}
        isMultiselect={true}
        onFilterUpdate={onFilterUpdate}
      />,
    );

    const enabledCalls = getMembersHookCalls(callsBeforeSwap).filter((params) => params.enabled);
    expect(enabledCalls.length).toBeGreaterThan(0);
    enabledCalls.forEach((params) => {
      expect(params.filter.attribute.expression).toBe('[Brand.Brand]');
    });
    expect(onFilterUpdate).toHaveBeenCalled();
    const emitted = defined(onFilterUpdate.mock.calls.at(-1), 'last onFilterUpdate call')[0];
    expect(emitted.members).toEqual([]);
    expect(emitted.attribute.expression).toBe('[Brand.Brand]');
  });

  it('enables multiselect without dropping members when switching from single to multi', () => {
    const onFilterUpdate = vi.fn();
    const singleFilter = filterFactory.members(textAttribute, ['France'], {
      enableMultiSelection: false,
    });
    const { rerender } = render(
      <FilterWidgetDropdown
        attribute={textAttribute}
        isMultiselect={false}
        filter={singleFilter}
        onFilterUpdate={onFilterUpdate}
      />,
    );
    onFilterUpdate.mockClear();

    rerender(
      <FilterWidgetDropdown
        attribute={textAttribute}
        isMultiselect={true}
        filter={singleFilter}
        onFilterUpdate={onFilterUpdate}
      />,
    );

    expect(onFilterUpdate).toHaveBeenCalledTimes(1);
    const emitted = onFilterUpdate.mock.calls[0][0];
    expect(emitted.members).toEqual(['France']);
    expect(emitted.config.enableMultiSelection).toBe(true);
  });
});

// The control's styling (`styleOptions.control`) must reach the controls. Colours travel as
// the style itself — a colour it left unset must stay unset, so the control can fall through
// to the dashboard theme rather than to a default that would outrank it.
describe('FilterWidgetDropdown control styling', () => {
  beforeEach(() => {
    mockMembersData = {
      selectedMembers: [],
      allMembers: [{ key: 'France', title: 'France' }],
      excludeMembers: false,
      enableMultiSelection: false,
    };
    mockMembersLoading = false;
    mockAllItemsLoaded = true;
  });

  const control = {
    primaryText: '#101010',
    background: '#fafafa',
    accentColor: '#94f5f0',
    size: 'xl',
    cornerRadius: 'xl',
    alignHorizontal: 'center',
    alignVertical: 'bottom',
  } as const;

  it('passes size, radius and the set colour tokens to the members control', () => {
    const { getByTestId } = render(
      <FilterWidgetDropdown attribute={textAttribute} controlStyleOptions={control} />,
    );

    expect(
      JSON.parse(defined(getByTestId('select-design').textContent, 'select-design text')),
    ).toEqual({
      size: 'xl',
      radius: 'xl',
      controlStyle: control,
    });
  });

  it('passes the same tokens to the date control', () => {
    const { getByTestId } = render(
      <FilterWidgetDropdown attribute={DM.Commerce.Date.Years} controlStyleOptions={control} />,
    );

    expect(JSON.parse(defined(getByTestId('date-design').textContent, 'date-design text'))).toEqual(
      {
        size: 'xl',
        radius: 'xl',
        controlStyle: control,
      },
    );
  });

  it('leaves the control on its own defaults when no Filter Style is set', () => {
    const { getByTestId } = render(<FilterWidgetDropdown attribute={textAttribute} />);

    expect(
      JSON.parse(defined(getByTestId('select-design').textContent, 'select-design text')),
    ).toEqual({
      size: 's',
      radius: 's',
    });
  });

  // The `--fw-*` contract is published by the control itself (see filter-select.test.tsx);
  // the tile only has to place it.
  it('aligns the control inside the tile', () => {
    const { getByTestId } = render(
      <FilterWidgetDropdown attribute={textAttribute} controlStyleOptions={control} />,
    );

    const root = getByTestId('filter-widget-dropdown');
    expect(root.style.justifyContent).toBe('center');
    expect(root.style.alignItems).toBe('flex-end');
    expect(root.style.height).toBe('100%');
  });
});

describe('FilterWidgetDropdown — the widget’s own dimension filters', () => {
  const allowedCountries = filterFactory.members(textAttribute, ['France', 'Italy']);
  const costOverThreshold = filterFactory.greaterThan(
    createAttribute({ name: 'Cost', expression: '[Commerce.Cost]', type: 'numeric' }),
    400,
  );

  beforeEach(() => {
    mockMembersData = {
      selectedMembers: [],
      allMembers: [
        { key: 'France', title: 'France' },
        { key: 'Italy', title: 'Italy' },
      ],
      excludeMembers: false,
      enableMultiSelection: true,
    };
    mockMembersLoading = false;
    mockAllItemsLoaded = true;
  });

  it('carries a same-dimension restriction on select-all, so "all" means the allowed members', () => {
    const onFilterUpdate = vi.fn();
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={textAttribute}
        isMultiselect={true}
        parentFilters={[allowedCountries]}
        dimensionFilters={[allowedCountries]}
        onFilterUpdate={onFilterUpdate}
      />,
    );

    fireEvent.click(getByTestId('select-all'));

    const updated = onFilterUpdate.mock.calls[0][0];
    expect(updated.members).toEqual([]);
    expect(updated.config.excludeMembers).toBe(true);
    expect(updated.config.backgroundFilter).toBe(allowedCountries);
  });

  it('does not carry the restriction on an ordinary member pick — that member is already allowed', () => {
    const onFilterUpdate = vi.fn();
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={textAttribute}
        isMultiselect={true}
        parentFilters={[allowedCountries]}
        dimensionFilters={[allowedCountries]}
        onFilterUpdate={onFilterUpdate}
      />,
    );

    fireEvent.click(getByTestId('multi-change'));

    const updated = onFilterUpdate.mock.calls[0][0];
    expect(updated.members).toEqual(['France']);
    expect(updated.config.backgroundFilter).toBeUndefined();
  });

  it('does not carry the restriction when the reader has selected nothing', () => {
    const onFilterUpdate = vi.fn();
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={textAttribute}
        isMultiselect={true}
        parentFilters={[allowedCountries]}
        dimensionFilters={[allowedCountries]}
        onFilterUpdate={onFilterUpdate}
      />,
    );

    fireEvent.click(getByTestId('clear-all'));

    // Qualifying an empty selection filtered the dashboard before any value was picked.
    const updated = onFilterUpdate.mock.calls[0][0];
    expect(updated.members).toEqual([]);
    expect(updated.config.excludeMembers).toBe(false);
    expect(updated.config.backgroundFilter).toBeUndefined();
  });

  /* A nested clause is split back out onto its parent's dim at query time, so it cannot name a
     second dimension. Such a filter still narrows the dropdown list; the published filter cannot
     express it. Documented limitation — see the design doc. */
  it('cannot carry a restriction on another dimension, and does not try to', () => {
    const onFilterUpdate = vi.fn();
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={textAttribute}
        isMultiselect={true}
        parentFilters={[costOverThreshold]}
        dimensionFilters={[costOverThreshold]}
        onFilterUpdate={onFilterUpdate}
      />,
    );

    fireEvent.click(getByTestId('select-all'));

    const updated = onFilterUpdate.mock.calls[0][0];
    expect(updated.members).toEqual([]);
    expect(updated.config.excludeMembers).toBe(true);
    expect(updated.config.backgroundFilter).toBeUndefined();
  });

  it('keeps the published filter a fixed size however many members the restriction allows', () => {
    const onFilterUpdate = vi.fn();
    const excludeOne = filterFactory.members(textAttribute, ['Italy'], { excludeMembers: true });
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={textAttribute}
        isMultiselect={true}
        parentFilters={[excludeOne]}
        dimensionFilters={[excludeOne]}
        onFilterUpdate={onFilterUpdate}
      />,
    );

    fireEvent.click(getByTestId('select-all'));

    // Excluding one member must not spell out every other member of the dimension.
    const updated = onFilterUpdate.mock.calls[0][0];
    expect(updated.members).toEqual([]);
    expect(updated.config.backgroundFilter).toBe(excludeOne);
  });

  it('keeps select-all representational when nothing restricts the widget', () => {
    const onFilterUpdate = vi.fn();
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={textAttribute}
        isMultiselect={true}
        onFilterUpdate={onFilterUpdate}
      />,
    );

    fireEvent.click(getByTestId('select-all'));

    const updated = onFilterUpdate.mock.calls[0][0];
    expect(updated.members).toEqual([]);
    expect(updated.config.excludeMembers).toBe(true);
    expect(updated.config.backgroundFilter).toBeUndefined();
  });

  it('keeps the restriction out of the member query, which the host already scopes', () => {
    const seeded = filterFactory.members(textAttribute, ['France'], {
      backgroundFilter: allowedCountries,
    }) as MembersFilter;
    mockUseGetFilterMembers.mockClear();

    render(
      <FilterWidgetDropdown
        attribute={textAttribute}
        isMultiselect={true}
        filter={seeded}
        parentFilters={[allowedCountries]}
        dimensionFilters={[allowedCountries]}
        onFilterUpdate={vi.fn()}
      />,
    );

    // Applying it here as well would double it, and would outlive the dimension filter itself.
    const queries = activeMemberQueries();
    expect(queries.length).toBeGreaterThan(0);
    queries.forEach((queried) => {
      expect(queried.config.backgroundFilter).toBeUndefined();
    });
  });

  it('stops applying a restriction the widget no longer has, once its dimension filter is deleted', () => {
    const onFilterUpdate = vi.fn();
    const seeded = filterFactory.members(textAttribute, ['France'], {
      backgroundFilter: allowedCountries,
    }) as MembersFilter;
    mockUseGetFilterMembers.mockClear();

    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={textAttribute}
        isMultiselect={true}
        filter={seeded}
        parentFilters={[]}
        dimensionFilters={[]}
        onFilterUpdate={onFilterUpdate}
      />,
    );

    // The member list must widen back out...
    const queries = activeMemberQueries();
    expect(queries.length).toBeGreaterThan(0);
    queries.forEach((queried) => {
      expect(queried.config.backgroundFilter).toBeUndefined();
    });

    // ...and the next publish must not carry the deleted restriction either.
    fireEvent.click(getByTestId('select-all'));
    expect(onFilterUpdate.mock.calls[0][0].config.backgroundFilter).toBeUndefined();
  });

  it('never narrows its own list by the restriction it published, whatever the host passes', () => {
    const seeded = filterFactory.members(textAttribute, ['France'], {
      backgroundFilter: allowedCountries,
    }) as MembersFilter;
    mockUseGetFilterMembers.mockClear();

    // No `dimensionFilters` at all: an older host, or standalone use. The nested clause on the
    // filter is still the widget's own output, so feeding it back would pin the list forever.
    render(
      <FilterWidgetDropdown
        attribute={textAttribute}
        isMultiselect={true}
        filter={seeded}
        onFilterUpdate={vi.fn()}
      />,
    );

    expect(activeMemberQueries()[0].config.backgroundFilter).toBeUndefined();
  });
});

// ── Calendar filter type ──────────────────────────────────────────────────
// The calendar is offered for datetime dimensions only, works at Day granularity alone,
// and emits the same member payload the List control does for the same days.

describe('FilterWidgetDropdown — calendar', () => {
  beforeEach(() => {
    mockMembersData = {
      selectedMembers: [],
      allMembers: [],
      excludeMembers: false,
      enableMultiSelection: false,
    };
    mockDayStats = { count: 365, min: '2026-01-01T00:00:00', max: '2026-12-31T00:00:00' };
  });

  afterEach(() => {
    mockDayStats = undefined;
    vi.clearAllMocks();
  });

  /* AC-1: the calendar renders in place of the list for a datetime dimension. */
  it('renders the calendar for a datetime dimension', () => {
    const { getByTestId, queryByTestId } = render(
      <FilterWidgetDropdown attribute={DM.Commerce.Date.Years} filterType="calendar" />,
    );

    expect(getByTestId('filter-widget-date-picker')).toBeInTheDocument();
    expect(queryByTestId('filter-widget-date-select')).toBeNull();
  });

  /* AC-2: the calendar is not offered for a non-datetime dimension — a widget configured
     that way falls back to the member list rather than rendering an empty calendar. */
  it('falls back to the member list for a non-datetime dimension', () => {
    const { queryByTestId, getByTestId } = render(
      <FilterWidgetDropdown attribute={textAttribute} filterType="calendar" />,
    );

    expect(queryByTestId('filter-widget-date-picker')).toBeNull();
    expect(getByTestId('filter-widget-members-select')).toBeInTheDocument();
  });

  /* AC-3: a datetime dimension whose type is List still renders the member list. */
  it('leaves the List type on a datetime dimension unchanged', () => {
    const { getByTestId, queryByTestId } = render(
      <FilterWidgetDropdown attribute={DM.Commerce.Date.Years} filterType="members" />,
    );

    expect(getByTestId('filter-widget-date-select')).toBeInTheDocument();
    expect(queryByTestId('filter-widget-date-picker')).toBeNull();
  });

  it('asks for the dimension bounds at Day granularity, and only for the calendar', () => {
    render(<FilterWidgetDropdown attribute={DM.Commerce.Date.Years} filterType="calendar" />);

    const enabled = mockUseGetAttributeStats.mock.calls.filter(([{ enabled }]) => enabled);
    expect(enabled).toHaveLength(1);
    expect(enabled[0][0].attribute.granularity).toBe(DateLevels.Days);
  });

  it('does not ask for the bounds while the List control is on screen', () => {
    render(<FilterWidgetDropdown attribute={DM.Commerce.Date.Years} filterType="members" />);

    expect(mockUseGetAttributeStats.mock.calls.every(([{ enabled }]) => !enabled)).toBe(true);
  });

  it('hands the reported bounds to the calendar', () => {
    const { getByTestId } = render(
      <FilterWidgetDropdown attribute={DM.Commerce.Date.Years} filterType="calendar" />,
    );

    expect(getByTestId('date-picker-bounds').textContent).toBe(
      `${new Date('2026-01-01T00:00:00').toISOString()}|${new Date(
        '2026-12-31T00:00:00',
      ).toISOString()}`,
    );
  });

  it('reads the committed day members back as calendar text', () => {
    mockMembersData = {
      selectedMembers: [
        { key: '2026-09-15T00:00:00', title: '2026-09-15', inactive: false },
        { key: '2026-09-20T00:00:00', title: '2026-09-20', inactive: false },
      ],
      allMembers: [],
      excludeMembers: false,
      enableMultiSelection: true,
    };

    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Days}
        filterType="calendar"
        isMultiselect={true}
      />,
    );

    expect(getByTestId('date-picker-value').textContent).toBe('09/15/2026,09/20/2026');
  });

  /* AC-4: the published filter carries the chosen days as Day-granularity members. */
  it('publishes the chosen days as Day-granularity members', () => {
    const onFilterUpdate = vi.fn();
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Years}
        filterType="calendar"
        onFilterUpdate={onFilterUpdate}
      />,
    );

    fireEvent.click(getByTestId('date-picker-pick'));

    expect(onFilterUpdate).toHaveBeenCalledTimes(1);
    const published = onFilterUpdate.mock.calls[0][0] as MembersFilter;
    expect(published.members).toEqual(['2026-09-15T00:00:00']);
    expect(isLevelAttribute(published.attribute)).toBe(true);
    expect((published.attribute as DimensionalLevelAttribute).granularity).toBe(DateLevels.Days);
  });

  /**
   * AC-4's real claim: for the same days, the calendar and the List control produce the
   * same payload. Built here by handing the List control's own commit helper the same
   * members, so a divergence in either path fails this.
   */
  it('publishes the payload the List control produces for the same days', () => {
    const onFilterUpdate = vi.fn();
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Years}
        filterType="calendar"
        isMultiselect={true}
        onFilterUpdate={onFilterUpdate}
      />,
    );

    fireEvent.click(getByTestId('date-picker-pick-many'));
    const fromCalendar = onFilterUpdate.mock.calls[0][0] as MembersFilter;

    const dayAttribute = createLevelAttribute(
      DM.Commerce.Date.Years as DimensionalLevelAttribute,
      DateLevels.Days,
      // The same interpolation the i18n mock above does, so the level's title matches.
      ((key: string, options?: { columnName?: string }) =>
        options?.columnName ? `${key}(${options.columnName})` : key) as never,
    );
    /* The List control commits by moving the filter to the level and handing it to
       `withMembersFilterSelection`. Rebuilding the expectation that way means a calendar
       that ever built its payload by hand — dropping the config, ordering the members
       differently, adding a clause of its own — fails here. */
    const fromList = withMembersFilterSelection(
      filterFactory.members(dayAttribute, [], {
        guid: fromCalendar.config.guid,
        enableMultiSelection: fromCalendar.config.enableMultiSelection,
      }) as MembersFilter,
      {
        selectedMembers: [
          { key: '2026-09-15T00:00:00', title: '09/15/2026' },
          { key: '2026-09-20T00:00:00', title: '09/20/2026' },
        ],
        excludeMembers: false,
      },
    );

    expect(fromCalendar.jaql()).toEqual(fromList.jaql());
    // And the days themselves, spelled out, so the shared helper cannot hide a mistake.
    expect(fromCalendar.members).toEqual(['2026-09-15T00:00:00', '2026-09-20T00:00:00']);
  });

  it('publishes an empty selection when the calendar is cleared', () => {
    const onFilterUpdate = vi.fn();
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Years}
        filterType="calendar"
        onFilterUpdate={onFilterUpdate}
      />,
    );

    fireEvent.click(getByTestId('date-picker-clear'));

    expect((onFilterUpdate.mock.calls[0][0] as MembersFilter).members).toEqual([]);
  });

  /* The calendar can only speak in days, so committing from a coarser level has to report
     the level move before the filter — the order a host relies on to keep the selection. */
  it('reports the move to Day granularity before publishing the filter', () => {
    const order: string[] = [];
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Years}
        filterType="calendar"
        onDateLevelChange={() => order.push('level')}
        onFilterUpdate={() => order.push('filter')}
      />,
    );

    fireEvent.click(getByTestId('date-picker-pick'));

    expect(order).toEqual(['level', 'filter']);
  });

  it('does not report a level move when the dimension is already at Day granularity', () => {
    const onDateLevelChange = vi.fn();
    const onFilterUpdate = vi.fn();
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Days}
        filterType="calendar"
        onDateLevelChange={onDateLevelChange}
        onFilterUpdate={onFilterUpdate}
      />,
    );

    fireEvent.click(getByTestId('date-picker-pick'));

    expect(onDateLevelChange).not.toHaveBeenCalled();
    // The pick still reaches the host — only the level report is withheld.
    expect(onFilterUpdate).toHaveBeenCalled();
  });

  /* A host may omit `onFilterUpdate` — the prop is optional. Publishing then has nothing to
     call, which must be a no-op rather than a `TypeError`: the pick used to reach the hook
     through a cast that claimed the callback was always there. */
  it('applies a pick without a host callback, rather than throwing', () => {
    const { getByTestId } = render(
      <FilterWidgetDropdown attribute={DM.Commerce.Date.Days} filterType="calendar" />,
    );

    expect(() => fireEvent.click(getByTestId('date-picker-pick'))).not.toThrow();
  });

  /* AC-20: the Multi-select setting is what switches the calendar's two shapes. */
  it('follows the multi-select setting', () => {
    const { getByTestId, rerender } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Days}
        filterType="calendar"
        isMultiselect={false}
      />,
    );
    expect(getByTestId('date-picker-mock').dataset.multiselect).toBe('false');

    rerender(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Days}
        filterType="calendar"
        isMultiselect={true}
      />,
    );
    expect(getByTestId('date-picker-mock').dataset.multiselect).toBe('true');
  });

  /**
   * AC-28, in the case the settings side cannot cover: a widget still being **created**,
   * where no dashboard filter is linked yet. The host has nothing to reduce on the control's
   * behalf, so the control has to honour its own setting — the calendar must drop to one day
   * (the earliest, which the trigger already names) and render single.
   *
   * The selection is seeded through the members data rather than a `filter` prop, which is
   * how it arrives for an unsaved widget — and is exactly the case the old reduction missed,
   * because it read the synchronized filter's empty `members` and so published nothing.
   */
  it('reduces the calendar selection to the earliest day when Multi-select is turned off', () => {
    mockMembersData = {
      selectedMembers: [
        { key: '2026-09-20T00:00:00', title: '2026-09-20', inactive: false },
        { key: '2026-09-15T00:00:00', title: '2026-09-15', inactive: false },
      ],
      allMembers: [],
      excludeMembers: false,
      enableMultiSelection: true,
    };
    const onFilterUpdate = vi.fn();
    const props = {
      attribute: DM.Commerce.Date.Days,
      filterType: 'calendar' as const,
      onFilterUpdate,
    };
    const { getByTestId, rerender } = render(<FilterWidgetDropdown {...props} isMultiselect />);
    expect(getByTestId('date-picker-mock').dataset.multiselect).toBe('true');
    onFilterUpdate.mockClear();

    rerender(<FilterWidgetDropdown {...props} isMultiselect={false} />);

    // Keeps the EARLIEST day, not the first one clicked.
    const published = onFilterUpdate.mock.calls.at(-1)?.[0] as MembersFilter | undefined;
    expect(published?.members).toEqual(['2026-09-15T00:00:00']);
    expect(published?.config.enableMultiSelection).toBe(false);
  });

  /* Turning it back on must not discard what is already selected. */
  it('keeps the calendar selection when Multi-select is turned back on', () => {
    mockMembersData = {
      selectedMembers: [
        { key: '2026-09-15T00:00:00', title: '2026-09-15', inactive: false },
        { key: '2026-09-20T00:00:00', title: '2026-09-20', inactive: false },
      ],
      allMembers: [],
      excludeMembers: false,
      enableMultiSelection: false,
    };
    const onFilterUpdate = vi.fn();
    const props = {
      attribute: DM.Commerce.Date.Days,
      filterType: 'calendar' as const,
      onFilterUpdate,
    };
    const { rerender } = render(<FilterWidgetDropdown {...props} isMultiselect={false} />);
    onFilterUpdate.mockClear();

    rerender(<FilterWidgetDropdown {...props} isMultiselect />);

    const published = onFilterUpdate.mock.calls.at(-1)?.[0] as MembersFilter | undefined;
    expect(published?.members).toEqual(['2026-09-15T00:00:00', '2026-09-20T00:00:00']);
    expect(published?.config.enableMultiSelection).toBe(true);
  });
});

describe('FilterWidgetDropdown — range', () => {
  beforeEach(() => {
    mockMembersData = {
      selectedMembers: [],
      allMembers: [],
      excludeMembers: false,
      enableMultiSelection: false,
    };
    mockDayStats = { count: 365, min: '2026-01-01T00:00:00', max: '2026-12-31T00:00:00' };
  });

  afterEach(() => {
    mockDayStats = undefined;
    vi.clearAllMocks();
  });

  /* Range renders in place of the list for a datetime dimension. */
  it('renders the Range picker for a datetime dimension', () => {
    const { getByTestId, queryByTestId } = render(
      <FilterWidgetDropdown attribute={DM.Commerce.Date.Years} filterType="range" />,
    );

    expect(getByTestId('filter-widget-date-range-picker')).toBeInTheDocument();
    expect(queryByTestId('date-range-picker-mock')).toBeInTheDocument();
    expect(queryByTestId('filter-widget-date-select')).toBeNull();
  });

  /* Not offered for a non-datetime dimension — falls back to the member list. */
  it('falls back to the member list for a non-datetime dimension', () => {
    const { queryByTestId, getByTestId } = render(
      <FilterWidgetDropdown attribute={textAttribute} filterType="range" />,
    );

    expect(queryByTestId('filter-widget-date-range-picker')).toBeNull();
    expect(getByTestId('filter-widget-members-select')).toBeInTheDocument();
  });

  it('asks for the dimension bounds at Day granularity, and only for Range', () => {
    render(<FilterWidgetDropdown attribute={DM.Commerce.Date.Years} filterType="range" />);

    const enabled = mockUseGetAttributeStats.mock.calls.filter(([{ enabled }]) => enabled);
    expect(enabled).toHaveLength(1);
    expect(enabled[0][0].attribute.granularity).toBe(DateLevels.Days);
  });

  it('hands the reported bounds to the Range picker', () => {
    const { getByTestId } = render(
      <FilterWidgetDropdown attribute={DM.Commerce.Date.Years} filterType="range" />,
    );

    expect(getByTestId('date-range-picker-bounds').textContent).toBe(
      `${new Date('2026-01-01T00:00:00').toISOString()}|${new Date(
        '2026-12-31T00:00:00',
      ).toISOString()}`,
    );
  });

  it('passes an editable inclusive DateRangeFilter through unchanged', () => {
    const filter = filterFactory.dateRange(DM.Commerce.Date.Years, '2026-01-14', '2026-04-10');
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Years}
        filterType="range"
        filter={filter}
      />,
    );

    expect(getByTestId('date-range-picker-filter')).toHaveTextContent('set');
    expect(getByTestId('date-range-picker-mock')).toBeInTheDocument();
  });

  /* CodeRabbit review finding: a linked filter Range cannot read must not silently render
     as two empty fields, which looks like include-all while the dashboard is actually
     filtered — Range now shows the same "cannot be edited here" stub Condition already
     has for its own unrepresentable shapes. */
  it('shows unsupported copy instead of empty fields for a relative filter it cannot read', () => {
    const relative = filterFactory.dateRelativeTo(DM.Commerce.Date.Years, 0, 3);
    const { getByTestId, queryByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Years}
        filterType="range"
        filter={relative}
      />,
    );

    expect(getByTestId('filter-widget-range-unsupported')).toBeInTheDocument();
    expect(queryByTestId('date-range-picker-mock')).toBeNull();
  });

  it('shows unsupported copy for an exclusive Before anchor it cannot read', () => {
    const before = filterFactory.dateBefore(DM.Commerce.Date.Years, '2026-04-10');
    const { getByTestId, queryByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Years}
        filterType="range"
        filter={before}
      />,
    );

    expect(getByTestId('filter-widget-range-unsupported')).toBeInTheDocument();
    expect(queryByTestId('date-range-picker-mock')).toBeNull();
  });

  it('treats include-all members as an empty Range seed, not unsupported', () => {
    const includeAll = filterFactory.members(DM.Commerce.Date.Years, []);
    const { getByTestId, queryByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Years}
        filterType="range"
        filter={includeAll}
      />,
    );

    expect(queryByTestId('filter-widget-range-unsupported')).toBeNull();
    expect(getByTestId('date-range-picker-mock')).toBeInTheDocument();
    expect(getByTestId('date-range-picker-filter')).toHaveTextContent('none');
  });

  it('treats leftover List/Calendar members as an empty Range seed, not unsupported', () => {
    const listMembers = filterFactory.members(DM.Commerce.Date.Years, ['2026']);
    const { getByTestId, queryByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Years}
        filterType="range"
        filter={listMembers}
      />,
    );

    expect(queryByTestId('filter-widget-range-unsupported')).toBeNull();
    expect(getByTestId('date-range-picker-mock')).toBeInTheDocument();
    expect(getByTestId('date-range-picker-filter')).toHaveTextContent('none');
  });

  /* `publishRangeFilter`: a DateRangeFilter is always built at Days, so a widget still on
     a coarser level (Years, here) is realigned to Days on Apply, level move first — the
     same List/Calendar ordering so a host that discards a stale-level selection on
     `dateLevel/changed` sees the level move before the filter. */
  it('realigns the widget to Days and publishes the filter, level move first', () => {
    const onDateLevelChange = vi.fn();
    const onFilterUpdate = vi.fn();
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Years}
        filterType="range"
        onDateLevelChange={onDateLevelChange}
        onFilterUpdate={onFilterUpdate}
      />,
    );

    fireEvent.click(getByTestId('date-range-picker-apply'));

    expect(onDateLevelChange).toHaveBeenCalledTimes(1);
    expect((onDateLevelChange.mock.calls[0][0] as DimensionalLevelAttribute).granularity).toBe(
      DateLevels.Days,
    );
    expect(onFilterUpdate).toHaveBeenCalledTimes(1);
    const levelChangeOrder = onDateLevelChange.mock.invocationCallOrder[0];
    const filterUpdateOrder = onFilterUpdate.mock.invocationCallOrder[0];
    expect(levelChangeOrder).toBeLessThan(filterUpdateOrder);
  });

  it('does not fire a level change when the widget is already at Days', () => {
    const onDateLevelChange = vi.fn();
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Days}
        filterType="range"
        onDateLevelChange={onDateLevelChange}
      />,
    );

    fireEvent.click(getByTestId('date-range-picker-apply'));

    expect(onDateLevelChange).not.toHaveBeenCalled();
  });

  /* The isRangeMode guard (filter-widget-dropdown.tsx, the members-rebuild effect): Apply
     off-Days moves the grain via `setDateGranularity`, which — without the guard — fires
     the effect that rebuilds a MembersFilter for the new grain and republishes it,
     clobbering the DateRangeFilter Apply just published with an empty members filter. */
  it('does not let the grain move clobber the just-published DateRangeFilter with an empty members filter', () => {
    const onFilterUpdate = vi.fn();
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Years}
        filterType="range"
        onFilterUpdate={onFilterUpdate}
      />,
    );

    fireEvent.click(getByTestId('date-range-picker-apply'));

    expect(onFilterUpdate).toHaveBeenCalledTimes(1);
    expect(onFilterUpdate.mock.calls[0][0]).toMatchObject({ __serializable: 'DateRangeFilter' });
  });

  it('wires onFilterUpdate through to the Range picker', () => {
    const onFilterUpdate = vi.fn();
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Years}
        filterType="range"
        onFilterUpdate={onFilterUpdate}
      />,
    );

    fireEvent.click(getByTestId('date-range-picker-apply'));

    expect(onFilterUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ __serializable: 'DateRangeFilter' }),
    );
  });
});

describe('FilterWidgetDropdown — Time Frame as chips', () => {
  const chipKeys = (container: HTMLElement) =>
    Array.from(
      container.querySelectorAll('[data-testid="filter-widget-time-frame-chips"] [data-chip-key]'),
    ).map((chip) => chip.getAttribute('data-chip-key'));

  it('draws the frames as chips instead of the dropdown when showAsChips is on', () => {
    const { getByTestId, queryByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Years}
        filterType="period"
        showAsChips
        onFilterUpdate={vi.fn()}
      />,
    );
    expect(getByTestId('filter-widget-time-frame-chips')).toBeTruthy();
    expect(queryByTestId('filter-widget-time-frame-trigger')).toBeNull();
  });

  it('keeps the dropdown when showAsChips is off', () => {
    const { getByTestId, queryByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Years}
        filterType="period"
        onFilterUpdate={vi.fn()}
      />,
    );
    expect(getByTestId('filter-widget-time-frame-trigger')).toBeTruthy();
    expect(queryByTestId('filter-widget-time-frame-chips')).toBeNull();
  });

  it('ignores showAsChips for every type other than Time Frame', () => {
    const { queryByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Years}
        filterType="calendar"
        showAsChips
        onFilterUpdate={vi.fn()}
      />,
    );
    expect(queryByTestId('filter-widget-time-frame-chips')).toBeNull();
  });

  it('offers the same curated set the dropdown would', () => {
    const { container } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Years}
        filterType="period"
        showAsChips
        timeFrames={['this:1:Year', 'last:7:Day', 'last:1:Month']}
        onFilterUpdate={vi.fn()}
      />,
    );
    expect(chipKeys(container)).toEqual(['last:7:Day', 'last:1:Month', 'this:1:Year']);
  });

  it('does not draw chips for frames on a level another filter claims', () => {
    const { container } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Quarters}
        filterType="period"
        showAsChips
        onFilterUpdate={vi.fn()}
        excludedDateLevels={[DateLevels.Years, DateLevels.Days]}
      />,
    );
    const keys = chipKeys(container);
    expect(keys.some((key) => key?.endsWith(':Year'))).toBe(false);
    expect(keys.some((key) => key?.endsWith(':Day'))).toBe(false);
    expect(keys).toContain('this:1:Quarter');
  });

  it('says no frames are available, in place of the chips, when every level is claimed', () => {
    const { getByTestId, queryByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Quarters}
        filterType="period"
        showAsChips
        timeFrames={['this:1:Year', 'last:1:Year']}
        excludedDateLevels={[DateLevels.Years]}
        onFilterUpdate={vi.fn()}
      />,
    );
    expect(getByTestId('filter-widget-time-frame-chips-empty')).toBeTruthy();
    expect(queryByTestId('filter-widget-time-frame-chips')).toBeNull();
  });

  it('places the chips by Filter Style Align Horizontally', () => {
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Years}
        filterType="period"
        showAsChips
        controlStyleOptions={{ alignHorizontal: 'right' }}
        onFilterUpdate={vi.fn()}
      />,
    );
    expect(getByTestId('filter-widget-time-frame-chips')).toHaveAttribute('data-align', 'right');
    expect(getByTestId('filter-widget-time-frame-chips-row')).toHaveStyle({
      justifyContent: 'flex-end',
    });
  });

  it('reports the height the control needs, so a host can grow the widget to fit the chips', () => {
    const offsetHeight = vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(96);
    try {
      const onContentHeightChange = vi.fn();
      render(
        <FilterWidgetDropdown
          attribute={DM.Commerce.Date.Years}
          filterType="period"
          showAsChips
          onContentHeightChange={onContentHeightChange}
          onFilterUpdate={vi.fn()}
        />,
      );
      expect(onContentHeightChange).toHaveBeenCalledWith(96);
    } finally {
      offsetHeight.mockRestore();
    }
  });

  it('keeps taller chips inside the body — overflowing at the bottom, never over the header', () => {
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Years}
        filterType="period"
        showAsChips
        controlStyleOptions={{ alignVertical: 'middle' }}
        onFilterUpdate={vi.fn()}
      />,
    );
    const container = getByTestId('filter-widget-dropdown');
    expect(container).toHaveStyle({ alignItems: 'flex-start', overflowY: 'auto' });
    const content = container.firstElementChild;
    expect(content).toBeInstanceOf(HTMLElement);
    expect(content).toHaveStyle({ marginTop: 'auto', marginBottom: 'auto' });
  });

  it('publishes a clicked chip as the same relative filter the dropdown publishes', () => {
    const onFilterUpdate = vi.fn();
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Years}
        filterType="period"
        showAsChips
        onFilterUpdate={onFilterUpdate}
      />,
    );
    fireEvent.click(getByTestId('filter-widget-time-frame-chip-this:1:Year'));
    expect(onFilterUpdate).toHaveBeenCalledTimes(1);
    expect(onFilterUpdate.mock.calls[0][0].filterJaql()).toEqual({ last: { count: 1, offset: 0 } });
  });

  it('clears the filter when the selected chip is clicked again', () => {
    const onFilterUpdate = vi.fn();
    const selected = timeFrameToFilter(
      { tense: 'this', count: 1, grain: 'Year' },
      DM.Commerce.Date.Years,
    );
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Years}
        filterType="period"
        showAsChips
        filter={selected}
        onFilterUpdate={onFilterUpdate}
      />,
    );
    const chip = getByTestId('filter-widget-time-frame-chip-this:1:Year');
    expect(chip).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(chip);
    expect(onFilterUpdate).toHaveBeenCalledWith(null);
  });
});

describe('FilterWidgetDropdown — Chips (value chips)', () => {
  beforeEach(() => {
    mockMembersData = {
      selectedMembers: [],
      allMembers: [
        { key: 'France', title: 'France' },
        { key: 'Italy', title: 'Italy' },
      ],
      excludeMembers: false,
      enableMultiSelection: false,
    };
    mockMembersLoading = false;
    mockAllItemsLoaded = true;
    mockTotalMembersCount = undefined;
  });

  afterEach(() => {
    vi.clearAllMocks();
    mockTotalMembersCount = undefined;
  });

  /** The members query's answer, which `beforeEach` always sets. */
  const membersData = () => {
    if (!mockMembersData) throw new Error('members data is not set');
    return mockMembersData;
  };

  it('draws the values as chips on a text attribute (AC-24)', () => {
    const { getByTestId, queryByTestId } = render(
      <FilterWidgetDropdown
        attribute={textAttribute}
        filterType="chips"
        onFilterUpdate={vi.fn()}
      />,
    );
    expect(getByTestId('filter-widget-value-chips')).toBeTruthy();
    expect(getByTestId('filter-widget-value-chip-France')).toBeTruthy();
    expect(queryByTestId('multi-select')).toBeNull();
    expect(queryByTestId('single-select')).toBeNull();
  });

  it('draws the values as chips on a numeric attribute (AC-24)', () => {
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Revenue}
        filterType="chips"
        onFilterUpdate={vi.fn()}
      />,
    );
    expect(getByTestId('filter-widget-value-chips')).toBeTruthy();
  });

  it('renders the List on a date attribute, ignoring showAsChips (AC-24)', () => {
    const { getByTestId, queryByTestId } = render(
      <FilterWidgetDropdown
        attribute={DM.Commerce.Date.Years}
        filterType="chips"
        showAsChips
        onFilterUpdate={vi.fn()}
      />,
    );
    expect(getByTestId('date-select')).toBeTruthy();
    expect(queryByTestId('filter-widget-value-chips')).toBeNull();
    expect(queryByTestId('filter-widget-time-frame-chips')).toBeNull();
  });

  it('publishes one value, single select, on a pick (AC-6, AC-8)', () => {
    const onFilterUpdate = vi.fn();
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={textAttribute}
        filterType="chips"
        isMultiselect
        onFilterUpdate={onFilterUpdate}
      />,
    );
    fireEvent.click(getByTestId('filter-widget-value-chip-Italy'));
    expect(onFilterUpdate).toHaveBeenCalledTimes(1);
    const published = onFilterUpdate.mock.calls[0][0] as MembersFilter;
    expect(published.members).toEqual(['Italy']);
    expect(published.config.excludeMembers).toBe(false);
    expect(published.config.enableMultiSelection).toBe(false);
  });

  it('publishes include-all when the selected chip is clicked again (AC-7)', () => {
    membersData().selectedMembers = [{ key: 'Italy', title: 'Italy', inactive: false }];
    const onFilterUpdate = vi.fn();
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={textAttribute}
        filterType="chips"
        filter={filterFactory.members(textAttribute, ['Italy']) as MembersFilter}
        onFilterUpdate={onFilterUpdate}
      />,
    );
    fireEvent.click(getByTestId('filter-widget-value-chip-Italy'));
    const published = onFilterUpdate.mock.calls[0][0] as MembersFilter;
    expect(published.members).toEqual([]);
    expect(published.config.excludeMembers).toBe(true);
  });

  it('replaces several values with the one picked (AC-28)', () => {
    membersData().selectedMembers = [
      { key: 'France', title: 'France', inactive: false },
      { key: 'Italy', title: 'Italy', inactive: false },
    ];
    const onFilterUpdate = vi.fn();
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={textAttribute}
        filterType="chips"
        filter={filterFactory.members(textAttribute, ['France', 'Italy']) as MembersFilter}
        onFilterUpdate={onFilterUpdate}
      />,
    );
    expect(getByTestId('filter-widget-value-chip-France')).toHaveAttribute('aria-pressed', 'true');
    expect(getByTestId('filter-widget-value-chip-Italy')).toHaveAttribute('aria-pressed', 'false');
    expect(onFilterUpdate).not.toHaveBeenCalled();
    fireEvent.click(getByTestId('filter-widget-value-chip-Italy'));
    expect((onFilterUpdate.mock.calls[0][0] as MembersFilter).members).toEqual(['Italy']);
  });

  it('selects the first value in the order the filter saved them (AC-28)', () => {
    /* The filter saved Italy first, though Spain comes first among the chips. */
    membersData().allMembers = [
      { key: 'Spain', title: 'Spain' },
      { key: 'France', title: 'France' },
      { key: 'Italy', title: 'Italy' },
    ];
    membersData().selectedMembers = [
      { key: 'Spain', title: 'Spain', inactive: false },
      { key: 'Italy', title: 'Italy', inactive: false },
    ];
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={textAttribute}
        filterType="chips"
        filter={filterFactory.members(textAttribute, ['Italy', 'Spain']) as MembersFilter}
        onFilterUpdate={vi.fn()}
      />,
    );
    expect(getByTestId('filter-widget-value-chip-Italy')).toHaveAttribute('aria-pressed', 'true');
    expect(getByTestId('filter-widget-value-chip-Spain')).toHaveAttribute('aria-pressed', 'false');
  });

  it('offers only its own values: no extra chip for a selected value outside them', () => {
    membersData().allMembers = [
      { key: 'France', title: 'France' },
      { key: 'Italy', title: 'Italy' },
    ];
    const { getByTestId, queryByTestId } = render(
      <FilterWidgetDropdown
        attribute={textAttribute}
        filterType="chips"
        filter={filterFactory.members(textAttribute, ['Wyoming']) as MembersFilter}
        onFilterUpdate={vi.fn()}
      />,
    );
    expect(mockUseGetFilterMembers).toHaveBeenCalledWith(
      expect.objectContaining({ allowMissingMembers: false, enabled: true }),
    );
    expect(getByTestId('filter-widget-value-chip-France')).toHaveAttribute('aria-pressed', 'false');
    expect(getByTestId('filter-widget-value-chip-Italy')).toHaveAttribute('aria-pressed', 'false');
    expect(queryByTestId('filter-widget-value-chip-Wyoming')).toBeNull();
  });

  it('reports no height while the values load, then the height of the chips once they are shown', () => {
    const offsetHeight = vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(96);
    try {
      membersData().allMembers = [];
      mockMembersLoading = true;
      const onContentHeightChange = vi.fn();
      const props = {
        attribute: textAttribute,
        filterType: 'chips' as const,
        onContentHeightChange,
        onFilterUpdate: vi.fn(),
      };
      const { rerender } = render(<FilterWidgetDropdown {...props} />);
      expect(onContentHeightChange).not.toHaveBeenCalled();

      mockMembersLoading = false;
      membersData().allMembers = [
        { key: 'France', title: 'France' },
        { key: 'Italy', title: 'Italy' },
      ];
      rerender(<FilterWidgetDropdown {...props} />);

      expect(onContentHeightChange).toHaveBeenCalledWith(96);
    } finally {
      offsetHeight.mockRestore();
    }
  });

  describe('drops a value the chips no longer offer from the filter (AC-9)', () => {
    const renderWith = (filter: MembersFilter) => {
      const onFilterUpdate = vi.fn();
      render(
        <FilterWidgetDropdown
          attribute={textAttribute}
          filterType="chips"
          filter={filter}
          onFilterUpdate={onFilterUpdate}
        />,
      );
      return onFilterUpdate;
    };

    it('clears the filter when its one value is gone from the column', () => {
      const onFilterUpdate = renderWith(
        filterFactory.members(textAttribute, ['Wyoming']) as MembersFilter,
      );

      expect(onFilterUpdate).toHaveBeenCalledTimes(1);
      const next = onFilterUpdate.mock.calls[0][0] as MembersFilter;
      expect(next.members).toEqual([]);
      expect(next.config.excludeMembers).toBe(true);
    });

    it('keeps the values that are still offered', () => {
      const onFilterUpdate = renderWith(
        filterFactory.members(textAttribute, ['Wyoming', 'Italy', 'France']) as MembersFilter,
      );

      expect((onFilterUpdate.mock.calls[0][0] as MembersFilter).members).toEqual([
        'Italy',
        'France',
      ]);
    });

    it('keeps the members a host deactivated', () => {
      const onFilterUpdate = renderWith(
        filterFactory.members(textAttribute, ['France', 'Wyoming'], {
          deactivatedMembers: ['Italy'],
        }) as MembersFilter,
      );

      const next = onFilterUpdate.mock.calls[0][0] as MembersFilter;
      expect(next.members).toEqual(['France']);
      expect(next.config.deactivatedMembers).toEqual(['Italy']);
    });

    it('leaves the filter alone while only the first page of the column is loaded', () => {
      mockAllItemsLoaded = false;

      const onFilterUpdate = renderWith(
        filterFactory.members(textAttribute, ['Wyoming']) as MembersFilter,
      );

      expect(onFilterUpdate).not.toHaveBeenCalled();
    });

    it('leaves an exclude alone', () => {
      const onFilterUpdate = renderWith(
        filterFactory.members(textAttribute, ['Wyoming'], {
          excludeMembers: true,
        }) as MembersFilter,
      );

      expect(onFilterUpdate).not.toHaveBeenCalled();
    });

    it('publishes nothing while every value is offered', () => {
      const onFilterUpdate = renderWith(
        filterFactory.members(textAttribute, ['Italy']) as MembersFilter,
      );

      expect(onFilterUpdate).not.toHaveBeenCalled();
    });
  });

  /* A filter that is off stays off, and a locked one locked, when the widget rebuilds it by
     itself: the host stores the rebuilt filter as it is given, and a rebuild nobody asked for
     must not turn the filter on or unlock it. */
  describe('keeps a switched-off filter off, and a locked one locked, when it rebuilds it', () => {
    it('when the host moves it to another attribute', () => {
      const brand = createAttribute({ name: 'Brand', expression: '[Brand.Brand]', type: 'text' });
      const onFilterUpdate = vi.fn();
      const filter = filterFactory.members(textAttribute, ['Italy'], {
        disabled: true,
        locked: true,
      }) as MembersFilter;
      const { rerender } = render(
        <FilterWidgetDropdown
          attribute={textAttribute}
          filter={filter}
          onFilterUpdate={onFilterUpdate}
        />,
      );
      onFilterUpdate.mockClear();

      rerender(
        <FilterWidgetDropdown attribute={brand} filter={filter} onFilterUpdate={onFilterUpdate} />,
      );

      const rebuilt = onFilterUpdate.mock.calls.at(-1)?.[0] as MembersFilter;
      expect(rebuilt.attribute.expression).toBe('[Brand.Brand]');
      expect(rebuilt.config.disabled).toBe(true);
      expect(rebuilt.config.locked).toBe(true);
    });

    it('when Multi-select is turned off', () => {
      const onFilterUpdate = vi.fn();
      const filter = filterFactory.members(textAttribute, ['France', 'Italy'], {
        enableMultiSelection: true,
        disabled: true,
        locked: true,
      });
      const { rerender } = render(
        <FilterWidgetDropdown
          attribute={textAttribute}
          isMultiselect={true}
          filter={filter}
          onFilterUpdate={onFilterUpdate}
        />,
      );
      onFilterUpdate.mockClear();

      rerender(
        <FilterWidgetDropdown
          attribute={textAttribute}
          isMultiselect={false}
          filter={filter}
          onFilterUpdate={onFilterUpdate}
        />,
      );

      const reduced = onFilterUpdate.mock.calls[0][0] as MembersFilter;
      expect(reduced.members).toHaveLength(1);
      expect(reduced.config.disabled).toBe(true);
      expect(reduced.config.locked).toBe(true);
    });

    it('when its chips drop a value no longer offered', () => {
      const onFilterUpdate = vi.fn();
      render(
        <FilterWidgetDropdown
          attribute={textAttribute}
          filterType="chips"
          filter={
            filterFactory.members(textAttribute, ['Wyoming', 'Italy'], {
              disabled: true,
              locked: true,
            }) as MembersFilter
          }
          onFilterUpdate={onFilterUpdate}
        />,
      );

      const kept = onFilterUpdate.mock.calls[0][0] as MembersFilter;
      expect(kept.members).toEqual(['Italy']);
      expect(kept.config.disabled).toBe(true);
      expect(kept.config.locked).toBe(true);
    });
  });

  it('keeps the selection when isMultiselect is toggled (AC-8)', () => {
    membersData().selectedMembers = [
      { key: 'France', title: 'France', inactive: false },
      { key: 'Italy', title: 'Italy', inactive: false },
    ];
    const onFilterUpdate = vi.fn();
    const { rerender } = render(
      <FilterWidgetDropdown
        attribute={textAttribute}
        filterType="chips"
        isMultiselect
        onFilterUpdate={onFilterUpdate}
      />,
    );
    rerender(
      <FilterWidgetDropdown
        attribute={textAttribute}
        filterType="chips"
        isMultiselect={false}
        onFilterUpdate={onFilterUpdate}
      />,
    );
    expect(onFilterUpdate).not.toHaveBeenCalled();
  });

  it('shows the List control, without search or paging, while loading (AC-19)', () => {
    mockMembersData = null;
    mockMembersLoading = true;
    const { getByTestId, queryByTestId } = render(
      <FilterWidgetDropdown
        attribute={textAttribute}
        filterType="chips"
        onFilterUpdate={vi.fn()}
      />,
    );
    expect(getByTestId('single-select')).toBeTruthy();
    expect(queryByTestId('filter-widget-value-chips')).toBeNull();
  });

  it('shows the List control when there are no values (AC-19)', () => {
    membersData().allMembers = [];
    const { getByTestId, queryByTestId } = render(
      <FilterWidgetDropdown
        attribute={textAttribute}
        filterType="chips"
        onFilterUpdate={vi.fn()}
      />,
    );
    expect(getByTestId('single-select')).toBeTruthy();
    expect(queryByTestId('filter-widget-value-chips')).toBeNull();
    fireEvent.click(getByTestId('multi-scroll'));
    expect(mockLoadMore).not.toHaveBeenCalled();
  });

  it('runs the List members query, first page only (AC-4, AC-5)', () => {
    const parentFilters = [filterFactory.members(DM.Commerce.AgeRange, ['0-18'])];
    render(
      <FilterWidgetDropdown
        attribute={textAttribute}
        filterType="chips"
        parentFilters={parentFilters}
        onFilterUpdate={vi.fn()}
      />,
    );
    expect(activeMemberQueries().length).toBeGreaterThan(0);
    const call = mockUseGetFilterMembers.mock.calls.find(([params]) => params.enabled === true);
    if (!call) throw new Error('no members query ran');
    const params = call[0] as MembersHookParams & { count?: number; parentFilters?: unknown[] };
    expect(params.count).toBe(50);
    expect(params.parentFilters).toEqual(expect.arrayContaining(parentFilters));
  });

  it('keeps a List search out of the Chips query, and drops it for the way back to List', () => {
    vi.useFakeTimers();
    try {
      const parentFilters = [filterFactory.members(DM.Commerce.AgeRange, ['0-18'])];
      const props = { attribute: textAttribute, parentFilters, onFilterUpdate: vi.fn() };
      const lastQueryParents = () => {
        const calls = mockUseGetFilterMembers.mock.calls.filter(([p]) => p.enabled === true);
        const params = calls[calls.length - 1][0] as MembersHookParams & {
          parentFilters: Filter[];
        };
        return params.parentFilters;
      };
      const { getByTestId, rerender } = render(
        <FilterWidgetDropdown {...props} filterType="members" />,
      );
      fireEvent.click(getByTestId('multi-search'));
      act(() => {
        vi.advanceTimersByTime(400);
      });
      expect(JSON.stringify(lastQueryParents())).toContain('fra');

      rerender(<FilterWidgetDropdown {...props} filterType="chips" />);
      expect(lastQueryParents()).toEqual(parentFilters);

      rerender(<FilterWidgetDropdown {...props} filterType="members" />);
      expect(JSON.stringify(lastQueryParents())).not.toContain('fra');
    } finally {
      vi.useRealTimers();
    }
  });

  it('reports the value count once the query has answered (AC-27)', () => {
    mockTotalMembersCount = 0;
    const onValuesCountChange = vi.fn();
    render(
      <FilterWidgetDropdown
        attribute={textAttribute}
        filterType="members"
        onFilterUpdate={vi.fn()}
        onValuesCountChange={onValuesCountChange}
      />,
    );
    expect(onValuesCountChange).toHaveBeenCalledWith(0);
  });

  it('does not report a count while the query is loading (AC-27)', () => {
    mockTotalMembersCount = 12;
    mockMembersLoading = true;
    const onValuesCountChange = vi.fn();
    render(
      <FilterWidgetDropdown
        attribute={textAttribute}
        filterType="chips"
        onFilterUpdate={vi.fn()}
        onValuesCountChange={onValuesCountChange}
      />,
    );
    expect(onValuesCountChange).not.toHaveBeenCalled();
  });

  it('exposes single select on the root whatever isMultiselect holds (AC-8)', () => {
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={textAttribute}
        filterType="chips"
        isMultiselect
        onFilterUpdate={vi.fn()}
      />,
    );
    expect(getByTestId('filter-widget-dropdown')).toHaveAttribute('data-multiselect', 'false');
  });
});

/* A switched-off filter: every control takes the disabled look, its value still readable. */
describe('FilterWidgetDropdown — a switched-off filter', () => {
  beforeEach(() => {
    mockMembersData = {
      selectedMembers: [{ key: 'France', title: 'France', inactive: false }],
      allMembers: [
        { key: 'France', title: 'France' },
        { key: 'Italy', title: 'Italy' },
      ],
      excludeMembers: false,
      enableMultiSelection: false,
    };
    mockMembersLoading = false;
    mockAllItemsLoaded = true;
    mockTotalMembersCount = undefined;
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it.each([
    ['the List', 'filter-select-mock', { attribute: textAttribute }],
    ['the date List', 'period-filter-mock', { attribute: DM.Commerce.Date.Years }],
    [
      'the Calendar',
      'date-picker-mock',
      { attribute: DM.Commerce.Date.Days, filterType: 'calendar' as const },
    ],
    [
      'a Condition',
      'condition-filter-mock',
      { attribute: textAttribute, filterType: 'condition' as const },
    ],
    ['a Rank', 'rank-filter-mock', { attribute: textAttribute, filterType: 'rank' as const }],
    [
      'a date Range',
      'date-range-picker-mock',
      { attribute: DM.Commerce.Date.Days, filterType: 'range' as const },
    ],
    [
      'a numeric Range',
      'number-range-filter-mock',
      { attribute: DM.Commerce.Revenue, filterType: 'range' as const },
    ],
  ])('draws %s disabled', (_name, testId, props) => {
    const { getByTestId, rerender } = render(<FilterWidgetDropdown {...props} disabled />);
    expect(getByTestId(testId)).toHaveAttribute('data-disabled', 'true');

    rerender(<FilterWidgetDropdown {...props} />);
    expect(getByTestId(testId)).toHaveAttribute('data-disabled', 'false');
  });

  it('keeps value chips readable but inert: no chip takes focus or a click', () => {
    const onFilterUpdate = vi.fn();
    const { getByTestId } = render(
      <FilterWidgetDropdown
        attribute={textAttribute}
        filterType="chips"
        onFilterUpdate={onFilterUpdate}
        disabled
      />,
    );

    const italy = getByTestId('filter-widget-value-chip-Italy');
    expect(italy).toBeDisabled();
    expect(getByTestId('filter-widget-value-chips')).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(italy);
    expect(onFilterUpdate).not.toHaveBeenCalled();
  });

  /* Drawn for real here: every field and button of the control is disabled. */
  it.each([
    [
      'the Time Frame dropdown',
      { attribute: DM.Commerce.Date.Days, filterType: 'period' as const },
    ],
    [
      'Time Frame chips',
      { attribute: DM.Commerce.Date.Days, filterType: 'period' as const, showAsChips: true },
    ],
  ])('makes %s inert', (_name, props) => {
    const { container } = render(<FilterWidgetDropdown {...props} disabled />);

    // What a reader can reach — not the chips' out-of-sight measuring row.
    const controls = [...container.querySelectorAll('input, button')].filter(
      (control) => !control.closest('[aria-hidden="true"]'),
    );
    expect(controls.length).toBeGreaterThan(0);
    controls.forEach((control) => expect(control).toBeDisabled());
  });
});
