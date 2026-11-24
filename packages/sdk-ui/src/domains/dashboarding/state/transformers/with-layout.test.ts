import {
  createFilterWidgetState,
  createTestState,
  singleColumnLayout,
} from '../__test-helpers__/state-fixtures.js';
import { withLayout } from './with-layout.js';

describe('withLayout', () => {
  it('sets the layout', () => {
    const state = createTestState();
    const layout = singleColumnLayout(['w-line', 'w-pie', 'w-indicator']);

    const next = withLayout({ layout })(state);

    expect(next.document.layout).toBe(layout);
    expect(next.document.widgets).toBe(state.document.widgets);
    expect(next.document.filters).toBe(state.document.filters);
  });

  it('keeps a dropped widget but removes the filter linked to a dropped FilterWidget', () => {
    const { state, otherFilter } = createFilterWidgetState();

    const next = withLayout({ layout: singleColumnLayout(['w-chart']) })(state);

    expect(next.document.widgets.map(({ id }) => id)).toEqual(['w-chart', 'w-filter']);
    expect(next.document.filters).toEqual([otherFilter]);
  });

  it('keeps the filters when the FilterWidget stays in the layout', () => {
    const { state } = createFilterWidgetState();

    const next = withLayout({ layout: singleColumnLayout(['w-chart', 'w-filter']) })(state);

    expect(next.document.filters).toBe(state.document.filters);
  });

  it('is a no-op (same reference) for a deep-equal layout', () => {
    const state = createTestState();

    expect(withLayout({ layout: structuredClone(state.document.layout) })(state)).toBe(state);
  });
});
