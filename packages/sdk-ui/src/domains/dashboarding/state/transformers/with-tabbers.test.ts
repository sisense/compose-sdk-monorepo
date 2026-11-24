import { tabberDashboardProps } from '@/domains/dashboarding/__test-helpers__/dashboard-fixtures.js';

import { createTestState } from '../__test-helpers__/state-fixtures.js';
import { withTabbers } from './with-tabbers.js';

describe('withTabbers', () => {
  it('sets the tabbers config', () => {
    const state = createTestState();
    const tabbers = { 'w-pie': { tabs: [{ displayWidgetIds: ['w-line'] }] } };

    const next = withTabbers({ tabbers })(state);

    expect(next.document.tabbers).toBe(tabbers);
    expect(next.document.widgets).toBe(state.document.widgets);
  });

  it('is a no-op (same reference) for a deep-equal config', () => {
    const state = createTestState(tabberDashboardProps());

    expect(withTabbers({ tabbers: structuredClone(state.document.tabbers) })(state)).toBe(state);
  });
});
