/**
 * Characterization suite for `useComposedDashboardInternal` (DashboardController Phase 0).
 *
 * Pins today's observable behaviour of the composition layer so the store/controller refactoring
 * (`__dev-docs__/dashboard-controller-design.md`) can prove "existing dashboard behaviour is
 * unaffected". Tests marked P-pin assert behaviour the design doc lists as a problem (Pn) and name
 * the phase that changes it on purpose: when one of them goes red in that phase, update it in the
 * same commit as the behaviour change.
 *
 * CH-21 (narrative siblings) is pinned by the existing test in `use-composed-dashboard.test.tsx`
 * ("hands a narrative widget the connected sibling widgets, in layout order").
 */
import { act } from 'react';

import type { MembersFilter } from '@sisense/sdk-data';
import { filterFactory } from '@sisense/sdk-data';

import * as DM from '@/__test-helpers__/sample-ecommerce';
import type { WidgetsPanelLayout } from '@/domains/dashboarding/dashboard-model';
import type {
  DashboardCustomization,
  DashboardStateApi,
} from '@/domains/dashboarding/dashboard-module';
import type { DashboardConfig, DashboardProps } from '@/domains/dashboarding/types';
import { getDefaultWidgetsPanelLayout } from '@/domains/dashboarding/utils';
import type { WidgetChangeEvent } from '@/domains/widgets/change-events';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';
import type { Module } from '@/infra/modules';
import { getFiltersArray } from '@/shared/utils/filter-relations.js';
import type { DataPoint } from '@/types';

import {
  customWidgetDashboardProps,
  filterWidgetDashboardProps,
  simpleDashboardProps,
  tabberDashboardProps,
} from './__test-helpers__/dashboard-fixtures.js';
import { createFakePersistenceManager } from './__test-helpers__/fake-persistence-manager.js';
import {
  findDuplicateWidgetAction,
  renderComposedDashboard,
} from './__test-helpers__/render-composed-dashboard.js';

type Rendered = ReturnType<typeof renderComposedDashboard<DashboardProps>>;
type Result = Rendered['result'];

const widgetIds = (result: Result) => result.current.dashboard.widgets.map(({ id }) => id);

const widgetById = (result: Result, id: string): WidgetProps => {
  const widget = result.current.dashboard.widgets.find((w) => w.id === id);
  if (!widget) throw new Error(`no composed widget "${id}"`);
  return widget;
};

const titleOf = (widget: WidgetProps) => (widget as { title?: string }).title;

/** Selects a tab through the tabber widget's injected `onTabSelected`. */
const selectTab = (result: Result, tabberId: string, tab: number) => {
  const { customOptions } = widgetById(result, tabberId) as {
    customOptions?: { onTabSelected?: (tab: number) => void };
  };
  act(() => customOptions?.onTabSelected?.(tab));
};

const layoutOf = (result: Result) => result.current.dashboard.layoutOptions?.widgetsPanel;

const filtersOf = (result: Result) => getFiltersArray(result.current.dashboard.filters);

const layoutWidgetIds = (layout?: WidgetsPanelLayout) =>
  layout?.columns.flatMap((c) => c.rows.flatMap((r) => r.cells.map((cell) => cell.widgetId))) ?? [];

/** `hidden` flag of every layout cell, keyed by widget id. */
const hiddenByWidgetId = (layout?: WidgetsPanelLayout) =>
  Object.fromEntries(
    layout?.columns.flatMap((c) =>
      c.rows.flatMap((r) => r.cells.map((cell) => [cell.widgetId, cell.hidden])),
    ) ?? [],
  );

const singleColumnLayout = (ids: readonly string[]): WidgetsPanelLayout => ({
  columns: [
    {
      widthPercentage: 100,
      rows: ids.map((widgetId) => ({ cells: [{ widthPercentage: 100, widgetId }] })),
    },
  ],
});

/** Edit mode on, editing, non-batch, duplicate and rename enabled. */
const editingConfig = (base?: DashboardConfig): DashboardConfig => ({
  ...base,
  widgetsPanel: {
    editMode: {
      enabled: true,
      isEditing: true,
      applyChangesAsBatch: { enabled: false },
      duplicateWidget: { enabled: true },
      renameWidget: { enabled: true },
    },
  },
});

/** Reads a style option of a composed widget without narrowing the widget-props union. */
const styleOptionsOf = (widget: WidgetProps) =>
  (widget as { styleOptions?: Record<string, unknown> }).styleOptions;

/** A dashboard module whose customization records the dashboard and state api of each render. */
const createCapturingModule = () => {
  const captured: { dashboard: DashboardProps; stateApi: DashboardStateApi }[] = [];
  const customization: DashboardCustomization = (dashboard, stateApi) => {
    captured.push({ dashboard, stateApi });
    return dashboard;
  };
  const module: Module = {
    name: 'characterization-capture',
    version: '1.0.0',
    requires: ['dashboard'],
    integrations: { dashboard: { customizations: [customization] } },
  };
  const latest = () => {
    const last = captured.at(-1);
    if (!last) throw new Error('customization never ran');
    return last;
  };
  return { module, captured, latest };
};

const newPieWidget = (id: string): WidgetProps => ({
  id,
  widgetType: 'chart',
  chartType: 'pie',
  dataOptions: { category: [DM.Commerce.Gender], value: [] },
});

describe('useComposedDashboard characterization', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('CH-01 initial composition preserves widgets, layout and filters and adds no config', () => {
    const props = filterWidgetDashboardProps();
    const { result } = renderComposedDashboard(props);

    expect(widgetIds(result)).toEqual(['w-chart', 'w-filter']);
    expect(layoutOf(result)).toEqual(props.layoutOptions?.widgetsPanel);
    expect(result.current.dashboard.filters).toEqual(props.filters);
    expect(result.current.dashboard.config).toBeUndefined();

    const { widgets } = simpleDashboardProps();
    const { result: withoutLayout } = renderComposedDashboard({ widgets });
    expect(layoutOf(withoutLayout)).toEqual(getDefaultWidgetsPanelLayout(widgets));
  });

  it('CH-02 prop re-sync keeps local state on deep-equal widgets and drops it on changed widgets', () => {
    // P11-pin: prop re-sync overwrites local-only changes. Phase 1 keeps this ("props win").
    const props = simpleDashboardProps();
    const { result, rerender, emitWidgetChange } = renderComposedDashboard(props);

    emitWidgetChange('w-pie', { type: 'title/changed', payload: { title: 'Local title' } });
    expect(titleOf(widgetById(result, 'w-pie'))).toBe('Local title');

    rerender({ ...props, widgets: props.widgets.map((w) => ({ ...w })) });
    expect(titleOf(widgetById(result, 'w-pie'))).toBe('Local title');

    rerender({
      ...props,
      widgets: props.widgets.map((w) => (w.id === 'w-line' ? { ...w, title: 'Host title' } : w)),
    });
    expect(titleOf(widgetById(result, 'w-line'))).toBe('Host title');
    expect(titleOf(widgetById(result, 'w-pie'))).toBeUndefined();
  });

  it('CH-03 setFilters notifies onFiltersChange once and skips a deep-equal repeat', () => {
    const onFiltersChange = vi.fn();
    const { result } = renderComposedDashboard(simpleDashboardProps(), { onFiltersChange });
    const filters = [filterFactory.members(DM.Commerce.Gender, ['Male'])];

    act(() => result.current.setFilters(filters));
    expect(onFiltersChange).toHaveBeenCalledTimes(1);
    expect(onFiltersChange).toHaveBeenCalledWith(filters);

    act(() => result.current.setFilters([...filters]));
    expect(onFiltersChange).toHaveBeenCalledTimes(1);
  });

  it('CH-04 a FilterWidget filter/changed event replaces the linked dashboard filter', () => {
    const onFiltersChange = vi.fn();
    const props = filterWidgetDashboardProps();
    const { result, emitWidgetChange } = renderComposedDashboard(props, { onFiltersChange });

    emitWidgetChange('w-filter', {
      type: 'filter/changed',
      payload: { filter: filterFactory.members(DM.Commerce.Gender, ['Male']) },
    });

    const filters = filtersOf(result);
    expect(filters).toHaveLength(1);
    expect(filters[0].attribute.expression).toBe(DM.Commerce.Gender.expression);
    expect((filters[0] as MembersFilter).members).toEqual(['Male']);
    expect(onFiltersChange).toHaveBeenCalledTimes(1);
  });

  it('CH-05 cross-filtering: a data-point click on a chart adds a filter', () => {
    // Driven through the injected `onDataPointClick`; `onDataPointsSelected` opens a context menu
    // whose "Select" item reaches the same `updateFilters` call.
    const onFiltersChange = vi.fn();
    const { result } = renderComposedDashboard(simpleDashboardProps(), { onFiltersChange });
    const point: DataPoint = {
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
    };

    const pie = widgetById(result, 'w-pie') as {
      onDataPointClick?: (point: DataPoint, event: PointerEvent) => void;
    };
    expect(pie.onDataPointClick).toBeTypeOf('function');
    act(() => pie.onDataPointClick?.(point, new MouseEvent('click') as PointerEvent));

    const filters = filtersOf(result);
    expect(filters).toHaveLength(1);
    expect(filters[0].attribute.expression).toBe(DM.Commerce.AgeRange.expression);
    expect((filters[0] as MembersFilter).members).toEqual(['35-44']);
    expect(onFiltersChange).toHaveBeenCalledTimes(1);
    expect(onFiltersChange).toHaveBeenCalledWith(filters);
  });

  it('CH-06 deleting a FilterWidget from the layout removes its linked filter exactly once', () => {
    const onFiltersChange = vi.fn();
    const base = filterWidgetDashboardProps();
    const otherFilter = filterFactory.members(DM.Commerce.AgeRange, ['35-44']);
    const props: DashboardProps = {
      ...base,
      filters: [...getFiltersArray(base.filters), otherFilter],
    };
    const { result, rerender } = renderComposedDashboard(props, { onFiltersChange });

    // A layout change that keeps the widget does not touch the filters.
    rerender({
      ...props,
      layoutOptions: { widgetsPanel: singleColumnLayout(['w-chart', 'w-filter']) },
    });
    expect(onFiltersChange).not.toHaveBeenCalled();
    expect(filtersOf(result)).toHaveLength(2);

    rerender({ ...props, layoutOptions: { widgetsPanel: singleColumnLayout(['w-chart']) } });
    expect(onFiltersChange).toHaveBeenCalledTimes(1);
    expect(onFiltersChange).toHaveBeenCalledWith([otherFilter]);
    expect(filtersOf(result)).toEqual([otherFilter]);
  });

  it('CH-07 tabber hides the widgets of inactive tabs and a tab switch re-derives the layout', () => {
    // The layout keeps every cell and marks inactive-tab widgets `hidden: true`.
    const onFiltersChange = vi.fn();
    const { result } = renderComposedDashboard(tabberDashboardProps(), { onFiltersChange });

    expect(hiddenByWidgetId(layoutOf(result))).toEqual({
      'w-tabber': false,
      'w-chart-a': false,
      'w-chart-b': true,
    });

    selectTab(result, 'w-tabber', 1);

    expect(hiddenByWidgetId(layoutOf(result))).toEqual({
      'w-tabber': false,
      'w-chart-a': true,
      'w-chart-b': false,
    });
    expect(onFiltersChange).not.toHaveBeenCalled();
  });

  it('CH-08 setWidgetsLayout sets the pre-tabber layout, which the tabber keeps deriving from', () => {
    // Changed on purpose in Phase 1 (P1 fixed): it used to force the rendered layout for good,
    // breaking tab switching, emitting nothing and ignoring later layout props.
    const onFiltersChange = vi.fn();
    const onChange = vi.fn();
    const props = tabberDashboardProps();
    const { result, rerender } = renderComposedDashboard(props, { onFiltersChange, onChange });
    const layout = singleColumnLayout(['w-chart-b', 'w-tabber', 'w-chart-a']);

    act(() => result.current.setWidgetsLayout(layout));
    expect(layoutWidgetIds(layoutOf(result))).toEqual(['w-chart-b', 'w-tabber', 'w-chart-a']);
    expect(hiddenByWidgetId(layoutOf(result))).toEqual({
      'w-chart-b': true,
      'w-tabber': false,
      'w-chart-a': false,
    });
    expect(onChange.mock.calls).toEqual([
      [{ type: 'widgetsPanel/layout/updated', payload: layout }],
    ]);

    selectTab(result, 'w-tabber', 1);
    expect(hiddenByWidgetId(layoutOf(result))).toEqual({
      'w-chart-b': false,
      'w-tabber': false,
      'w-chart-a': true,
    });

    rerender({ ...props, layoutOptions: { widgetsPanel: singleColumnLayout(['w-tabber']) } });
    expect(layoutWidgetIds(layoutOf(result))).toEqual(['w-tabber']);
    expect(onFiltersChange).not.toHaveBeenCalled();
  });

  describe('CH-09 duplicate without persistence', () => {
    it('appends a copy next to the original with its widget options', () => {
      const props = simpleDashboardProps();
      const { result } = renderComposedDashboard({ ...props, config: editingConfig() });

      const duplicate = findDuplicateWidgetAction(widgetById(result, 'w-pie'));
      expect(duplicate).toBeDefined();
      act(() => duplicate?.());

      const copyId = widgetIds(result).find((id) => /^w-pie-copy-/.test(id));
      expect(copyId).toBeDefined();
      expect(widgetIds(result)).toEqual(['w-indicator', 'w-pie', 'w-line', copyId]);
      expect(layoutOf(result)?.columns[0].rows[0].cells.map((c) => c.widgetId)).toEqual([
        'w-indicator',
        'w-pie',
        copyId,
      ]);
      expect(result.current.dashboard.widgetsOptions?.[copyId ?? '']).toEqual(
        props.widgetsOptions?.['w-pie'],
      );
    });

    it("carries a tabber's config.tabbers entry to the copy", () => {
      const props = tabberDashboardProps();
      const { result } = renderComposedDashboard({ ...props, config: editingConfig(props.config) });

      act(() => findDuplicateWidgetAction(widgetById(result, 'w-tabber'))?.());

      const copyId = widgetIds(result).find((id) => /^w-tabber-copy-/.test(id)) ?? '';
      expect(copyId).not.toBe('');
      const tabbers = result.current.dashboard.config?.tabbers;
      expect(tabbers?.[copyId]).toEqual(tabbers?.['w-tabber']);
    });
  });

  describe('CH-10 duplicate with persistence', () => {
    it('awaits persistence.addWidget, then commits the server widget, layout and options', async () => {
      const persistence = createFakePersistenceManager();
      const props = simpleDashboardProps();
      const { result } = renderComposedDashboard(
        { ...props, config: editingConfig() },
        { persistence },
      );

      act(() => findDuplicateWidgetAction(widgetById(result, 'w-pie'))?.());

      expect(persistence.addWidget).toHaveBeenCalledTimes(1);
      const [call] = persistence.calls.addWidget;
      expect(call.widget.id).toMatch(/^w-pie-copy-/);
      expect(layoutWidgetIds(call.widgetsPanelLayout)).toContain(call.widget.id);
      expect(call.widgetOptions).toEqual(props.widgetsOptions?.['w-pie']);
      expect(call.tabberConfig).toBeUndefined();
      // Nothing is committed before the server answers.
      expect(widgetIds(result)).toEqual(['w-indicator', 'w-pie', 'w-line']);

      await act(() => persistence.resolveNext());

      expect(widgetIds(result)).toEqual(['w-indicator', 'w-pie', 'w-line', 'server-1']);
      expect(layoutWidgetIds(layoutOf(result))).toContain('server-1');
      expect(layoutWidgetIds(layoutOf(result))).not.toContain(call.widget.id);
      expect(result.current.dashboard.widgetsOptions?.['server-1']).toEqual(
        props.widgetsOptions?.['w-pie'],
      );
    });

    it('leaves state unchanged and logs once when persistence rejects', async () => {
      const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
      const persistence = createFakePersistenceManager({ addWidget: 'reject' });
      const props = simpleDashboardProps();
      const { result } = renderComposedDashboard(
        { ...props, config: editingConfig() },
        { persistence },
      );
      const layoutBefore = layoutOf(result);

      act(() => findDuplicateWidgetAction(widgetById(result, 'w-pie'))?.());
      await act(() => persistence.resolveNext());

      expect(widgetIds(result)).toEqual(['w-indicator', 'w-pie', 'w-line']);
      expect(layoutOf(result)).toEqual(layoutBefore);
      expect(consoleError).toHaveBeenCalledTimes(1);
    });
  });

  it('CH-11 rename applies the title locally and persists it synchronously', () => {
    const persistence = createFakePersistenceManager();
    const { result, emitWidgetChange } = renderComposedDashboard(
      { ...simpleDashboardProps(), config: editingConfig() },
      { persistence },
    );

    emitWidgetChange('w-pie', { type: 'title/changed', payload: { title: 'Renamed' } });

    expect(titleOf(widgetById(result, 'w-pie'))).toBe('Renamed');
    expect(persistence.updateWidget).toHaveBeenCalledTimes(1);
    expect(persistence.updateWidget).toHaveBeenCalledWith('w-pie', { title: 'Renamed' });
  });

  it('CH-11b a title change persists even when renaming is disabled', () => {
    // Changed on purpose in Phase 1 (D1-4): title persistence follows the dashboard's persistence,
    // not the rename affordance.
    const persistence = createFakePersistenceManager();
    const { emitWidgetChange } = renderComposedDashboard(simpleDashboardProps(), { persistence });

    emitWidgetChange('w-pie', { type: 'title/changed', payload: { title: 'Renamed' } });

    expect(persistence.updateWidget).toHaveBeenCalledTimes(1);
    expect(persistence.updateWidget).toHaveBeenCalledWith('w-pie', { title: 'Renamed' });
  });

  describe('debounced widget updates persistence', () => {
    const withNavigator = (onScrollerChange: () => void): DashboardProps => {
      const props = simpleDashboardProps();
      return {
        ...props,
        widgets: props.widgets.map((w) =>
          w.id === 'w-line'
            ? ({
                ...w,
                styleOptions: { navigator: { enabled: true, onScrollerChange } },
              } as WidgetProps)
            : w,
        ),
      };
    };

    const scroll = (result: Result, min: number, max: number) => {
      const navigator = styleOptionsOf(widgetById(result, 'w-line'))?.navigator as {
        onScrollerChange: (min: number, max: number) => void;
      };
      act(() => navigator.onScrollerChange(min, max));
    };

    const scrollerLocationOf = (result: Result) =>
      (styleOptionsOf(widgetById(result, 'w-line'))?.navigator as { scrollerLocation?: unknown })
        .scrollerLocation;

    it('CH-12 navigator scroll applies locally at once and persists the last value once', () => {
      const persistence = createFakePersistenceManager();
      const onScrollerChange = vi.fn();
      const { result } = renderComposedDashboard(withNavigator(onScrollerChange), { persistence });
      vi.useFakeTimers();

      scroll(result, 10, 50);
      expect(scrollerLocationOf(result)).toEqual({ min: 10, max: 50 });
      act(() => vi.advanceTimersByTime(200));
      scroll(result, 20, 60);
      expect(scrollerLocationOf(result)).toEqual({ min: 20, max: 60 });
      expect(persistence.updateWidget).not.toHaveBeenCalled();

      act(() => vi.advanceTimersByTime(500));

      expect(persistence.updateWidget).toHaveBeenCalledTimes(1);
      expect(persistence.updateWidget).toHaveBeenCalledWith('w-line', {
        styleOptions: { navigator: { scrollerLocation: { min: 20, max: 60 } } },
      });
      expect(onScrollerChange).toHaveBeenCalledTimes(2);
      expect(onScrollerChange).toHaveBeenLastCalledWith(20, 60);
    });

    it('CH-13 table column resize applies locally at once and persists the last widths once', () => {
      const persistence = createFakePersistenceManager();
      const onColumnsResize = vi.fn();
      const table: WidgetProps = {
        id: 'w-table',
        widgetType: 'chart',
        chartType: 'table',
        dataOptions: { columns: [DM.Commerce.AgeRange] },
        styleOptions: { columns: { onColumnsResize } },
      };
      const { result } = renderComposedDashboard({ widgets: [table] }, { persistence });
      vi.useFakeTimers();

      const resize = (widths: number[]) => {
        const columns = styleOptionsOf(widgetById(result, 'w-table'))?.columns as {
          onColumnsResize: (widths: number[]) => void;
        };
        act(() => columns.onColumnsResize(widths));
      };
      const widthsOf = () =>
        (styleOptionsOf(widgetById(result, 'w-table'))?.columns as { widths?: number[] }).widths;

      resize([100]);
      expect(widthsOf()).toEqual([100]);
      act(() => vi.advanceTimersByTime(200));
      resize([120, 200]);
      expect(widthsOf()).toEqual([120, 200]);
      expect(persistence.updateWidget).not.toHaveBeenCalled();

      act(() => vi.advanceTimersByTime(500));

      expect(persistence.updateWidget).toHaveBeenCalledTimes(1);
      expect(persistence.updateWidget).toHaveBeenCalledWith('w-table', {
        styleOptions: { columns: { widths: [120, 200] } },
      });
      expect(onColumnsResize).toHaveBeenCalledTimes(2);
    });

    it('CH-14 custom widget visualization state is deep-merged locally and persisted once', () => {
      const persistence = createFakePersistenceManager();
      const { result, emitWidgetChange } = renderComposedDashboard(customWidgetDashboardProps(), {
        persistence,
      });
      vi.useFakeTimers();
      const customOptionsOf = () =>
        (widgetById(result, 'w-custom') as { customOptions?: unknown }).customOptions;

      emitWidgetChange('w-custom', {
        type: 'visualizationState/changed',
        payload: { customOptions: { view: { mode: 'list' } } },
      });
      expect(customOptionsOf()).toEqual({ page: 1, view: { mode: 'list', density: 'compact' } });

      emitWidgetChange('w-custom', {
        type: 'visualizationState/changed',
        payload: { customOptions: { page: 2 } },
      });
      expect(customOptionsOf()).toEqual({ page: 2, view: { mode: 'list', density: 'compact' } });
      expect(persistence.updateWidget).not.toHaveBeenCalled();

      act(() => vi.advanceTimersByTime(500));

      // The persisted payload merges the updates of the debounce window, not the widget state.
      expect(persistence.updateWidget).toHaveBeenCalledTimes(1);
      expect(persistence.updateWidget).toHaveBeenCalledWith('w-custom', {
        customOptions: { view: { mode: 'list' }, page: 2 },
      });
    });

    it('CH-15 a pending debounced update is written through the new persistence manager', () => {
      // Changed on purpose in Phase 1 (P13 fixed): persistence identity churn used to discard it.
      const first = createFakePersistenceManager();
      const second = createFakePersistenceManager();
      const { result, rerender } = renderComposedDashboard(withNavigator(vi.fn()), {
        persistence: first,
      });
      vi.useFakeTimers();

      scroll(result, 10, 50);
      act(() => vi.advanceTimersByTime(100));
      rerender(undefined, { persistence: second });
      act(() => vi.advanceTimersByTime(1000));

      expect(scrollerLocationOf(result)).toEqual({ min: 10, max: 50 });
      expect(first.updateWidget).not.toHaveBeenCalled();
      expect(second.updateWidget).toHaveBeenCalledTimes(1);
      expect(second.updateWidget).toHaveBeenCalledWith('w-line', {
        styleOptions: { navigator: { scrollerLocation: { min: 10, max: 50 } } },
      });
    });
  });

  describe('CH-16 stateApi.addWidget without persistence', () => {
    it('appends the widget with a resolved data source in a new full-width row', async () => {
      const capture = createCapturingModule();
      const props = simpleDashboardProps();
      const { result } = renderComposedDashboard(props, { modules: [capture.module] });

      await expect(
        act(() => capture.latest().stateApi.addWidget(newPieWidget('w-new'))),
      ).resolves.toEqual({ widgetId: 'w-new' });

      expect(widgetIds(result)).toEqual(['w-indicator', 'w-pie', 'w-line', 'w-new']);
      expect((widgetById(result, 'w-new') as { dataSource?: unknown }).dataSource).toBe(
        DM.DataSource,
      );
      const [firstColumn, secondColumn] = layoutOf(result)?.columns ?? [];
      expect(firstColumn.rows.at(-1)).toEqual({
        cells: [{ widthPercentage: 100, widgetId: 'w-new' }],
      });
      expect(firstColumn.rows).toHaveLength(2);
      expect(secondColumn).toEqual(props.layoutOptions?.widgetsPanel?.columns[1]);
      expect(result.current.dashboard.widgetsOptions?.['w-new']).toBeUndefined();
    });

    it('applies widgetOptions and an explicit widgetsPanelLayout when given', async () => {
      const capture = createCapturingModule();
      const { result } = renderComposedDashboard(simpleDashboardProps(), {
        modules: [capture.module],
      });
      const explicitLayout = singleColumnLayout(['w-new', 'w-indicator', 'w-pie', 'w-line']);
      const widgetOptions = { filtersOptions: { ignoreFilters: { all: true } } };

      await act(() =>
        capture.latest().stateApi.addWidget(newPieWidget('w-new'), {
          widgetOptions,
          widgetsPanelLayout: explicitLayout,
        }),
      );

      expect(layoutOf(result)).toEqual(explicitLayout);
      expect(result.current.dashboard.widgetsOptions?.['w-new']).toEqual(widgetOptions);
    });
  });

  describe('CH-17 stateApi.addWidget with persistence', () => {
    // Changed on purpose in Phase 1 (P4 fixed): addWidget used to return undefined and only log
    // failures; it now resolves with the persisted id and rejects with a typed error.
    it('persists the normalized widget, commits after the server answers and resolves its id', async () => {
      const capture = createCapturingModule();
      const persistence = createFakePersistenceManager();
      const { result } = renderComposedDashboard(simpleDashboardProps(), {
        persistence,
        modules: [capture.module],
      });

      let pending: Promise<{ widgetId: string }> | undefined;
      act(() => {
        pending = capture.latest().stateApi.addWidget(newPieWidget('w-new'));
      });

      expect(persistence.addWidget).toHaveBeenCalledTimes(1);
      const [call] = persistence.calls.addWidget;
      expect(call.widget).toMatchObject({ id: 'w-new', dataSource: DM.DataSource });
      expect(layoutWidgetIds(call.widgetsPanelLayout).at(-2)).toBe('w-new');
      expect(widgetIds(result)).toEqual(['w-indicator', 'w-pie', 'w-line']);

      await act(() => persistence.resolveNext());

      await expect(pending).resolves.toEqual({ widgetId: 'server-1' });
      expect(widgetIds(result)).toEqual(['w-indicator', 'w-pie', 'w-line', 'server-1']);
      expect(layoutWidgetIds(layoutOf(result))).toContain('server-1');
    });

    it('leaves state unchanged and rejects with persistenceFailed when persistence rejects', async () => {
      const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
      const capture = createCapturingModule();
      const persistence = createFakePersistenceManager({ addWidget: 'reject' });
      const { result } = renderComposedDashboard(simpleDashboardProps(), {
        persistence,
        modules: [capture.module],
      });
      const layoutBefore = layoutOf(result);

      let pending: Promise<{ widgetId: string }> | undefined;
      act(() => {
        pending = capture.latest().stateApi.addWidget(newPieWidget('w-new'));
        // Observed below; handled here so the rejection is not reported as unhandled meanwhile.
        pending.catch(() => undefined);
      });
      await act(() => persistence.resolveNext());

      await expect(pending).rejects.toMatchObject({ code: 'persistenceFailed' });
      expect(widgetIds(result)).toEqual(['w-indicator', 'w-pie', 'w-line']);
      expect(layoutOf(result)).toEqual(layoutBefore);
      expect(consoleError).not.toHaveBeenCalled();
    });
  });

  it('CH-18 the object passed to customizations is stable across layout and filter changes', () => {
    // Changed on purpose in Phase 1 (P3 fixed): it used to churn on every layout change.
    const capture = createCapturingModule();
    const props = simpleDashboardProps();
    const { result, rerender } = renderComposedDashboard(props, { modules: [capture.module] });
    const initial = capture.latest().stateApi;

    act(() => result.current.setFilters([filterFactory.members(DM.Commerce.Gender, ['Male'])]));
    expect(capture.latest().stateApi).toBe(initial);

    rerender({
      ...props,
      layoutOptions: { widgetsPanel: singleColumnLayout(['w-line', 'w-pie']) },
    });
    expect(capture.latest().stateApi).toBe(initial);
  });

  it('CH-19 customizations receive the decorated dashboard', () => {
    // P5-pin: there is no raw-state read; customizations see injected handlers and header items.
    // Phase 1 keeps this for customizations (the controller adds the raw read).
    const capture = createCapturingModule();
    renderComposedDashboard(
      {
        ...simpleDashboardProps(),
        filters: [filterFactory.members(DM.Commerce.AgeRange, ['35-44'])],
      },
      { modules: [capture.module] },
    );

    const pie = capture.latest().dashboard.widgets.find(({ id }) => id === 'w-pie');
    expect(pie).toBeDefined();
    expect((pie as { onDataPointsSelected?: unknown }).onDataPointsSelected).toBeTypeOf('function');
    expect(pie?.config?.header?.items?.length).toBeGreaterThan(0);
  });

  it('CH-20 drilldownSelections/changed updates the widget locally and persists nothing', () => {
    const onWidgetChangeEvent = vi.fn();
    const persistence = createFakePersistenceManager();
    const { result, emitWidgetChange } = renderComposedDashboard(simpleDashboardProps(), {
      onWidgetChangeEvent,
      persistence,
    });
    const payload = [{ points: [{ categoryValue: '35-44' }], nextDimension: DM.Commerce.Gender }];
    const event: WidgetChangeEvent = { type: 'drilldownSelections/changed', payload };

    emitWidgetChange('w-pie', event);

    expect(
      (widgetById(result, 'w-pie') as { drilldownOptions?: { drilldownSelections?: unknown } })
        .drilldownOptions?.drilldownSelections,
    ).toEqual(payload);
    expect(onWidgetChangeEvent).toHaveBeenCalledWith('w-pie', event);
    expect(persistence.addWidget).not.toHaveBeenCalled();
    expect(persistence.updateWidget).not.toHaveBeenCalled();
  });
});
