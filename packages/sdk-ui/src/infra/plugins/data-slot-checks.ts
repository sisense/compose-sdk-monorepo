import camelCase from 'lodash-es/camelCase';

import { isValidCondition } from '@/domains/widgets/widget-definitions';

/**
 * Data slot names that hosts treat specially for every widget type (a system panel, and the panel
 * that switches on member colors). A plugin's data slot must not use them (exact, case-sensitive
 * match).
 */
export const RESERVED_DATA_SLOT_NAMES: readonly string[] = ['filters', 'color'];

/**
 * A data slot as read from a plugin manifest, which may come from untyped code: every field is
 * unknown until checked.
 */
export type UncheckedDataSlot = {
  readonly name?: unknown;
  readonly displayName?: unknown;
  readonly maxItems?: unknown;
  readonly visibleWhen?: unknown;
};

/**
 * A problem found in one data slot of a plugin.
 */
export type DataSlotProblem = {
  /** The data slot's `name` as declared (may be missing or not a string). */
  readonly slotName: unknown;
  /** What is wrong, phrased to follow `data slot "<name>"`. */
  readonly message: string;
};

/**
 * Checks one data slot against the whole slot list; returns a message or `undefined`. `index` is the
 * slot's position in `slots`, so a slot object listed twice is checked at each position.
 */
type DataSlotCheck = (
  slot: UncheckedDataSlot,
  slots?: readonly UncheckedDataSlot[],
  index?: number,
) => string | undefined;

/**
 * Flags a `maxItems` that is present but not a whole number of at least 1.
 *
 * @param slot - The data slot to check.
 * @returns The problem message, or `undefined` when the slot follows the rule.
 */
export const checkMaxItems: DataSlotCheck = (slot) =>
  slot.maxItems === undefined ||
  (typeof slot.maxItems === 'number' && Number.isInteger(slot.maxItems) && slot.maxItems >= 1)
    ? undefined
    : `has maxItems ${JSON.stringify(
        slot.maxItems,
      )}; maxItems must be a whole number of at least 1.`;

/**
 * Flags a name that is not camelCase; saved widgets load the slot's items under the camelCase form.
 *
 * @param slot - The data slot to check.
 * @returns The problem message, or `undefined` when the slot follows the rule.
 */
export const checkCamelCaseName: DataSlotCheck = (slot) =>
  typeof slot.name !== 'string' || camelCase(slot.name) === slot.name
    ? undefined
    : `has a name that is not camelCase; saved widgets load its items under "${camelCase(
        slot.name,
      )}".`;

/**
 * Flags a name whose saved key, `camelCase(name)`, is reserved by hosts (see
 * `RESERVED_DATA_SLOT_NAMES`), so `Filters` is flagged as well as `filters`.
 *
 * @param slot - The data slot to check.
 * @returns The problem message, or `undefined` when the slot follows the rule.
 */
export const checkReservedName: DataSlotCheck = (slot) =>
  typeof slot.name === 'string' && RESERVED_DATA_SLOT_NAMES.includes(camelCase(slot.name))
    ? 'has a name reserved by hosts; choose another name.'
    : undefined;

/**
 * Whether a slot's items are saved under a key: it has a string name whose camelCase form is not
 * `filters`. Saving a widget skips the `filters` key, so such a slot's items are not saved.
 *
 * @param slot - The data slot to check.
 * @returns `true` when the slot's items are saved under `camelCase(slot.name)`.
 */
const hasSavedKey = (
  slot: UncheckedDataSlot,
): slot is UncheckedDataSlot & { readonly name: string } =>
  typeof slot.name === 'string' && camelCase(slot.name) !== 'filters';

/**
 * Flags a name whose camelCase form equals that of an earlier slot: saved widgets load the items of
 * both slots under the same key. The first slot with a key stays clean; each later one is flagged
 * and names the earlier slot.
 *
 * A slot whose camelCase name is `filters` is skipped on both sides: saving a widget skips that
 * key, so the slot holds no saved key (`checkReservedName` flags it instead).
 *
 * @param slot - The data slot to check.
 * @param slots - Every data slot of the list, including `slot`.
 * @param index - The position of `slot` in `slots`; defaults to its first position.
 * @returns The problem message, or `undefined` when the slot follows the rule.
 */
export const checkUniqueName: DataSlotCheck = (slot, slots = [], index = slots.indexOf(slot)) => {
  if (!hasSavedKey(slot)) return undefined;
  const key = camelCase(slot.name);
  const earlierSlots = slots.slice(0, Math.max(index, 0));
  const earlier = earlierSlots.find((other) => hasSavedKey(other) && camelCase(other.name) === key);
  return earlier
    ? `has the same saved key "${key}" as data slot "${String(
        earlier.name,
      )}"; saved widgets keep the items of only one of them.`
    : undefined;
};

/**
 * Flags a display name equal to the name of another slot.
 *
 * @param slot - The data slot to check.
 * @param slots - Every data slot of the list, including `slot`.
 * @returns The problem message, or `undefined` when the slot follows the rule.
 */
export const checkDisplayName: DataSlotCheck = (slot, slots) =>
  typeof slot.displayName === 'string' &&
  (slots ?? []).some((other) => other !== slot && other.name === slot.displayName)
    ? `has the displayName "${slot.displayName}", which is the name of another data slot; a host may apply that slot's color settings to the wrong slot.`
    : undefined;

/**
 * Flags a `visibleWhen` the SDK cannot read; such a slot is always shown.
 *
 * @param slot - The data slot to check.
 * @returns The problem message, or `undefined` when the slot follows the rule.
 */
export const checkVisibleWhen: DataSlotCheck = (slot) =>
  slot.visibleWhen === undefined || isValidCondition(slot.visibleWhen)
    ? undefined
    : 'has a visibleWhen condition the SDK cannot read; the slot is always shown.';

const DATA_SLOT_CHECKS: readonly DataSlotCheck[] = [
  checkMaxItems,
  checkCamelCaseName,
  checkReservedName,
  checkUniqueName,
  checkDisplayName,
  checkVisibleWhen,
];

const isSlotObject = (value: unknown): value is UncheckedDataSlot =>
  typeof value === 'object' && value !== null;

/**
 * Finds the problems in a plugin's data slot list, one per broken rule per slot, in slot order.
 * Anything that is not a list of objects is ignored rather than rejected.
 *
 * @param inputs - The `dataPanel.config.inputs` of a plugin manifest, unchecked.
 * @returns The problems found; empty when the list follows every rule.
 */
export const findDataSlotProblems = (inputs: unknown): readonly DataSlotProblem[] => {
  if (!Array.isArray(inputs)) return [];
  const slots = inputs.filter(isSlotObject);
  return slots.flatMap((slot, index) =>
    DATA_SLOT_CHECKS.map((check) => check(slot, slots, index))
      .filter((message): message is string => message !== undefined)
      .map((message) => ({ slotName: slot.name, message })),
  );
};
