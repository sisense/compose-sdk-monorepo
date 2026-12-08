type Groups<T> = { [group: string]: T[] };

/**
 * Groups array elements by the key `groupFunc` returns, keeping their order within each group.
 *
 * @typeParam T - The element type.
 * @param arr - The elements to group.
 * @param groupFunc - Returns the group key of an element.
 * @returns An object that maps each key to its elements. Keys keep the order in which they first
 * appear, except array-index keys (canonical integers from `"0"` up to `"4294967294"`), which
 * JavaScript lists first, in ascending order. Keys that name an `Object.prototype` member, such as
 * `constructor` or `toString`, are not supported: grouping by one throws a `TypeError`.
 */
export function groupBy<T>(arr: Array<T>, groupFunc: (val: T) => string): Groups<T> {
  const initialGroups: Groups<T> = {};
  return arr.reduce(function (acc, curr) {
    const key = groupFunc(curr);
    if (!acc[key]) {
      acc[key] = [];
    }
    acc[key].push(curr);
    return acc;
  }, initialGroups);
}
