/**
 * Freezes a value and everything it reaches, in place.
 *
 * The schemas this entry serves are shared: the same object answers every caller, so a caller that
 * changed one in place would change it for every later caller in the process. Freezing turns that
 * into a loud failure (a `TypeError` in strict mode) instead of a silent one; a caller that needs
 * a different schema clones it first.
 *
 * Idempotent: an already frozen object is taken as deeply frozen and is not walked again, which
 * holds for everything this module freezes and keeps a shared sub-schema from being re-walked on
 * every call.
 *
 * @param value - The value to freeze.
 * @returns The same value, deeply frozen.
 */
export const deepFreeze = <T>(value: T): T => {
  if (typeof value !== 'object' || value === null) return value;
  if (Object.isFrozen(value)) return value;
  Object.freeze(value);
  Object.values(value).forEach(deepFreeze);
  return value;
};
