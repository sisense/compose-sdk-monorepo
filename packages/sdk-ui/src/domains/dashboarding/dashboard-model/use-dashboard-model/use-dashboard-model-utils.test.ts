import { UseDashboardModelActionType } from '@/domains/dashboarding/dashboard-model';

import { dashboardChangeEventToUseDashboardModelAction } from './use-dashboard-model-utils';

describe('dashboardChangeEventToUseDashboardModelAction', () => {
  it.each([true, false])(
    'maps the "update on every change" switch set to %s to its model action',
    (value) => {
      expect(
        dashboardChangeEventToUseDashboardModelAction({
          type: 'filtersPanel/updateOnEveryChange/changed',
          payload: value,
        }),
      ).toEqual({
        type: UseDashboardModelActionType.UPDATE_ON_EVERY_CHANGE_UPDATE,
        payload: value,
      });
    },
  );

  it('ignores the pending-changes event, which is not a change to the model', () => {
    expect(
      dashboardChangeEventToUseDashboardModelAction({
        type: 'filtersPanel/pendingChanges/changed',
        payload: true,
      }),
    ).toBeNull();
  });
});
