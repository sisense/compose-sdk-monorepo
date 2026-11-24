import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { WidgetsPanelLayout } from '@/domains/dashboarding/dashboard-model';
import type { WidgetProps } from '@/domains/widgets/components/widget/types.js';
import { WidgetHeaderMenuTargets } from '@/domains/widgets/shared/widget-header/widget-header-menu-targets.js';
import { BUILT_IN_WIDGET_DEFINITIONS } from '@/domains/widgets/widget-definitions/built-in-definitions';
import { WidgetDefinitionRegistry } from '@/domains/widgets/widget-definitions/widget-definition-registry';
import {
  BuiltInWidgetRegistryProvider,
  createTestWidgetRegistry,
  customWidgetOf,
  customWidgetProps,
  DEFAULT_PLUGIN,
  NON_DUPLICABLE_PLUGIN,
  TABBER,
  withWidgetRegistry,
} from '@/infra/plugins/__test-helpers__/widget-abilities-registry';
import { toWidgetDefinition } from '@/infra/plugins/widget-plugins/to-widget-definition';
import { findMenuActionByPath } from '@/shared/types/__test-helpers__/find-menu-item.js';

import {
  type AddDuplicatedWidget,
  useDuplicateWidgetMenuItem,
  type UseDuplicateWidgetMenuItemParams,
} from './use-duplicate-widget-menu-item.js';

vi.mock('react-i18next', async (importOriginal) => {
  const mod = await importOriginal<typeof import('react-i18next')>();
  return {
    ...mod,
    useTranslation: () => ({
      t: (key: string) => (key === 'widgetHeader.menu.duplicateWidget' ? 'Duplicate Widget' : key),
    }),
  };
});

const COPY_ID = /^w1-copy-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const createMinimalWidget = (overrides?: Partial<WidgetProps>): WidgetProps =>
  ({
    id: 'widget-1',
    widgetType: 'chart',
    chartType: 'column',
    dataOptions: {},
    ...overrides,
  } as WidgetProps);

const createLayout = (widgetId: string): WidgetsPanelLayout => ({
  columns: [
    {
      widthPercentage: 100,
      rows: [
        {
          cells: [{ widthPercentage: 100, widgetId }],
        },
      ],
    },
  ],
});

const createAddWidget = () =>
  vi.fn<AddDuplicatedWidget>((widget) => Promise.resolve({ widgetId: widget.id }));

function getDuplicateMenuItemOnClick(widget: WidgetProps | undefined): (() => void) | undefined {
  return findMenuActionByPath(
    widget?.config?.header?.menu?.items,
    WidgetHeaderMenuTargets.DuplicateWidget,
  )?.onClick;
}

/** Renders the hook and clicks "Duplicate widget" on the first widget. */
async function duplicateFirstWidget(params: UseDuplicateWidgetMenuItemParams) {
  const { result } = renderHook(() => useDuplicateWidgetMenuItem(params), {
    wrapper: BuiltInWidgetRegistryProvider,
  });
  const onClick = getDuplicateMenuItemOnClick(result.current.widgets[0]);
  expect(onClick).toBeDefined();
  // Lets the `addWidget(...).catch` continuation run inside act.
  await act(() => Promise.resolve(onClick?.()));
}

/** The arguments of the single `addWidget` call. */
function onlyCall(addWidget: ReturnType<typeof createAddWidget>) {
  expect(addWidget).toHaveBeenCalledTimes(1);
  const [call] = addWidget.mock.calls;
  if (!call) throw new Error('addWidget was not called');
  const [widget, options] = call;
  return { widget, options };
}

describe('useDuplicateWidgetMenuItem', () => {
  it('returns widgets unchanged when enabled is false', () => {
    const widgets = [createMinimalWidget({ id: 'w1' })];
    const params: UseDuplicateWidgetMenuItemParams = {
      widgets,
      widgetsLayout: createLayout('w1'),
      addWidget: createAddWidget(),
      enabled: false,
    };

    const { result } = renderHook(() => useDuplicateWidgetMenuItem(params), {
      wrapper: BuiltInWidgetRegistryProvider,
    });

    expect(result.current.widgets).toEqual(widgets);
    expect(result.current.widgets[0]).not.toHaveProperty('config.header.menu');
  });

  it('returns widgets with duplicate menu item when enabled is true', () => {
    const widgets = [createMinimalWidget({ id: 'w1' })];
    const params: UseDuplicateWidgetMenuItemParams = {
      widgets,
      widgetsLayout: createLayout('w1'),
      addWidget: createAddWidget(),
      enabled: true,
    };

    const { result } = renderHook(() => useDuplicateWidgetMenuItem(params), {
      wrapper: BuiltInWidgetRegistryProvider,
    });

    expect(result.current.widgets).not.toBe(widgets);
    expect(result.current.widgets).toHaveLength(1);
    const duplicateItem = findMenuActionByPath(
      result.current.widgets[0]?.config?.header?.menu?.items,
      WidgetHeaderMenuTargets.DuplicateWidget,
    );
    expect(duplicateItem).toMatchObject({
      type: 'action',
      id: WidgetHeaderMenuTargets.DuplicateWidget,
      caption: 'Duplicate Widget',
    });
    expect(typeof duplicateItem?.onClick).toBe('function');
  });

  it('when the widget has no layout location, does not call addWidget', async () => {
    const addWidget = createAddWidget();

    await duplicateFirstWidget({
      widgets: [createMinimalWidget({ id: 'w1' })],
      widgetsLayout: createLayout('other-widget'),
      addWidget,
      enabled: true,
    });

    expect(addWidget).not.toHaveBeenCalled();
  });

  it('adds a clone with a new id in a new cell of the same row', async () => {
    const original = createMinimalWidget({ id: 'w1', title: 'Original' });
    const addWidget = createAddWidget();

    await duplicateFirstWidget({
      widgets: [original],
      widgetsLayout: createLayout('w1'),
      addWidget,
      enabled: true,
    });

    const { widget, options } = onlyCall(addWidget);
    expect(widget.id).toMatch(COPY_ID);
    expect(widget).toEqual({ ...original, id: widget.id });
    const cells = options.widgetsPanelLayout.columns[0]?.rows[0]?.cells ?? [];
    expect(cells.map(({ widgetId }) => widgetId)).toEqual(['w1', widget.id]);
    expect(options.widgetOptions).toBeUndefined();
    expect(options.tabberConfig).toBeUndefined();
  });

  it("passes the original widget's options to addWidget", async () => {
    const addWidget = createAddWidget();
    const w1Options = { filtersOptions: { applyMode: 'filter' as const } };

    await duplicateFirstWidget({
      widgets: [createMinimalWidget({ id: 'w1' })],
      widgetsLayout: createLayout('w1'),
      widgetsOptions: { w1: w1Options, other: {} },
      addWidget,
      enabled: true,
    });

    expect(onlyCall(addWidget).options.widgetOptions).toBe(w1Options);
  });

  it("passes the original tabber's config to addWidget", async () => {
    const addWidget = createAddWidget();
    const tabberConfig = { tabs: [{ displayWidgetIds: ['a', 'b'] }, { displayWidgetIds: ['c'] }] };

    await duplicateFirstWidget({
      widgets: [createMinimalWidget({ id: 'w1' })],
      widgetsLayout: createLayout('w1'),
      tabbersConfig: { w1: tabberConfig },
      addWidget,
      enabled: true,
    });

    expect(onlyCall(addWidget).options.tabberConfig).toBe(tabberConfig);
  });

  it('passes no tabber config when the duplicated widget is not a tabber', async () => {
    const addWidget = createAddWidget();

    await duplicateFirstWidget({
      widgets: [createMinimalWidget({ id: 'w1' })],
      widgetsLayout: createLayout('w1'),
      // a different widget owns a tabber config; the duplicated 'w1' is not a tabber
      tabbersConfig: { 'some-tabber': { tabs: [{ displayWidgetIds: ['w1'] }] } },
      addWidget,
      enabled: true,
    });

    expect(onlyCall(addWidget).options.tabberConfig).toBeUndefined();
  });

  it('logs a failed addWidget', async () => {
    const error = new Error('server rejected the widget');
    const addWidget = vi.fn<AddDuplicatedWidget>().mockRejectedValue(error);
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

    await duplicateFirstWidget({
      widgets: [createMinimalWidget({ id: 'w1' })],
      widgetsLayout: createLayout('w1'),
      addWidget,
      enabled: true,
    });

    expect(addWidget).toHaveBeenCalledTimes(1);
    expect(consoleError).toHaveBeenCalledWith(
      '[useDuplicateWidgetMenuItem] Failed to duplicate widget:',
      error,
    );

    consoleError.mockRestore();
  });

  it('defaults enabled to false when not provided', () => {
    const widgets = [createMinimalWidget({ id: 'w1' })];
    const params: UseDuplicateWidgetMenuItemParams = {
      widgets,
      widgetsLayout: createLayout('w1'),
      addWidget: createAddWidget(),
    };

    const { result } = renderHook(() => useDuplicateWidgetMenuItem(params), {
      wrapper: BuiltInWidgetRegistryProvider,
    });

    expect(result.current.widgets).toEqual(widgets);
    expect(result.current.widgets[0]).not.toHaveProperty('config.header.menu.items');
  });

  it.each(['filter', 'narrative'] as const)(
    'adds no duplicate menu item to a %s widget while the chart beside it gets one',
    (widgetType) => {
      const widgets = [
        createMinimalWidget({ id: 'w1', widgetType }),
        createMinimalWidget({ id: 'w2' }),
      ];
      const params: UseDuplicateWidgetMenuItemParams = {
        widgets,
        widgetsLayout: createLayout('w1'),
        addWidget: createAddWidget(),
        enabled: true,
      };

      const { result } = renderHook(() => useDuplicateWidgetMenuItem(params), {
        wrapper: BuiltInWidgetRegistryProvider,
      });

      expect(getDuplicateMenuItemOnClick(result.current.widgets[0])).toBeUndefined();
      expect(getDuplicateMenuItemOnClick(result.current.widgets[1])).toBeDefined();
    },
  );

  it.each(['filter', 'tabber-buttons'])(
    'adds the duplicate menu item to a registered custom widget of type "%s" (the policy lists widget keys)',
    (customWidgetType) => {
      const widgets = [customWidgetProps(customWidgetType, { id: 'w1' })];
      const params: UseDuplicateWidgetMenuItemParams = {
        widgets,
        widgetsLayout: createLayout('w1'),
        addWidget: createAddWidget(),
        enabled: true,
      };
      const registry = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);
      registry.register(toWidgetDefinition(customWidgetOf('filter'), 'filter-manifest'), 'plugin');

      const { result } = renderHook(() => useDuplicateWidgetMenuItem(params), {
        wrapper: withWidgetRegistry(registry),
      });

      expect(getDuplicateMenuItemOnClick(result.current.widgets[0])).toBeDefined();
    },
  );

  it('adds no duplicate menu item to an unregistered plugin', () => {
    const params: UseDuplicateWidgetMenuItemParams = {
      widgets: [customWidgetProps('unregistered-plugin', { id: 'w1' })],
      widgetsLayout: createLayout('w1'),
      addWidget: createAddWidget(),
      enabled: true,
    };

    const { result } = renderHook(() => useDuplicateWidgetMenuItem(params), {
      wrapper: BuiltInWidgetRegistryProvider,
    });

    expect(getDuplicateMenuItemOnClick(result.current.widgets[0])).toBeUndefined();
  });

  it('adds no duplicate menu item to a widget without a widget key (it renders only an error)', () => {
    const widgets = [
      createMinimalWidget({ id: 'w1', chartType: undefined }),
      createMinimalWidget({ id: 'w2', chartType: 'image' } as Partial<WidgetProps>),
    ];
    const params: UseDuplicateWidgetMenuItemParams = {
      widgets,
      widgetsLayout: createLayout('w1'),
      addWidget: createAddWidget(),
      enabled: true,
    };

    const { result } = renderHook(() => useDuplicateWidgetMenuItem(params), {
      wrapper: BuiltInWidgetRegistryProvider,
    });

    expect(result.current.widgets).toEqual(widgets);
  });

  describe('duplicable ability through the widget definition registry', () => {
    const hasDuplicateItem = (customWidgetType: string): boolean => {
      const widgets = [customWidgetProps(customWidgetType, { id: 'w1' })];
      const params: UseDuplicateWidgetMenuItemParams = {
        widgets,
        widgetsLayout: createLayout('w1'),
        addWidget: createAddWidget(),
        enabled: true,
      };
      const { result } = renderHook(() => useDuplicateWidgetMenuItem(params), {
        wrapper: withWidgetRegistry(createTestWidgetRegistry()),
      });
      return getDuplicateMenuItemOnClick(result.current.widgets[0]) !== undefined;
    };

    it('adds no duplicate menu item to a plugin that declares duplicable false', () => {
      expect(hasDuplicateItem(NON_DUPLICABLE_PLUGIN)).toBe(false);
    });

    it('adds the duplicate menu item to a plugin without a declaration, as before', () => {
      expect(hasDuplicateItem(DEFAULT_PLUGIN)).toBe(true);
    });

    it('adds the duplicate menu item to the tabber, as before', () => {
      expect(hasDuplicateItem(TABBER)).toBe(true);
    });
  });
});
