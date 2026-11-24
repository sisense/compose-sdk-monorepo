import type { Filter } from '@sisense/sdk-data';
import { act, renderHook } from '@testing-library/react';

import { createTestState } from './__test-helpers__/state-fixtures.js';
import { createDashboardStore } from './store.js';
import { useDashboardStoreSelector } from './use-dashboard-store-selector.js';

describe('useDashboardStoreSelector', () => {
  it('returns the selected slice and re-renders only when it changes', () => {
    const store = createDashboardStore(createTestState());
    let renders = 0;
    const { result } = renderHook(() => {
      renders += 1;
      return useDashboardStoreSelector(store, (state) => state.document.filters);
    });
    const initialRenders = renders;
    expect(result.current).toBe(store.getState().document.filters);

    // A change to another slice does not re-render.
    act(() =>
      store.setState({
        ...store.getState(),
        document: { ...store.getState().document, title: 'T' },
      }),
    );
    expect(renders).toBe(initialRenders);

    const filters: Filter[] = [];
    act(() =>
      store.setState({ ...store.getState(), document: { ...store.getState().document, filters } }),
    );
    expect(result.current).toBe(filters);
    expect(renders).toBe(initialRenders + 1);
  });
});
