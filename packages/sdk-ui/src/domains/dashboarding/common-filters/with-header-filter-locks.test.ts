import { filterFactory } from '@sisense/sdk-data';

import * as DM from '@/__test-helpers__/sample-ecommerce';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';

import { getLockedFilters, withHeaderFilterLocks } from './with-header-filter-locks';

const locked = filterFactory.members(DM.Commerce.Condition, ['New'], { locked: true });
const unlocked = filterFactory.members(DM.Commerce.Gender, ['Female']);

const pivot = {
  id: 'pivot-1',
  widgetType: 'pivot',
  dataOptions: { rows: [DM.Commerce.Condition] },
  allowHeaderFilters: true,
} as WidgetProps;

describe('getLockedFilters', () => {
  it("keeps the locked filters, a locked cascading filter's levels included", () => {
    const cascading = filterFactory.cascading(
      [
        filterFactory.members(DM.Commerce.AgeRange, ['0-18']),
        filterFactory.members(DM.Category.Category, ['Cameras']),
      ],
      { locked: true },
    );

    const result = getLockedFilters([locked, unlocked, cascading]);

    expect(result.map((filter) => filter.attribute.name)).toEqual([
      DM.Commerce.Condition.name,
      DM.Commerce.AgeRange.name,
      DM.Category.Category.name,
    ]);
  });

  it('returns none without a locked filter', () => {
    expect(getLockedFilters([unlocked])).toEqual([]);
  });
});

describe('withHeaderFilterLocks', () => {
  it('gives a pivot with header filters the locked dashboard filters outside edit mode', () => {
    expect(withHeaderFilterLocks([locked], false)(pivot)).toEqual({
      ...pivot,
      lockedFilters: [locked],
    });
  });

  it('leaves the pivot editable in edit mode', () => {
    expect(withHeaderFilterLocks([locked], true)(pivot)).toBe(pivot);
  });

  it('leaves the pivot as it is without a locked dashboard filter', () => {
    expect(withHeaderFilterLocks([], false)(pivot)).toBe(pivot);
  });

  it('keeps the locked filters the host set', () => {
    const own = { ...pivot, lockedFilters: [] } as WidgetProps;

    expect(withHeaderFilterLocks([locked], false)(own)).toBe(own);
  });

  it('leaves a pivot without header filters and any other widget as they are', () => {
    const withoutHeaderFilters = { ...pivot, allowHeaderFilters: false } as WidgetProps;
    const chart = { id: 'chart-1', widgetType: 'chart', chartType: 'column' } as WidgetProps;

    expect(withHeaderFilterLocks([locked], false)(withoutHeaderFilters)).toBe(withoutHeaderFilters);
    expect(withHeaderFilterLocks([locked], false)(chart)).toBe(chart);
  });
});
