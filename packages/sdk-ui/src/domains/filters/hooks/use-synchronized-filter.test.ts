import { useLayoutEffect, useRef } from 'react';

import { createAttribute, type Filter, filterFactory } from '@sisense/sdk-data';
import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { cloneFilterAndSetCollapsed } from '@/domains/filters/shared/filter-tile-collapsed';

import { useSynchronizedFilter } from './use-synchronized-filter';

const attribute = createAttribute({
  name: 'Category',
  type: 'text-attribute',
  expression: '[Category.Category]',
});

const membersFilter = (): Filter => filterFactory.members(attribute, ['Cell Phones']);

describe('useSynchronizedFilter', () => {
  it('starts with the filter from props', () => {
    const filter = membersFilter();

    const { result } = renderHook(() => useSynchronizedFilter(filter, vi.fn()));

    expect(result.current.filter).toBe(filter);
  });

  it('follows a new filter from props', () => {
    const first = membersFilter();
    const second = filterFactory.members(attribute, ['Calculators']);

    const { result, rerender } = renderHook(
      ({ filter }) => useSynchronizedFilter(filter, vi.fn()),
      { initialProps: { filter: first } },
    );
    rerender({ filter: second });

    expect(result.current.filter).toBe(second);
  });

  it('keeps a change made before its mount effect runs', () => {
    const filter = membersFilter();
    const expanded = cloneFilterAndSetCollapsed(filter, false);

    const { result } = renderHook(() => {
      const synchronized = useSynchronizedFilter(filter, vi.fn());
      const changed = useRef(false);
      // A layout effect runs before the hook's passive effect, like a click that lands right
      // after a mount that happened outside act()
      useLayoutEffect(() => {
        if (!changed.current) {
          changed.current = true;
          synchronized.updateFilter(expanded);
        }
      }, [synchronized]);
      return synchronized;
    });

    expect(result.current.filter).toBe(expanded);
  });

  it('follows a filter that differs from the previous one only by the tile expand state', () => {
    const expanded = cloneFilterAndSetCollapsed(membersFilter(), false);
    const collapsed = cloneFilterAndSetCollapsed(expanded, true);

    const { result, rerender } = renderHook(
      ({ filter }) => useSynchronizedFilter(filter, vi.fn()),
      { initialProps: { filter: expanded } },
    );
    expect(result.current.filter.config.collapsed).toBe(false);

    rerender({ filter: collapsed });

    expect(result.current.filter.config.collapsed).toBe(true);
  });
});
