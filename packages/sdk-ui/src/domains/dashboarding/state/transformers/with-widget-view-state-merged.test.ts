import * as DM from '@/__test-helpers__/sample-ecommerce';
import { customWidgetDashboardProps } from '@/domains/dashboarding/__test-helpers__/dashboard-fixtures.js';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';

import { createTestState, singleColumnLayout } from '../__test-helpers__/state-fixtures.js';
import { withWidgetViewStateMerged } from './with-widget-view-state-merged.js';

const navigatorWidget: WidgetProps = {
  id: 'w-nav',
  widgetType: 'chart',
  chartType: 'line',
  dataOptions: { category: [DM.Commerce.AgeRange], value: [], breakBy: [] },
  styleOptions: { navigator: { enabled: true } },
};

const tableWidget: WidgetProps = {
  id: 'w-table',
  widgetType: 'chart',
  chartType: 'table',
  dataOptions: { columns: [DM.Commerce.AgeRange] },
  styleOptions: { columns: { resizable: true } },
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

describe('withWidgetViewStateMerged', () => {
  it('applies a navigator scroll position to a chart with a navigator', () => {
    const state = stateWith([navigatorWidget]);

    const next = withWidgetViewStateMerged({
      widgetId: 'w-nav',
      update: { styleOptions: { navigator: { scrollerLocation: { min: 1, max: 5 } } } },
    })(state);

    expect(widgetOf(next, 'w-nav').styleOptions).toEqual({
      navigator: { enabled: true, scrollerLocation: { min: 1, max: 5 } },
    });
  });

  it('applies column widths to a resizable table chart', () => {
    const state = stateWith([tableWidget]);

    const next = withWidgetViewStateMerged({
      widgetId: 'w-table',
      update: { styleOptions: { columns: { widths: [100, 200] } } },
    })(state);

    expect(widgetOf(next, 'w-table').styleOptions).toEqual({
      columns: { resizable: true, widths: [100, 200] },
    });
  });

  it('applies column widths to a table chart with a navigator, keeping the navigator', () => {
    const state = stateWith([
      {
        ...tableWidget,
        styleOptions: { navigator: { enabled: true }, columns: { resizable: true } } as never,
      },
    ]);

    const next = withWidgetViewStateMerged({
      widgetId: 'w-table',
      update: { styleOptions: { columns: { widths: [100, 150] } } },
    })(state);

    expect(widgetOf(next, 'w-table').styleOptions).toEqual({
      navigator: { enabled: true },
      columns: { resizable: true, widths: [100, 150] },
    });
  });

  it('deep-merges styleOptions and customOptions into a custom widget', () => {
    const state = createTestState(customWidgetDashboardProps());

    const next = withWidgetViewStateMerged({
      widgetId: 'w-custom',
      update: {
        customOptions: { view: { mode: 'list' } },
        styleOptions: { pluginTheme: { border: 1 } },
      },
    })(state);

    expect(widgetOf(next, 'w-custom').customOptions).toEqual({
      page: 1,
      view: { mode: 'list', density: 'compact' },
    });
    expect(widgetOf(next, 'w-custom').styleOptions).toEqual({
      pluginTheme: { accent: '#ff0000', border: 1 },
    });
  });

  it('is a no-op (same reference) when the update does not apply to the widget', () => {
    const state = createTestState();

    expect(
      withWidgetViewStateMerged({
        widgetId: 'w-pie',
        update: { styleOptions: { navigator: { scrollerLocation: { min: 1, max: 5 } } } },
      })(state),
    ).toBe(state);
  });

  it('is a no-op (same reference) for an unknown widget id', () => {
    const state = createTestState();

    expect(withWidgetViewStateMerged({ widgetId: 'missing', update: { title: 'x' } })(state)).toBe(
      state,
    );
  });

  it.each([
    ['non-resizable', { columns: { resizable: false } }],
    ['auto-width', { columns: { width: 'auto' as const } }],
  ])('leaves a %s table chart unchanged by column widths', (_, styleOptions) => {
    const state = stateWith([{ ...tableWidget, styleOptions }]);

    expect(
      withWidgetViewStateMerged({
        widgetId: 'w-table',
        update: { styleOptions: { columns: { widths: [100, 200] } } },
      })(state),
    ).toBe(state);
  });
});
