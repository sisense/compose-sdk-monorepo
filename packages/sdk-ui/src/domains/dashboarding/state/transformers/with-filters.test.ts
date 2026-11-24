import { filterFactory } from '@sisense/sdk-data';

import * as DM from '@/__test-helpers__/sample-ecommerce';

import { createFilterWidgetState, createTestState } from '../__test-helpers__/state-fixtures.js';
import { withFilters } from './with-filters.js';

describe('withFilters', () => {
  it('sets the filters', () => {
    const state = createTestState();
    const filters = [filterFactory.members(DM.Commerce.Gender, ['Male'])];

    const next = withFilters({ filters })(state);

    expect(next.document.filters).toBe(filters);
    expect(next.document.widgets).toBe(state.document.widgets);
  });

  it('sets filter relations', () => {
    const { state, linkedFilter, otherFilter } = createFilterWidgetState();
    const relations = filterFactory.logic.or(linkedFilter, otherFilter);

    expect(withFilters({ filters: relations })(state).document.filters).toBe(relations);
  });

  it('is a no-op (same reference) for deep-equal filters', () => {
    const { state } = createFilterWidgetState();
    const filters = state.document.filters;

    expect(withFilters({ filters: Array.isArray(filters) ? [...filters] : filters })(state)).toBe(
      state,
    );
  });
});
