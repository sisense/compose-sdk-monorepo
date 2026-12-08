// Update with the correct path
import type { Filter, FilterJaql } from '@sisense/sdk-data';
import {
  createFilterFromJaql,
  filterFactory,
  getFilterListAndRelationsJaql,
  isCascadingFilter,
} from '@sisense/sdk-data';

import * as DM from '@/__test-helpers__/sample-ecommerce';
import { cloneFilterAndSetCollapsed } from '@/domains/filters/shared/filter-tile-collapsed';

import { isFiltersChanged, isRelationsChanged } from './filters-comparator';

describe('isFiltersChanged', () => {
  const someFilter = filterFactory.greaterThan(DM.Commerce.Revenue, 1000);
  const someAnotherFilter = filterFactory.lessThan(DM.Commerce.Revenue, 1000);
  const someAnotherFilterUpdated = filterFactory.lessThan(DM.Commerce.Revenue, 100);

  it('should return false for two undefined filters', () => {
    expect(isFiltersChanged(undefined, undefined)).toBe(false);
  });

  it('should return true if one filter is undefined and the other is not', () => {
    const prevFilters = undefined;
    const newFilters: Filter[] = [someFilter];
    expect(isFiltersChanged(prevFilters, newFilters)).toBe(true);
  });

  it('should return true if the length of filters is different', () => {
    const prevFilters: Filter[] = [someFilter];
    const newFilters: Filter[] = [someFilter, someAnotherFilter];
    expect(isFiltersChanged(prevFilters, newFilters)).toBe(true);
  });

  it('should return false if both filters are empty', () => {
    expect(isFiltersChanged([], [])).toBe(false);
  });

  it('should return true if filters have changed', () => {
    const prevFilters: Filter[] = [someFilter];
    const newFilters: Filter[] = [someAnotherFilter];
    expect(isFiltersChanged(prevFilters, newFilters)).toBe(true);
  });

  it('should return false if filters have not changed', () => {
    const prevFilters: Filter[] = [someFilter, someAnotherFilter];
    const newFilters: Filter[] = [someFilter, someAnotherFilter];
    expect(isFiltersChanged(prevFilters, newFilters)).toBe(false);
  });

  it('should return true if filters have switched ordering', () => {
    const prevFilters: Filter[] = [someFilter, someAnotherFilter];
    const newFilters: Filter[] = [someAnotherFilter, someFilter];
    expect(isFiltersChanged(prevFilters, newFilters)).toBe(true);
  });

  it('should return true if filters have changed slightly', () => {
    const prevFilters: Filter[] = [someFilter, someAnotherFilter];
    const newFilters: Filter[] = [someFilter, someAnotherFilterUpdated];
    expect(isFiltersChanged(prevFilters, newFilters)).toBe(true);
  });

  it('should return false if only the tile expand state has changed', () => {
    const fusionFilter = createFilterFromJaql(
      {
        dim: '[Commerce.Gender]',
        table: 'Commerce',
        column: 'Gender',
        datatype: 'text',
        title: 'Gender',
        filter: { members: ['Male'] },
        collapsed: true,
      },
      'gender-filter',
    );
    const cascadingFilter = filterFactory.cascading([fusionFilter], { guid: 'cascading' });
    const expandedCascadingFilter = filterFactory.cascading(
      [cloneFilterAndSetCollapsed(fusionFilter, false)],
      { guid: 'cascading' },
    );

    expect(
      isFiltersChanged([fusionFilter], [cloneFilterAndSetCollapsed(fusionFilter, false)]),
    ).toBe(false);
    expect(isFiltersChanged([cascadingFilter], [expandedCascadingFilter])).toBe(false);
  });

  it('should compare cascading filters by their levels with the root config applied', () => {
    const levels = [
      filterFactory.members(DM.Category.Category, ['Calculators']),
      filterFactory.members(DM.Commerce.Gender, ['Female']),
    ];
    const lockedCascadingFilter = filterFactory.cascading(levels, {
      guid: 'cascading',
      disabled: false,
      locked: true,
    });
    if (!isCascadingFilter(lockedCascadingFilter)) {
      throw new Error('filterFactory.cascading did not return a cascading filter');
    }
    // The cascading tile rebuilds the filter from its levels after a level changes
    const rebuiltCascadingFilter = filterFactory.cascading(
      lockedCascadingFilter.filters,
      lockedCascadingFilter.config,
    );
    const unlockedCascadingFilter = filterFactory.cascading(levels, {
      guid: 'cascading',
      disabled: false,
      locked: false,
    });

    expect(isFiltersChanged([lockedCascadingFilter], [rebuiltCascadingFilter])).toBe(false);
    expect(isFiltersChanged([lockedCascadingFilter], [unlockedCascadingFilter])).toBe(true);
  });

  it('should return false for filters rebuilt from JAQL that differs only in the tile expand state', () => {
    const jaql: FilterJaql = {
      dim: '[Commerce.Gender]',
      table: 'Commerce',
      column: 'Gender',
      datatype: 'text',
      title: 'Gender',
      filter: { members: ['Male'] },
    };

    expect(
      isFiltersChanged(
        [createFilterFromJaql({ ...jaql, collapsed: true }, 'gender-filter')],
        [createFilterFromJaql({ ...jaql, collapsed: false }, 'gender-filter')],
      ),
    ).toBe(false);
  });
});

describe('isRelationsChanged', () => {
  const someFilter = filterFactory.greaterThan(DM.Commerce.Revenue, 1000);
  const sameFilter = filterFactory.greaterThan(DM.Commerce.Revenue, 1000);
  const differentFilter = filterFactory.between(DM.Commerce.Revenue, 100, 500);
  const someAnotherFilter = filterFactory.lessThan(DM.Commerce.Revenue, 10000);

  const andRelation = filterFactory.logic.and(someFilter, someAnotherFilter);
  const orRelation = filterFactory.logic.or(someFilter, andRelation);
  const differentOrRelation = filterFactory.logic.or(differentFilter, andRelation);
  const sameOrRelation = filterFactory.logic.or(sameFilter, andRelation);

  it('should return true if both relations are undefined', () => {
    expect(isRelationsChanged([], [], undefined, undefined)).toBe(false);
  });

  it('should return true if one relation is undefined and another is not', () => {
    const { filters: prevFilters, relations: prevRelations } =
      getFilterListAndRelationsJaql(orRelation);
    expect(isRelationsChanged(prevFilters, [], prevRelations, undefined)).toBe(true);
  });

  it('should return false if filters are same and relations are same', () => {
    const { filters: prevFilters, relations: prevRelations } =
      getFilterListAndRelationsJaql(orRelation);
    const { filters: newFilters, relations: newRelations } =
      getFilterListAndRelationsJaql(sameOrRelation);
    expect(isRelationsChanged(prevFilters, newFilters, prevRelations, newRelations)).toBe(false);
  });

  it('should return true if filters are different', () => {
    const { filters: prevFilters, relations: prevRelations } =
      getFilterListAndRelationsJaql(orRelation);
    const { filters: newFilters, relations: newRelations } =
      getFilterListAndRelationsJaql(differentOrRelation);
    expect(isRelationsChanged(prevFilters, newFilters, prevRelations, newRelations)).toBe(true);
  });

  it('should return true if operators are different', () => {
    const { filters: prevFilters, relations: prevRelations } =
      getFilterListAndRelationsJaql(andRelation);
    const { filters: newFilters, relations: newRelations } = getFilterListAndRelationsJaql(
      filterFactory.logic.or(someFilter, someAnotherFilter),
    );
    expect(isRelationsChanged(prevFilters, newFilters, prevRelations, newRelations)).toBe(true);
  });

  it('should return true if structure is different', () => {
    const { filters: prevFilters, relations: prevRelations } =
      getFilterListAndRelationsJaql(orRelation);
    const { filters: newFilters, relations: newRelations } = getFilterListAndRelationsJaql(
      filterFactory.logic.or(someFilter, someAnotherFilter),
    );
    expect(isRelationsChanged(prevFilters, newFilters, prevRelations, newRelations)).toBe(true);
  });

  it('should return false if nodes are swapped, but logical structure is the same', () => {
    const { filters: prevFilters, relations: prevRelations } =
      getFilterListAndRelationsJaql(orRelation);
    const { filters: newFilters, relations: newRelations } = getFilterListAndRelationsJaql(
      filterFactory.logic.or(andRelation, someFilter),
    );
    expect(isRelationsChanged(prevFilters, newFilters, prevRelations, newRelations)).toBe(false);
  });
});
