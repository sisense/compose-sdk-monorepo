/**
 * Contract (admission rule A2): every public action that changes the document announces at least
 * one `onChange` event, so a host that owns the props can replay it. The fixture table is keyed by
 * every public type, so a new public action without a fixture does not compile.
 */
import { filterFactory } from '@sisense/sdk-data';

import * as DM from '@/__test-helpers__/sample-ecommerce';

import {
  createTestState,
  newPieWidget,
  singleColumnLayout,
} from './__test-helpers__/state-fixtures.js';
import type { DashboardAction } from './actions/index.js';
import { toChangeEvents } from './events.js';
import { reduceDashboard } from './reducer.js';
import type { DashboardStoreState } from './types.js';

const CHANGING_ACTIONS: Record<
  DashboardAction['type'],
  (state: DashboardStoreState) => DashboardAction
> = {
  'widgets/add': () => ({ type: 'widgets/add', payload: { widget: newPieWidget('w-new') } }),
  'widget/update': (state) => ({
    type: 'widget/update',
    payload: { widgetId: state.document.widgets[0].id, delta: { title: 'Renamed' } },
  }),
  'widgets/remove': (state) => ({
    type: 'widgets/remove',
    payload: { widgetIds: [state.document.widgets[0].id] },
  }),
  'layout/set': (state) => ({
    type: 'layout/set',
    payload: { layout: singleColumnLayout(state.document.widgets.map(({ id }) => id).reverse()) },
  }),
  'filters/set': () => ({
    type: 'filters/set',
    payload: { filters: [filterFactory.members(DM.Commerce.Gender, ['Male'])] },
  }),
};

describe('toChangeEvents contract', () => {
  it.each(Object.entries(CHANGING_ACTIONS))('announces a committed %s', (_, build) => {
    const state = createTestState();
    const action = build(state);
    const next = reduceDashboard(state, action);

    expect(next).not.toBe(state);
    expect(toChangeEvents(action, state.document, next.document).length).toBeGreaterThan(0);
  });
});
