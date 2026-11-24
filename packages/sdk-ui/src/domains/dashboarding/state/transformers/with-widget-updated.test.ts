import * as DM from '@/__test-helpers__/sample-ecommerce';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';

import { createTestState, singleColumnLayout } from '../__test-helpers__/state-fixtures.js';
import { withWidgetUpdated } from './with-widget-updated.js';

const navigatorWidget: WidgetProps = {
  id: 'w-nav',
  widgetType: 'chart',
  chartType: 'line',
  dataOptions: { category: [DM.Commerce.AgeRange], value: [], breakBy: [] },
  styleOptions: { navigator: { enabled: true } },
};

const stateWith = (widgets: WidgetProps[]) =>
  createTestState({
    widgets,
    widgetsOptions: {},
    layoutOptions: { widgetsPanel: singleColumnLayout(widgets.map(({ id }) => id)) },
  });

/** The props of a widget as a plain record, to read any variant's fields. */
const widgetOf = (
  state: ReturnType<typeof createTestState>,
  id: string,
): Record<string, unknown> => {
  const widget = state.document.widgets.find((w) => w.id === id);
  if (!widget) throw new Error(`no widget "${id}"`);
  return { ...widget };
};

describe('withWidgetUpdated', () => {
  describe('shallow merge', () => {
    it('merges the delta over the widget and leaves the other widgets untouched', () => {
      const state = createTestState();

      const next = withWidgetUpdated({ widgetId: 'w-pie', delta: { title: 'Renamed' } })(state);

      expect(widgetOf(next, 'w-pie').title).toBe('Renamed');
      expect(widgetOf(next, 'w-pie').dataOptions).toEqual(widgetOf(state, 'w-pie').dataOptions);
      expect(next.document.widgets[0]).toBe(state.document.widgets[0]);
      expect(next.document.widgets[2]).toBe(state.document.widgets[2]);
      expect(widgetOf(state, 'w-pie').title).toBeUndefined();
    });

    it('replaces a top-level prop wholesale', () => {
      const state = stateWith([navigatorWidget]);

      const next = withWidgetUpdated({
        widgetId: 'w-nav',
        delta: { styleOptions: { lineWidth: { width: 'thick' } } },
      })(state);

      expect(widgetOf(next, 'w-nav').styleOptions).toEqual({ lineWidth: { width: 'thick' } });
    });

    it('is a no-op (same reference) for an empty or identical delta', () => {
      const state = createTestState();

      expect(withWidgetUpdated({ widgetId: 'w-pie', delta: {} })(state)).toBe(state);
      expect(withWidgetUpdated({ widgetId: 'w-pie', delta: { chartType: 'pie' } })(state)).toBe(
        state,
      );
    });
  });

  it('is a no-op (same reference) for an unknown widget id', () => {
    const state = createTestState();

    expect(withWidgetUpdated({ widgetId: 'missing', delta: { title: 'x' } })(state)).toBe(state);
  });
});
