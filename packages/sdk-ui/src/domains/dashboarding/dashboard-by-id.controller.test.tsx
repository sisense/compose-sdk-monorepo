/**
 * The DashboardController handed out by `DashboardById`: same contract as `Dashboard`'s, with the
 * user's rights from the dashboard model in its state.
 */
import { render } from '@testing-library/react';
import type { Mock } from 'vitest';

import { MockedSisenseContextProvider } from '@/__test-helpers__';
import {
  type DashboardModel,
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
});
