import type { ReactNode } from 'react';

import { type Filter, filterFactory, isFilterRelations } from '@sisense/sdk-data';
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { MockedSisenseContextProvider } from '@/__test-helpers__';
import {
  filterToFilterDto,
  layoutToLayoutDto,
} from '@/domains/dashboarding/dashboard-model/translate-dashboard-dto-utils';
import { extractDashboardFilters } from '@/domains/dashboarding/dashboard-model/translate-dashboard-utils';
import type { WidgetsPanelColumnLayout } from '@/domains/dashboarding/types';
import type { FilterTileMenuItem } from '@/domains/filters/components/filter-tile/filter-tile-config';
import type { CascadingFilterDto, FilterDto } from '@/infra/api/types/dashboard-dto';
import { getFiltersArray } from '@/shared/utils/filter-relations';

import {
  cascading,
  type FilterClause,
  regular,
  textJaql,
} from './__test-helpers__/filter-fixtures';
import * as plannedWidgetToPropsModule from './planned-widget-to-props';
import {
  CONVERT_TO_WIDGET_MENU_ITEM_ID,
  useConvertFilterToWidget,
  type UseConvertFilterToWidgetParams,
} from './use-convert-filter-to-widget';

vi.mock('./planned-widget-to-props', async (importOriginal) => {
  const original = await importOriginal<typeof plannedWidgetToPropsModule>();
  return { ...original, plannedWidgetToProps: vi.fn(original.plannedWidgetToProps) };
});

const wrapper = ({ children }: { children: ReactNode }) => (
  <MockedSisenseContextProvider>{children}</MockedSisenseContextProvider>
);

const members = (list: string[], extra: FilterClause = {}): FilterClause => ({
  members: list,
  multiSelection: true,
  ...extra,
});

const dashboardFilters = (...dtos: Array<FilterDto | CascadingFilterDto>): Filter[] => {
  const filters = extractDashboardFilters(dtos);
  if (!Array.isArray(filters)) throw new Error('The filters must not form relations');
  return filters;
};

const stored = (id: string, flags: { locked?: boolean; disabled?: boolean } = {}) => ({
  ...regular(textJaql(members(['Cell Phones']), { title: id }), flags),
  instanceid: id,
});

/** A primary filter, which the conversion has to confirm: it becomes a regular one. */
const storedPrimary = (id: string, flags: { locked?: boolean } = {}) => ({
  ...stored(id, flags),
  jaql: { ...stored(id).jaql, isPrimary: true },
});

const layoutWith = (...widgetIds: string[]): WidgetsPanelColumnLayout => ({
  columns: [
    {
      widthPercentage: 100,
      rows: widgetIds.map((widgetId) => ({ cells: [{ widthPercentage: 100, widgetId }] })),
    },
  ],
});

const widgetIdsOf = (layout: WidgetsPanelColumnLayout): string[] =>
  layout.columns.flatMap((column) =>
    column.rows.flatMap((row) => row.cells.map((cell) => cell.widgetId)),
  );

const setup = (overrides: Partial<UseConvertFilterToWidgetParams> = {}) => {
  const mocks = {
    setFilters: vi.fn<UseConvertFilterToWidgetParams['setFilters']>(),
    addWidget: vi.fn<UseConvertFilterToWidgetParams['addWidget']>(),
  };
  const initial: UseConvertFilterToWidgetParams = {
    enabled: true,
    filters: dashboardFilters(stored('filter-1')),
    linkedFilterIds: [],
    widgetsLayout: layoutWith('existing'),
    ...mocks,
    ...overrides,
  };
  const hook = renderHook(
    (params: UseConvertFilterToWidgetParams) => useConvertFilterToWidget(params),
    {
      wrapper,
      initialProps: initial,
    },
  );
  return { ...hook, ...mocks, initial };
};

type Hook = ReturnType<typeof setup>;

const menuItemOf = (hook: Hook, guid: string): FilterTileMenuItem => {
  const item = hook.result.current.filterTilePropsMap?.[guid]?.config?.header?.menu?.items?.[0];
  if (!item) throw new Error(`No menu item for ${guid}`);
  return item;
};

const click = (hook: Hook, guid: string, item = menuItemOf(hook, guid)) =>
  act(() => {
    if (item.type !== 'action') throw new Error('The item is an action');
    item.onClick?.();
  });

const addedWidgetOf = (hook: Hook) => {
  const [widget, options] = hook.addWidget.mock.calls[0];
  if (widget.widgetType !== 'filter') throw new Error('The added widget is a filter widget');
  if (!options?.widgetsPanelLayout) throw new Error('The widget is added with a layout');
  return { widget, widgetOptions: options.widgetOptions, layout: options.widgetsPanelLayout };
};

describe('useConvertFilterToWidget — what is offered', () => {
  it('offers nothing while the action is off', () => {
    const hook = setup({ enabled: false });

    expect(hook.result.current.filterTilePropsMap).toBeUndefined();
  });

  it('adds the convert action, captioned "Add to dashboard", to the tile of a convertible filter', () => {
    const hook = setup();

    expect(menuItemOf(hook, 'filter-1')).toMatchObject({
      type: 'action',
      id: CONVERT_TO_WIDGET_MENU_ITEM_ID,
      caption: 'Add to dashboard',
    });
  });

  it('offers it on the right tiles only', () => {
    const hook = setup({
      filters: dashboardFilters(
        stored('plain'),
        stored('linked'),
        stored('off', { disabled: true }),
        stored('locked', { locked: true }),
        cascading([textJaql({ all: true }), textJaql({ all: true }, { dim: '[Brand.Brand]' })]),
      ),
      linkedFilterIds: ['linked'],
    });

    expect(Object.keys(hook.result.current.filterTilePropsMap ?? {}).sort()).toEqual([
      'locked',
      'plain',
    ]);
  });

  it('leaves out a filter that names no data source and has no default', () => {
    const hook = setup({
      filters: dashboardFilters({
        ...stored('no-source'),
        jaql: { ...stored('no-source').jaql, datasource: undefined },
      }),
    });

    expect(hook.result.current.filterTilePropsMap).toEqual({});
  });

  it('closed dialog by default', () => {
    const hook = setup();

    expect(hook.result.current.dialogProps).toMatchObject({ open: false, reasons: [] });
  });
});

describe('useConvertFilterToWidget — a filter that needs no confirmation', () => {
  it('converts at once, rewriting the filter in place before adding the widget', () => {
    // Turned-off members need no confirmation, yet the rewrite drops the turned-off clause.
    const turnedOff = {
      ...stored('second'),
      jaql: {
        ...stored('second').jaql,
        filter: {
          members: ['Cell Phones', 'Calculators'],
          multiSelection: true,
          filter: { turnedOff: true, exclude: { members: ['Calculators'] } },
        },
      },
    };
    const hook = setup({ filters: dashboardFilters(stored('first'), turnedOff) });

    click(hook, 'second');

    expect(hook.result.current.dialogProps.open).toBe(false);
    expect(hook.setFilters).toHaveBeenCalledTimes(1);
    expect(hook.addWidget).toHaveBeenCalledTimes(1);
    expect(hook.setFilters.mock.invocationCallOrder[0]).toBeLessThan(
      hook.addWidget.mock.invocationCallOrder[0],
    );
    const written = hook.setFilters.mock.calls[0][0] as Filter[];
    expect(written.map((filter) => filter.config.guid)).toEqual(['first', 'second']);
    expect((filterToFilterDto(written[1]) as FilterDto).jaql.filter).toEqual({
      members: ['Cell Phones', 'Calculators'],
      multiSelection: true,
    });
  });

  it('does not write a filter that stays as it is', () => {
    const collapsedFilter = {
      ...regular(textJaql(members(['Cell Phones']), { title: 'filter-1', collapsed: true })),
      instanceid: 'filter-1',
    };
    const hook = setup({ filters: dashboardFilters(collapsedFilter) });

    click(hook, 'filter-1');

    expect(hook.setFilters).not.toHaveBeenCalled();
    expect(hook.addWidget).toHaveBeenCalledTimes(1);
  });

  it('writes the filter collapsed when its tile was expanded', () => {
    const expandedFilter = {
      ...regular(textJaql(members(['Cell Phones']), { title: 'filter-1', collapsed: false })),
      instanceid: 'filter-1',
    };
    const filters = dashboardFilters(expandedFilter);
    expect(getFiltersArray(filters)[0].config.collapsed).toBe(false);
    const hook = setup({ filters });

    click(hook, 'filter-1');

    expect(hook.setFilters).toHaveBeenCalledTimes(1);
    const [written] = hook.setFilters.mock.calls[0];
    expect(
      getFiltersArray(written).find((filter) => filter.config.guid === 'filter-1')?.config
        .collapsed,
    ).toBe(true);
  });

  it('adds an untitled filter widget, first in the layout, ignoring dashboard filters', () => {
    const hook = setup();

    click(hook, 'filter-1');

    const { widget, widgetOptions, layout } = addedWidgetOf(hook);
    expect(widget).toMatchObject({
      widgetType: 'filter',
      filterType: 'members',
      showTitleInViewMode: false,
      dimensions: [{ attribute: { name: 'filter-1' } }],
    });
    expect(widget.title).toBeUndefined();
    expect(widget.id).toEqual(expect.any(String));
    expect(widgetOptions).toEqual({
      filtersOptions: { ignoreFilters: { all: true, ids: [] } },
    });
    expect(widgetIdsOf(layout)).toEqual([widget.id, 'existing']);
  });

  it('sizes the new row like any other new filter widget, not like a generic widget', () => {
    const hook = setup();

    click(hook, 'filter-1');

    const { widget, layout } = addedWidgetOf(hook);
    const [row] = layout.columns[0].rows;
    expect(row.cells).toEqual([
      {
        widthPercentage: 100,
        widgetId: widget.id,
        height: 88,
        minHeight: 64,
        maxHeight: 512,
        minWidth: 200,
        maxWidth: 2048,
      },
    ]);
    // What the dashboard stores for the row: none of the generic fallbacks (500px, 60–1500, 128).
    const stored = layoutToLayoutDto(layout);
    expect(stored.columns?.[0].cells?.[0].subcells[0].elements).toEqual([
      {
        widgetid: widget.id,
        height: 88,
        minHeight: 64,
        maxHeight: 512,
        minWidth: 200,
        maxWidth: 2048,
      },
    ]);
  });
});

describe('useConvertFilterToWidget — a locked filter', () => {
  it('converts with no dialog and keeps the filter locked', () => {
    const hook = setup({ filters: dashboardFilters(stored('first', { locked: true })) });

    click(hook, 'first');

    expect(hook.result.current.dialogProps.open).toBe(false);
    expect(hook.addWidget).toHaveBeenCalledTimes(1);
    // Written collapsed, as every converted filter is, and still locked.
    const [written] = hook.setFilters.mock.calls[0][0] as Filter[];
    expect(written.config.guid).toBe('first');
    expect(written.config.locked).toBe(true);
  });

  it('asks about primary alone for a locked primary filter, and keeps the lock on Add', () => {
    const hook = setup({ filters: dashboardFilters(storedPrimary('p', { locked: true })) });

    click(hook, 'p');
    expect(hook.result.current.dialogProps).toMatchObject({ open: true, reasons: ['primary'] });
    act(() => hook.result.current.dialogProps.onConfirm());

    const [written] = hook.setFilters.mock.calls[0][0] as Filter[];
    expect(written.config.locked).toBe(true);
    expect((written.config.originalFilterJaql as { isPrimary?: boolean }).isPrimary).toBeFalsy();
  });
});

describe('useConvertFilterToWidget — a filter that needs confirmation', () => {
  const primaryHook = () =>
    setup({ filters: dashboardFilters(stored('first'), storedPrimary('second')) });

  it('asks first and applies nothing yet', () => {
    const hook = primaryHook();

    click(hook, 'second');

    expect(hook.result.current.dialogProps).toMatchObject({ open: true, reasons: ['primary'] });
    expect(hook.setFilters).not.toHaveBeenCalled();
    expect(hook.addWidget).not.toHaveBeenCalled();
  });

  it('applies the conversion when confirmed: made regular in place, then the widget', () => {
    const hook = primaryHook();
    click(hook, 'second');

    act(() => hook.result.current.dialogProps.onConfirm());

    expect(hook.result.current.dialogProps.open).toBe(false);
    const written = hook.setFilters.mock.calls[0][0] as Filter[];
    expect(written.map((filter) => filter.config.guid)).toEqual(['first', 'second']);
    expect((written[1].config.originalFilterJaql as { isPrimary?: boolean }).isPrimary).toBeFalsy();
    expect(hook.setFilters.mock.invocationCallOrder[0]).toBeLessThan(
      hook.addWidget.mock.invocationCallOrder[0],
    );
  });

  it('changes nothing when cancelled', () => {
    const hook = primaryHook();
    click(hook, 'second');

    act(() => hook.result.current.dialogProps.onCancel());

    expect(hook.result.current.dialogProps.open).toBe(false);
    expect(hook.setFilters).not.toHaveBeenCalled();
    expect(hook.addWidget).not.toHaveBeenCalled();
  });

  it('applies nothing when the filter is gone by the time it is confirmed', () => {
    const hook = primaryHook();
    click(hook, 'second');
    hook.rerender({ ...hook.initial, filters: dashboardFilters(stored('first')) });

    act(() => hook.result.current.dialogProps.onConfirm());

    expect(hook.setFilters).not.toHaveBeenCalled();
    expect(hook.addWidget).not.toHaveBeenCalled();
  });

  // The stored form of a filter never holds the primary flag, so the write is the only thing that
  // clears it: it must happen although the filter reads the same without the flag.
  it('writes the filter when the conversion only clears its primary flag', () => {
    const primary = { ...stored('p'), jaql: { ...stored('p').jaql, isPrimary: true } };
    const hook = setup({ filters: dashboardFilters(primary) });
    const [original] = getFiltersArray(hook.initial.filters);
    expect((original.config.originalFilterJaql as { isPrimary?: boolean }).isPrimary).toBe(true);
    click(hook, 'p');
    expect(hook.result.current.dialogProps.reasons).toEqual(['primary']);

    act(() => hook.result.current.dialogProps.onConfirm());

    expect(hook.setFilters).toHaveBeenCalledTimes(1);
    const [written] = hook.setFilters.mock.calls[0][0] as Filter[];
    expect(written.config.guid).toBe('p');
    expect((written.config.originalFilterJaql as { isPrimary?: boolean }).isPrimary).toBeFalsy();
    expect(hook.setFilters.mock.invocationCallOrder[0]).toBeLessThan(
      hook.addWidget.mock.invocationCallOrder[0],
    );
  });
});

describe('useConvertFilterToWidget — what changed while the dialog was open', () => {
  const withMembers = (id: string, list: string[]) => ({
    ...storedPrimary(id),
    jaql: { ...storedPrimary(id).jaql, filter: members(list) },
  });
  const primaryWith = (list: string[]) => dashboardFilters(withMembers('f', list));
  const openDialog = () => {
    const hook = setup({ filters: primaryWith(['Cell Phones']) });
    click(hook, 'f');
    expect(hook.result.current.dialogProps.open).toBe(true);
    return hook;
  };

  it('converts the filter as it is now, not as it was when the dialog opened', () => {
    const hook = openDialog();
    hook.rerender({ ...hook.initial, filters: primaryWith(['Calculators']) });

    act(() => hook.result.current.dialogProps.onConfirm());

    const [written] = hook.setFilters.mock.calls[0][0] as Filter[];
    expect((filterToFilterDto(written) as FilterDto).jaql.filter).toMatchObject({
      members: ['Calculators'],
    });
  });

  it('asks again when the changes the dialog listed are no longer the ones that apply', () => {
    const hook = openDialog();
    const primaryAndCustom = {
      ...withMembers('f', ['Cell Phones']),
      jaql: {
        ...withMembers('f', ['Cell Phones']).jaql,
        filter: { custom: true, isAdvanced: true, members: ['a'] },
      },
    };
    hook.rerender({ ...hook.initial, filters: dashboardFilters(primaryAndCustom) });

    act(() => hook.result.current.dialogProps.onConfirm());

    expect(hook.result.current.dialogProps).toMatchObject({
      open: true,
      reasons: ['primary', 'custom'],
    });
    expect(hook.setFilters).not.toHaveBeenCalled();
    expect(hook.addWidget).not.toHaveBeenCalled();

    act(() => hook.result.current.dialogProps.onConfirm());

    expect(hook.addWidget).toHaveBeenCalledTimes(1);
  });

  it('applies nothing when the action was switched off meanwhile', () => {
    const hook = openDialog();
    hook.rerender({ ...hook.initial, enabled: false });

    act(() => hook.result.current.dialogProps.onConfirm());

    expect(hook.result.current.dialogProps.open).toBe(false);
    expect(hook.setFilters).not.toHaveBeenCalled();
    expect(hook.addWidget).not.toHaveBeenCalled();
  });

  it('applies nothing when a filter widget took the filter meanwhile', () => {
    const hook = openDialog();
    hook.rerender({ ...hook.initial, linkedFilterIds: ['f'] });

    act(() => hook.result.current.dialogProps.onConfirm());

    expect(hook.result.current.dialogProps.open).toBe(false);
    expect(hook.addWidget).not.toHaveBeenCalled();
  });
});

describe('useConvertFilterToWidget — click time', () => {
  it('does nothing when the action was switched off after the item was handed out', () => {
    const hook = setup();
    const item = menuItemOf(hook, 'filter-1');
    hook.rerender({ ...hook.initial, enabled: false });

    click(hook, 'filter-1', item);

    expect(hook.addWidget).not.toHaveBeenCalled();
    expect(hook.result.current.dialogProps.open).toBe(false);
  });

  it('does nothing when the filter became linked after the item was handed out', () => {
    const hook = setup();
    const item = menuItemOf(hook, 'filter-1');
    hook.rerender({ ...hook.initial, linkedFilterIds: ['filter-1'] });

    click(hook, 'filter-1', item);

    expect(hook.addWidget).not.toHaveBeenCalled();
  });
});

describe('useConvertFilterToWidget — when building the conversion fails', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('applies nothing and logs why', () => {
    vi.mocked(plannedWidgetToPropsModule.plannedWidgetToProps).mockImplementationOnce(() => {
      throw new Error('boom');
    });
    const hook = setup({ filters: dashboardFilters(storedPrimary('first')) });
    click(hook, 'first');

    act(() => hook.result.current.dialogProps.onConfirm());

    expect(hook.setFilters).not.toHaveBeenCalled();
    expect(hook.addWidget).not.toHaveBeenCalled();
    expect(console.error).toHaveBeenCalledWith(
      expect.stringContaining('[useConvertFilterToWidget]'),
      expect.objectContaining({ guid: 'first', error: expect.any(Error) }),
    );
    expect(hook.result.current.dialogProps.open).toBe(false);
  });
});

describe('useConvertFilterToWidget — relations', () => {
  it('writes filter relations back as relations', () => {
    const [a, b] = dashboardFilters(storedPrimary('a'), stored('b'));
    const relations = filterFactory.logic.or(a, b);
    const hook = setup({ filters: relations });
    expect(getFiltersArray(hook.initial.filters)).toHaveLength(2);

    click(hook, 'a');
    act(() => hook.result.current.dialogProps.onConfirm());

    expect(isFilterRelations(hook.setFilters.mock.calls[0][0])).toBe(true);
  });
});
