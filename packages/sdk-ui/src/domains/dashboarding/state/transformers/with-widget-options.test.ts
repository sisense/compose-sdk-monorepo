import { createTestState } from '../__test-helpers__/state-fixtures.js';
import { withWidgetOptions } from './with-widget-options.js';

describe('withWidgetOptions', () => {
  it('merges the patch into the widget options', () => {
    const state = createTestState();

    const next = withWidgetOptions({
      widgetId: 'w-pie',
      patch: { filterWidgetOptions: { filterId: 'guid-1' } },
    })(state);

    expect(next.document.widgetsOptions['w-pie']).toEqual({
      ...state.document.widgetsOptions['w-pie'],
      filterWidgetOptions: { filterId: 'guid-1' },
    });
  });

  it('creates the options of a widget that has none', () => {
    const state = createTestState();
    const patch = { filtersOptions: { ignoreFilters: { all: true } } };

    const next = withWidgetOptions({ widgetId: 'w-line', patch })(state);

    expect(next.document.widgetsOptions['w-line']).toEqual(patch);
    expect(next.document.widgetsOptions['w-pie']).toBe(state.document.widgetsOptions['w-pie']);
  });

  it('is a no-op (same reference) when the patch changes nothing', () => {
    const state = createTestState();

    expect(withWidgetOptions({ widgetId: 'w-pie', patch: {} })(state)).toBe(state);
    expect(
      withWidgetOptions({
        widgetId: 'w-pie',
        patch: { filtersOptions: { applyMode: 'filter' } },
      })(state),
    ).toBe(state);
  });
});
