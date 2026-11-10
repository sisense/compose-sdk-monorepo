import { filterFactory, isMembersFilter, parseComposeCodeToFunctionCall } from '@sisense/sdk-data';
import { describe, expect, it } from 'vitest';

import * as DM from '@/__test-helpers__/sample-ecommerce';

import { withLevelsBelowCleared } from './cascading-levels.js';

const gender = filterFactory.members(DM.Commerce.Gender, ['Female'], { guid: 'gender' });
const ageRange = filterFactory.members(DM.Commerce.AgeRange, ['0-18', '19-24'], {
  guid: 'age',
  enableMultiSelection: false,
  excludeMembers: true,
  deactivatedMembers: ['19-24'],
  locked: true,
});
const condition = filterFactory.members(DM.Commerce.Condition, ['New'], { guid: 'condition' });
const cost = filterFactory.greaterThan(DM.Commerce.Cost, 10);

describe('withLevelsBelowCleared', () => {
  it('keeps the changed level and the levels above it', () => {
    const [top, middle] = withLevelsBelowCleared(1)([gender, ageRange, condition]);

    expect(top).toBe(gender);
    expect(middle).toBe(ageRange);
  });

  it('clears only the selected members of the members levels below', () => {
    const [, middle, bottom] = withLevelsBelowCleared(0)([gender, ageRange, condition]);

    expect(isMembersFilter(middle) && middle.members).toEqual([]);
    expect(middle.config).toEqual(ageRange.config);
    expect(isMembersFilter(bottom) && bottom.members).toEqual([]);
    expect(bottom.config).toEqual(condition.config);
  });

  it('gives a cleared level compose code without its old members', () => {
    const [, middle] = withLevelsBelowCleared(0)([gender, ageRange]);

    const call = parseComposeCodeToFunctionCall(middle.composeCode ?? '');
    expect(call.function).toBe('filterFactory.members');
    expect(call.args[1]).toEqual([]);
  });

  it('keeps a level below that is not a members filter as is', () => {
    const [, , bottom] = withLevelsBelowCleared(0)([gender, ageRange, cost]);

    expect(bottom).toBe(cost);
  });

  it('leaves the source levels untouched', () => {
    const levels = [gender, ageRange];

    withLevelsBelowCleared(0)(levels);

    expect(levels).toEqual([gender, ageRange]);
    expect(isMembersFilter(ageRange) && ageRange.members).toEqual(['0-18', '19-24']);
  });
});
