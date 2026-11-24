/** Own enumerable string-keyed fields of a container, for reading one back by name. */
type PlainFields = Record<string, unknown>;

/** A value made plain, with the path of every leaf that had to be dropped to make it so. */
export interface PlainDataResult<T> {
  /** The value with every non-plain leaf removed, or `undefined` when the value itself is one. */
  readonly value: T;
  /** Dot/bracket paths of the dropped leaves, in traversal order. */
  readonly droppedPaths: readonly string[];
}

/**
 * Whether a value is a leaf all three serializers carry as it is. A non-finite number — `NaN`,
 * `Infinity`, `-Infinity` — is not one: `JSON.stringify` writes it as `null`, so it is dropped by
 * its path like every other value JSON loses.
 *
 * `undefined` is a leaf, and it is kept as an OBJECT FIELD only, where the three agree in effect:
 * `JSON.stringify` omits such a field and the projection that builds a metadata entry
 * (`toFrozenPlainData`) drops it before the entry exists, so the entry and its round trip hold the
 * same fields and this boundary has nothing to warn about. An ARRAY ELEMENT is the other case:
 * nothing drops it before the entry, and `JSON.stringify` writes it as `null` in place, so the
 * array branch of `toPlainData` drops it by its path like any other value JSON changes.
 *
 * @param value - The value to classify.
 * @returns True for `null`, `undefined`, a string, a finite number or a boolean.
 */
const isPlainLeaf = (value: unknown): boolean =>
  value === null ||
  value === undefined ||
  typeof value === 'string' ||
  Number.isFinite(value) ||
  typeof value === 'boolean';

/**
 * Whether a value is an object the three serializers all turn into the same plain object: a plain
 * object literal, an instance of a class, an object with a null prototype. Each of them carries
 * own enumerable string-keyed fields and nothing else, so each is a container to copy, not a leaf
 * to drop. A built-in with its own tag — a `Date`, a `Map`, a `Set`, a `RegExp`, a typed array —
 * is not one of them, and neither is an object that renames its tag with `Symbol.toStringTag`.
 *
 * @param value - The value to classify.
 * @returns True when the value is a container whose fields are copied.
 */
const isCopiedContainer = (value: unknown): boolean =>
  Object.prototype.toString.call(value) === '[object Object]';

/**
 * Whether a value is neither a plain leaf, an array nor a copied container, so it cannot be kept.
 *
 * @param value - The value to classify.
 * @returns True when the value has to be dropped.
 */
const isDropped = (value: unknown): boolean =>
  !isPlainLeaf(value) && !Array.isArray(value) && !isCopiedContainer(value);

/**
 * Whether a child of a container has to be dropped: it is not plain data, or it is a container
 * that is already on the path being walked, which makes it a cycle `structuredClone` would carry
 * but this traversal cannot follow.
 *
 * @param value - The child to classify.
 * @param visiting - Containers on the path from the root to the child's holder.
 * @returns True when the child has to be dropped.
 */
const isDroppedChild = (value: unknown, visiting: WeakSet<object>): boolean =>
  isDropped(value) || (typeof value === 'object' && value !== null && visiting.has(value));

/**
 * Whether an element of an array has to be dropped: everything that drops a child of a container,
 * plus `undefined`, which `JSON.stringify` writes as `null` in an array while `structuredClone`
 * carries it — the one place the three serializers part over it. A field holding `undefined` is
 * not this case and is kept, for the reason `isPlainLeaf` gives.
 *
 * @param value - The element to classify.
 * @param visiting - Containers on the path from the root to the element's array.
 * @returns True when the element has to be dropped.
 */
const isDroppedElement = (value: unknown, visiting: WeakSet<object>): boolean =>
  value === undefined || isDroppedChild(value, visiting);

/**
 * Makes a value plain data, carrying the containers already on the path from the root so that a
 * reference back to one of them is dropped instead of followed.
 *
 * @param value - The value to make plain.
 * @param path - Path of the value, for the dropped paths it reports.
 * @param visiting - Containers on the path from the root to this value's holder.
 * @returns The plain value and the paths of the leaves dropped from it.
 */
const toPlainData = <T>(value: T, path: string, visiting: WeakSet<object>): PlainDataResult<T> => {
  if (isPlainLeaf(value)) {
    return { value, droppedPaths: [] };
  }

  if (Array.isArray(value)) {
    const droppedPaths: string[] = [];
    visiting.add(value);
    const kept = value.flatMap((element: unknown, index) => {
      const elementPath = `${path}[${index}]`;
      if (isDroppedElement(element, visiting)) {
        droppedPaths.push(elementPath);
        return [];
      }
      const plainElement = toPlainData(element, elementPath, visiting);
      droppedPaths.push(...plainElement.droppedPaths);
      return [plainElement.value];
    });
    visiting.delete(value);
    // Identity, not an empty `droppedPaths`: a class instance inside the array is recast into a
    // plain object with nothing dropped, and returning the original array would undo that.
    const unchanged =
      kept.length === value.length && kept.every((element, index) => element === value[index]);
    return unchanged ? { value, droppedPaths } : { value: kept as T, droppedPaths };
  }

  if (isCopiedContainer(value)) {
    const container = value as object;
    const droppedPaths: string[] = Object.getOwnPropertySymbols(container)
      .filter((symbol) => Object.propertyIsEnumerable.call(container, symbol))
      .map((symbol) => `${path}[${String(symbol)}]`);
    visiting.add(container);
    const entries = Object.entries(container).flatMap(([field, fieldValue]) => {
      const fieldPath = `${path}.${field}`;
      if (isDroppedChild(fieldValue, visiting)) {
        droppedPaths.push(fieldPath);
        return [];
      }
      const plainField = toPlainData(fieldValue, fieldPath, visiting);
      droppedPaths.push(...plainField.droppedPaths);
      return [[field, plainField.value] as const];
    });
    visiting.delete(container);
    // The original only when nothing was dropped, no field was recast, and the container is a
    // plain object literal already: a class instance and a null-prototype object are what every
    // serializer recasts, so they are rebuilt even with an empty `droppedPaths`.
    const unchanged =
      droppedPaths.length === 0 &&
      Object.getPrototypeOf(container) === Object.prototype &&
      entries.every(([field, fieldValue]) => fieldValue === (container as PlainFields)[field]);
    return unchanged
      ? { value, droppedPaths }
      : { value: Object.fromEntries(entries) as T, droppedPaths };
  }

  // A value that is not plain data and has no holder to report it: it reports its own path.
  return { value: undefined as T, droppedPaths: [path] };
};

/**
 * Makes a value plain data, by what the three serializers a host may put it through —
 * `JSON.stringify`, `structuredClone` and `postMessage` — agree on:
 *
 * - what all three carry unchanged is kept: a string, a finite number, a boolean, `null`, and an
 *   array of them. `undefined` is kept as an object FIELD, where the three agree in effect:
 *   `JSON.stringify` omits such a field and the projection that builds a metadata entry drops it
 *   before the entry exists, so the entry and its round trip hold the same fields. An `undefined`
 *   array ELEMENT is dropped with its path instead, because nothing drops it before the entry and
 *   `JSON.stringify` writes it as `null` in place;
 * - what all three turn into the same plain object is kept in that form: any object tagged
 *   `[object Object]` — an object literal, an instance of a class, an object with a null prototype
 *   — has its own enumerable string-keyed fields copied into a fresh plain object, recursively and
 *   without a warning, so a slot declared as a class keeps its place and its neighbours;
 * - what they lose, change differently or refuse is dropped with its path: a function, a symbol,
 *   an enumerable symbol-keyed property, a non-finite number — `NaN`, `Infinity`, `-Infinity`,
 *   which `JSON.stringify` writes as `null` — an `undefined` array element, which it writes as
 *   `null` in place too, a `Date` (an ISO string to one serializer, a `Date` to another), a `Map`,
 *   a `Set`, a `RegExp`, a typed array. An array element that has to be dropped is removed, not
 *   replaced: the elements after it move up one position, and the warning names the path of the
 *   element that went. A hole in a sparse array closes the same way, with no path to report, since
 *   the three serializers disagree on a hole as they do on a `Date`.
 *
 * A value that is not plain data itself is dropped whole: the result is `undefined` with the
 * value's own path reported. A reference back to a container the traversal is already inside is
 * dropped by its path too, so a cyclic manifest costs a warning rather than a stack overflow; a
 * container referenced twice without a cycle is still walked both times.
 *
 * It copies only what it has to: a value already in the form every serializer would give it comes
 * back as the same object, so a caller can keep what it had. An empty `droppedPaths` does not mean
 * that, since recasting a class instance drops nothing — compare the value by identity.
 *
 * @param value - The value to make plain.
 * @param path - Path of the value, for the dropped paths it reports.
 * @returns The plain value and the paths of the leaves dropped from it.
 */
export const asPlainData = <T>(value: T, path: string): PlainDataResult<T> =>
  toPlainData(value, path, new WeakSet<object>());
