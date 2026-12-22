/* eslint-disable vitest/expect-expect */
import { describe, vi } from 'vitest';

import {
  createCalculatedAttribute,
  DimensionalAttribute,
  DimensionalLevelAttribute,
} from '../../attributes/attributes.js';
import type { Filter, LevelAttribute } from '../../interfaces.js';
import { Sort } from '../../types.js';
import * as filterFactory from '../factory.js';
import type { ExcludeFilter } from '../filters.js';
import {
  createFilter,
  DateRangeFilter,
  MembersFilter,
  NumericFilter,
  RankingFilter,
  TextFilter,
} from '../filters.js';
import {
  createAttributeFromFilterJaql,
  createCalculatedMeasureFromFilterJaql,
  createMeasureFromFilterJaql,
  createMeasureFromRankingFilterJaql,
} from './attribute-measure-util.js';
import { createAttributeFilterFromConditionFilterJaql } from './condition-filter-util.js';
import { createFilterFromJaqlInternal } from './filter-from-jaql-util.js';
import { createGenericFilter } from './filter-from-jaql-util.js';
import type { DatetimeLevel, FilterJaqlInternal } from './types.js';
import { ConditionFilterType } from './types.js';

describe('filter-from-jaql-util', () => {
  describe('createFilterFromJaqlInternal', () => {
    const guid = 'instanceid';

    const expectEqualFilters = (actual: Filter, expected: Filter) => {
      expect(actual).toStrictEqual(expected);
      expect(actual.serialize()).toBeDefined();
    };

    describe('MembersFilter', () => {
      it('should handle include all', () => {
        const jaql = {
          table: 'Category',
          column: 'Category',
          dim: '[Category.Category]',
          datatype: 'text',
          filter: {
            explicit: true,
            multiSelection: true,
            all: true,
          },
          title: 'Category',
        };

        const filter = createFilterFromJaqlInternal(jaql, guid);
        const attribute = createAttributeFromFilterJaql(jaql);
        // empty members array is interpreted by server as all members are included
        const expectedFilter = filterFactory.members(attribute, [], { guid });
        expectEqualFilters(filter, expectedFilter);
      });

      it('should handle members text', () => {
        const jaql = {
          table: 'Category',
          column: 'Category',
          dim: '[Category.Category]',
          datatype: 'text',
          filter: {
            explicit: true,
            multiSelection: true,
            members: ['Cell Phones', 'GPS Devices'],
          },
          title: 'Category',
        };

        const filter = createFilterFromJaqlInternal(jaql, guid);
        const attribute = createAttributeFromFilterJaql(jaql);
        const expectedFilter = filterFactory.members(attribute, jaql.filter.members, { guid });
        expectEqualFilters(filter, expectedFilter);
      });

      test('should handle members datetime', () => {
        [
          {
            title: 'Years',
            table: 'Commerce',
            column: 'Date',
            dim: '[Commerce.Date (Calendar)]',
            datatype: 'datetime',
            level: 'years' as DatetimeLevel,
            filter: {
              explicit: true,
              multiSelection: true,
              members: ['2013-01-01T00:00:00', '2011-01-01T00:00:00'],
            },
          },
          {
            datasource: {
              title: 'Sample ECommerce',
              fullname: 'LocalHost/Sample ECommerce',
              id: 'localhost_aSampleIAAaECommerce',
              address: 'LocalHost',
              database: 'aSampleIAAaECommerce',
            },
            column: 'Date',
            dim: '[Commerce.Date (Calendar)]',
            datatype: 'datetime',
            level: 'years' as DatetimeLevel,
            title: 'YEARS',
            collapsed: true,
            isDashboardFilter: true,
            filter: {
              explicit: true,
              multiSelection: true,
              members: ['2013-01-01T00:00:00'],
            },
          },
        ].forEach((jaql) => {
          const filter = createFilterFromJaqlInternal(jaql, guid);
          const attribute = createAttributeFromFilterJaql(jaql);
          const expectedFilter = filterFactory.members(attribute, jaql.filter.members, { guid });
          expectEqualFilters(filter, expectedFilter);
        });
      });

      it('defaults datetime member filter attribute to descending sort when JAQL has no sort (native Sisense parity)', () => {
        const jaql = {
          title: 'Years',
          table: 'Commerce',
          column: 'Date',
          dim: '[Commerce.Date (Calendar)]',
          datatype: 'datetime',
          level: 'years' as DatetimeLevel,
          filter: {
            explicit: true,
            multiSelection: true,
            all: true,
          },
        };

        const attribute = createAttributeFromFilterJaql(jaql) as LevelAttribute;
        expect(attribute.getSort()).toBe(Sort.Descending);
      });

      it('preserves explicit ascending sort from JAQL on datetime member filters', () => {
        const jaql = {
          title: 'Years',
          table: 'Commerce',
          column: 'Date',
          dim: '[Commerce.Date (Calendar)]',
          datatype: 'datetime',
          level: 'years' as DatetimeLevel,
          sort: 'asc' as const,
          filter: {
            explicit: true,
            multiSelection: true,
            all: true,
          },
        };

        const attribute = createAttributeFromFilterJaql(jaql) as LevelAttribute;
        expect(attribute.getSort()).toBe(Sort.Ascending);
      });

      test('should handle JAQL without table name', () => {
        const jaql = {
          column: 'Category',
          dim: '[Category.Category]',
          datatype: 'text',
          filter: {
            explicit: true,
            multiSelection: true,
            members: ['Cell Phones', 'GPS Devices'],
          },
          title: 'Category',
        };

        const filter = createFilterFromJaqlInternal(jaql, guid);
        const attribute = createAttributeFromFilterJaql(jaql);
        const expectedFilter = filterFactory.members(attribute, jaql.filter.members, { guid });
        expectEqualFilters(filter, expectedFilter);
      });

      it('should handle deactivated members', () => {
        const jaql = {
          datasource: {
            title: 'Sample ECommerce',
            fullname: 'LocalHost/Sample ECommerce',
            id: 'localhost_aSampleIAAaECommerce',
            address: 'LocalHost',
            database: 'aSampleIAAaECommerce',
          },
          column: 'Country',
          dim: '[country.Country]',
          datatype: 'text',
          title: 'COUNTRY',
          collapsed: true,
          isDashboardFilter: true,
          filter: {
            explicit: true,
            multiSelection: true,
            members: ['Albania', 'Algeria', 'Angola'],
            filter: {
              turnedOff: true,
              exclude: {
                members: ['Angola'],
              },
            },
          },
        };

        const filter = createFilterFromJaqlInternal(jaql, guid);
        const attribute = createAttributeFromFilterJaql(jaql);
        const expectedFilter = filterFactory.members(attribute, ['Albania', 'Algeria'], {
          guid,
          deactivatedMembers: ['Angola'],
        });
        expectEqualFilters(filter, expectedFilter);
      });

      it('should handle empty members', () => {
        const jaql = {
          table: 'Commerce',
          column: 'Age Range',
          dim: '[Commerce.Age Range]',
          datatype: 'text',
          merged: true,
          datasource: {
            address: 'LocalHost',
            title: 'Sample ECommerce',
            id: 'localhost_aSampleIAAaECommerce',
            database: 'aSampleIAAaECommerce',
            fullname: 'localhost/Sample ECommerce',
            live: false,
          },
          firstday: 'mon',
          locale: 'en-us',
          title: 'Age Range',
          collapsed: false,
          isDashboardFilter: true,
          filter: {
            explicit: true,
            multiSelection: true,
            members: [],
          },
        };

        const filter = createFilterFromJaqlInternal(jaql, guid);
        const attribute = createAttributeFromFilterJaql(jaql);
        const expectedFilter = filterFactory.members(attribute, [], { guid });
        expectEqualFilters(filter, expectedFilter);
      });

      it('should handle exclude members', () => {
        const jaql = {
          table: 'Country',
          column: 'Country',
          datatype: 'text',
          title: 'exclude Turkey from Country',
          dim: '[Country.Country]',
          filter: {
            exclude: {
              members: ['Turkey'],
            },
          },
        };

        const filter = createFilterFromJaqlInternal(jaql, guid);
        const attribute = createAttributeFromFilterJaql(jaql);
        const expectedFilter = filterFactory.members(attribute, jaql.filter.exclude.members, {
          guid,
          excludeMembers: true,
        });
        expectEqualFilters(filter, expectedFilter);
      });
    });

    describe('EmptyFilter', () => {
      const numericJaql = (filter: FilterJaqlInternal['filter']): FilterJaqlInternal => ({
        table: 'Commerce',
        column: 'Cost',
        dim: '[Commerce.Cost]',
        datatype: 'numeric',
        filter,
        title: 'Cost',
      });

      it('should restore isEmpty on a numeric attribute from a NULL member', () => {
        const jaql = numericJaql({ members: [null] } as FilterJaqlInternal['filter']);
        const attribute = createAttributeFromFilterJaql(jaql);
        expectEqualFilters(
          createFilterFromJaqlInternal(jaql, guid),
          filterFactory.isEmpty(attribute, { guid }),
        );
      });

      it('should restore isNotEmpty on a numeric attribute from an excluded NULL member', () => {
        const jaql = numericJaql({ exclude: { members: [null] } } as FilterJaqlInternal['filter']);
        const attribute = createAttributeFromFilterJaql(jaql);
        expectEqualFilters(
          createFilterFromJaqlInternal(jaql, guid),
          filterFactory.isNotEmpty(attribute, { guid }),
        );
      });

      it('should restore the filter a numeric isEmpty/isNotEmpty emits', () => {
        const attribute = createAttributeFromFilterJaql(numericJaql(undefined));
        [
          filterFactory.isEmpty(attribute, { guid }),
          filterFactory.isNotEmpty(attribute, { guid }),
        ].forEach((original) => {
          const restored = createFilterFromJaqlInternal(
            numericJaql(original.filterJaql() as FilterJaqlInternal['filter']),
            guid,
          );
          expectEqualFilters(restored, original);
        });
      });

      it.each([
        ['turned-off members', { turnedOff: true, exclude: { members: [null] } }],
        ['a background filter', { members: [null] }],
      ])('should not turn a NULL member with %s into an empty filter', (_, nestedFilter) => {
        const jaql = numericJaql({
          members: [null],
          filter: nestedFilter,
        } as unknown as FilterJaqlInternal['filter']);
        const filter = createFilterFromJaqlInternal(jaql, guid);
        expect(filter).not.toHaveProperty('__serializable', 'EmptyFilter');
      });

      it('should not turn a NULL member on a text attribute into an empty filter', () => {
        const jaql: FilterJaqlInternal = {
          ...numericJaql({ members: [null] } as FilterJaqlInternal['filter']),
          datatype: 'text',
        };
        const filter = createFilterFromJaqlInternal(jaql, guid);
        expect(filter).not.toHaveProperty('__serializable', 'EmptyFilter');
      });
    });

    describe('NumericFilter', () => {
      test('should handle unary operator for number', () => {
        [
          { operator: ConditionFilterType.GREATER_THAN, factoryFunc: filterFactory.greaterThan },
          {
            operator: ConditionFilterType.GREATER_THAN_OR_EQUAL,
            factoryFunc: filterFactory.greaterThanOrEqual,
          },
          { operator: ConditionFilterType.EQUALS, factoryFunc: filterFactory.equals },
          { operator: ConditionFilterType.LESS_THAN, factoryFunc: filterFactory.lessThan },
          {
            operator: ConditionFilterType.LESS_THAN_OR_EQUAL,
            factoryFunc: filterFactory.lessThanOrEqual,
          },
          {
            operator: ConditionFilterType.DOESNT_EQUAL,
            factoryFunc: filterFactory.doesntEqual,
          },
        ].forEach((test) => {
          const jaql = {
            table: 'Commerce',
            column: 'Revenue',
            datatype: 'numeric',
            dim: '[Commerce.Revenue]',
            title: 'Revenue',
            filter: {
              [test.operator]: 1000,
            },
          };

          const filter = createFilterFromJaqlInternal(jaql, guid);
          const attribute = createAttributeFromFilterJaql(jaql);
          const expectedFilter = test.factoryFunc(attribute, jaql.filter[test.operator], { guid });
          expectEqualFilters(filter, expectedFilter);
        });
      });

      test('should handle unary operator for string', () => {
        [
          { operator: ConditionFilterType.EQUALS, factoryFunc: filterFactory.equals },
          { operator: ConditionFilterType.STARTS_WITH, factoryFunc: filterFactory.startsWith },
          {
            operator: ConditionFilterType.DOESNT_START_WITH,
            factoryFunc: filterFactory.doesntStartWith,
          },
          {
            operator: ConditionFilterType.ENDS_WITH,
            factoryFunc: filterFactory.endsWith,
          },
          {
            operator: ConditionFilterType.DOESNT_END_WITH,
            factoryFunc: filterFactory.doesntEndWith,
          },
          {
            operator: ConditionFilterType.CONTAINS,
            factoryFunc: filterFactory.contains,
          },
          {
            operator: ConditionFilterType.DOESNT_CONTAIN,
            factoryFunc: filterFactory.doesntContain,
          },
        ].forEach((test) => {
          const jaql = {
            table: 'Country',
            column: 'Country',
            datatype: 'text',
            dim: '[Country.Country]',
            title: 'Country',
            filter: {
              [test.operator]: 'ABC',
            },
          };

          const filter = createFilterFromJaqlInternal(jaql, guid);
          const attribute = createAttributeFromFilterJaql(jaql);
          const expectedFilter = test.factoryFunc(attribute, jaql.filter[test.operator], { guid });
          expectEqualFilters(filter, expectedFilter);
        });
      });

      test('should handle between operator', () => {
        [
          {
            table: 'Commerce',
            column: 'Revenue',
            datatype: 'numeric',
            dim: '[Commerce.Revenue]',
            title: 'Revenue',
            filter: {
              isBetween: true,
              from: 1000,
              to: 2000,
            },
          },
          // NOTE: without isBetween in filter jaql, the filter type is NUMERIC_RANGE
          // the same filterFactory.between will be used regardless of isBetween
          {
            table: 'Commerce',
            column: 'Revenue',
            datatype: 'numeric',
            dim: '[Commerce.Revenue]',
            title: 'Revenue',
            filter: {
              from: 1000,
              to: 2000,
            },
          },
        ].forEach((jaql) => {
          const filter = createFilterFromJaqlInternal(jaql, guid);
          const attribute = createAttributeFromFilterJaql(jaql);
          const expectedFilter = filterFactory.between(
            attribute,
            jaql.filter.from,
            jaql.filter.to,
            {
              guid,
            },
          );
          expectEqualFilters(filter, expectedFilter);
        });
      });

      test('should handle not between operator', () => {
        const jaql = {
          table: 'Commerce',
          column: 'Revenue',
          datatype: 'numeric',
          dim: '[Commerce.Revenue]',
          title: 'Revenue',
          filter: {
            exclude: {
              from: 1000,
              to: 2000,
            },
          },
        };

        const filter = createFilterFromJaqlInternal(jaql, guid);
        const attribute = createAttributeFromFilterJaql(jaql);
        const expectedFilter = filterFactory.exclude(
          filterFactory.between(attribute, jaql.filter.exclude.from, jaql.filter.exclude.to, {
            guid,
          }),
          undefined,
          { guid },
        );
        expectEqualFilters(
          (filter as ExcludeFilter).filter,
          (expectedFilter as ExcludeFilter).filter,
        );
        expect(filter.serialize()).toBeDefined();
        expect(filter.id).toEqual(expectedFilter.id);
      });
    });

    describe('RelativeDateFilter', () => {
      test('should handle dateRelativeFrom', () => {
        [
          {
            jaql: {
              title: 'Years',
              table: 'Commerce',
              column: 'Date',
              dim: '[Commerce.Date (Calendar)]',
              datatype: 'datetime',
              level: 'months' as DatetimeLevel,
              filter: {
                next: {
                  count: 18,
                  offset: 0,
                  anchor: '2011-01',
                },
              },
            },
            factoryFunc: filterFactory.dateRelativeFrom,
          },
        ].forEach(({ jaql, factoryFunc }) => {
          const filter = createFilterFromJaqlInternal(jaql, guid);
          const attribute = createAttributeFromFilterJaql(jaql);
          const expectedFilter = factoryFunc(
            attribute as LevelAttribute,
            jaql.filter.next.offset,
            jaql.filter.next.count,
            jaql.filter.next.anchor,
            { guid },
          );
          expectEqualFilters(filter, expectedFilter);
          expect(filter.serialize()).toBeDefined();
          expect(filter.jaql().jaql).toEqual(expectedFilter.jaql().jaql);
        });
      });

      test('should handle dateRelativeTo', () => {
        [
          {
            jaql: {
              title: 'Years',
              table: 'Commerce',
              column: 'Date',
              dim: '[Commerce.Date (Calendar)]',
              datatype: 'datetime',
              level: 'months' as DatetimeLevel,
              filter: {
                last: {
                  count: 18,
                  offset: 0,
                  anchor: '2011-01',
                },
              },
            },
            factoryFunc: filterFactory.dateRelativeTo,
          },
        ].forEach(({ jaql, factoryFunc }) => {
          const filter = createFilterFromJaqlInternal(jaql, guid);
          const attribute = createAttributeFromFilterJaql(jaql);
          const expectedFilter = factoryFunc(
            attribute as LevelAttribute,
            jaql.filter.last.offset,
            jaql.filter.last.count,
            jaql.filter.last.anchor,
            { guid },
          );
          expectEqualFilters(filter, expectedFilter);
        });
      });
    });

    describe('DateRangeFilter', () => {
      test('should handle', () => {
        const jaql = {
          title: 'Years',
          table: 'Commerce',
          column: 'Date',
          dim: '[Commerce.Date (Calendar)]',
          datatype: 'datetime',
          level: 'years' as DatetimeLevel,
          filter: {
            from: '2010-01-01',
            to: '2012-01-01',
          },
        };

        const filter = createFilterFromJaqlInternal(jaql, guid);
        const attribute = createAttributeFromFilterJaql(jaql) as LevelAttribute;
        const expectedFilter = filterFactory.dateRange(attribute, '2010-01-01', '2012-01-01', {
          guid,
        });
        expectEqualFilters(filter, expectedFilter);
        expect((filter as DateRangeFilter).from).toBeDefined();
        expect((filter as DateRangeFilter).to).toBeDefined();
        expect((filter as DateRangeFilter).level).toBeDefined();
      });

      test('should handle exclusive Before (toNotEqual), including the isAdvanced/custom envelope the backend requires', () => {
        const jaql = {
          title: 'Years',
          table: 'Commerce',
          column: 'Date',
          dim: '[Commerce.Date (Calendar)]',
          datatype: 'datetime',
          level: 'years' as DatetimeLevel,
          filter: {
            toNotEqual: '2026-09-11',
            isAdvanced: true,
            custom: true,
          },
        } as unknown as FilterJaqlInternal;

        const filter = createFilterFromJaqlInternal(jaql, guid);
        const attribute = createAttributeFromFilterJaql(jaql) as LevelAttribute;
        const expectedFilter = filterFactory.dateBefore(attribute, '2026-09-11', { guid });
        expectEqualFilters(filter, expectedFilter);
        expect(filter.filterJaql()).toStrictEqual({
          toNotEqual: '2026-09-11',
          isAdvanced: true,
          custom: true,
        });
      });

      test('should handle exclusive After (fromNotEqual), including the isAdvanced/custom envelope the backend requires', () => {
        const jaql = {
          title: 'Years',
          table: 'Commerce',
          column: 'Date',
          dim: '[Commerce.Date (Calendar)]',
          datatype: 'datetime',
          level: 'years' as DatetimeLevel,
          filter: {
            fromNotEqual: '2026-09-11',
            isAdvanced: true,
            custom: true,
          },
        } as unknown as FilterJaqlInternal;

        const filter = createFilterFromJaqlInternal(jaql, guid);
        const attribute = createAttributeFromFilterJaql(jaql) as LevelAttribute;
        const expectedFilter = filterFactory.dateAfter(attribute, '2026-09-11', { guid });
        expectEqualFilters(filter, expectedFilter);
        expect(filter.filterJaql()).toStrictEqual({
          fromNotEqual: '2026-09-11',
          isAdvanced: true,
          custom: true,
        });
      });

      test('does not confuse a numeric fromNotEqual/toNotEqual condition with a date range', () => {
        const jaql = {
          title: 'Cost',
          table: 'Commerce',
          column: 'Cost',
          dim: '[Commerce.Cost]',
          datatype: 'numeric',
          filter: {
            toNotEqual: 100,
          },
        };

        const filter = createFilterFromJaqlInternal(jaql, guid);
        expect(filter).not.toBeInstanceOf(DateRangeFilter);
      });

      test('keeps both bounds of a fromNotEqual/toNotEqual condition', () => {
        const jaql: FilterJaqlInternal = {
          title: 'Cost',
          table: 'Commerce',
          column: 'Cost',
          dim: '[Commerce.Cost]',
          datatype: 'numeric',
          // The JAQL type allows one bound at a time, but betweenNotEqual writes both.
          filter: { fromNotEqual: 1, toNotEqual: 5 } as FilterJaqlInternal['filter'],
        };

        const filter = createFilterFromJaqlInternal(jaql, guid);

        expectEqualFilters(
          filter,
          filterFactory.betweenNotEqual(createAttributeFromFilterJaql(jaql), 1, 5, { guid }),
        );
        expect(filter.jaql().jaql.filter).toEqual({ fromNotEqual: 1, toNotEqual: 5 });
      });
    });

    describe('RankingFilter', () => {
      it('should handle top', () => {
        const jaql = {
          table: 'Brand',
          column: 'Brand',
          datatype: 'text',
          title: 'Top 10 Brand by Total Revenue',
          dim: '[Brand.Brand]',
          filter: {
            top: 10,
            by: {
              table: 'Commerce',
              column: 'Revenue',
              datatype: 'numeric',
              title: 'sum Revenue',
              dim: '[Commerce.Revenue]',
              agg: 'sum',
            },
          },
        };

        const filter = createFilterFromJaqlInternal(jaql, guid);
        const attribute = createAttributeFromFilterJaql(jaql);
        const measure = createMeasureFromRankingFilterJaql(jaql.filter.by);
        const expectedFilter = filterFactory.topRanking(attribute, measure, jaql.filter.top, {
          guid,
        });
        expectEqualFilters(filter, expectedFilter);
      });

      it('should handle bottom', () => {
        const jaql = {
          table: 'Brand',
          column: 'Brand',
          datatype: 'text',
          title: 'Bottom 10 Brand by Total Revenue',
          dim: '[Brand.Brand]',
          filter: {
            bottom: 10,
            by: {
              table: 'Commerce',
              column: 'Revenue',
              datatype: 'numeric',
              title: 'sum Revenue',
              dim: '[Commerce.Revenue]',
              agg: 'sum',
            },
          },
        };

        const filter = createFilterFromJaqlInternal(jaql, guid);
        const attribute = createAttributeFromFilterJaql(jaql);
        const measure = createMeasureFromRankingFilterJaql(jaql.filter.by);
        const expectedFilter = filterFactory.bottomRanking(attribute, measure, jaql.filter.bottom, {
          guid,
        });
        expectEqualFilters(filter, expectedFilter);
      });
    });

    describe('MeasureRankingFilter', () => {
      it('should handle top', () => {
        const jaql = {
          table: 'Commerce',
          column: 'Revenue',
          datatype: 'numeric',
          title: 'Top 5 by Total Revenue',
          dim: '[Commerce.Revenue]',
          type: 'measure',
          agg: 'sum',
          filter: {
            top: 5,
            // Note: NO 'by' clause - this is measure ranking
          },
        };

        const filter = createFilterFromJaqlInternal(jaql, guid);
        const measure = createMeasureFromFilterJaql(jaql);
        expect(measure).toBeDefined();
        if (!measure) return;
        const expectedFilter = filterFactory.measureTopRanking(measure, jaql.filter.top, {
          guid,
        });
        expectEqualFilters(filter, expectedFilter);
      });

      it('should handle bottom', () => {
        const jaql = {
          table: 'Commerce',
          column: 'Revenue',
          datatype: 'numeric',
          title: 'Bottom 5 by Total Revenue',
          dim: '[Commerce.Revenue]',
          type: 'measure',
          agg: 'sum',
          filter: {
            bottom: 5,
            // Note: NO 'by' clause - this is measure ranking
          },
        };

        const filter = createFilterFromJaqlInternal(jaql, guid);
        const measure = createMeasureFromFilterJaql(jaql);
        expect(measure).toBeDefined();
        if (!measure) return;
        const expectedFilter = filterFactory.measureBottomRanking(measure, jaql.filter.bottom, {
          guid,
        });
        expectEqualFilters(filter, expectedFilter);
      });
    });

    describe('LogicalAttributeFilter', () => {
      it('should handle or', () => {
        const jaql = {
          table: 'Brand',
          column: 'Brand',
          datatype: 'text',
          title: 'Brand',
          dim: '[Brand.Brand]',
          filter: {
            or: [
              {
                startsWith: 'A',
              },
              {
                endsWith: 's',
              },
            ],
          },
        };

        const filter = createFilterFromJaqlInternal(jaql, guid);

        const attribute = createAttributeFromFilterJaql(jaql);
        const expectedFilter = filterFactory.union(
          jaql.filter.or.map((c) =>
            createAttributeFilterFromConditionFilterJaql(attribute, c, guid),
          ),
          { guid },
        );
        expect(filter.type).toEqual(expectedFilter.type);
        expect(filter.id).toEqual(expectedFilter.id);
        expect(filter.serialize()).toBeDefined();
      });

      it('should handle and', () => {
        const jaql = {
          table: 'Brand',
          column: 'Brand',
          datatype: 'text',
          title: 'Brand',
          dim: '[Brand.Brand]',
          filter: {
            and: [
              {
                startsWith: 'A',
              },
              {
                endsWith: 's',
              },
            ],
          },
        };

        const filter = createFilterFromJaqlInternal(jaql, guid);

        const attribute = createAttributeFromFilterJaql(jaql);
        const expectedFilter = filterFactory.intersection(
          jaql.filter.and.map((c) =>
            createAttributeFilterFromConditionFilterJaql(attribute, c, guid),
          ),
          { guid },
        );
        expect(filter.type).toEqual(expectedFilter.type);
        expect(filter.id).toEqual(expectedFilter.id);
        expect(filter.serialize()).toBeDefined();
      });
    });

    describe('MeasureFilter', () => {
      it('should handle unary operation', () => {
        [
          {
            operator: ConditionFilterType.GREATER_THAN,
            factoryFunc: filterFactory.measureGreaterThan,
          },
          {
            operator: ConditionFilterType.GREATER_THAN_OR_EQUAL,
            factoryFunc: filterFactory.measureGreaterThanOrEqual,
          },
          { operator: ConditionFilterType.EQUALS, factoryFunc: filterFactory.measureEquals },
          { operator: ConditionFilterType.LESS_THAN, factoryFunc: filterFactory.measureLessThan },
          {
            operator: ConditionFilterType.LESS_THAN_OR_EQUAL,
            factoryFunc: filterFactory.measureLessThanOrEqual,
          },
        ].forEach((test) => {
          const jaql = {
            table: 'Commerce',
            column: 'Revenue',
            datatype: 'numeric',
            title: 'sum Revenue',
            dim: '[Commerce.Revenue]',
            agg: 'sum',
            filter: {
              [test.operator]: 2000,
            },
            datasource: {
              address: 'LocalHost',
              title: 'Sample ECommerce',
              id: 'localhost_aSampleIAAaECommerce',
              database: 'aSampleIAAaECommerce',
            },
          };

          const filter = createFilterFromJaqlInternal(jaql, guid);
          const measure = createMeasureFromFilterJaql(jaql);
          expect(measure).toBeDefined();
          if (!measure) return;
          const expectedFilter = test.factoryFunc(measure, jaql.filter[test.operator], { guid });
          expectEqualFilters(filter, expectedFilter);
        });
      });

      it('should handle between operator', () => {
        const jaql = {
          table: 'Commerce',
          column: 'Revenue',
          datatype: 'numeric',
          title: 'sum Revenue',
          dim: '[Commerce.Revenue]',
          agg: 'sum',
          filter: {
            isBetween: true,
            from: 1000,
            to: 2000,
          },
          datasource: {
            address: 'LocalHost',
            title: 'Sample ECommerce',
            id: 'localhost_aSampleIAAaECommerce',
            database: 'aSampleIAAaECommerce',
          },
        };

        const filter = createFilterFromJaqlInternal(jaql, guid);
        const measure = createMeasureFromFilterJaql(jaql);
        expect(measure).toBeDefined();
        if (!measure) return;
        const expectedFilter = filterFactory.measureBetween(
          measure,
          jaql.filter.from,
          jaql.filter.to,
          {
            guid,
          },
        );
        expectEqualFilters(filter, expectedFilter);
      });

      it('should handle not between operator', () => {
        const jaql = {
          table: 'Commerce',
          column: 'Revenue',
          datatype: 'numeric',
          title: 'sum Revenue',
          dim: '[Commerce.Revenue]',
          agg: 'sum',
          filter: {
            exclude: {
              from: 1000,
              to: 2000,
            },
          },
          datasource: {
            address: 'LocalHost',
            title: 'Sample ECommerce',
            id: 'localhost_aSampleIAAaECommerce',
            database: 'aSampleIAAaECommerce',
          },
        };

        const filter = createFilterFromJaqlInternal(jaql, guid);
        const measure = createMeasureFromFilterJaql(jaql);
        expect(measure).toBeDefined();
        if (!measure) return;
        const expectedFilter = filterFactory.exclude(
          filterFactory.measureBetween(measure, jaql.filter.exclude.from, jaql.filter.exclude.to, {
            guid,
          }),
          undefined,
          { guid },
        );
        expectEqualFilters(filter, expectedFilter);
      });
    });

    describe('MeasureFilter on a formula', () => {
      const datasource = {
        address: 'LocalHost',
        title: 'Sample ECommerce',
        id: 'localhost_aSampleIAAaECommerce',
        database: 'aSampleIAAaECommerce',
      };
      // A widget filter on a formula measure, as Fusion saves it: formula + context, no `dim`.
      const formulaJaql = (
        filter: Record<string, unknown>,
        overrides: Record<string, unknown> = {},
      ): FilterJaqlInternal =>
        ({
          type: 'measure',
          formula: '([8A1B2-C3D], [4E5F6-A7B]) / [8A1B2-C3D]',
          context: {
            '[8A1B2-C3D]': {
              table: 'Commerce',
              column: 'Visit ID',
              dim: '[Commerce.Visit ID]',
              datatype: 'numeric',
              agg: 'count',
              title: '# of unique Visit ID',
            },
            '[4E5F6-A7B]': {
              table: 'Commerce',
              column: 'Condition',
              dim: '[Commerce.Condition]',
              datatype: 'text',
              title: 'Condition',
              filter: { explicit: true, multiSelection: true, members: ['Used'] },
            },
          },
          title: 'Share of used',
          datatype: 'numeric',
          datasource,
          filter,
          ...overrides,
        } as unknown as FilterJaqlInternal);

      // The filtered context entry gets a fresh guid on each read, so compare what the filter
      // sends and generates rather than the instances.
      const expectSameFilter = (actual: Filter, expected: Filter) => {
        expect(actual.constructor).toBe(expected.constructor);
        expect(actual.jaql()).toEqual(expected.jaql());
        expect(actual.composeCode).toBe(expected.composeCode);
        expect(actual.serialize()).toBeDefined();
      };

      const expectedMeasure = (jaql: FilterJaqlInternal) => {
        const measure = createCalculatedMeasureFromFilterJaql(jaql);
        expect(measure).toBeDefined();
        if (!measure) throw new Error('expected a calculated measure');
        return measure;
      };

      it('reads each value condition as a measure filter', () => {
        [
          {
            operator: ConditionFilterType.GREATER_THAN,
            factoryFunc: filterFactory.measureGreaterThan,
          },
          {
            operator: ConditionFilterType.GREATER_THAN_OR_EQUAL,
            factoryFunc: filterFactory.measureGreaterThanOrEqual,
          },
          { operator: ConditionFilterType.EQUALS, factoryFunc: filterFactory.measureEquals },
          { operator: ConditionFilterType.LESS_THAN, factoryFunc: filterFactory.measureLessThan },
          {
            operator: ConditionFilterType.LESS_THAN_OR_EQUAL,
            factoryFunc: filterFactory.measureLessThanOrEqual,
          },
        ].forEach(({ operator, factoryFunc }) => {
          const jaql = formulaJaql({ [operator]: 0, isBetween: false });

          const filter = createFilterFromJaqlInternal(jaql, guid);

          expectSameFilter(filter, factoryFunc(expectedMeasure(jaql), 0, { guid }));
          expect(filter.composeCode).toBeDefined();
        });
      });

      it('reads a between condition and a numeric range as measureBetween', () => {
        [
          { from: 1, to: 5, isBetween: true },
          { from: 1, to: 5 },
        ].forEach((condition) => {
          const jaql = formulaJaql(condition);

          const filter = createFilterFromJaqlInternal(jaql, guid);

          expectSameFilter(
            filter,
            filterFactory.measureBetween(expectedMeasure(jaql), 1, 5, { guid }),
          );
        });
      });

      it('reads a fromNotEqual/toNotEqual condition as measureBetweenNotEqual', () => {
        const jaql = formulaJaql({ fromNotEqual: 1, toNotEqual: 5 });

        const filter = createFilterFromJaqlInternal(jaql, guid);

        expectSameFilter(
          filter,
          filterFactory.measureBetweenNotEqual(expectedMeasure(jaql), 1, 5, { guid }),
        );
        expect(filter.jaql().jaql.filter).toEqual({ fromNotEqual: 1, toNotEqual: 5 });
      });

      it.each([
        ['a condition', { fromNotEqual: 0, filter: { from: -10, to: 10 } }],
        ['a range', { from: -10, to: 10, filter: { from: -5, to: 5 } }],
      ])('keeps %s with a nested filter as the saved JAQL', (_name, condition) => {
        const jaql = formulaJaql(condition);

        const filter = createFilterFromJaqlInternal(jaql, guid);

        expect(filter.jaql()).toEqual(createGenericFilter(jaql, guid).jaql());
      });

      it('keeps a not-between condition as the saved JAQL, formula included', () => {
        const jaql = formulaJaql({ exclude: { from: 1, to: 5 } });

        const filter = createFilterFromJaqlInternal(jaql, guid);

        expect(filter.jaql()).toEqual(createGenericFilter(jaql, guid).jaql());
        expect(filter.jaql().jaql).toMatchObject({ formula: jaql.formula });
      });

      it('writes back the saved formula, context and condition', () => {
        const jaql = formulaJaql({ fromNotEqual: 0, isBetween: false });

        const { jaql: written } = createFilterFromJaqlInternal(jaql, guid).jaql() as {
          jaql: FilterJaqlInternal;
        };

        expect(written.formula).toBe(jaql.formula);
        expect(Object.keys(written.context ?? {})).toEqual(Object.keys(jaql.context ?? {}));
        expect(written.filter).toEqual({ fromNotEqual: 0 });
      });

      it.each(['numeric', 'text'])('writes back the datatype %s that was saved', (datatype) => {
        const jaql = formulaJaql({ fromNotEqual: 0 }, { datatype });

        const { jaql: written } = createFilterFromJaqlInternal(jaql, guid).jaql() as {
          jaql: FilterJaqlInternal;
        };

        expect(written.datatype).toBe(datatype);
      });

      it('writes numeric when no datatype was saved', () => {
        const jaql = formulaJaql({ fromNotEqual: 0 }, { datatype: undefined });

        const { jaql: written } = createFilterFromJaqlInternal(jaql, guid).jaql() as {
          jaql: FilterJaqlInternal;
        };

        expect(written.datatype).toBe('numeric');
      });

      it.each([
        ['top', filterFactory.measureTopRanking],
        ['bottom', filterFactory.measureBottomRanking],
      ] as const)('maps a %s ranking to the matching ranking filter', (operator, factory) => {
        const jaql = formulaJaql({ [operator]: 10 });

        const filter = createFilterFromJaqlInternal(jaql, guid);

        expectSameFilter(filter, factory(expectedMeasure(jaql), 10, { guid }));
        expect(filter.composeCode).toContain(
          `filterFactory.measure${
            operator === 'top' ? 'Top' : 'Bottom'
          }Ranking(measureFactory.customFormula(`,
        );
      });

      it('reads a one-member list as an equals filter on the measure', () => {
        const jaql = formulaJaql({ explicit: true, multiSelection: true, members: ['0'] });

        const filter = createFilterFromJaqlInternal(jaql, guid);

        expectSameFilter(filter, filterFactory.measureEquals(expectedMeasure(jaql), 0, { guid }));
      });

      it.each([[null], [''], [' '], ['0x10'], ['1e3'], [true], ['abc']])(
        'falls back to a pass-through filter for the non-numeric member %j',
        (member) => {
          const jaql = formulaJaql({ explicit: true, multiSelection: true, members: [member] });

          const filter = createFilterFromJaqlInternal(jaql, guid);

          expect(filter.jaql()).toEqual(createGenericFilter(jaql, guid).jaql());
        },
      );

      it('falls back to a pass-through filter when the member is deactivated', () => {
        const jaql = formulaJaql({
          explicit: true,
          multiSelection: true,
          members: ['0'],
          filter: { turnedOff: true, exclude: { members: ['0'] } },
        });

        const filter = createFilterFromJaqlInternal(jaql, guid);

        expect(filter.jaql()).toEqual(createGenericFilter(jaql, guid).jaql());
      });

      it('reads a negative decimal member as an equals filter', () => {
        const jaql = formulaJaql({ explicit: true, multiSelection: true, members: ['-2.5'] });

        const filter = createFilterFromJaqlInternal(jaql, guid);

        expectSameFilter(
          filter,
          filterFactory.measureEquals(expectedMeasure(jaql), -2.5, { guid }),
        );
      });

      it('falls back to a pass-through filter for a list of several members', () => {
        const jaql = formulaJaql({ explicit: true, multiSelection: true, members: ['0', '1'] });

        const filter = createFilterFromJaqlInternal(jaql, guid);

        expect(filter.jaql()).toEqual(createGenericFilter(jaql, guid).jaql());
      });

      it('reads a filter on a shared formula once the dashboard has resolved its reference', () => {
        // Fusion saves a shared formula as `{ formulaRef: oid }`; the dashboard loader swaps in the
        // shared formula itself, a formula with its own context.
        const shared = formulaJaql({});
        const jaql = {
          type: 'measure',
          formula: '[7A55C-F14]',
          context: {
            '[7A55C-F14]': {
              title: shared.title,
              formula: shared.formula,
              context: shared.context,
            },
          },
          title: 'Shared share of used',
          datatype: 'numeric',
          datasource,
          filter: { fromNotEqual: 1, isBetween: false },
        } as unknown as FilterJaqlInternal;

        const filter = createFilterFromJaqlInternal(jaql, guid);

        expectSameFilter(
          filter,
          filterFactory.measureGreaterThan(expectedMeasure(jaql), 1, { guid }),
        );
        const { jaql: written } = filter.jaql() as { jaql: FilterJaqlInternal };
        expect(written.context?.['[7A55C-F14]']).toMatchObject({ formula: shared.formula });
      });

      it('writes a ranking back with the formula and its context', () => {
        const jaql = formulaJaql({ top: 20 });

        const { jaql: written } = createFilterFromJaqlInternal(jaql, guid).jaql() as {
          jaql: FilterJaqlInternal;
        };

        expect(written.formula).toBe(jaql.formula);
        expect(Object.keys(written.context ?? {})).toEqual(Object.keys(jaql.context ?? {}));
        expect(written.filter).toEqual({ top: 20 });
      });
    });

    describe('Advanced filter (pass-through JAQL)', () => {
      test('should handle', () => {
        const jaql: FilterJaqlInternal = {
          table: 'Commerce',
          column: 'Revenue',
          dim: '[Commerce.Revenue]',
          datatype: 'numeric',
          title: 'sum Revenue',
          filter: {
            custom: true,
            isAdvanced: true,
          },
        };
        const filter = createFilterFromJaqlInternal(jaql, guid);
        const attribute = createAttributeFromFilterJaql(jaql);
        const expectedFilter = filterFactory.customFilter(attribute, jaql.filter, { guid });
        expect(filter.jaql()).toEqual(expectedFilter.jaql());
        expect(filter.jaql(true)).toEqual(expectedFilter.jaql(true));
        expect(filter.serialize()).toBeDefined();
        expect(filter.toJSON()).toBeDefined();
      });
    });

    describe('Generic filter (pass-through JAQL)', () => {
      test('should fall back to generic filter (pass-through JAQL)', () => {
        [
          // SIMULATE INVALID FILTER TYPE
          {
            table: 'Commerce',
            column: 'Revenue',
            datatype: 'numeric',
            title: 'sum Revenue',
            filter: {
              filterType: 'INVALID',
            },
            datasource: {
              address: 'LocalHost',
              title: 'Sample ECommerce',
              id: 'localhost_aSampleIAAaECommerce',
              database: 'aSampleIAAaECommerce',
            },
          },
        ].forEach((item) => {
          const jaql = item as unknown as FilterJaqlInternal;

          const filter = createFilterFromJaqlInternal(jaql, guid);
          const expectedFilter = createGenericFilter(jaql, guid);
          expect(filter.jaql()).toEqual(expectedFilter.jaql());
          expect(filter.jaql(true)).toEqual(expectedFilter.jaql(true));
        });
      });
    });

    describe('calculated dimension (CD)', () => {
      const membersCdJaql = {
        type: 'calculated_dimension',
        formula: 'right([6F1B0-58F], 1)',
        context: {
          '[6F1B0-58F]': { dim: '[Commerce.Age Range]', datatype: 'text', title: 'Age Range' },
        },
        title: 'right([Age Range], 1)',
        datatype: 'text',
        filter: { explicit: true, multiSelection: true, members: ['4'] },
      } as unknown as FilterJaqlInternal;

      it('deserializes a members CD filter into a first-class MembersFilter', () => {
        const filter = createFilterFromJaqlInternal(membersCdJaql, guid);
        const expectedFilter = filterFactory.members(
          createCalculatedAttribute(membersCdJaql),
          ['4'],
          { guid },
        );
        expect(filter).toBeInstanceOf(MembersFilter);
        expectEqualFilters(filter, expectedFilter);
      });

      it('preserves the top-level datatype and formula/context on the emitted JAQL', () => {
        const { jaql } = createFilterFromJaqlInternal(membersCdJaql, guid).jaql();
        expect(jaql.type).toBe('calculated_dimension');
        expect(jaql.datatype).toBe('text');
        expect(jaql.formula).toBe('right([6F1B0-58F], 1)');
        expect(jaql.context['[6F1B0-58F]'].datatype).toBe('text');
        expect(jaql.filter).toEqual({ members: ['4'] });
      });

      it('deserializes a "contains" condition CD filter into a first-class TextFilter', () => {
        const containsCdJaql = {
          ...membersCdJaql,
          filter: { contains: '4' },
        } as unknown as FilterJaqlInternal;

        const filter = createFilterFromJaqlInternal(containsCdJaql, guid);
        const { jaql } = filter.jaql();
        expect(filter).toBeInstanceOf(TextFilter);
        expect(jaql.type).toBe('calculated_dimension');
        expect(jaql.datatype).toBe('text');
        expect(jaql.filter).toMatchObject({ contains: '4' });
      });

      it('deserializes a numeric "greaterThan" condition CD filter into a first-class NumericFilter', () => {
        const numericCdJaql = {
          type: 'calculated_dimension',
          formula: '[042C4-365] * 2',
          context: {
            '[042C4-365]': { dim: '[Commerce.Revenue]', datatype: 'numeric', title: 'Revenue' },
          },
          title: '[Revenue] * 2',
          datatype: 'numeric',
          filter: { fromNotEqual: 500 },
        } as unknown as FilterJaqlInternal;

        const filter = createFilterFromJaqlInternal(numericCdJaql, guid);
        const { jaql } = filter.jaql();
        expect(filter).toBeInstanceOf(NumericFilter);
        expect(jaql.type).toBe('calculated_dimension');
        expect(jaql.datatype).toBe('numeric');
        expect(jaql.filter).toMatchObject({ fromNotEqual: 500 });
      });

      describe('context data types', () => {
        const contextKey = '[A1B2C-3D4]';
        const cdFilterJaqlOn = (contextEntry: Record<string, unknown>) =>
          ({
            type: 'calculated_dimension',
            formula: `Substring(${contextKey}, 2)`,
            context: { [contextKey]: contextEntry },
            title: 'Substring(Column, 2)',
            datatype: 'text',
            filter: { explicit: true, multiSelection: true, members: ['ab'] },
          } as unknown as FilterJaqlInternal);
        const contextEntryOf = (filter: Filter) =>
          (filter.attribute as unknown as { context: Record<string, unknown> }).context[contextKey];

        it('keeps a numeric context entry numeric instead of defaulting to text', () => {
          const filter = createFilterFromJaqlInternal(
            cdFilterJaqlOn({ dim: '[Commerce.Cost]', datatype: 'numeric', title: 'Cost' }),
            guid,
          );

          expect(contextEntryOf(filter)).toBeInstanceOf(DimensionalAttribute);
          const { jaql } = filter.jaql();
          // the formula's own result type stays as sent by Fusion
          expect(jaql.datatype).toBe('text');
          expect(jaql.context[contextKey]).toMatchObject({
            dim: '[Commerce.Cost]',
            datatype: 'numeric',
          });
        });

        it('keeps a level-less datetime context entry datetime and emits it without a level', () => {
          // a raw date column has no level to translate; silence the granularity warning it triggers
          const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
          try {
            const filter = createFilterFromJaqlInternal(
              cdFilterJaqlOn({
                dim: '[Commerce.Date (Calendar)]',
                datatype: 'datetime',
                title: 'Date',
                table: 'Commerce',
                column: 'Date',
              }),
              guid,
            );

            expect(contextEntryOf(filter)).toBeInstanceOf(DimensionalLevelAttribute);
            const { jaql } = filter.jaql();
            expect(jaql.context[contextKey]).toMatchObject({
              dim: '[Commerce.Date (Calendar)]',
              datatype: 'datetime',
              table: 'Commerce',
              column: 'Date',
            });
            expect(jaql.context[contextKey]).not.toHaveProperty('level');
          } finally {
            warnSpy.mockRestore();
          }
        });
      });

      describe('rebuilding with createFilter', () => {
        it('rebuilds a members CD filter from the filter instance and from its serialized form', () => {
          const filter = createFilterFromJaqlInternal(membersCdJaql, guid);

          expect(() => createFilter(filter)).not.toThrow();
          expect(() => createFilter(filter.serialize())).not.toThrow();
          expect(createFilter(filter)).toBeInstanceOf(MembersFilter);
        });

        it('rebuilds a ranking CD filter from the filter instance and from its serialized form', () => {
          const rankingCdJaql = {
            ...membersCdJaql,
            filter: {
              top: 5,
              by: {
                dim: '[Commerce.Revenue]',
                datatype: 'numeric',
                agg: 'sum',
                title: 'sum Revenue',
              },
            },
          } as unknown as FilterJaqlInternal;
          const filter = createFilterFromJaqlInternal(rankingCdJaql, guid);
          expect(filter).toBeInstanceOf(RankingFilter);

          expect(() => createFilter(filter)).not.toThrow();
          expect(() => createFilter(filter.serialize())).not.toThrow();
        });
      });
    });
  });
});
