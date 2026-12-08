/**
 * DashboardController lifecycle and contract across the channels that hand it out:
 * `useComposedDashboard(...).controller`, the `onControllerReady` option / prop, and the second
 * argument of dashboard customizations.
 */
import { act, StrictMode } from 'react';

import { filterFactory } from '@sisense/sdk-data';
import { render } from '@testing-library/react';
import type { Mock } from 'vitest';

import { MockedSisenseContextProvider } from '@/__test-helpers__';
import * as DM from '@/__test-helpers__/sample-ecommerce';
import { DashboardContainer } from '@/domains/dashboarding/components/dashboard-container';
import { Dashboard } from '@/domains/dashboarding/dashboard';
import type { DashboardCustomization } from '@/domains/dashboarding/dashboard-module';
import { withReplacedWidgetId } from '@/domains/dashboarding/hooks/duplicate-widget/duplicate-widget-utils';
import type { DashboardController } from '@/domains/dashboarding/state/controller';
import type { DashboardContainerProps, DashboardProps } from '@/domains/dashboarding/types';
import type { Module } from '@/infra/modules';

import { simpleDashboardProps } from './__test-helpers__/dashboard-fixtures.js';
import { createFakePersistenceManager } from './__test-helpers__/fake-persistence-manager.js';
import { renderComposedDashboard } from './__test-helpers__/render-composed-dashboard.js';
import { newPieWidget, singleColumnLayout } from './state/__test-helpers__/state-fixtures.js';

vi.mock('@/domains/dashboarding/components/dashboard-container', () => ({
  DashboardContainer: vi.fn(() => null),
}));

const containerProps = (): DashboardContainerProps => {
  const lastCall = (DashboardContainer as Mock).mock.calls.at(-1);
  if (!lastCall) throw new Error('DashboardContainer has not rendered');
  return lastCall[0];
};

const capturingModule = () => {
  const received: DashboardController[] = [];
  const customization: DashboardCustomization = (dashboard, controller) => {
    received.push(controller);
    return dashboard;
  };
  const module: Module = {
    name: 'controller-capture',
    version: '1.0.0',
    requires: ['dashboard'],
    integrations: { dashboard: { customizations: [customization] } },
  };
  return { module, received };
};

const widgetIdsOf = (controller: DashboardController) =>
  controller.getState().document.widgets.map(({ id }) => id);

describe('DashboardController lifecycle (composition hook)', () => {
  afterEach(() => vi.restoreAllMocks());

  it('CT-01 hands out one controller on every channel of the hook, stable across renders', () => {
    const capture = capturingModule();
    const onControllerReady = vi.fn();
    const props = simpleDashboardProps();
    const { result, rerender } = renderComposedDashboard(props, {
      onControllerReady,
      modules: [capture.module],
    });
    const { controller } = result.current;

    rerender({ ...props, title: 'Renamed' });
    act(() => result.current.setFilters([filterFactory.members(DM.Commerce.Gender, ['Male'])]));

    expect(result.current.controller).toBe(controller);
    expect(onControllerReady.mock.calls).toEqual([[controller]]);
    expect(new Set(capture.received)).toEqual(new Set([controller]));
  });

  it('CT-05 getState is raw and undecorated, fresh after a change and stable in between', () => {
    const props: DashboardProps = simpleDashboardProps();
    const { result } = renderComposedDashboard(props);
    const { controller } = result.current;
    const before = controller.getState();

    expect(before.document.widgets).toBe(props.widgets);
    expect(before.document.widgets.some((w) => 'onDataPointsSelected' in w)).toBe(false);
    expect(before.isEditing).toBe(false);
    expect(controller.getState()).toBe(before);

    const filters = [filterFactory.members(DM.Commerce.Gender, ['Male'])];
    act(() => result.current.setFilters(filters));

    expect(controller.getState()).not.toBe(before);
    expect(controller.getState().document.filters).toBe(filters);
  });

  it('CT-06 subscribers are notified once per committed change, after it is readable', async () => {
    const { result } = renderComposedDashboard(simpleDashboardProps());
    const { controller } = result.current;
    const seen: number[] = [];
    controller.subscribe((state) => seen.push(state.document.widgets.length));

    await act(() => controller.removeWidgets(['w-line']));
    await act(() => controller.setFilters([]));

    expect(seen).toEqual([2]);
  });

  it('CT-07 addWidget resolves the persisted id and the widget is shown', async () => {
    const persistence = createFakePersistenceManager();
    const { result } = renderComposedDashboard(simpleDashboardProps(), { persistence });
    const { controller } = result.current;

    let pending: Promise<{ widgetId: string }> | undefined;
    act(() => {
      pending = controller.addWidget(newPieWidget('w-new'));
    });
    await act(() => persistence.resolveNext());

    await expect(pending).resolves.toEqual({ widgetId: 'server-1' });
    expect(result.current.dashboard.widgets.map(({ id }) => id)).toContain('server-1');
  });

  it('CT-08 a failed save rejects with persistenceFailed and leaves the dashboard as it was', async () => {
    const onChange = vi.fn();
    const persistence = createFakePersistenceManager({ addWidget: 'reject' });
    const { result } = renderComposedDashboard(simpleDashboardProps(), { persistence, onChange });
    const { controller } = result.current;
    const before = controller.getState();

    let pending: Promise<{ widgetId: string }> | undefined;
    act(() => {
      pending = controller.addWidget(newPieWidget('w-new'));
      // Observed below; handled here so the rejection is not reported as unhandled meanwhile.
      pending.catch(() => undefined);
    });
    await act(() => persistence.resolveNext());

    await expect(pending).rejects.toMatchObject({ code: 'persistenceFailed' });
    expect(controller.getState()).toBe(before);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('CT-08b the persisted widget arriving through the props first is added and announced once', async () => {
    const onChange = vi.fn();
    const persistence = createFakePersistenceManager();
    const props = simpleDashboardProps();
    const { result, rerender } = renderComposedDashboard(props, { persistence, onChange });
    const { controller } = result.current;

    let pending: Promise<{ widgetId: string }> | undefined;
    act(() => {
      pending = controller.addWidget(newPieWidget('w-new'));
    });
    // The DashboardById echo: the host passes the server widget and layout before the add commits.
    const serverWidget = { ...persistence.calls.addWidget[0].widget, id: 'server-1' };
    const serverLayout = withReplacedWidgetId(
      'w-new',
      'server-1',
    )(persistence.calls.addWidget[0].widgetsPanelLayout);
    rerender({
      ...props,
      widgets: [...props.widgets, serverWidget],
      layoutOptions: { widgetsPanel: serverLayout },
    });
    await act(() => persistence.resolveNext());

    await expect(pending).resolves.toEqual({ widgetId: 'server-1' });
    expect(widgetIdsOf(controller)).toEqual(['w-indicator', 'w-pie', 'w-line', 'server-1']);
    expect(onChange.mock.calls.filter(([e]) => e.type === 'widgets/added')).toHaveLength(1);
  });

  it('CT-09 unmount disposes the controller, announces null, and every later call rejects', async () => {
    const onControllerReady = vi.fn();
    const { result, unmount } = renderComposedDashboard(simpleDashboardProps(), {
      onControllerReady,
    });
    const { controller } = result.current;

    unmount();

    expect(onControllerReady.mock.calls).toEqual([[controller], [null]]);
    expect(controller.isDisposed).toBe(true);
    await expect(controller.setFilters([])).rejects.toMatchObject({ code: 'disposed' });
    await expect(controller.addWidget(newPieWidget('w-new'))).rejects.toMatchObject({
      code: 'disposed',
    });
  });

  it('CT-10 a dashboard switch hands over: null for the old controller before the new one', async () => {
    const onControllerReady = vi.fn();
    const props = { ...simpleDashboardProps(), id: 'd-1' };
    const { result, rerender } = renderComposedDashboard(props, { onControllerReady });
    const first = result.current.controller;

    rerender({ ...props, id: 'd-2' });
    const second = result.current.controller;

    expect(second).not.toBe(first);
    expect(onControllerReady.mock.calls).toEqual([[first], [null], [second]]);
    await expect(first.setFilters([])).rejects.toMatchObject({ code: 'disposed' });
    await expect(second.setFilters([])).resolves.toBeUndefined();
  });
});

describe('DashboardController lifecycle (Dashboard)', () => {
  const renderDashboard = (props: DashboardProps) =>
    render(
      <MockedSisenseContextProvider>
        <Dashboard {...props} />
      </MockedSisenseContextProvider>,
    );

  it('CT-02 onControllerReady and customizations receive the same controller', () => {
    const capture = capturingModule();
    const onControllerReady = vi.fn();
    render(
      <MockedSisenseContextProvider modules={[capture.module]}>
        <Dashboard {...simpleDashboardProps()} onControllerReady={onControllerReady} />
      </MockedSisenseContextProvider>,
    );

    expect(onControllerReady).toHaveBeenCalledTimes(1);
    const [[controller]] = onControllerReady.mock.calls as [[DashboardController]];
    expect(new Set(capture.received)).toEqual(new Set([controller]));
  });

  it('CT-03 a controller layout write renders, is announced like a user change, and keeps edit state', async () => {
    const onChange = vi.fn();
    const onControllerReady = vi.fn();
    renderDashboard({
      ...simpleDashboardProps(),
      config: { widgetsPanel: { editMode: { enabled: true, isEditing: true } } },
      onChange,
      onControllerReady,
    });
    const [[controller]] = onControllerReady.mock.calls as [[DashboardController]];
    const layout = singleColumnLayout(['w-pie', 'w-indicator']);

    await act(() => controller.setWidgetsLayout(layout));

    expect(containerProps().layoutOptions?.widgetsPanel).toEqual(layout);
    expect(onChange.mock.calls).toEqual([
      [{ type: 'widgetsPanel/layout/updated', payload: layout }],
      [{ type: 'widgets/deleted', payload: ['w-line'] }],
    ]);
    expect(controller.getState().isEditing).toBe(true);
  });

  it('CT-11 unmounting the Dashboard announces null and disposes the controller', async () => {
    const onControllerReady = vi.fn();
    const { unmount } = renderDashboard({ ...simpleDashboardProps(), onControllerReady });
    const [[controller]] = onControllerReady.mock.calls as [[DashboardController]];

    unmount();

    expect(onControllerReady.mock.calls).toEqual([[controller], [null]]);
    await expect(controller.removeWidgets(['w-pie'])).rejects.toMatchObject({ code: 'disposed' });
  });

  it('CT-12 a StrictMode mount ends with one live controller, announced (c1), (null), (c2)', () => {
    const onControllerReady = vi.fn();
    render(
      <StrictMode>
        <MockedSisenseContextProvider>
          <Dashboard {...simpleDashboardProps()} onControllerReady={onControllerReady} />
        </MockedSisenseContextProvider>
      </StrictMode>,
    );

    const calls = (onControllerReady.mock.calls as [DashboardController | null][]).map(([c]) => c);
    expect(calls).toHaveLength(3);
    const [first, handOver, live] = calls;
    expect(first?.isDisposed).toBe(true);
    expect(handOver).toBeNull();
    expect(live?.isDisposed).toBe(false);
  });

  it('CT-13 a new onControllerReady on a live dashboard receives the same controller, once', () => {
    const first = vi.fn();
    const second = vi.fn();
    const props = simpleDashboardProps();
    const withProviders = (onControllerReady: DashboardProps['onControllerReady']) => (
      <MockedSisenseContextProvider>
        <Dashboard {...props} onControllerReady={onControllerReady} />
      </MockedSisenseContextProvider>
    );
    const { rerender, unmount } = render(withProviders(first));
    const [[controller]] = first.mock.calls as [[DashboardController]];

    rerender(withProviders(second));
    rerender(withProviders(second));

    expect(second.mock.calls).toEqual([[controller]]);
    expect(first.mock.calls).toEqual([[controller]]);
    expect(controller.isDisposed).toBe(false);

    unmount();
    expect(second.mock.calls).toEqual([[controller], [null]]);
    expect(first.mock.calls).toEqual([[controller]]);
  });

  it('CT-14 a callback removed and given back receives the controller again; a new identity announces once', () => {
    const onControllerReady = vi.fn();
    const next = vi.fn();
    const props = { ...simpleDashboardProps(), id: 'd-1' };
    const withProviders = (
      dashboardProps: DashboardProps,
      callback: DashboardProps['onControllerReady'],
    ) => (
      <MockedSisenseContextProvider>
        <Dashboard {...dashboardProps} onControllerReady={callback} />
      </MockedSisenseContextProvider>
    );
    const { rerender } = render(withProviders(props, onControllerReady));
    const [[controller]] = onControllerReady.mock.calls as [[DashboardController]];

    rerender(withProviders(props, undefined));
    rerender(withProviders(props, onControllerReady));
    expect(onControllerReady.mock.calls).toEqual([[controller], [controller]]);

    // A new identity with a new callback: the old callback gets the hand-over, the new one the new
    // controller, once.
    rerender(withProviders({ ...props, id: 'd-2' }, next));
    const [[second]] = next.mock.calls as [[DashboardController]];
    expect(second).not.toBe(controller);
    expect(next.mock.calls).toEqual([[second]]);
    expect(onControllerReady.mock.calls).toEqual([[controller], [controller], [null]]);
  });
});
