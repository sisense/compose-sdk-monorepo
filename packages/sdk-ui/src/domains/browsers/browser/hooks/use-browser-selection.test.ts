import { act, renderHook } from '@testing-library/react';

import {
  deselectIds,
  selectIds,
  toggleSelection,
  useBrowserSelection,
} from './use-browser-selection';

describe('toggleSelection', () => {
  it('adds an id that is not currently selected', () => {
    expect(toggleSelection([], 'a')).toEqual(['a']);
    expect(toggleSelection(['b'], 'a')).toEqual(['b', 'a']);
  });

  it('removes an id that is currently selected', () => {
    expect(toggleSelection(['a'], 'a')).toEqual([]);
    expect(toggleSelection(['a', 'b', 'c'], 'b')).toEqual(['a', 'c']);
  });

  it('does not mutate the input array', () => {
    const input = ['a', 'b'] as const;
    const inputCopy = [...input];
    toggleSelection(input, 'a');
    toggleSelection(input, 'c');
    expect(input).toEqual(inputCopy);
  });
});

describe('selectIds', () => {
  it('appends only the ids not selected yet, in their order', () => {
    expect(selectIds(['b'], ['a', 'b', 'c'])).toEqual(['b', 'a', 'c']);
  });
});

describe('deselectIds', () => {
  it('removes the given ids and keeps the others in the order picked', () => {
    expect(deselectIds(['c', 'a', 'b', 'd'], ['a', 'b'])).toEqual(['c', 'd']);
  });
});

describe('useBrowserSelection', () => {
  it('keeps the selection internally, starting from the initial ids', () => {
    const { result } = renderHook(() => useBrowserSelection({ initialIds: ['a', 'b'] }));
    expect(result.current.selectedIds).toEqual(['a', 'b']);

    act(() => {
      result.current.setSelectedIds(['c']);
    });
    expect(result.current.selectedIds).toEqual(['c']);
  });

  it('reports changes to the owner of a controlled selection and keeps its ids', () => {
    const onControlledIdsChange = vi.fn();
    const { result } = renderHook(() =>
      useBrowserSelection({ controlledIds: ['a'], onControlledIdsChange, initialIds: ['x'] }),
    );
    expect(result.current.selectedIds).toEqual(['a']);

    act(() => {
      result.current.setSelectedIds(['a', 'b']);
    });
    expect(onControlledIdsChange).toHaveBeenCalledWith(['a', 'b']);
    expect(result.current.selectedIds).toEqual(['a']);
  });
});
