import { useCallback, useState } from 'react';

/**
 * Pure reducer that flips the selection state of `id` inside `selectedIds`.
 *
 * @param selectedIds - Currently selected ids, in the order picked.
 * @param id - Id to add or remove.
 * @returns A new array with `id` removed if it was selected, or appended otherwise.
 */
export const toggleSelection = (selectedIds: readonly string[], id: string): readonly string[] =>
  selectedIds.includes(id)
    ? selectedIds.filter((existingId) => existingId !== id)
    : [...selectedIds, id];

/**
 * Pure reducer that selects every id of `ids` not selected yet.
 *
 * @param selectedIds - Currently selected ids, in the order picked.
 * @param ids - Ids to select, in the order to append them.
 * @returns A new array with the missing ids appended in their order.
 */
export const selectIds = (
  selectedIds: readonly string[],
  ids: readonly string[],
): readonly string[] => {
  const selected = new Set(selectedIds);
  return [...selectedIds, ...ids.filter((id) => !selected.has(id))];
};

/**
 * Pure reducer that deselects every id of `ids`.
 *
 * @param selectedIds - Currently selected ids, in the order picked.
 * @param ids - Ids to deselect.
 * @returns A new array without those ids, the rest kept in their order.
 */
export const deselectIds = (
  selectedIds: readonly string[],
  ids: readonly string[],
): readonly string[] => {
  const removed = new Set(ids);
  return selectedIds.filter((id) => !removed.has(id));
};

/** Where a browser's selection lives: with the caller, or in the browser from its initial ids. */
export type UseBrowserSelectionOptions = {
  /** Ids the caller controls; used only together with `onControlledIdsChange`. */
  readonly controlledIds?: readonly string[];
  /** Receives every change of a controlled selection. */
  readonly onControlledIdsChange?: (ids: readonly string[]) => void;
  /** Ids an internal selection starts with. */
  readonly initialIds: readonly string[];
};

/**
 * Browser selection, controlled by the caller or kept internally.
 *
 * @param options - Controlled ids with their change handler, or the ids to start with.
 * @returns The selected ids in the order picked, and a setter that routes to the owner.
 */
export const useBrowserSelection = (options: UseBrowserSelectionOptions) => {
  const { controlledIds, onControlledIdsChange, initialIds } = options;
  const [internalIds, setInternalIds] = useState<readonly string[]>(() => [...initialIds]);
  const isControlled = controlledIds !== undefined && onControlledIdsChange !== undefined;
  const selectedIds = isControlled ? controlledIds : internalIds;

  const setSelectedIds = useCallback(
    (ids: readonly string[]) => {
      if (isControlled) {
        onControlledIdsChange(ids);
      } else {
        setInternalIds(ids);
      }
    },
    [isControlled, onControlledIdsChange],
  );

  return { selectedIds, setSelectedIds };
};
