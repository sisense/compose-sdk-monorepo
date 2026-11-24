import type { ReactNode } from 'react';

import { filterFactory } from '@sisense/sdk-data';
import { act, renderHook } from '@testing-library/react';

import * as DM from '@/__test-helpers__/sample-ecommerce';
import { simpleDashboardProps } from '@/domains/dashboarding/__test-helpers__/dashboard-fixtures.js';
import { createFakePersistenceManager } from '@/domains/dashboarding/__test-helpers__/fake-persistence-manager.js';
import type { DashboardProps } from '@/domains/dashboarding/types';
import type {
  ErasedWidgetDefinition,
  WidgetDefinitionRegistry,
} from '@/domains/widgets/widget-definitions';
import { BUILT_IN_WIDGET_DEFINITIONS } from '@/domains/widgets/widget-definitions/built-in-definitions';
import {
  useWidgetDefinitionRegistryRoot,
  WidgetDefinitionRegistryProvider,
} from '@/domains/widgets/widget-definitions/widget-definition-registry-context';
import { customWidgetKey, PLUGIN_ABILITY_DEFAULTS } from '@/domains/widgets/widget-identity';
import { BuiltInWidgetRegistryProvider } from '@/infra/plugins/__test-helpers__/widget-abilities-registry';

import { singleColumnLayout } from './__test-helpers__/state-fixtures.js';
import { type DashboardController, getDashboardControllerInternals } from './controller.js';
import { useDashboardRuntime, type UseDashboardRuntimeOptions } from './use-dashboard-runtime.js';

type HookProps = { props: DashboardProps; options: UseDashboardRuntimeOptions };

const renderRuntime = (props: DashboardProps, options: UseDashboardRuntimeOptions = {}) =>
  renderHook(({ props: p, options: o }: HookProps) => useDashboardRuntime(p, o), {
    initialProps: { props, options },
    wrapper: BuiltInWidgetRegistryProvider,
  });

describe('useDashboardRuntime', () => {
  it('RT-01 seeds the store from the props and syncs changed props into it', () => {
    const props = simpleDashboardProps();
    const onChange = vi.fn();
    const { result, rerender } = renderRuntime(props, { onChange });
    const { store } = result.current;
    expect(store.getState().document.widgets).toBe(props.widgets);

    // A deep-equal prop changes nothing.
    const before = store.getState();
    rerender({
      props: { ...props, widgets: props.widgets.map((w) => ({ ...w })) },
      options: { onChange },
    });
    expect(store.getState()).toBe(before);

    const filters = [filterFactory.members(DM.Commerce.Gender, ['Male'])];
    rerender({ props: { ...props, filters, title: 'New title' }, options: { onChange } });
    expect(store.getState().document.filters).toBe(filters);
    expect(store.getState().document.title).toBe('New title');
    // Syncing props is not a change to report.
    expect(onChange).not.toHaveBeenCalled();
  });

  it('RT-02 a synced layout that drops a FilterWidget removes its filter and reports it', () => {
    const linked = filterFactory.members(DM.Commerce.Gender, ['Female']);
    const props: DashboardProps = {
      widgets: [
        {
          id: 'w-filter',
          widgetType: 'filter',
          attribute: DM.Commerce.Gender,
          filterType: 'members',
        },
      ],
      filters: [linked],
      widgetsOptions: { 'w-filter': { filterWidgetOptions: { filterId: linked.config.guid } } },
      layoutOptions: { widgetsPanel: singleColumnLayout(['w-filter']) },
    };
    const onChange = vi.fn();
    const onFiltersChange = vi.fn();
    const { result, rerender } = renderRuntime(props, { onChange, onFiltersChange });

    rerender({
      props: { ...props, layoutOptions: { widgetsPanel: singleColumnLayout([]) } },
      options: { onChange, onFiltersChange },
    });

    expect(result.current.store.getState().document.filters).toEqual([]);
    expect(onChange.mock.calls).toEqual([[{ type: 'filters/updated', payload: [] }]]);
    expect(onFiltersChange).toHaveBeenCalledWith([]);
  });

  it('RT-03 announces the controller, keeps it across renders, and hands over on identity change', () => {
    const calls: (DashboardController | null)[] = [];
    const onControllerReady = (c: DashboardController | null) => calls.push(c);
    const props = { ...simpleDashboardProps(), id: 'd-1' };
    const { result, rerender, unmount } = renderRuntime(props, { onControllerReady });
    const first = result.current.controller;

    rerender({ props: { ...props, title: 'Changed' }, options: { onControllerReady } });
    expect(result.current.controller).toBe(first);

    rerender({ props: { ...props, id: 'd-2' }, options: { onControllerReady } });
    const second = result.current.controller;
    expect(second).not.toBe(first);
    expect(first.isDisposed).toBe(true);

    unmount();
    expect(second.isDisposed).toBe(true);
    expect(calls).toEqual([first, null, second, null]);
  });

  it('RT-04 under StrictMode ends with one live controller announced after the replayed one', () => {
    const calls: (DashboardController | null)[] = [];
    const { result } = renderHook(
      () =>
        useDashboardRuntime(simpleDashboardProps(), {
          onControllerReady: (c) => calls.push(c),
        }),
      { wrapper: BuiltInWidgetRegistryProvider, reactStrictMode: true },
    );

    const live = result.current.controller;
    expect(calls).toHaveLength(3);
    const [replayed, handOver, announced] = calls;
    expect(replayed?.isDisposed).toBe(true);
    expect(handOver).toBeNull();
    expect(announced).toBe(live);
    expect(live.isDisposed).toBe(false);
  });

  it('RT-05 reuses an external controller without syncing, announcing or disposing it', () => {
    const { result: owner } = renderRuntime(simpleDashboardProps());
    const external = owner.current.controller;
    const onControllerReady = vi.fn();

    const { result, unmount } = renderRuntime(
      { ...simpleDashboardProps(), title: 'Ignored' },
      { controller: external, onControllerReady },
    );

    expect(result.current.controller).toBe(external);
    expect(result.current.store).toBe(owner.current.store);
    expect(result.current.store.getState().document.title).toBe('Simple dashboard');
    unmount();
    expect(external.isDisposed).toBe(false);
    expect(onControllerReady).not.toHaveBeenCalled();
  });

  it('RT-06 flushes pending debounced writes on unmount', async () => {
    vi.useFakeTimers();
    const persistence = createFakePersistenceManager();
    const props = simpleDashboardProps();
    const { result, unmount } = renderRuntime(
      {
        ...props,
        widgets: props.widgets.map((w) =>
          w.id === 'w-line' ? { ...w, styleOptions: { navigator: { enabled: true } } } : w,
        ) as DashboardProps['widgets'],
      },
      { persistence },
    );

    await act(() =>
      getDashboardControllerInternals(result.current.controller).dispatch({
        type: 'widget/viewState/merge',
        payload: {
          widgetId: 'w-line',
          update: { styleOptions: { navigator: { scrollerLocation: { min: 1, max: 2 } } } },
        },
      }),
    );
    expect(persistence.updateWidget).not.toHaveBeenCalled();
    unmount();

    expect(persistence.updateWidget).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });

  it('RT-07 does not re-render when the registry version changes', async () => {
    let root: WidgetDefinitionRegistry | undefined;
    const CaptureRoot = ({ children }: { children: ReactNode }) => {
      root = useWidgetDefinitionRegistryRoot();
      return <>{children}</>;
    };
    let renders = 0;
    renderHook(
      () => {
        renders += 1;
        return useDashboardRuntime(simpleDashboardProps(), {});
      },
      {
        wrapper: ({ children }: { children: ReactNode }) => (
          <WidgetDefinitionRegistryProvider internalDefinitions={BUILT_IN_WIDGET_DEFINITIONS}>
            <CaptureRoot>{children}</CaptureRoot>
          </WidgetDefinitionRegistryProvider>
        ),
      },
    );
    if (!root) throw new Error('The registry root was not captured');
    const before = renders;

    const definition: ErasedWidgetDefinition = {
      key: customWidgetKey('late-plugin'),
      displayName: 'late-plugin',
      abilities: PLUGIN_ABILITY_DEFAULTS,
      visualization: { Component: () => null },
    };
    act(() => root?.register(definition, 'plugin'));
    // The view's update is deferred to a microtask: a runtime reading it would re-render here.
    await act(async () => {});

    expect(renders).toBe(before);
    expect(root.has(definition.key)).toBe(true);
  });
});
