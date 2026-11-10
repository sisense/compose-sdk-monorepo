import { describe, expect, it } from 'vitest';

import {
  checkCamelCaseName,
  checkDisplayName,
  checkMaxItems,
  checkReservedName,
  checkUniqueName,
  checkVisibleWhen,
  findDataSlotProblems,
  RESERVED_DATA_SLOT_NAMES,
} from './data-slot-checks';

describe('data slot checks', () => {
  describe('checkMaxItems', () => {
    it.each([undefined, 1, 5])('accepts maxItems %j', (maxItems) => {
      expect(checkMaxItems({ maxItems }, [])).toBeUndefined();
    });

    it.each([0, -1, 1.5, NaN, '3', null])('flags maxItems %j', (maxItems) => {
      expect(checkMaxItems({ maxItems }, [])).toContain('maxItems must be a whole number');
    });
  });

  describe('checkCamelCaseName', () => {
    it.each(['breakBy', 'x', 'value2'])('accepts %j', (name) => {
      expect(checkCamelCaseName({ name }, [])).toBeUndefined();
    });

    it.each([
      ['break-by', 'breakBy'],
      ['Size', 'size'],
      ['my slot', 'mySlot'],
    ])('flags %j and names its camelCase form', (name, expected) => {
      expect(checkCamelCaseName({ name }, [])).toContain(`"${expected}"`);
    });

    it('ignores a name that is not a string', () => {
      expect(checkCamelCaseName({ name: 42 }, [])).toBeUndefined();
    });
  });

  describe('checkReservedName', () => {
    it.each([...RESERVED_DATA_SLOT_NAMES])('flags the reserved name %j', (name) => {
      expect(checkReservedName({ name }, [])).toContain('reserved by hosts');
    });

    it.each(['Filters', 'Color', 'Filters ', 'color'])(
      'matches reserved names by saved key, the camelCase form, and flags %j',
      (name) => {
        expect(checkReservedName({ name }, [])).toContain('reserved by hosts');
      },
    );

    it.each(['category', 'value', 'series', 'colorBy'])('accepts %j', (name) => {
      expect(checkReservedName({ name }, [])).toBeUndefined();
    });
  });

  describe('checkUniqueName', () => {
    it('flags an exact duplicate and names the earlier slot', () => {
      const slots = [{ name: 'size' }, { name: 'size' }];
      expect(checkUniqueName(slots[0], slots)).toBeUndefined();
      expect(checkUniqueName(slots[1], slots)).toBe(
        'has the same saved key "size" as data slot "size"; saved widgets keep the items of only one of them.',
      );
    });

    it('flags names that share a camelCase form', () => {
      const slots = [{ name: 'break by' }, { name: 'breakBy' }];
      expect(checkUniqueName(slots[0], slots)).toBeUndefined();
      expect(checkUniqueName(slots[1], slots)).toBe(
        'has the same saved key "breakBy" as data slot "break by"; saved widgets keep the items of only one of them.',
      );
    });

    it('flags every slot after the first one with a key', () => {
      const slots = [{ name: 'breakBy' }, { name: 'break-by' }, { name: 'break by' }];
      expect(slots.map((slot) => checkUniqueName(slot, slots))).toEqual([
        undefined,
        expect.stringContaining('as data slot "breakBy"'),
        expect.stringContaining('as data slot "breakBy"'),
      ]);
    });

    it('accepts distinct names', () => {
      const slots = [{ name: 'category' }, { name: 'value' }];
      expect(slots.map((slot) => checkUniqueName(slot, slots))).toEqual([undefined, undefined]);
    });

    it('skips slots whose saved key is "filters", which hold no saved key', () => {
      const slots = [{ name: 'filters' }, { name: 'Filters' }, { name: 'filters' }];
      expect(slots.map((slot) => checkUniqueName(slot, slots))).toEqual([
        undefined,
        undefined,
        undefined,
      ]);
    });

    it('ignores slots whose name is not a string', () => {
      const slots = [{ name: 42 }, { name: 42 }, { name: undefined }, {}];
      expect(slots.map((slot) => checkUniqueName(slot, slots))).toEqual([
        undefined,
        undefined,
        undefined,
        undefined,
      ]);
    });
  });

  describe('checkDisplayName', () => {
    it('flags a displayName equal to another slot name', () => {
      const slots = [{ name: 'size' }, { name: 'width', displayName: 'size' }];
      expect(checkDisplayName(slots[1], slots)).toContain('name of another data slot');
    });

    it('accepts a displayName equal to its own name', () => {
      const slots = [{ name: 'size', displayName: 'size' }];
      expect(checkDisplayName(slots[0], slots)).toBeUndefined();
    });
  });

  describe('checkVisibleWhen', () => {
    it('flags a condition the SDK cannot read', () => {
      expect(checkVisibleWhen({ visibleWhen: { gt: 1 } }, [])).toContain('cannot read');
    });

    it('accepts a missing or valid condition', () => {
      expect(checkVisibleWhen({}, [])).toBeUndefined();
      expect(checkVisibleWhen({ visibleWhen: { slot: 'size', minItems: 1 } }, [])).toBeUndefined();
    });
  });

  describe('findDataSlotProblems', () => {
    it.each([undefined, {}, 'inputs', [null, 42]])('ignores malformed inputs %j', (inputs) => {
      expect(findDataSlotProblems(inputs)).toEqual([]);
    });

    it('returns nothing for a slot list that follows every rule', () => {
      expect(
        findDataSlotProblems([
          { name: 'category', displayName: 'Category', type: 'dimension', maxItems: 1 },
          { name: 'value', displayName: 'Value', type: 'measure' },
        ]),
      ).toEqual([]);
    });

    it('returns N-1 problems for N slots with one saved key', () => {
      const problems = findDataSlotProblems([
        { name: 'size', type: 'measure' },
        { name: 'size', type: 'measure' },
        { name: 'size', type: 'measure' },
      ]);

      expect(problems).toHaveLength(2);
      expect(problems.map(({ message }) => message)).toEqual([
        expect.stringContaining('same saved key "size"'),
        expect.stringContaining('same saved key "size"'),
      ]);
    });

    it('flags a slot object listed twice at its second position', () => {
      const slot = { name: 'size', type: 'measure' };

      expect(findDataSlotProblems([slot, slot])).toEqual([
        {
          slotName: 'size',
          message:
            'has the same saved key "size" as data slot "size"; saved widgets keep the items of only one of them.',
        },
      ]);
    });

    it('returns one problem per broken rule, in slot order', () => {
      const problems = findDataSlotProblems([
        { name: 'color', type: 'dimension', maxItems: 0 },
        { name: 'break-by', type: 'dimension' },
        { name: 'value', type: 'measure', displayName: 'color' },
      ]);

      expect(problems.map(({ slotName }) => slotName)).toEqual([
        'color',
        'color',
        'break-by',
        'value',
      ]);
      expect(problems.map(({ message }) => message)).toEqual([
        expect.stringContaining('maxItems'),
        expect.stringContaining('reserved by hosts'),
        expect.stringContaining('not camelCase'),
        expect.stringContaining('name of another data slot'),
      ]);
    });
  });
});
