import { filterFactory } from '@sisense/sdk-data';

import * as DM from '@/__test-helpers__/sample-ecommerce';
import type { DashboardUserAuth } from '@/domains/dashboarding/dashboard-model';

import { createTestState, singleColumnLayout } from '../__test-helpers__/state-fixtures.js';
import { withSyncedDocument } from './with-synced-document.js';

const userAuth = { dashboards: { toggle_edit_mode: true } } as unknown as DashboardUserAuth;

describe('withSyncedDocument', () => {
  it('replaces only the slices that changed', () => {
    const state = createTestState();
    const layout = singleColumnLayout(['w-line', 'w-pie', 'w-indicator']);
    const filters = [filterFactory.members(DM.Commerce.Gender, ['Male'])];

    const next = withSyncedDocument({
      title: 'Synced',
      layout,
      filters,
      widgets: [...state.document.widgets],
    })(state);

    expect(next.document.title).toBe('Synced');
    expect(next.document.layout).toBe(layout);
    expect(next.document.filters).toBe(filters);
    // Deep-equal slice keeps the current reference.
    expect(next.document.widgets).toBe(state.document.widgets);
    expect(next.document.widgetsOptions).toBe(state.document.widgetsOptions);
    expect(next.session).toBe(state.session);
  });

  it('replaces local changes with the incoming props ("props win")', () => {
    const state = createTestState();
    const localWidgets = state.document.widgets.map((w) =>
      w.id === 'w-pie' ? { ...w, title: 'Local' } : w,
    );
    const local = { ...state, document: { ...state.document, widgets: localWidgets } };

    const next = withSyncedDocument({ widgets: state.document.widgets })(local);

    expect(next.document.widgets).toBe(state.document.widgets);
  });

  it('writes userAuth to the session', () => {
    const state = createTestState();

    const next = withSyncedDocument({ userAuth })(state);

    expect(next.session.userAuth).toBe(userAuth);
    expect(next.document).toBe(state.document);
  });

  it('is a no-op (same reference) when no slice changed', () => {
    const state = createTestState();

    expect(withSyncedDocument({})(state)).toBe(state);
    expect(
      withSyncedDocument({
        title: state.document.title,
        widgets: [...state.document.widgets],
        layout: structuredClone(state.document.layout),
        tabbers: {},
      })(state),
    ).toBe(state);
  });

  it('is a no-op (same reference) for a deep-equal userAuth', () => {
    const state = withSyncedDocument({ userAuth })(createTestState());

    expect(withSyncedDocument({ userAuth: structuredClone(userAuth) })(state)).toBe(state);
  });
});
