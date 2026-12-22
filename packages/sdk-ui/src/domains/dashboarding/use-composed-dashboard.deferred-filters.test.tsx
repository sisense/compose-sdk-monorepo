import { act } from 'react';

import type { MembersFilter } from '@sisense/sdk-data';
import { filterFactory } from '@sisense/sdk-data';

import * as DM from '@/__test-helpers__/sample-ecommerce';
import type { DashboardProps } from '@/domains/dashboarding/types';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';
import { getFiltersArray } from '@/shared/utils/filter-relations.js';
import type { DataPoint } from '@/types';

import {
  filterWidgetDashboardProps,
  simpleDashboardProps,
  singleColumnLayout,
} from './__test-helpers__/dashboard-fixtures.js';
import { renderComposedDashboard } from './__test-helpers__/render-composed-dashboard.js';

type Result = ReturnType<typeof renderComposedDashboard<DashboardProps>>['result'];

const holdBack = { filtersPanel: { updateOnEveryChange: false } };

const membersOf = (filters: unknown) =>
  getFiltersArray(filters as Parameters<typeof getFiltersArray>[0]).map(
    (filter) => (filter as MembersFilter).members,
  );

const appliedFilters = (result: Result) => result.current.dashboard.filters ?? [];

const widgetById = (result: Result, id: string): WidgetProps => {
  const widget = result.current.dashboard.widgets.find((w) => w.id === id);
  if (!widget) throw new Error(`no composed widget "${id}"`);
  return widget;
};

const genderChange = {
  type: 'filter/changed',
  payload: { filter: filterFactory.members(DM.Commerce.Gender, ['Male']) },
} as const;

describe('useComposedDashboard — filter changes held back until applied', () => {
  it('shows a FilterWidget change in the widget and holds it back from the dashboard filters', () => {
    const onFiltersChange = vi.fn();
    const { result, emitWidgetChange } = renderComposedDashboard(
      { ...filterWidgetDashboardProps(), config: holdBack },
      { deferFilterChanges: true, onFiltersChange },
    );

    emitWidgetChange('w-filter', genderChange);

    expect(result.current.deferredFilters.hasPendingChanges).toBe(true);
    expect(membersOf(appliedFilters(result))).toEqual([['Female']]);
    expect(membersOf(result.current.deferredFilters.viewFilters)).toEqual([['Male']]);
    // The widget shows what the user picked; the dashboard keeps the filters last applied.
    expect(
      membersOf([(widgetById(result, 'w-filter') as unknown as { filter: MembersFilter }).filter]),
    ).toEqual([['Male']]);
    expect(onFiltersChange).not.toHaveBeenCalled();
  });

  it('applies the held-back change to the dashboard filters once, on apply', () => {
    const onFiltersChange = vi.fn();
    const { result, emitWidgetChange } = renderComposedDashboard(
      { ...filterWidgetDashboardProps(), config: holdBack },
      { deferFilterChanges: true, onFiltersChange },
    );
    emitWidgetChange('w-filter', genderChange);

    act(() => result.current.deferredFilters.apply());

    expect(result.current.deferredFilters.hasPendingChanges).toBe(false);
    expect(membersOf(appliedFilters(result))).toEqual([['Male']]);
    expect(onFiltersChange).toHaveBeenCalledTimes(1);
  });

  describe('several FilterWidgets while changes are held back', () => {
    const twoFilterWidgets = (): DashboardProps => {
      const props = filterWidgetDashboardProps();
      const ageFilter = filterFactory.members(DM.Commerce.AgeRange, ['0-18'], { guid: 'age' });
      return {
        ...props,
        widgets: [
          ...(props.widgets ?? []),
          {
            id: 'w-filter-2',
            widgetType: 'filter',
            attribute: DM.Commerce.AgeRange,
            filterType: 'members',
          },
        ],
        filters: [...(props.filters as MembersFilter[]), ageFilter],
        widgetsOptions: {
          ...props.widgetsOptions,
          'w-filter-2': { filterWidgetOptions: { filterId: ageFilter.config.guid } },
        },
        layoutOptions: {
          widgetsPanel: singleColumnLayout(['w-filter', 'w-filter-2', 'w-chart']),
        },
        config: holdBack,
      };
    };
    const ageChange = {
      type: 'filter/changed',
      payload: { filter: filterFactory.members(DM.Commerce.AgeRange, ['35-44']) },
    } as const;

    it('keeps one pending change across edits in two FilterWidgets, applied together', () => {
      const onFiltersChange = vi.fn();
      const { result, emitWidgetChange } = renderComposedDashboard(twoFilterWidgets(), {
        deferFilterChanges: true,
        onFiltersChange,
      });

      emitWidgetChange('w-filter', genderChange);
      emitWidgetChange('w-filter-2', ageChange);

      expect(onFiltersChange).not.toHaveBeenCalled();
      expect(membersOf(appliedFilters(result))).toEqual([['Female'], ['0-18']]);
      expect(membersOf(result.current.deferredFilters.viewFilters)).toEqual([['Male'], ['35-44']]);

      act(() => result.current.deferredFilters.apply());

      expect(onFiltersChange).toHaveBeenCalledTimes(1);
      expect(membersOf(appliedFilters(result))).toEqual([['Male'], ['35-44']]);
      expect(result.current.deferredFilters.hasPendingChanges).toBe(false);
    });

    it('keeps the latest of several edits in one FilterWidget', () => {
      const { result, emitWidgetChange } = renderComposedDashboard(twoFilterWidgets(), {
        deferFilterChanges: true,
      });

      emitWidgetChange('w-filter', genderChange);
      emitWidgetChange('w-filter', {
        type: 'filter/changed',
        payload: { filter: filterFactory.members(DM.Commerce.Gender, ['Unspecified']) },
      });

      expect(membersOf(result.current.deferredFilters.viewFilters)).toEqual([
        ['Unspecified'],
        ['0-18'],
      ]);
    });
  });

  it('applies at once for a caller that did not ask to defer, whatever the setting says', () => {
    const { result, emitWidgetChange } = renderComposedDashboard({
      ...filterWidgetDashboardProps(),
      config: holdBack,
    });

    emitWidgetChange('w-filter', genderChange);

    expect(result.current.deferredFilters.hasPendingChanges).toBe(false);
    expect(membersOf(appliedFilters(result))).toEqual([['Male']]);
  });

  it('holds back a chart selection that adds a filter', () => {
    const { result } = renderComposedDashboard(
      { ...simpleDashboardProps(), config: holdBack },
      { deferFilterChanges: true },
    );
    const point = {
      value: 1,
      categoryValue: '35-44',
      categoryDisplayValue: '35-44',
      entries: {
        category: [
          {
            dataOption: DM.Commerce.AgeRange,
            attribute: DM.Commerce.AgeRange,
            value: '35-44',
            displayValue: '35-44',
          },
        ],
        value: [],
      },
    } as DataPoint;
    const pie = widgetById(result, 'w-pie') as {
      onDataPointClick?: (point: DataPoint, event: PointerEvent) => void;
    };

    act(() => pie.onDataPointClick?.(point, new MouseEvent('click') as PointerEvent));

    expect(result.current.deferredFilters.hasPendingChanges).toBe(true);
    expect(appliedFilters(result)).toHaveLength(0);
  });

  describe('what a held-back change feeds to the FilterWidgets', () => {
    const draftGender = filterFactory.members(DM.Commerce.Gender, ['Male'], {
      guid: 'draft-gender',
    });
    const draftAge = filterFactory.members(DM.Commerce.AgeRange, ['35-44'], { guid: 'draft-age' });

    it('hides a date level another held-back filter claims, though nothing is applied there', () => {
      const props = filterWidgetDashboardProps();
      const { result } = renderComposedDashboard(
        {
          ...props,
          widgets: props.widgets?.map((widget) =>
            widget.id === 'w-filter' ? { ...widget, attribute: DM.Commerce.Date.Years } : widget,
          ),
          config: holdBack,
        },
        { deferFilterChanges: true },
      );
      expect(widgetById(result, 'w-filter')).not.toMatchObject({
        dimensions: [{ excludedDateLevels: expect.anything() }],
      });

      act(() =>
        result.current.deferredFilters.setFilters([
          filterFactory.members(DM.Commerce.Date.Months, [], { guid: 'draft-months' }),
        ]),
      );

      expect(result.current.deferredFilters.hasPendingChanges).toBe(true);
      expect(widgetById(result, 'w-filter')).toMatchObject({
        dimensions: [{ excludedDateLevels: ['Months'] }],
      });
    });

    it('stops listing the filter a held-back change removes as one a FilterWidget claims', () => {
      const { result } = renderComposedDashboard(
        { ...filterWidgetDashboardProps(), config: holdBack },
        { deferFilterChanges: true },
      );
      expect(result.current.filterWidgetLinkedIds).toHaveLength(1);

      act(() => result.current.deferredFilters.setFilters([]));

      expect(result.current.deferredFilters.hasPendingChanges).toBe(true);
      expect(appliedFilters(result)).toHaveLength(1);
      expect(result.current.filterWidgetLinkedIds).toEqual([]);
    });

    it('gives a FilterWidget that takes dashboard filters the held-back ones as parents', () => {
      const props = filterWidgetDashboardProps();
      const { result } = renderComposedDashboard(
        {
          ...props,
          widgetsOptions: {
            'w-filter': {
              ...props.widgetsOptions?.['w-filter'],
              filtersOptions: { ignoreFilters: { all: false } },
            },
          },
          config: holdBack,
        },
        { deferFilterChanges: true },
      );
      expect(widgetById(result, 'w-filter')).not.toHaveProperty('parentFilters');

      act(() => result.current.deferredFilters.setFilters([draftGender, draftAge]));

      const { parentFilters } = widgetById(result, 'w-filter') as { parentFilters?: unknown[] };
      expect(membersOf(parentFilters)).toEqual([['35-44']]);
      expect(appliedFilters(result)).toHaveLength(1);
    });
  });

  it('turns the filter-to-widget action off while changes are held back', () => {
    const lockedFilter = filterFactory.members(DM.Commerce.Gender, ['Female'], {
      guid: 'gender',
      locked: true,
    });
    const { result } = renderComposedDashboard(
      {
        ...simpleDashboardProps(),
        filters: [lockedFilter],
        config: {
          filtersPanel: {
            updateOnEveryChange: false,
            actions: { convertToWidget: { enabled: true } },
          },
          widgetsPanel: { editMode: { enabled: true, isEditing: true } },
        },
      },
      { deferFilterChanges: true, isEditing: true },
    );
    expect(result.current.convertFilterToWidget.filterTilePropsMap).toBeDefined();

    act(() =>
      result.current.deferredFilters.setFilters([
        filterFactory.members(DM.Commerce.Gender, ['Male'], { guid: 'gender' }),
      ]),
    );

    expect(result.current.deferredFilters.hasPendingChanges).toBe(true);
    expect(result.current.convertFilterToWidget.filterTilePropsMap).toBeUndefined();
  });
});

describe('useComposedDashboard — the filter widget switch', () => {
  const switchOff = {
    type: 'filterDisabled/changed',
    payload: { disabled: true, index: 0 },
  } as const;
  const disabledOf = (filters: unknown) =>
    getFiltersArray(filters as Parameters<typeof getFiltersArray>[0]).map(
      (filter) => filter.config.disabled,
    );

  it('shows the switch on filter widgets as the filters panel shows its own', () => {
    const shown = renderComposedDashboard(filterWidgetDashboardProps());
    expect(widgetById(shown.result, 'w-filter')).toMatchObject({ toggleVisible: true });

    const hidden = renderComposedDashboard({
      ...filterWidgetDashboardProps(),
      config: { filtersPanel: { actions: { toggleFilter: { visible: false } } } },
    });
    expect(widgetById(hidden.result, 'w-filter')).toMatchObject({ toggleVisible: false });
  });

  it('turns the linked filter off at once while every change applies, its members kept', () => {
    const onFiltersChange = vi.fn();
    const { result, emitWidgetChange } = renderComposedDashboard(filterWidgetDashboardProps(), {
      onFiltersChange,
    });

    emitWidgetChange('w-filter', switchOff);

    expect(disabledOf(appliedFilters(result))).toEqual([true]);
    expect(membersOf(appliedFilters(result))).toEqual([['Female']]);
    expect(onFiltersChange).toHaveBeenCalledTimes(1);
  });

  it('holds the switch back with the other filter changes until they are applied', () => {
    const onFiltersChange = vi.fn();
    const { result, emitWidgetChange } = renderComposedDashboard(
      { ...filterWidgetDashboardProps(), config: holdBack },
      { deferFilterChanges: true, onFiltersChange },
    );

    emitWidgetChange('w-filter', switchOff);

    expect(result.current.deferredFilters.hasPendingChanges).toBe(true);
    expect(disabledOf(appliedFilters(result))).toEqual([false]);
    expect(disabledOf(result.current.deferredFilters.viewFilters)).toEqual([true]);
    expect(onFiltersChange).not.toHaveBeenCalled();

    act(() => result.current.deferredFilters.apply());

    expect(disabledOf(appliedFilters(result))).toEqual([true]);
    expect(membersOf(appliedFilters(result))).toEqual([['Female']]);
    expect(onFiltersChange).toHaveBeenCalledTimes(1);
  });
});
