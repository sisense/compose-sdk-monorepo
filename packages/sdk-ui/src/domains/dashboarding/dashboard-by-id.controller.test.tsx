/**
 * The DashboardController handed out by `DashboardById`: same contract as `Dashboard`'s, with the
 * user's rights from the dashboard model in its state.
 */
import { render } from '@testing-library/react';
import type { Mock } from 'vitest';

import { MockedSisenseContextProvider } from '@/__test-helpers__';
import {
  type DashboardModel,
  dashboardModelTranslator,
  useDashboardModelInternal,
} from '@/domains/dashboarding/dashboard-model';
import type { DashboardController } from '@/domains/dashboarding/state/controller';

import { DashboardById } from './dashboard-by-id.js';
import { createMinimalDashboardModel } from './dashboard-model/__test-helpers__/create-dashboard-model.js';

vi.mock('@/domains/dashboarding/dashboard-model/use-dashboard-model/use-dashboard-model', () => ({
  useDashboardModelInternal: vi.fn(),
}));

vi.mock('@/domains/dashboarding/components/dashboard-container', () => ({
  DashboardContainer: vi.fn(() => null),
}));

describe('DashboardById controller', () => {
  it('CT-04 onControllerReady gets a controller whose state carries the user rights', () => {
    const userAuth = { dashboards: { toggle_edit_mode: true } } as DashboardModel['userAuth'];
    (useDashboardModelInternal as Mock).mockReturnValue({
      dashboard: { ...createMinimalDashboardModel(), userAuth },
      isLoading: false,
      isError: false,
      error: undefined,
      dispatchChanges: vi.fn(),
    });
    const onControllerReady = vi.fn();

    const { unmount } = render(
      <MockedSisenseContextProvider>
        <DashboardById dashboardOid="dashboard-123" onControllerReady={onControllerReady} />
      </MockedSisenseContextProvider>,
    );

    expect(onControllerReady).toHaveBeenCalledTimes(1);
    const [[controller]] = onControllerReady.mock.calls as [[DashboardController]];
    expect(controller.getState().userAuth).toBe(userAuth);
    expect(controller.getState().document.title).toBe('Test Dashboard');

    unmount();
    expect(onControllerReady).toHaveBeenLastCalledWith(null);
  });

  describe('moving one callback between two mounted DashboardByIds', () => {
    // One model per oid, stable across renders, as the loaded model of each instance is.
    const models = new Map<string, DashboardModel>();
    const modelOf = (oid: string) => {
      const model =
        models.get(oid) ??
        dashboardModelTranslator.fromDashboardDto({
          oid,
          title: `Dashboard ${oid}`,
          datasource: { title: 'Sample ECommerce', id: 'Sample ECommerce' },
          widgets: [],
        });
      models.set(oid, model);
      return model;
    };

    beforeEach(() => {
      models.clear();
      const dispatchChanges = vi.fn();
      (useDashboardModelInternal as Mock).mockImplementation(
        ({ dashboardOid }: { dashboardOid: string }) => ({
          dashboard: modelOf(dashboardOid),
          isLoading: false,
          isError: false,
          error: undefined,
          dispatchChanges,
        }),
      );
    });

    // The bound element and the unbound one keep their positions and have no key, so React keeps
    // both instances and only moves the prop.
    const Page = ({
      boundOid,
      onControllerReady,
    }: {
      boundOid: 'dash-a' | 'dash-b';
      onControllerReady: (controller: DashboardController | null) => void;
    }) => (
      <MockedSisenseContextProvider>
        {boundOid === 'dash-a' ? (
          <DashboardById dashboardOid="dash-a" onControllerReady={onControllerReady} />
        ) : (
          <DashboardById dashboardOid="dash-a" />
        )}
        {boundOid === 'dash-b' ? (
          <DashboardById dashboardOid="dash-b" onControllerReady={onControllerReady} />
        ) : (
          <DashboardById dashboardOid="dash-b" />
        )}
      </MockedSisenseContextProvider>
    );

    it.each([
      { from: 'dash-a', to: 'dash-b', order: 'first to second' },
      { from: 'dash-b', to: 'dash-a', order: 'second to first' },
    ] as const)(
      'hands the callback the controller of the other dashboard ($order in the tree)',
      ({ from, to }) => {
        const onControllerReady = vi.fn();
        const { rerender } = render(<Page boundOid={from} onControllerReady={onControllerReady} />);
        const [[before]] = onControllerReady.mock.calls as [[DashboardController]];
        expect(before.getState().document.id).toBe(from);

        rerender(<Page boundOid={to} onControllerReady={onControllerReady} />);

        const calls = onControllerReady.mock.calls as [DashboardController | null][];
        expect(calls).toHaveLength(2);
        const [, [after]] = calls;
        expect(after?.getState().document.id).toBe(to);
        expect(after?.isDisposed).toBe(false);
        // Both dashboards stay mounted and live; the one that lost the callback says nothing.
        expect(before.isDisposed).toBe(false);
      },
    );

    it('ends on the new controller when the instance that loses the callback also loads another dashboard', () => {
      const onControllerReady = vi.fn();
      const TwoDashboards = ({
        firstOid,
        isFirstBound,
      }: {
        firstOid: string;
        isFirstBound: boolean;
      }) => (
        <MockedSisenseContextProvider>
          <DashboardById
            dashboardOid={firstOid}
            onControllerReady={isFirstBound ? onControllerReady : undefined}
          />
          <DashboardById
            dashboardOid="dash-b"
            onControllerReady={isFirstBound ? undefined : onControllerReady}
          />
        </MockedSisenseContextProvider>
      );
      const { rerender } = render(<TwoDashboards firstOid="dash-a" isFirstBound />);
      const [[first]] = onControllerReady.mock.calls as [[DashboardController]];

      // In one render the first instance switches to dash-c and gives the callback to the second.
      rerender(<TwoDashboards firstOid="dash-c" isFirstBound={false} />);

      // The first instance disposes its controller and hands over `null` to the callback it had;
      // every cleanup of a commit runs before its effects, so the second announces after that.
      const calls = (onControllerReady.mock.calls as [DashboardController | null][]).map(
        ([c]) => c,
      );
      expect(calls).toHaveLength(3);
      const [, handOver, last] = calls;
      expect(handOver).toBeNull();
      expect(last?.getState().document.id).toBe('dash-b');
      expect(last?.isDisposed).toBe(false);
      expect(first.isDisposed).toBe(true);
    });
  });
});
