/**
 * Contract: every action type has a no-op that the reducer absorbs by returning the input state.
 * Store subscribers rely on it to be notified only for real changes. The mapped type below makes a
 * new action arm without a no-op a type error.
 */
import { filterFactory } from '@sisense/sdk-data';

import * as DM from '@/__test-helpers__/sample-ecommerce';

import { createTestState, singleColumnLayout } from './__test-helpers__/state-fixtures.js';
import type { DashboardInternalAction, DashboardInternalActionOf } from './actions/index.js';
import { reduceDashboard } from './reducer.js';
import type { DashboardStoreState } from './types.js';

const NO_OP_ACTIONS = {
  'widgets/add': (state) => ({
    type: 'widgets/add',
    payload: { widget: { ...state.document.widgets[0] } },
  }),
  'widget/update': (state) => ({
    type: 'widget/update',
    payload: { widgetId: state.document.widgets[0].id, delta: {} },
  }),
  'widget/viewState/merge': (state) => ({
    type: 'widget/viewState/merge',
    payload: { widgetId: state.document.widgets[0].id, update: {} },
  }),
  'widgets/remove': () => ({ type: 'widgets/remove', payload: { widgetIds: ['missing'] } }),
  'layout/set': (state) => ({
    type: 'layout/set',
    payload: { layout: structuredClone(state.document.layout) },
  }),
  'filters/set': (state) => ({ type: 'filters/set', payload: { filters: state.document.filters } }),
  'widgetOptions/set': (state) => ({
    type: 'widgetOptions/set',
    // A widget that has options: an empty patch on a widget without any creates `{}`.
    payload: { widgetId: Object.keys(state.document.widgetsOptions)[0], patch: {} },
  }),
  'tabbers/set': (state) => ({
    type: 'tabbers/set',
    payload: { tabbers: { ...state.document.tabbers } },
  }),
  'editMode/set': (state) => ({
    type: 'editMode/set',
    payload: { isEditing: state.session.editMode.isEditing },
  }),
  'document/sync': (state) => ({ type: 'document/sync', payload: { title: state.document.title } }),
  batch: () => ({ type: 'batch', payload: { actions: [] } }),
} satisfies {
  [T in DashboardInternalAction['type']]: (
    state: DashboardStoreState,
  ) => DashboardInternalActionOf<T>;
};

describe('reduceDashboard contract', () => {
  it.each(Object.entries(NO_OP_ACTIONS))('absorbs a no-op %s (same reference)', (_, build) => {
    const state = createTestState();

    expect(reduceDashboard(state, build(state))).toBe(state);
  });

  it('returns the input state for a batch of no-ops', () => {
    const state = createTestState();
    const actions: DashboardInternalAction[] = Object.values(NO_OP_ACTIONS).map((build) =>
      build(state),
    );

    expect(reduceDashboard(state, { type: 'batch', payload: { actions } })).toBe(state);
  });

  it('applies every member of a batch in order', () => {
    const state = createTestState();
    const filters = [filterFactory.members(DM.Commerce.Gender, ['Male'])];
    const layout = singleColumnLayout(['w-line', 'w-pie', 'w-indicator']);

    const next = reduceDashboard(state, {
      type: 'batch',
      payload: {
        actions: [
          { type: 'filters/set', payload: { filters } },
          { type: 'layout/set', payload: { layout } },
          { type: 'widget/update', payload: { widgetId: 'w-pie', delta: { title: 'First' } } },
          { type: 'widget/update', payload: { widgetId: 'w-pie', delta: { title: 'Second' } } },
        ],
      },
    });

    expect(next.document.filters).toBe(filters);
    expect(next.document.layout).toBe(layout);
    expect(next.document.widgets.find((w) => w.id === 'w-pie')).toMatchObject({ title: 'Second' });
  });
});
