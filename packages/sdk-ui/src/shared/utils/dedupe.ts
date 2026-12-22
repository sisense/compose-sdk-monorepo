/**
 * Removes items with a duplicate id, keeping the first item for each id.
 *
 * Ids are looked up with `in` on a plain object, so an id inherited from `Object.prototype` (such as
 * `constructor` or `toString`) counts as already present: items with such an id are dropped.
 *
 * @param items - Items to deduplicate.
 * @param id - Returns the id of an item.
 * @returns The items with unique ids.
 */
export const dedupe = <T>(items: T[], id: (item: T) => string): T[] => {
  const uniqueItems: { [key: string]: T } = {};

  for (const item of items) {
    const itemId = id(item);
    if (!(itemId in uniqueItems)) {
      uniqueItems[itemId] = item;
    }
  }

  return Object.values(uniqueItems);
};
