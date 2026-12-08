import { type Filter, filterFactory } from '@sisense/sdk-data';
import { act, renderHook } from '@testing-library/react';

import * as DM from '../../../__test-helpers__/sample-ecommerce';
import { cloneFilterAndSetCollapsed } from '../../filters/shared/filter-tile-collapsed';
import {
  changesFilterSet,
  useDeferredFilters,
  type UseDeferredFiltersOptions,
} from './use-deferred-filters';

const applied: Filter[] = [filterFactory.members(DM.Commerce.Gender, ['Male'], { guid: 'gender' })];
const changed: Filter[] = [
  filterFactory.members(DM.Commerce.Gender, ['Female'], { guid: 'gender' }),
];
const withAddedFilter: Filter[] = [
  ...applied,
  filterFactory.members(DM.Commerce.AgeRange, ['0-18'], { guid: 'age' }),
];

const setup = (overrides: Partial<UseDeferredFiltersOptions> = {}) => {
  const applyFilters = vi.fn();
  const onPendingChange = vi.fn();
  const onUpdateOnEveryChangeChange = vi.fn();
  const initialProps: UseDeferredFiltersOptions = {
    appliedFilters: applied,
    applyFilters,
    updateOnEveryChange: true,
    onPendingChange,
    onUpdateOnEveryChangeChange,
    ...overrides,
  };
  const hook = renderHook((props: UseDeferredFiltersOptions) => useDeferredFilters(props), {
    initialProps,
  });
  return { ...hook, applyFilters, onPendingChange, onUpdateOnEveryChangeChange, initialProps };
};

describe('useDeferredFilters', () => {
  describe('while updating on every change', () => {
    it('applies a change at once and holds nothing back', () => {
      const { result, applyFilters, onPendingChange } = setup();

      act(() => result.current.setFilters(changed));

      expect(applyFilters).toHaveBeenCalledWith(changed);
      expect(result.current.hasPendingChanges).toBe(false);
      expect(result.current.viewFilters).toBe(applied);
      expect(onPendingChange).not.toHaveBeenCalled();
    });
  });

  describe('while not updating on every change', () => {
    it('holds a change back: the view shows it, the dashboard does not get it', () => {
      const { result, applyFilters, onPendingChange } = setup({ updateOnEveryChange: false });

      act(() => result.current.setFilters(changed));

      expect(applyFilters).not.toHaveBeenCalled();
      expect(result.current.hasPendingChanges).toBe(true);
      expect(result.current.viewFilters).toBe(changed);
      expect(onPendingChange).toHaveBeenCalledExactlyOnceWith(true);
    });

    it('applies the held-back change once on apply, then holds nothing', () => {
      const { result, rerender, applyFilters, onPendingChange, initialProps } = setup({
        updateOnEveryChange: false,
      });
      act(() => result.current.setFilters(changed));

      act(() => result.current.apply());
      // The dashboard now holds what was applied.
      rerender({ ...initialProps, appliedFilters: changed });

      expect(applyFilters).toHaveBeenCalledExactlyOnceWith(changed);
      expect(result.current.hasPendingChanges).toBe(false);
      expect(result.current.viewFilters).toBe(changed);
      expect(onPendingChange).toHaveBeenLastCalledWith(false);
    });

    it('keeps only the latest held-back change', () => {
      const { result, applyFilters } = setup({ updateOnEveryChange: false });
      const latest: Filter[] = [filterFactory.members(DM.Commerce.Gender, [])];

      act(() => result.current.setFilters(changed));
      act(() => result.current.setFilters(latest));
      act(() => result.current.apply());

      expect(applyFilters).toHaveBeenCalledExactlyOnceWith(latest);
    });

    it('holds nothing when a change gives back the applied filters', () => {
      const { result, onPendingChange } = setup({ updateOnEveryChange: false });

      act(() => result.current.setFilters(changed));
      act(() => result.current.setFilters([...applied]));

      expect(result.current.hasPendingChanges).toBe(false);
      expect(onPendingChange).toHaveBeenLastCalledWith(false);
    });

    it('drops the held-back change when the dashboard filters change by another route', () => {
      const { result, rerender, applyFilters, initialProps } = setup({
        updateOnEveryChange: false,
      });
      act(() => result.current.setFilters(changed));
      const other: Filter[] = [filterFactory.members(DM.Commerce.Gender, ['Unspecified'])];

      rerender({ ...initialProps, appliedFilters: other });

      expect(result.current.hasPendingChanges).toBe(false);
      expect(result.current.viewFilters).toBe(other);
      expect(applyFilters).not.toHaveBeenCalled();
    });

    it('applies a tile expanded or collapsed at once, as it changes nothing the dashboard shows', () => {
      const { result, rerender, applyFilters, onPendingChange, initialProps } = setup({
        updateOnEveryChange: false,
      });
      const expanded = [cloneFilterAndSetCollapsed(applied[0], false)];

      act(() => result.current.setFilters(expanded));
      rerender({ ...initialProps, appliedFilters: expanded });
      const collapsed = [cloneFilterAndSetCollapsed(expanded[0], true)];
      act(() => result.current.setFilters(collapsed));

      expect(applyFilters).toHaveBeenNthCalledWith(1, expanded);
      expect(applyFilters).toHaveBeenNthCalledWith(2, collapsed);
      expect(result.current.hasPendingChanges).toBe(false);
      expect(onPendingChange).not.toHaveBeenCalled();
    });

    it('keeps a held-back change when a tile is expanded meanwhile', () => {
      const { result, applyFilters } = setup({ updateOnEveryChange: false });
      act(() => result.current.setFilters(changed));
      const changedAndExpanded = [cloneFilterAndSetCollapsed(changed[0], false)];

      act(() => result.current.setFilters(changedAndExpanded));

      expect(applyFilters).not.toHaveBeenCalled();
      expect(result.current.hasPendingChanges).toBe(true);
      expect(result.current.viewFilters).toBe(changedAndExpanded);
    });

    it('does not bring a dropped change back when the earlier applied filters return', () => {
      const { result, rerender, applyFilters, initialProps } = setup({
        updateOnEveryChange: false,
      });
      const other: Filter[] = [filterFactory.members(DM.Commerce.Gender, ['Unspecified'])];
      act(() => result.current.setFilters(changed));

      rerender({ ...initialProps, appliedFilters: other });
      rerender({ ...initialProps, appliedFilters: applied });
      act(() => result.current.apply());

      expect(result.current.hasPendingChanges).toBe(false);
      expect(result.current.viewFilters).toBe(applied);
      expect(applyFilters).not.toHaveBeenCalled();
    });

    it('applying with nothing held back applies nothing', () => {
      const { result, applyFilters } = setup({ updateOnEveryChange: false });

      act(() => result.current.apply());

      expect(applyFilters).not.toHaveBeenCalled();
    });
  });

  describe('the switch', () => {
    it('turning it on applies the held-back change and reports the choice', () => {
      const { result, applyFilters, onUpdateOnEveryChangeChange } = setup({
        updateOnEveryChange: false,
      });
      act(() => result.current.setFilters(changed));

      act(() => result.current.setUpdateOnEveryChange(true));

      expect(applyFilters).toHaveBeenCalledExactlyOnceWith(changed);
      expect(result.current.updateOnEveryChange).toBe(true);
      expect(onUpdateOnEveryChangeChange).toHaveBeenCalledExactlyOnceWith(true);
    });

    it('turning it off makes the next change wait', () => {
      const { result, applyFilters, onUpdateOnEveryChangeChange } = setup();

      act(() => result.current.setUpdateOnEveryChange(false));
      act(() => result.current.setFilters(changed));

      expect(onUpdateOnEveryChangeChange).toHaveBeenCalledExactlyOnceWith(false);
      expect(result.current.updateOnEveryChange).toBe(false);
      expect(applyFilters).not.toHaveBeenCalled();
      expect(result.current.hasPendingChanges).toBe(true);
    });

    it('stands until the host says something else, then the host wins', () => {
      const { result, rerender, initialProps } = setup();
      act(() => result.current.setUpdateOnEveryChange(false));

      rerender({ ...initialProps }); // the host still says on
      expect(result.current.updateOnEveryChange).toBe(false);

      rerender({ ...initialProps, updateOnEveryChange: false }); // the host catches up
      expect(result.current.updateOnEveryChange).toBe(false);

      rerender({ ...initialProps, updateOnEveryChange: true }); // the host turns it on again
      expect(result.current.updateOnEveryChange).toBe(true);
    });
  });
  describe('a selection in a widget', () => {
    it('applies at once while updating on every change', () => {
      const { result, applyFilters } = setup();

      act(() => result.current.setFiltersFromSelection(withAddedFilter));

      expect(applyFilters).toHaveBeenCalledExactlyOnceWith(withAddedFilter);
      expect(result.current.hasPendingChanges).toBe(false);
    });

    it('is held back when it adds a filter, while not updating on every change', () => {
      const { result, applyFilters } = setup({ updateOnEveryChange: false });

      act(() => result.current.setFiltersFromSelection(withAddedFilter));

      expect(applyFilters).not.toHaveBeenCalled();
      expect(result.current.hasPendingChanges).toBe(true);
      expect(result.current.viewFilters).toBe(withAddedFilter);
    });

    it('is held back when it removes a filter, while not updating on every change', () => {
      const { result, applyFilters } = setup({
        updateOnEveryChange: false,
        appliedFilters: withAddedFilter,
      });

      act(() => result.current.setFiltersFromSelection(applied));

      expect(applyFilters).not.toHaveBeenCalled();
      expect(result.current.hasPendingChanges).toBe(true);
    });

    it('applies at once when it only changes what a filter selects, as in Fusion', () => {
      const { result, applyFilters } = setup({ updateOnEveryChange: false });

      act(() => result.current.setFiltersFromSelection(changed));

      expect(applyFilters).toHaveBeenCalledExactlyOnceWith(changed);
      expect(result.current.hasPendingChanges).toBe(false);
    });
  });

  describe('a selection while changes are held back', () => {
    it('is ignored: the widgets are blocked and it was built on the applied filters', () => {
      const { result, applyFilters } = setup({ updateOnEveryChange: false });
      act(() => result.current.setFilters(changed));

      act(() => result.current.setFiltersFromSelection(withAddedFilter));

      expect(applyFilters).not.toHaveBeenCalled();
      expect(result.current.viewFilters).toBe(changed);
    });
  });

  describe('the host turning update on every change on', () => {
    it('drops what was held back, and it does not return when the host turns it off again', () => {
      const { result, rerender, initialProps } = setup({ updateOnEveryChange: false });
      act(() => result.current.setFilters(changed));

      rerender({ ...initialProps, updateOnEveryChange: true });
      rerender({ ...initialProps, updateOnEveryChange: false });

      expect(result.current.hasPendingChanges).toBe(false);
      expect(result.current.viewFilters).toBe(applied);
    });
  });

  describe('changesFilterSet', () => {
    it('is false for the same filters with other selections', () => {
      expect(changesFilterSet(applied, changed)).toBe(false);
    });

    it('is true for an added or a removed filter', () => {
      expect(changesFilterSet(applied, withAddedFilter)).toBe(true);
      expect(changesFilterSet(withAddedFilter, applied)).toBe(true);
    });

    it('reads the filters out of filter relations', () => {
      const relations = filterFactory.logic.or(applied[0], withAddedFilter[1]);

      expect(changesFilterSet(applied, relations)).toBe(true);
      expect(changesFilterSet(relations, relations)).toBe(false);
    });

    it('is true for a filter replaced by another', () => {
      const replaced = [filterFactory.members(DM.Commerce.AgeRange, ['0-18'], { guid: 'age' })];

      expect(changesFilterSet(applied, replaced)).toBe(true);
    });
  });
});
