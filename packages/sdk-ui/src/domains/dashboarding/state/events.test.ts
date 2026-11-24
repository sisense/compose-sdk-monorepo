import { filterFactory } from '@sisense/sdk-data';

import * as DM from '@/__test-helpers__/sample-ecommerce';
import { customWidgetDashboardProps } from '@/domains/dashboarding/__test-helpers__/dashboard-fixtures.js';

import {
  createFilterWidgetState,
  createTestState,
  newPieWidget,
  singleColumnLayout,
} from './__test-helpers__/state-fixtures.js';
import type { DashboardInternalAction } from './actions/index.js';
import { toChangeEvents } from './events.js';
import { reduceDashboard } from './reducer.js';
import type { DashboardStoreState } from './types.js';

/** Reduces `action` and returns the events of the commit with the documents involved. */
const eventsOf = (state: DashboardStoreState, action: DashboardInternalAction) => {
  const next = reduceDashboard(state, action);
  return {
    events: toChangeEvents(action, state.document, next.document),
    next: next.document,
  };
};

describe('toChangeEvents', () => {
  it('widgets/add emits widgets/added with the new layout and no layout event', () => {
    const widget = newPieWidget('w-new');
    const widgetOptions = { filtersOptions: { ignoreFilters: { all: true } } };

    const { events, next } = eventsOf(createTestState(), {
      type: 'widgets/add',
      payload: { widget, widgetOptions },
    });

    expect(events).toEqual([
      {
        type: 'widgets/added',
        payload: { widget, widgetsPanelLayout: next.layout, widgetOptions },
      },
    ]);
  });

  it('widgets/add omits widgetOptions when none were given', () => {
    const { events } = eventsOf(createTestState(), {
      type: 'widgets/add',
      payload: { widget: newPieWidget('w-new') },
    });

    expect(events[0]?.payload).not.toHaveProperty('widgetOptions');
  });

  it('widget/update emits widget/updated with the new values of the touched props', () => {
    const { events } = eventsOf(createTestState(), {
      type: 'widget/update',
      payload: { widgetId: 'w-pie', delta: { title: 'Renamed' } },
    });

    expect(events).toEqual([
      { type: 'widget/updated', payload: { widgetId: 'w-pie', delta: { title: 'Renamed' } } },
    ]);
  });

  it('widget/viewState/merge emits widget/updated with the merged bag', () => {
    const { events } = eventsOf(createTestState(customWidgetDashboardProps()), {
      type: 'widget/viewState/merge',
      payload: { widgetId: 'w-custom', update: { customOptions: { page: 2 } } },
    });

    expect(events).toEqual([
      {
        type: 'widget/updated',
        payload: {
          widgetId: 'w-custom',
          delta: { customOptions: { page: 2, view: { mode: 'grid', density: 'compact' } } },
        },
      },
    ]);
  });

  it('widget/update for an unknown widget emits nothing', () => {
    const state = createTestState();

    expect(
      toChangeEvents(
        { type: 'widget/update', payload: { widgetId: 'missing', delta: { title: 'x' } } },
        state.document,
        state.document,
      ),
    ).toEqual([]);
  });

  it('widgets/remove emits deleted, layout updated and, when filters changed, filters updated', () => {
    const { state } = createFilterWidgetState();

    const removeFilterWidget = eventsOf(state, {
      type: 'widgets/remove',
      payload: { widgetIds: ['w-filter'] },
    });
    expect(removeFilterWidget.events).toEqual([
      { type: 'widgets/deleted', payload: ['w-filter'] },
      { type: 'widgetsPanel/layout/updated', payload: removeFilterWidget.next.layout },
      { type: 'filters/updated', payload: removeFilterWidget.next.filters },
    ]);

    const removeChart = eventsOf(state, {
      type: 'widgets/remove',
      payload: { widgetIds: ['w-chart', 'missing'] },
    });
    expect(removeChart.events).toEqual([
      { type: 'widgets/deleted', payload: ['w-chart'] },
      { type: 'widgetsPanel/layout/updated', payload: removeChart.next.layout },
    ]);
  });

  it('layout/set emits layout updated, then widgets/deleted and filters updated when cells dropped', () => {
    const { state } = createFilterWidgetState();

    const dropFilterWidget = eventsOf(state, {
      type: 'layout/set',
      payload: { layout: singleColumnLayout(['w-chart']) },
    });
    expect(dropFilterWidget.events).toEqual([
      { type: 'widgetsPanel/layout/updated', payload: dropFilterWidget.next.layout },
      { type: 'widgets/deleted', payload: ['w-filter'] },
      { type: 'filters/updated', payload: dropFilterWidget.next.filters },
    ]);

    const reorder = eventsOf(state, {
      type: 'layout/set',
      payload: { layout: singleColumnLayout(['w-chart', 'w-filter']) },
    });
    expect(reorder.events).toEqual([
      { type: 'widgetsPanel/layout/updated', payload: reorder.next.layout },
    ]);
  });

  it('filters/set emits filters updated', () => {
    const filters = [filterFactory.members(DM.Commerce.Gender, ['Male'])];

    const { events } = eventsOf(createTestState(), { type: 'filters/set', payload: { filters } });

    expect(events).toEqual([{ type: 'filters/updated', payload: filters }]);
  });

  it.each<DashboardInternalAction>([
    { type: 'widgetOptions/set', payload: { widgetId: 'w-pie', patch: { filtersOptions: {} } } },
    { type: 'tabbers/set', payload: { tabbers: { 'w-pie': { tabs: [] } } } },
    { type: 'editMode/set', payload: { isEditing: true } },
    { type: 'document/sync', payload: { title: 'Synced' } },
  ])('$type emits nothing', (action) => {
    expect(eventsOf(createTestState(), action).events).toEqual([]);
  });

  it('batch concatenates the events of its changing members, each against its own documents', () => {
    const filters = [filterFactory.members(DM.Commerce.Gender, ['Male'])];
    const layout = singleColumnLayout(['w-line', 'w-pie', 'w-indicator']);

    const { events } = eventsOf(createTestState(), {
      type: 'batch',
      payload: {
        actions: [
          { type: 'filters/set', payload: { filters } },
          // A no-op member emits nothing.
          { type: 'widgets/remove', payload: { widgetIds: ['missing'] } },
          { type: 'layout/set', payload: { layout } },
        ],
      },
    });

    expect(events).toEqual([
      { type: 'filters/updated', payload: filters },
      { type: 'widgetsPanel/layout/updated', payload: layout },
    ]);
  });
});
