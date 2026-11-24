import { tabberDashboardProps } from '@/domains/dashboarding/__test-helpers__/dashboard-fixtures.js';

import {
  createTestState,
  newPieWidget,
  singleColumnLayout,
} from '../__test-helpers__/state-fixtures.js';
import { withWidgetAdded } from './with-widget-added.js';

describe('withWidgetAdded', () => {
  it('appends the widget in a new full-width row at the end of the first column', () => {
    const state = createTestState();
    const widget = newPieWidget('w-new');

    const next = withWidgetAdded({ widget })(state);

    expect(next.document.widgets.map(({ id }) => id)).toEqual([
      'w-indicator',
      'w-pie',
      'w-line',
      'w-new',
    ]);
    const [firstColumn, secondColumn] = next.document.layout.columns;
    expect(firstColumn.rows.at(-1)).toEqual({
      cells: [{ widthPercentage: 100, widgetId: 'w-new' }],
    });
    expect(firstColumn.rows).toHaveLength(state.document.layout.columns[0].rows.length + 1);
    expect(secondColumn).toBe(state.document.layout.columns[1]);
    expect(next.document.widgetsOptions).toBe(state.document.widgetsOptions);
    expect(next.document.tabbers).toBe(state.document.tabbers);
    expect(next.session).toBe(state.session);
  });

  it('uses the given layout and stores the widget options and tabber config', () => {
    const state = createTestState();
    const layout = singleColumnLayout(['w-new', 'w-indicator', 'w-pie', 'w-line']);
    const widgetOptions = { filtersOptions: { ignoreFilters: { all: true } } };
    const tabberConfig = { tabs: [{ displayWidgetIds: ['w-pie'] }] };

    const next = withWidgetAdded({
      widget: newPieWidget('w-new'),
      layout,
      widgetOptions,
      tabberConfig,
    })(state);

    expect(next.document.layout).toBe(layout);
    expect(next.document.widgetsOptions['w-new']).toBe(widgetOptions);
    expect(next.document.widgetsOptions['w-pie']).toBe(state.document.widgetsOptions['w-pie']);
    expect(next.document.tabbers['w-new']).toBe(tabberConfig);
  });

  it('keeps the existing tabbers when adding a tabber config', () => {
    const state = createTestState(tabberDashboardProps());
    const tabberConfig = { tabs: [{ displayWidgetIds: ['w-chart-a'] }] };

    const next = withWidgetAdded({ widget: newPieWidget('w-new'), tabberConfig })(state);

    expect(next.document.tabbers).toEqual({ ...state.document.tabbers, 'w-new': tabberConfig });
  });

  it('replaces a different widget with the same id in place and keeps the layout', () => {
    const state = createTestState();
    const replacement = { ...newPieWidget('w-pie'), title: 'Replaced' };

    const next = withWidgetAdded({ widget: replacement })(state);

    expect(next.document.widgets.map(({ id }) => id)).toEqual(['w-indicator', 'w-pie', 'w-line']);
    expect(next.document.widgets[1]).toBe(replacement);
    expect(next.document.layout).toBe(state.document.layout);
  });

  it('is a no-op (same reference) for a deep-equal widget with an existing id', () => {
    const state = createTestState();
    const duplicate = { ...state.document.widgets[1] };

    expect(withWidgetAdded({ widget: duplicate })(state)).toBe(state);
    expect(
      withWidgetAdded({ widget: duplicate, layout: singleColumnLayout(['w-pie']) })(state),
    ).toBe(state);
  });
});
