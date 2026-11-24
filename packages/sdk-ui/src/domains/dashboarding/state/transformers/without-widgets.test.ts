import { tabberDashboardProps } from '@/domains/dashboarding/__test-helpers__/dashboard-fixtures.js';
import type { WidgetsPanelLayout } from '@/domains/dashboarding/dashboard-model';

import { createFilterWidgetState, createTestState } from '../__test-helpers__/state-fixtures.js';
import { withoutWidgets } from './without-widgets.js';

const layoutWidgetIds = (layout: WidgetsPanelLayout) =>
  layout.columns.flatMap((c) => c.rows.flatMap((r) => r.cells.map((cell) => cell.widgetId)));

describe('withoutWidgets', () => {
  it('removes the widgets, their layout cells and their widget options', () => {
    const state = createTestState();

    const next = withoutWidgets({ widgetIds: ['w-pie', 'w-line'] })(state);

    expect(next.document.widgets.map(({ id }) => id)).toEqual(['w-indicator']);
    expect(layoutWidgetIds(next.document.layout)).toEqual(['w-indicator']);
    expect(next.document.widgetsOptions).toEqual({});
    expect(next.document.filters).toBe(state.document.filters);
  });

  it('removes the tabber config of a removed tabber', () => {
    const state = createTestState(tabberDashboardProps());

    const next = withoutWidgets({ widgetIds: ['w-tabber'] })(state);

    expect(next.document.tabbers).toEqual({});
    expect(layoutWidgetIds(next.document.layout)).toEqual(['w-chart-a', 'w-chart-b']);
  });

  it('removes the filter linked to a removed FilterWidget', () => {
    const { state, otherFilter } = createFilterWidgetState();

    const next = withoutWidgets({ widgetIds: ['w-filter'] })(state);

    expect(next.document.filters).toEqual([otherFilter]);
    expect(next.document.widgetsOptions['w-filter']).toBeUndefined();
  });

  it('keeps the filters when no removed widget is a linked FilterWidget', () => {
    const { state } = createFilterWidgetState();

    const next = withoutWidgets({ widgetIds: ['w-chart'] })(state);

    expect(next.document.filters).toBe(state.document.filters);
  });

  it('ignores unknown ids', () => {
    const state = createTestState();

    const next = withoutWidgets({ widgetIds: ['missing', 'w-line'] })(state);

    expect(next.document.widgets.map(({ id }) => id)).toEqual(['w-indicator', 'w-pie']);
  });

  it('is a no-op (same reference) when no id is known', () => {
    const state = createTestState();

    expect(withoutWidgets({ widgetIds: ['missing'] })(state)).toBe(state);
    expect(withoutWidgets({ widgetIds: [] })(state)).toBe(state);
  });
});
