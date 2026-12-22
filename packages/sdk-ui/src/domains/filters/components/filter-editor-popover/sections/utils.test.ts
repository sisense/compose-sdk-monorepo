import type { Filter, MembersFilter } from '@sisense/sdk-data';
import { createFilterFromJaql, filterFactory } from '@sisense/sdk-data';
import { describe, expect, it } from 'vitest';

import * as DM from '@/__test-helpers__/sample-ecommerce';

import {
  createIncludeMembersFilter,
  getConfigWithUpdatedDeactivated,
  getDeactivatedMembers,
  getMembersWithDeactivated,
  getMembersWithoutDeactivated,
  withMembersLimitedToSelectionMode,
} from './utils.js';

/**
 * Builds a members filter from JAQL the way a dashboard filter arrives. Members are kept verbatim,
 * so numeric JAQL members stay numbers at runtime despite the `string[]` type.
 */
function createMembersFilterFromJaql(members: unknown[], deactivated?: unknown[]): Filter {
  return createFilterFromJaql({
    title: 'Revenue',
    dim: '[Commerce.Revenue]',
    datatype: 'numeric',
    filter: deactivated
      ? {
          members: [...members, ...deactivated],
          filter: { turnedOff: true, exclude: { members: deactivated } },
        }
      : { members },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- raw dashboard filter JAQL has no public type
  } as any);
}

describe('filter-editor-popover sections utils', () => {
  describe('getMembersWithDeactivated', () => {
    it('returns numeric JAQL members as strings', () => {
      const filter = createMembersFilterFromJaql([4, 18]);

      // guards the premise: the filter really does hold numbers
      expect((filter as unknown as { members: unknown[] }).members).toEqual([4, 18]);
      expect(getMembersWithDeactivated(filter)).toEqual(['4', '18']);
    });

    it('leaves string members untouched', () => {
      expect(getMembersWithDeactivated(createMembersFilterFromJaql(['0-18']))).toEqual(['0-18']);
    });
  });

  describe('getDeactivatedMembers', () => {
    it('returns numeric deactivated JAQL members as strings', () => {
      expect(getDeactivatedMembers(createMembersFilterFromJaql([4], [18]))).toEqual(['18']);
    });

    it('returns an empty array for a members filter with no deactivated members', () => {
      expect(getDeactivatedMembers(createMembersFilterFromJaql(['0-18']))).toEqual([]);
    });

    it('returns an empty array for a filter that is not a members filter', () => {
      expect(getDeactivatedMembers(filterFactory.contains(DM.Commerce.AgeRange, '1'))).toEqual([]);
    });
  });

  it('excludes numeric deactivated members from the written-back members', () => {
    const filter = createMembersFilterFromJaql([4], [18]);

    expect(getMembersWithoutDeactivated(filter, ['4', '18'])).toEqual(['4']);
  });

  it('keeps numeric deactivated members that are still selected', () => {
    const filter = createMembersFilterFromJaql([4], [18]);

    expect(getConfigWithUpdatedDeactivated(filter, ['4', '18'])).toMatchObject({
      deactivatedMembers: ['18'],
    });
  });
});

describe('withMembersLimitedToSelectionMode', () => {
  it('should keep every member when multi-selection is enabled', () => {
    const members = ['2013-11-12T00:00:00', '2013-11-04T00:00:00'];

    expect(withMembersLimitedToSelectionMode(members, true)).toEqual(members);
  });

  it('should keep only the earliest member when multi-selection is disabled', () => {
    expect(
      withMembersLimitedToSelectionMode(
        ['2013-11-12T00:00:00', '2013-11-04T00:00:00', '2013-11-08T00:00:00'],
        false,
      ),
    ).toEqual(['2013-11-04T00:00:00']);
  });

  it('should not mutate the given members', () => {
    const members = ['2013-11-12T00:00:00', '2013-11-04T00:00:00'];

    withMembersLimitedToSelectionMode(members, false);

    expect(members).toEqual(['2013-11-12T00:00:00', '2013-11-04T00:00:00']);
  });

  it('should pass empty and single-member selections through unchanged', () => {
    expect(withMembersLimitedToSelectionMode([], false)).toEqual([]);
    expect(withMembersLimitedToSelectionMode(['2013-11-04T00:00:00'], false)).toEqual([
      '2013-11-04T00:00:00',
    ]);
  });
});

describe('createIncludeMembersFilter', () => {
  const config = { guid: 'kept', excludeMembers: true };

  it('builds an include filter of the members, keeping the config', () => {
    const filter = createIncludeMembersFilter(
      DM.Commerce.Condition,
      ['New'],
      config,
    ) as MembersFilter;

    expect(filter?.members).toEqual(['New']);
    expect(filter?.config).toEqual(
      expect.objectContaining({ guid: 'kept', excludeMembers: false }),
    );
  });

  it('returns null for an empty selection by default', () => {
    expect(createIncludeMembersFilter(DM.Commerce.Condition, [], config)).toBeNull();
  });

  it('keeps a selection of deactivated members only', () => {
    const filter = createIncludeMembersFilter(DM.Commerce.Condition, [], {
      deactivatedMembers: ['Used'],
    }) as MembersFilter;

    expect(filter?.config.deactivatedMembers).toEqual(['Used']);
  });

  it('builds an "Include all" filter for an empty selection when asked to', () => {
    const filter = createIncludeMembersFilter(
      DM.Commerce.Condition,
      [],
      config,
      true,
    ) as MembersFilter;

    expect(filter?.members).toEqual([]);
    expect(filter?.config.guid).toBe('kept');
  });
});
