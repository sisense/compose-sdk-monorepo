import { type Filter, filterFactory } from '@sisense/sdk-data';
import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import * as DM from '@/__test-helpers__/sample-ecommerce';

import {
  cloneFilterAndSetCollapsed,
  getFilterTileCollapseProps,
  useFilterTileExpandedOnce,
} from './filter-tile-collapsed.js';

describe('filter tile collapsed state', () => {
  it('reads the expand state from the filter config, collapsed by default', () => {
    const updateFilter = vi.fn();
    const expanded = filterFactory.members(DM.Commerce.Gender, ['Male'], { collapsed: false });
    const unset = filterFactory.members(DM.Commerce.Gender, ['Male']);

    expect(getFilterTileCollapseProps(expanded, updateFilter).collapsed).toBe(false);
    expect(getFilterTileCollapseProps(unset, updateFilter).collapsed).toBe(true);
  });

  it('clones the filter with the new state and leaves the source untouched', () => {
    const filter = filterFactory.members(DM.Commerce.Gender, ['Male'], { guid: 'f1' });

    const result = cloneFilterAndSetCollapsed(filter, false);

    expect(result).not.toBe(filter);
    expect(result.config.collapsed).toBe(false);
    expect(result.config.guid).toBe('f1');
    expect(filter.config.collapsed).toBeUndefined();
  });

  it('reports a toggle as a filter change', () => {
    const updateFilter = vi.fn();
    const filter = filterFactory.members(DM.Commerce.Gender, ['Male']);

    getFilterTileCollapseProps(filter, updateFilter).onCollapsedChange(false);

    expect(updateFilter).toHaveBeenCalledOnce();
    expect(updateFilter.mock.calls[0][0].config.collapsed).toBe(false);
  });

  it('stays expanded once the tile has been expanded', () => {
    const filter: Filter = filterFactory.members(DM.Commerce.Gender, ['Male']);
    const { result, rerender } = renderHook(
      ({ tileFilter }) => useFilterTileExpandedOnce(tileFilter),
      { initialProps: { tileFilter: filter } },
    );
    expect(result.current).toBe(false);

    rerender({ tileFilter: cloneFilterAndSetCollapsed(filter, false) });
    expect(result.current).toBe(true);

    rerender({ tileFilter: cloneFilterAndSetCollapsed(filter, true) });
    expect(result.current).toBe(true);
  });
});
