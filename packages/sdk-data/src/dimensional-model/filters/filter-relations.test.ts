import { TranslatableError } from '../../translation/translatable-error.js';
import { createDimensionalElementFromJaql } from '../../utils.js';
import {
  asCalculatedLevelAttribute,
  DimensionalAttribute,
  DimensionalCalculatedAttribute,
  DimensionalLevelAttribute,
} from '../attributes/attributes.js';
import * as attributeFactory from '../attributes/factory.js';
import { createDateDimension } from '../dimensions/index.js';
import type {
  Attribute,
  FilterRelations,
  FilterRelationsJaql,
  FilterRelationsModel,
} from '../interfaces.js';
import * as measureFactory from '../measures/factory.js';
import { DateLevels, type Jaql, Sort } from '../types.js';
import * as filterFactory from './factory.js';
import type { FilterRelationsRule } from './filter-relations.js';
import {
  calculateNewRelations,
  combineFiltersAndRelations,
  convertFilterRelationsModelToJaql,
  convertFilterRelationsModelToRelationRules,
  filterRelationRulesToFilterRelationsModel,
  findFilterByGuid,
  getAttributeCompareId,
  getFilterCompareId,
  getFilterRelationsFromJaql,
  getFiltersArray,
  getJaqlElementCompareId,
  getMeasureCompareId,
  getRelationsWithReplacedFilter,
  isFilterRelations,
  mergeFilters,
  mergeFiltersOrFilterRelations,
  splitFiltersAndRelations,
} from './filter-relations.js';
import { CascadingFilter, isRankingFilter, MembersFilter } from './filters.js';
import { createFilterFromJaqlInternal } from './utils/filter-from-jaql-util.js';
import type { FilterJaqlInternal } from './utils/types.js';

const categoryAttribute = new DimensionalAttribute(
  'Category',
  '[Category.Category]',
  'text-attribute',
);
const genderAttribute = new DimensionalAttribute('Gender', '[Commerce.Gender]', 'text-attribute');

// Two distinct calculated-dimension (formula) filters. They become generic pass-through filters
// with no attribute expression and no `dim`, so they must be told apart by their formula.
// calculated_dimension JAQL has no translated filter type, so it is cast the same way production
// code does when feeding it into createFilterFromJaqlInternal.
const containsCalcDimFilter = createFilterFromJaqlInternal(
  {
    type: 'calculated_dimension',
    title: 'Start and End Time',
    formula: "contains([abc-1], '2011')",
    context: { '[abc-1]': { dim: '[Rooms.Start and End Time]', datatype: 'datetime' } },
    filter: { contains: '2011' },
  } as unknown as FilterJaqlInternal,
  'calc-dim-contains-guid',
);

const concatCalcDimFilter = createFilterFromJaqlInternal(
  {
    type: 'calculated_dimension',
    title: 'Concat',
    formula: "concat([def-2], ' ', [def-3])",
    context: {
      '[def-2]': { dim: '[Rooms.Name]', datatype: 'text' },
      '[def-3]': { dim: '[Rooms.Surname]', datatype: 'text' },
    },
    filter: { exclude: { members: ['Claudia Jarvis'] }, isCondition: true },
  } as unknown as FilterJaqlInternal,
  'calc-dim-concat-guid',
);

const memberGenderFilter = filterFactory.members(
  new DimensionalAttribute('[Commerce.Gender]', '[Commerce.Gender]'),
  ['Female'],
);

const memberCostFilter = filterFactory.members(
  new DimensionalAttribute('[Commerce.Cost]', '[Commerce.Cost]'),
  ['1'],
);

const memberQuantityFilter = filterFactory.members(
  new DimensionalAttribute('[Commerce.Quantity]', '[Commerce.Quantity]'),
  ['1'],
);

const memberAgeRangeFilter = filterFactory.members(
  new DimensionalAttribute('[Commerce.Age Range]', '[Commerce.Age Range]'),
  ['0-18'],
);

const excludeGenderfilter = filterFactory.exclude(
  filterFactory.members(new DimensionalAttribute('Gender', '[Commerce.Gender]'), ['Female']),
);

const dateYearsAttribute = new DimensionalLevelAttribute(
  'Years in Date',
  '[DimDate.Date (Calendar)]',
  DateLevels.Years,
  'yyyy',
);
const includeYear2012Filter = filterFactory.members(dateYearsAttribute, ['2012-01-01T00:00:00']);
const excludeYear2012Filter = filterFactory.members(dateYearsAttribute, ['2012-01-01T00:00:00'], {
  excludeMembers: true,
});

const filterRelation: FilterRelations = filterFactory.logic.and(
  filterFactory.logic.or(memberCostFilter, memberQuantityFilter),
  excludeGenderfilter,
);

const simpleJaql: FilterRelationsJaql = {
  operator: 'AND',
  left: { instanceid: memberCostFilter.config.guid },
  right: { instanceid: memberGenderFilter.config.guid },
};

const simpleRelations = { ...simpleJaql, left: memberCostFilter, right: memberGenderFilter };

describe('filter-relations', () => {
  describe('isFilterRelations', () => {
    it('should return false when input is undefined', () => {
      expect(isFilterRelations(undefined)).toBe(false);
    });

    it('should return false when input is an empty array', () => {
      expect(isFilterRelations([])).toBe(false);
    });

    it('should return false when input is a single filter', () => {
      expect(isFilterRelations([memberGenderFilter])).toBe(false);
    });

    it('should return false when there are no relations between filters', () => {
      expect(isFilterRelations([memberGenderFilter, memberCostFilter])).toBe(false);
    });

    it('should return true when input is a valid filter relation', () => {
      expect(isFilterRelations(filterRelation)).toBe(true);
    });
  });

  describe('mergeFiltersOrFilterRelations', () => {
    it('should merge undefined filters into an empty array', () => {
      const result = mergeFiltersOrFilterRelations(undefined, undefined);
      expect(result).toEqual([]);
    });

    it('should merge empty arrays into an empty array', () => {
      const result = mergeFiltersOrFilterRelations([], []);
      expect(result).toEqual([]);
    });

    it('should handle undefined source with a target filter array', () => {
      const result = mergeFiltersOrFilterRelations(undefined, [memberCostFilter]);
      expect(result).toEqual([memberCostFilter]);
    });

    it('should merge two filter arrays on the same dimension correctly', () => {
      const result = mergeFiltersOrFilterRelations([excludeGenderfilter], [memberGenderFilter]);
      expect(result).toEqual([memberGenderFilter]);
    });

    it('should merge two different filter arrays', () => {
      const result = mergeFiltersOrFilterRelations([memberCostFilter], [memberGenderFilter]);
      expect(result).toEqual([memberCostFilter, memberGenderFilter]);
    });

    it('should merge filter relations with a filter for the same dimension', () => {
      const result = mergeFiltersOrFilterRelations(filterRelation, [memberGenderFilter]);
      expect(result).toEqual({
        ...filterRelation,
        right: memberGenderFilter,
        composeCode: (result as FilterRelations).composeCode,
      });
    });

    it('should combine filters with an AND operator for different dimensions', () => {
      const result = mergeFiltersOrFilterRelations(filterRelation, [memberAgeRangeFilter]);
      expect(result).toEqual(filterFactory.logic.and(filterRelation, memberAgeRangeFilter));
    });

    it('should merge filter relations with identical filter relations', () => {
      const result = mergeFiltersOrFilterRelations(filterRelation, filterRelation);
      expect(result).toEqual(filterRelation);
    });
  });

  describe('splitFiltersAndRelations', () => {
    it('should handle undefined input with empty filters and null relations', () => {
      const { filters, relations } = splitFiltersAndRelations(undefined);
      expect(filters).toEqual([]);
      expect(relations).toBeNull();
    });

    it('should handle empty array input with empty filters and null relations', () => {
      const { filters, relations } = splitFiltersAndRelations([]);
      expect(filters).toEqual([]);
      expect(relations).toBeNull();
    });

    it('should split a filter array into filters with null relations', () => {
      const { filters, relations } = splitFiltersAndRelations([
        memberGenderFilter,
        memberCostFilter,
      ]);
      expect(filters).toEqual([memberGenderFilter, memberCostFilter]);
      expect(relations).toBeNull();
    });

    it('should split filter relations into filters and relations', () => {
      const { filters, relations } = splitFiltersAndRelations(filterRelation);
      expect(filters).toEqual([memberCostFilter, memberQuantityFilter, excludeGenderfilter]);
      expect(relations).toMatchObject({ operator: filterRelation.operator });
    });
  });

  describe('getFiltersArray', () => {
    it('should return an empty array for undefined input', () => {
      expect(getFiltersArray(undefined)).toEqual([]);
    });

    it('should return an empty array for empty array input', () => {
      expect(getFiltersArray([])).toEqual([]);
    });

    it('should return filters from a filter array', () => {
      expect(getFiltersArray([memberGenderFilter, memberCostFilter])).toEqual([
        memberGenderFilter,
        memberCostFilter,
      ]);
    });

    it('should return filters from an array with same dimension', () => {
      expect(getFiltersArray([memberGenderFilter, excludeGenderfilter])).toEqual([
        memberGenderFilter,
        excludeGenderfilter,
      ]);
    });

    it('should return filters from filter relations', () => {
      const leftSideRelation = filterRelation.left as FilterRelations;
      expect(getFiltersArray(filterRelation)).toEqual([
        leftSideRelation.left,
        leftSideRelation.right,
        filterRelation.right,
      ]);
    });
  });

  describe('combineFiltersAndRelations', () => {
    it('should handle empty filters with null relations', () => {
      const result = combineFiltersAndRelations([], null);
      expect(result).toEqual([]);
    });

    it('should handle empty filters with trivial relations', () => {
      const trivial = { instanceid: 'relation' };
      const result = combineFiltersAndRelations([], trivial);
      expect(result).toEqual([]);
    });

    it('should return filters when relations are null', () => {
      const result = combineFiltersAndRelations([memberGenderFilter, memberCostFilter], null);
      expect(result).toEqual([memberGenderFilter, memberCostFilter]);
    });

    it('should combine filters with trivial relations', () => {
      const trivial = { instanceid: 'relation' };
      const result = combineFiltersAndRelations([memberGenderFilter], trivial);
      expect(result).toEqual([memberGenderFilter]);
    });

    it('should merge filters and relations when all GUIDs match', () => {
      const filters = [memberCostFilter, memberGenderFilter];
      const relations = simpleJaql;
      const result = combineFiltersAndRelations(filters, relations);
      expect(result).toEqual(filterFactory.logic.and(memberCostFilter, memberGenderFilter));
    });

    it('should throw when a relations GUID matches no filter', () => {
      const filters = [memberCostFilter];
      const relations = simpleJaql;
      expect(() => combineFiltersAndRelations(filters, relations)).toThrow(
        `Broken filter relations. No filter with GUID "${memberGenderFilter.config.guid}" among the filters.`,
      );
    });

    it('should handle extra filters not referenced in relations', () => {
      const filters = [memberCostFilter, memberGenderFilter, memberAgeRangeFilter];
      const relations = simpleJaql;
      const result = combineFiltersAndRelations(filters, relations);
      expect(result).toEqual(filterFactory.logic.and(memberCostFilter, memberGenderFilter));
    });
  });
  describe('calculateNewRelations', () => {
    it('should return null when there are no previous relations and filters', () => {
      const result = calculateNewRelations([], null, [memberGenderFilter, memberCostFilter]);
      expect(result).toBeNull();
    });

    it('should return null when there are no previous relations', () => {
      const result = calculateNewRelations([memberGenderFilter], null, [
        memberGenderFilter,
        memberCostFilter,
      ]);
      expect(result).toBeNull();
    });

    it('should add new filters to previous relations', () => {
      const prev = { instanceid: 'relation' };
      const result = calculateNewRelations([], prev, [memberGenderFilter, memberCostFilter]);
      expect(result).toEqual({
        left: {
          left: prev,
          operator: 'AND',
          right: { instanceid: memberGenderFilter.config.guid },
        },
        operator: 'AND',
        right: { instanceid: memberCostFilter.config.guid },
      });
    });

    it('should add a new filter to existing relations', () => {
      const prev = { instanceid: 'relation' };
      const result = calculateNewRelations([memberGenderFilter], prev, [memberCostFilter]);
      expect(result).toEqual({
        left: prev,
        operator: 'AND',
        right: { instanceid: memberCostFilter.config.guid },
      });
    });

    it('should add a new filter when some filters already exist in relations', () => {
      const prev = { instanceid: 'relation' };
      const result = calculateNewRelations([memberGenderFilter], prev, [
        memberGenderFilter,
        memberCostFilter,
      ]);
      expect(result).toEqual({
        left: prev,
        operator: 'AND',
        right: { instanceid: memberCostFilter.config.guid },
      });
    });

    it('should simplify to a single filter when removing one from previous relations', () => {
      const prev: FilterRelationsRule = {
        operator: 'AND',
        left: { instanceid: memberGenderFilter.config.guid },
        right: { instanceid: memberCostFilter.config.guid },
      };
      const result = calculateNewRelations([memberGenderFilter, memberCostFilter], prev, [
        memberGenderFilter,
      ]);
      expect(result).toMatchObject({ instanceid: memberGenderFilter.config.guid });
    });

    it('should return previous relations when new filters match a subset of previous ones', () => {
      const prev: FilterRelationsRule = {
        operator: 'AND',
        left: { instanceid: memberGenderFilter.config.guid },
        right: { instanceid: memberCostFilter.config.guid },
      };
      const result = calculateNewRelations([memberGenderFilter], prev, [memberGenderFilter]);
      expect(result).toMatchObject(prev);
    });

    it('should update relations to use new filter when previous filters differ', () => {
      const prev: FilterRelationsRule = {
        operator: 'AND',
        left: { instanceid: memberGenderFilter.config.guid },
        right: { instanceid: memberCostFilter.config.guid },
      };
      const result = calculateNewRelations([memberCostFilter], prev, [memberGenderFilter]);
      expect(result).toMatchObject({
        left: { instanceid: memberGenderFilter.config.guid },
        operator: 'AND',
        right: { instanceid: memberGenderFilter.config.guid },
      });
    });

    describe('shouldReplaceSameAttributeFilters option', () => {
      // A second Gender filter with different members (same attribute, new GUID).
      const memberGenderFilterV2 = filterFactory.members(
        new DimensionalAttribute('[Commerce.Gender]', '[Commerce.Gender]'),
        ['Male'],
      );

      it('should replace a same-attribute filter in-place in the relation tree', () => {
        // relations: genderFilter AND (costFilter OR quantityFilter)
        const prev: FilterRelationsRule = {
          operator: 'AND',
          left: { instanceid: memberGenderFilter.config.guid },
          right: {
            operator: 'OR',
            left: { instanceid: memberCostFilter.config.guid },
            right: { instanceid: memberQuantityFilter.config.guid },
          },
        };
        // Widget overrides genderFilter → genderFilterV2; costFilter and quantityFilter unchanged.
        const newFilters = [memberGenderFilterV2, memberCostFilter, memberQuantityFilter];
        const result = calculateNewRelations(
          [memberGenderFilter, memberCostFilter, memberQuantityFilter],
          prev,
          newFilters,
          { shouldReplaceSameAttributeFilters: true },
        );
        // Expect same structure with genderFilter node swapped to genderFilterV2.
        expect(result).toEqual({
          operator: 'AND',
          left: { instanceid: memberGenderFilterV2.config.guid },
          right: {
            operator: 'OR',
            left: { instanceid: memberCostFilter.config.guid },
            right: { instanceid: memberQuantityFilter.config.guid },
          },
        });
      });

      it('should append a filter with AND when there is no same-attribute match in prev filters', () => {
        // relations: costFilter OR quantityFilter
        const prev: FilterRelationsRule = {
          operator: 'OR',
          left: { instanceid: memberCostFilter.config.guid },
          right: { instanceid: memberQuantityFilter.config.guid },
        };
        // memberGenderFilter is new — no Gender filter in prev.
        const newFilters = [memberCostFilter, memberQuantityFilter, memberGenderFilter];
        const result = calculateNewRelations(
          [memberCostFilter, memberQuantityFilter],
          prev,
          newFilters,
          { shouldReplaceSameAttributeFilters: true },
        );
        expect(result).toEqual({
          operator: 'AND',
          left: prev,
          right: { instanceid: memberGenderFilter.config.guid },
        });
      });

      it('should append (not replace) when the matching prev filter is disabled', () => {
        const disabledGenderFilter = filterFactory.members(
          new DimensionalAttribute('[Commerce.Gender]', '[Commerce.Gender]'),
          ['Female'],
          { disabled: true },
        );
        // relations: disabledGenderFilter AND costFilter
        const prev: FilterRelationsRule = {
          operator: 'AND',
          left: { instanceid: disabledGenderFilter.config.guid },
          right: { instanceid: memberCostFilter.config.guid },
        };
        const newFilters = [disabledGenderFilter, memberCostFilter, memberGenderFilterV2];
        const result = calculateNewRelations(
          [disabledGenderFilter, memberCostFilter],
          prev,
          newFilters,
          { shouldReplaceSameAttributeFilters: true },
        );
        // disabledGenderFilter stays in-place; memberGenderFilterV2 is appended with AND.
        expect(result).toEqual({
          operator: 'AND',
          left: prev,
          right: { instanceid: memberGenderFilterV2.config.guid },
        });
      });
    });
  });

  describe('getRelationsWithReplacedFilter', () => {
    it('should return null for null relations', () => {
      const newFilter = { ...memberGenderFilter, config: { guid: 'new' } };
      const result = getRelationsWithReplacedFilter(
        null,
        memberGenderFilter,
        newFilter as MembersFilter,
      );
      expect(result).toBeNull();
    });

    it('should not update relation when filter to replace is not present', () => {
      const relation = {
        instanceid: 'relation',
        left: { instanceid: memberQuantityFilter.config.guid },
        right: { instanceid: excludeGenderfilter.config.guid },
      };
      const newFilter = { ...memberGenderFilter, config: { guid: 'new' } };
      const result = getRelationsWithReplacedFilter(
        relation,
        memberCostFilter,
        newFilter as MembersFilter,
      );
      expect(result).toEqual(relation);
    });
  });

  describe('convertFilterRelationsModelToRelationRules', () => {
    it('should return null when both relation and filters are empty', () => {
      const result = convertFilterRelationsModelToRelationRules(undefined, []);
      expect(result).toBeNull();
    });

    it('should return null when relation is empty', () => {
      const result = convertFilterRelationsModelToRelationRules(undefined, [memberCostFilter]);
      expect(result).toBeNull();
    });

    it('should convert filter relation model to relation rules', () => {
      const relation: FilterRelationsModel = {
        left: { type: 'Identifier', instanceId: 'left' },
        right: { type: 'Identifier', instanceId: 'right' },
        type: 'LogicalExpression',
        operator: 'AND',
      };
      const result = convertFilterRelationsModelToRelationRules(relation, [memberCostFilter]);
      expect(result).toEqual({
        operator: 'AND',
        left: { instanceid: 'left' },
        right: { instanceid: 'right' },
      });
    });

    it('should convert multi-level relation model to relation rules', () => {
      const relation: FilterRelationsModel = {
        left: {
          left: { type: 'Identifier', instanceId: 'left1' },
          right: { type: 'Identifier', instanceId: 'left2' },
          type: 'LogicalExpression',
          operator: 'AND',
        },
        right: { type: 'Identifier', instanceId: 'right' },
        type: 'LogicalExpression',
        operator: 'OR',
      };
      const result = convertFilterRelationsModelToRelationRules(relation, [memberCostFilter]);
      expect(result).toEqual({
        left: {
          left: { instanceid: 'left1' },
          right: { instanceid: 'left2' },
          operator: 'AND',
        },
        right: { instanceid: 'right' },
        operator: 'OR',
      });
    });

    it('should convert relation model with OR operator to relation rules', () => {
      const relation: FilterRelationsModel = {
        left: { type: 'Identifier', instanceId: 'left' },
        right: { type: 'Identifier', instanceId: 'right' },
        type: 'LogicalExpression',
        operator: 'OR',
      };
      const result = convertFilterRelationsModelToRelationRules(relation, [memberCostFilter]);
      expect(result).toEqual({
        operator: 'OR',
        left: { instanceid: 'left' },
        right: { instanceid: 'right' },
      });
    });

    it('should unwrap ParenthesizedLogicalExpression to binary relation rules', () => {
      const relation: FilterRelationsModel = {
        type: 'LogicalExpression',
        operator: 'OR',
        left: {
          type: 'ParenthesizedLogicalExpression',
          value: {
            type: 'LogicalExpression',
            operator: 'OR',
            left: { type: 'Identifier', instanceId: 'A' },
            right: { type: 'Identifier', instanceId: 'B' },
          },
        },
        right: { type: 'Identifier', instanceId: 'C' },
      };
      const result = convertFilterRelationsModelToRelationRules(relation, [memberCostFilter]);
      expect(result).toEqual({
        operator: 'OR',
        left: {
          operator: 'OR',
          left: { instanceid: 'A' },
          right: { instanceid: 'B' },
        },
        right: { instanceid: 'C' },
      });
    });
  });

  describe('filterRelationRulesToFilterRelationsModel', () => {
    it('should return undefined when both rules and filters are empty', () => {
      const result = filterRelationRulesToFilterRelationsModel(null, []);
      expect(result).toBeUndefined();
    });

    it('should return undefined when rules are empty', () => {
      const result = filterRelationRulesToFilterRelationsModel(null, [memberCostFilter]);
      expect(result).toBeUndefined();
    });

    it('should convert relation rules to filter relation model without filters', () => {
      const result = filterRelationRulesToFilterRelationsModel(
        {
          operator: 'AND',
          left: { instanceid: 'left' },
          right: { instanceid: 'right' },
        },
        [],
      );
      expect(result).toEqual({
        left: {
          instanceId: 'left',
          type: 'Identifier',
        },
        operator: 'AND',
        right: {
          instanceId: 'right',
          type: 'Identifier',
        },
        type: 'LogicalExpression',
      });
    });

    it('should convert relation rules to filter relation model with filters', () => {
      const matchedFilter = { ...memberCostFilter, config: { guid: 'left' } };
      const result = filterRelationRulesToFilterRelationsModel(
        {
          operator: 'AND',
          left: { instanceid: 'left' },
          right: { instanceid: 'right' },
        },
        [matchedFilter as MembersFilter],
      );
      expect(result).toEqual({
        left: {
          instanceId: 'left',
          type: 'Identifier',
        },
        operator: 'AND',
        right: {
          instanceId: 'right',
          type: 'Identifier',
        },
        type: 'LogicalExpression',
      });
    });
    it('should convert relation rules to filter relation model with unmatched filters', () => {
      const result = filterRelationRulesToFilterRelationsModel(
        {
          operator: 'AND',
          left: { instanceid: 'left' },
          right: { instanceid: 'right' },
        },
        [memberCostFilter],
      );
      expect(result).toEqual({
        left: {
          instanceId: 'left',
          type: 'Identifier',
        },
        operator: 'AND',
        right: {
          instanceId: 'right',
          type: 'Identifier',
        },
        type: 'LogicalExpression',
      });
    });

    it('should wrap nested same-operator OR children in ParenthesizedLogicalExpression for Fusion', () => {
      const rules = {
        operator: 'OR' as const,
        left: {
          operator: 'OR' as const,
          left: { instanceid: 'A' },
          right: { instanceid: 'B' },
        },
        right: { instanceid: 'C' },
      };
      const result = filterRelationRulesToFilterRelationsModel(rules, []);
      expect(result).toEqual({
        type: 'LogicalExpression',
        operator: 'OR',
        left: {
          type: 'ParenthesizedLogicalExpression',
          value: {
            type: 'LogicalExpression',
            operator: 'OR',
            left: { type: 'Identifier', instanceId: 'A' },
            right: { type: 'Identifier', instanceId: 'B' },
          },
        },
        right: { type: 'Identifier', instanceId: 'C' },
      });
    });

    it('should wrap mixed AND/OR subgroups in ParenthesizedLogicalExpression for Fusion', () => {
      const rules = {
        operator: 'OR' as const,
        left: { instanceid: 'A' },
        right: {
          operator: 'AND' as const,
          left: { instanceid: 'B' },
          right: {
            operator: 'OR' as const,
            left: { instanceid: 'C' },
            right: { instanceid: 'D' },
          },
        },
      };
      const result = filterRelationRulesToFilterRelationsModel(rules, []);
      expect(result).toEqual({
        type: 'LogicalExpression',
        operator: 'OR',
        left: { type: 'Identifier', instanceId: 'A' },
        right: {
          type: 'ParenthesizedLogicalExpression',
          value: {
            type: 'LogicalExpression',
            operator: 'AND',
            left: { type: 'Identifier', instanceId: 'B' },
            right: {
              type: 'ParenthesizedLogicalExpression',
              value: {
                type: 'LogicalExpression',
                operator: 'OR',
                left: { type: 'Identifier', instanceId: 'C' },
                right: { type: 'Identifier', instanceId: 'D' },
              },
            },
          },
        },
      });
    });
  });

  describe('findFilterByGuid', () => {
    it('should return undefined when no filters are provided', () => {
      const result = findFilterByGuid([], memberGenderFilter.config.guid);
      expect(result).toBeUndefined();
    });

    it('should return undefined when filter does not exist', () => {
      const result = findFilterByGuid([memberCostFilter], memberGenderFilter.config.guid);
      expect(result).toBeUndefined();
    });

    it('should find an existing filter by GUID', () => {
      const result = findFilterByGuid(
        [memberCostFilter, memberGenderFilter],
        memberGenderFilter.config.guid,
      );
      expect(result).toEqual(memberGenderFilter);
    });
  });

  describe('getFilterCompareId', () => {
    it('should generate an ID for a simple MembersFilter using attribute.expression', () => {
      const result = getFilterCompareId(memberCostFilter);
      expect(result).toBe('[Commerce.Cost]');
    });

    it('should generate an ID for a cascading filter by joining child filter IDs', () => {
      const cascadeFilter = new CascadingFilter([memberCostFilter, memberGenderFilter]);
      const result = getFilterCompareId(cascadeFilter);
      expect(result).toBe('[Commerce.Cost]-[Commerce.Gender]');
    });

    it('should generate an ID for an ExcludeFilter', () => {
      const result = getFilterCompareId(excludeGenderfilter);
      expect(result).toBe('[Commerce.Gender]'); // Uses the inner attribute's expression
    });
    it('should include granularity for a datetime filter', () => {
      const datetimeFilter = new MembersFilter(
        new DimensionalAttribute('[Date.Created]', '[Date.Created]', 'month'),
        ['2023-01'],
      );
      datetimeFilter.jaql = () => ({
        jaql: { dim: '[Date.Created]', datatype: 'datetime', level: 'months' },
      });
      const result = getFilterCompareId(datetimeFilter);
      expect(result).toBe('[Date.Created]Months');
    });

    it('should generate the same ID for include and exclude filters on the same datetime level', () => {
      expect(getFilterCompareId(includeYear2012Filter)).toBe('[DimDate.Date (Calendar)]Years');
      expect(getFilterCompareId(excludeYear2012Filter)).toBe(
        getFilterCompareId(includeYear2012Filter),
      );
    });

    it('should use the formula, with context keys resolved, as the ID for a calculated-dimension filter', () => {
      const result = getFilterCompareId(containsCalcDimFilter);
      expect(result).toBe("contains({[Rooms.Start and End Time]}, '2011')");
    });

    describe('calculated dimensions with different context keys', () => {
      const lengthCdFilterJaql = (key: string, members: number[]) =>
        ({
          type: 'calculated_dimension',
          title: 'Length([Category])',
          formula: `Length([${key}])`,
          context: {
            [`[${key}]`]: {
              dim: '[Category.Category]',
              datatype: 'text',
              title: 'Category',
              table: 'Category',
            },
          },
          datatype: 'numeric',
          filter: { explicit: true, multiSelection: true, members },
        } as unknown as FilterJaqlInternal);

      // The same calculated dimension as Fusion stores it in a dashboard filter and in a widget
      // filter: each copy gets its own random context key.
      const dashboardFilter = createFilterFromJaqlInternal(
        lengthCdFilterJaql('98300-A00', [14, 15, 17, 18]),
        'dashboard-guid',
      );
      const widgetFilter = createFilterFromJaqlInternal(
        lengthCdFilterJaql('A48D2-DD1', [12, 14, 15, 17]),
        'widget-guid',
      );

      it('should give the same ID to copies of one calculated dimension', () => {
        expect(getFilterCompareId(widgetFilter)).toBe(getFilterCompareId(dashboardFilter));
        expect(getFilterCompareId(widgetFilter)).toBe('Length({[Category.Category]})');
      });

      it('should let the target filter override the source one in mergeFilters', () => {
        expect(mergeFilters([dashboardFilter], [widgetFilter])).toEqual([widgetFilter]);
      });

      it('should give the same ID to code-built copies whose context keys differ', () => {
        const a = filterFactory.members(
          attributeFactory.customFormula('A', 'Length([c])', { c: categoryAttribute }),
          ['5'],
        );
        const b = filterFactory.members(
          attributeFactory.customFormula('B', 'Length([cat])', { cat: categoryAttribute }),
          ['7'],
        );
        expect(getFilterCompareId(a)).toBe(getFilterCompareId(b));
      });

      it('should keep different formulas on the same column apart', () => {
        const length = filterFactory.members(
          attributeFactory.customFormula('L', 'Length([c])', { c: categoryAttribute }),
          ['5'],
        );
        const left = filterFactory.members(
          attributeFactory.customFormula('L', 'Left([c], 2)', { c: categoryAttribute }),
          ['Ca'],
        );
        expect(getFilterCompareId(length)).not.toBe(getFilterCompareId(left));
      });

      it('should keep the same formula on different columns apart', () => {
        const onCategory = filterFactory.members(
          attributeFactory.customFormula('L', 'Length([c])', { c: categoryAttribute }),
          ['5'],
        );
        const onGender = filterFactory.members(
          attributeFactory.customFormula('L', 'Length([c])', { c: genderAttribute }),
          ['5'],
        );
        expect(getFilterCompareId(onCategory)).not.toBe(getFilterCompareId(onGender));
      });

      it('should ignore the date level of a context column, which the query drops', () => {
        const date = createDateDimension({ name: 'Date', expression: '[Commerce.Date]' });
        const byYear = filterFactory.members(
          attributeFactory.customFormula('Y', 'GetYear([d])', { d: date.Years }),
          ['2012'],
        );
        const byMonth = filterFactory.members(
          attributeFactory.customFormula('Y', 'GetYear([x])', { x: date.Months }),
          ['2012'],
        );
        expect(getFilterCompareId(byYear)).toBe(getFilterCompareId(byMonth));
      });

      it('should keep a date-part extraction of a context column, which the query keeps', () => {
        const date = createDateDimension({ name: 'Date', expression: '[Commerce.Date]' });
        const byYear = filterFactory.members(
          attributeFactory.customFormula('W', 'ToString([d])', { d: date.Years }),
          ['1'],
        );
        const byWeekOfYear = filterFactory.members(
          attributeFactory.customFormula('W', 'ToString([d])', {
            d: new DimensionalLevelAttribute('Date', '[Commerce.Date]', DateLevels.WeekOfYear),
          }),
          ['1'],
        );
        expect(getFilterCompareId(byYear)).not.toBe(getFilterCompareId(byWeekOfYear));
      });

      it('should not replace a context key inside a quoted string literal', () => {
        const a = filterFactory.members(
          attributeFactory.customFormula('Q', "Contains([c], '[c]')", { c: categoryAttribute }),
          ['true'],
        );
        const b = filterFactory.members(
          attributeFactory.customFormula('Q', "Contains([x], '[x]')", { x: categoryAttribute }),
          ['true'],
        );
        const escaped = filterFactory.members(
          attributeFactory.customFormula('Q', "Contains([c], 'it\\'s [c]')", {
            c: categoryAttribute,
          }),
          ['true'],
        );
        expect(getFilterCompareId(a)).toBe("Contains({[Category.Category]}, '[c]')");
        expect(getFilterCompareId(b)).not.toBe(getFilterCompareId(a));
        expect(getFilterCompareId(escaped)).toBe("Contains({[Category.Category]}, 'it\\'s [c]')");
      });

      it('should resolve a raw JAQL nested calculated dimension by its formula', () => {
        const outer = (inner: object) =>
          getFilterCompareId(
            filterFactory.members(
              new DimensionalCalculatedAttribute('O', 'Length([n])', { '[n]': inner }),
              ['1'],
            ),
          );
        const raw = (formula: string, context: object) => ({
          type: 'calculated_dimension',
          formula,
          context,
        });
        const rawColumn = (dim: string) => ({ dim, datatype: 'text' });
        // Raw context entries resolve by column.
        expect(outer(raw('Left([k], 2)', { '[k]': rawColumn('[Category.Category]') }))).toBe(
          'Length({Left({[Category.Category]}, 2)})',
        );
        // Different formulas on one column stay apart.
        expect(outer(raw('Left([k], 2)', { '[k]': rawColumn('[Category.Category]') }))).not.toBe(
          outer(raw('Right([k], 2)', { '[k]': rawColumn('[Category.Category]') })),
        );
        // The same formula on different columns stays apart.
        expect(outer(raw('Left([k], 2)', { '[k]': rawColumn('[Category.Category]') }))).not.toBe(
          outer(raw('Left([k], 2)', { '[k]': rawColumn('[Commerce.Gender]') })),
        );
        // Different keys on the same column compare equal, also across raw and SDK entries.
        expect(outer(raw('Left([k], 2)', { '[k]': rawColumn('[Category.Category]') }))).toBe(
          outer(raw('Left([z], 2)', { '[z]': { jaql: rawColumn('[Category.Category]') } })),
        );
        expect(outer(raw('Left([k], 2)', { '[k]': categoryAttribute }))).toBe(
          'Length({Left({[Category.Category]}, 2)})',
        );
      });

      it('should resolve a raw JAQL measure in the context by column and aggregation', () => {
        const id = (dim: string, agg: string) =>
          getFilterCompareId(
            filterFactory.members(
              new DimensionalCalculatedAttribute('M', 'ABS([m])', { '[m]': { dim, agg } }),
              ['1'],
            ),
          );
        expect(id('[Commerce.Cost]', 'sum')).toBe('ABS({[Commerce.Cost]_sum})');
        expect(id('[Commerce.Cost]', 'sum')).not.toBe(id('[Commerce.Revenue]', 'sum'));
        expect(id('[Commerce.Cost]', 'sum')).not.toBe(id('[Commerce.Cost]', 'avg'));
      });

      it('should keep the key of a raw operand that carries a filter', () => {
        const calculated = new DimensionalCalculatedAttribute('F', 'Length([f])', {
          '[f]': { dim: '[Category.Category]', filter: { members: ['Cameras'] } },
        });
        expect(getFilterCompareId(filterFactory.members(calculated, ['1']))).toBe('Length([f])');
      });

      it('should not re-match a context key inside an identity already written in', () => {
        // `[c]` resolves to `[Category.Category]`, which is also the other entry's key.
        const filter = filterFactory.members(
          attributeFactory.customFormula('C', 'Concat([c], [Category.Category])', {
            c: categoryAttribute,
            'Category.Category': genderAttribute,
          }),
          ['x'],
        );
        expect(getFilterCompareId(filter)).toBe(
          'Concat({[Category.Category]}, {[Commerce.Gender]})',
        );
      });

      it('should resolve a nested calculated dimension in the context', () => {
        const inner = (key: string) =>
          attributeFactory.customFormula('Inner', `Left([${key}], 3)`, {
            [key]: categoryAttribute,
          });
        const a = filterFactory.members(
          attributeFactory.customFormula('Outer', 'Length([n1])', { n1: inner('p') }),
          ['3'],
        );
        const b = filterFactory.members(
          attributeFactory.customFormula('Outer', 'Length([n2])', { n2: inner('q') }),
          ['3'],
        );
        expect(getFilterCompareId(a)).toBe(getFilterCompareId(b));
        expect(getFilterCompareId(a)).toBe('Length({Left({[Category.Category]}, 3)})');
      });

      describe('a date dimension in the context', () => {
        const date = createDateDimension({ name: 'Date', expression: '[Commerce.Date]' });
        const idOf = (key: string, entry: unknown) =>
          getFilterCompareId(
            filterFactory.members(
              new DimensionalCalculatedAttribute('D', `AddDays(${key}, 7)`, { [key]: entry }),
              ['1'],
            ),
          );
        const fusionEntry = { dim: '[Commerce.Date]', datatype: 'datetime', level: 'days' };

        it('should match its own levels and the same column read from Fusion', () => {
          expect(idOf('[d]', date)).toBe('AddDays({[Commerce.Date]}, 7)');
          expect(idOf('[d]', date)).toBe(idOf('[x]', date.Days));
          expect(idOf('[d]', date)).toBe(idOf('[5A1C2-0B3]', fusionEntry));
        });

        it('should match in its serialized form', () => {
          expect(idOf('[d]', date.serialize())).toBe('AddDays({[Commerce.Date]}, 7)');
        });

        it('should keep date dimensions on different columns apart', () => {
          const orderDate = createDateDimension({ name: 'Date', expression: '[Orders.Date]' });
          expect(idOf('[d]', date)).not.toBe(idOf('[d]', orderDate));
        });

        it('should still resolve a raw date level entry, nested or not, by its column', () => {
          expect(idOf('[k]', fusionEntry)).toBe('AddDays({[Commerce.Date]}, 7)');
          const nested = {
            type: 'calculated_dimension',
            formula: 'AddDays([K1], 7)',
            context: { '[K1]': fusionEntry },
          };
          expect(
            getFilterCompareId(
              filterFactory.members(
                new DimensionalCalculatedAttribute('Y', 'GetYear([n])', { '[n]': nested }),
                ['2013'],
              ),
            ),
          ).toBe('GetYear({AddDays({[Commerce.Date]}, 7)})');
        });

        it('should resolve a date dimension entry without an expression by its dim', () => {
          const dimOnly = { type: 'datedimension', dim: '[Commerce.Date]' };
          expect(idOf('[d]', dimOnly)).toBe('AddDays({[Commerce.Date]}, 7)');
        });
      });
    });

    it('should generate distinct IDs for two different calculated-dimension filters', () => {
      expect(getFilterCompareId(containsCalcDimFilter)).not.toBe(
        getFilterCompareId(concatCalcDimFilter),
      );
    });
  });

  describe('mergeFilters', () => {
    it('should return an empty array for empty inputs', () => {
      const result = mergeFilters([], []);
      expect(result).toEqual([]);
    });

    it('should merge filters without duplicates', () => {
      const result = mergeFilters([memberCostFilter], [memberGenderFilter]);
      expect(result).toEqual([memberCostFilter, memberGenderFilter]);
    });

    it('should replace the filter with same dimension', () => {
      const result = mergeFilters([memberGenderFilter], [excludeGenderfilter]);
      expect(result).toEqual([excludeGenderfilter]);
    });

    it('should let the widget filter override a dashboard filter on the same datetime level', () => {
      const result = mergeFilters([excludeYear2012Filter], [includeYear2012Filter]);
      expect(result).toEqual([includeYear2012Filter]);
    });

    it('should keep both distinct calculated-dimension filters instead of dropping one', () => {
      const result = mergeFilters([containsCalcDimFilter], [concatCalcDimFilter]);
      expect(result).toEqual([containsCalcDimFilter, concatCalcDimFilter]);
    });
  });

  describe('getFilterRelationsFromJaql', () => {
    it('should return an empty array when JAQL is undefined', () => {
      const result = getFilterRelationsFromJaql([], [], undefined);
      expect(result).toEqual([]);
    });

    it('should throw an error when filters do not exist for JAQL', () => {
      expect(() => getFilterRelationsFromJaql([], [], simpleJaql)).toThrow(TranslatableError);
    });

    it('should name the missing filter GUID in the error message', () => {
      expect(() => getFilterRelationsFromJaql([], [], simpleJaql)).toThrow(
        `Filter relationship contains a filter ${memberCostFilter.config.guid} which could not be found in the provided filters`,
      );
    });

    it('should return filters when highlights are present', () => {
      const result = getFilterRelationsFromJaql(
        [memberCostFilter],
        [memberGenderFilter],
        simpleJaql,
      );
      expect(result).toEqual([memberCostFilter]);
    });

    it('should convert JAQL to relations', () => {
      const result = getFilterRelationsFromJaql(
        [memberCostFilter, memberGenderFilter],
        [],
        simpleJaql,
      );
      expect(result).toEqual(simpleRelations);
    });
  });

  describe('convertFilterRelationsModelToJaql', () => {
    it('should return undefined when input is undefined', () => {
      const result = convertFilterRelationsModelToJaql(undefined);
      expect(result).toBeUndefined();
    });

    it('should convert a simple filter relation model with AND operator to JAQL', () => {
      const relation: FilterRelationsModel = {
        left: { type: 'Identifier', instanceId: 'left' },
        right: { type: 'Identifier', instanceId: 'right' },
        type: 'LogicalExpression',
        operator: 'AND',
      };
      const result = convertFilterRelationsModelToJaql(relation);
      expect(result).toEqual({
        operator: 'AND',
        left: { instanceid: 'left' },
        right: { instanceid: 'right' },
      });
    });

    it('should convert a filter relation model with OR operator to JAQL', () => {
      const relation: FilterRelationsModel = {
        left: { type: 'Identifier', instanceId: 'cost' },
        right: { type: 'Identifier', instanceId: 'quantity' },
        type: 'LogicalExpression',
        operator: 'OR',
      };
      const result = convertFilterRelationsModelToJaql(relation);
      expect(result).toEqual({
        operator: 'OR',
        left: { instanceid: 'cost' },
        right: { instanceid: 'quantity' },
      });
    });

    it('should convert a multi-level filter relation model to JAQL', () => {
      const relation: FilterRelationsModel = {
        type: 'LogicalExpression',
        operator: 'AND',
        left: {
          type: 'LogicalExpression',
          operator: 'OR',
          left: { type: 'Identifier', instanceId: 'cost' },
          right: { type: 'Identifier', instanceId: 'quantity' },
        },
        right: { type: 'Identifier', instanceId: 'gender' },
      };
      const result = convertFilterRelationsModelToJaql(relation);
      expect(result).toEqual({
        operator: 'AND',
        left: {
          operator: 'OR',
          left: { instanceid: 'cost' },
          right: { instanceid: 'quantity' },
        },
        right: { instanceid: 'gender' },
      });
    });
  });
});

describe('getJaqlElementCompareId', () => {
  const admissionTime = {
    dim: '[Admissions.Admission_Time]',
    datatype: 'datetime',
    title: 'Admission_Time',
    table: 'Admissions',
  };
  /** A datetime calculated dimension as Fusion stores it in a widget: its own random context key. */
  const fusionDateCd = (key: string, level: string) =>
    ({
      type: 'calculated_dimension',
      title: 'Admission + 7',
      formula: `adddays([${key}],7)`,
      context: { [`[${key}]`]: admissionTime },
      datatype: 'datetime',
      level,
    } as unknown as Jaql);

  it('should match the attribute read from a copy whose context keys differ', () => {
    const widgetItem = fusionDateCd('B6453-605', 'years');
    const filterAttribute = createDimensionalElementFromJaql(
      fusionDateCd('7FCC4-314', 'years'),
    ) as Attribute;
    expect(getJaqlElementCompareId(widgetItem)).toBe(getAttributeCompareId(filterAttribute));
    expect(getJaqlElementCompareId(widgetItem)).toBe(
      `adddays({[Admissions.Admission_Time]},7)${DateLevels.Years}`,
    );
  });

  it('should match a code-built calculated dimension at the same level', () => {
    const codeBuilt = asCalculatedLevelAttribute(
      attributeFactory.customFormula(
        'Admission + 7',
        'adddays([d],7)',
        { d: createDateDimension({ name: 'Admission_Time', expression: admissionTime.dim }).Days },
        'datetime',
      ) as DimensionalCalculatedAttribute,
      DateLevels.Months,
    );
    expect(getJaqlElementCompareId(fusionDateCd('C1595-DAC', 'months'))).toBe(
      getAttributeCompareId(codeBuilt),
    );
  });

  it('should match a code-built calculated dimension over a bare date dimension', () => {
    const codeBuilt = attributeFactory.customFormula(
      'Admission + 7',
      'adddays([d],7)',
      { d: createDateDimension({ name: 'Admission_Time', expression: admissionTime.dim }) },
      'datetime',
      'Months',
    );
    expect(getJaqlElementCompareId(fusionDateCd('C1595-DAC', 'months'))).toBe(
      getAttributeCompareId(codeBuilt),
    );
    expect(getJaqlElementCompareId(codeBuilt.jaql(true) as Jaql)).toBe(
      getAttributeCompareId(codeBuilt),
    );
  });

  it('should keep the same calculated dimension at another level apart', () => {
    expect(getJaqlElementCompareId(fusionDateCd('B6453-605', 'years'))).not.toBe(
      getJaqlElementCompareId(fusionDateCd('7FCC4-314', 'months')),
    );
  });

  it('should identify a regular column by its dim and level', () => {
    expect(
      getJaqlElementCompareId({ ...dateYearsAttribute.jaql(true), datatype: 'datetime' } as Jaql),
    ).toBe(getAttributeCompareId(dateYearsAttribute));
    expect(getJaqlElementCompareId(categoryAttribute.jaql(true) as Jaql)).toBe(
      getAttributeCompareId(categoryAttribute),
    );
  });
});

/* A measure filter holds the LEVEL in `attribute`, so without the measure in the identity a
   min-date and a max-date filter on one dimension merge down to one. */
describe('measure filters keep their own identity', () => {
  const dim = createDateDimension({ name: 'date', expression: '[Table.Date]' });
  const minDate = filterFactory.dateMeasureMembers(
    measureFactory.min(dim.Days, 'First Order'),
    dim.Years,
    ['2012-01-01T00:00:00'],
  );
  const maxDate = filterFactory.dateMeasureMembers(
    measureFactory.max(dim.Days, 'Last Order'),
    dim.Years,
    ['2013-01-01T00:00:00'],
  );
  const plainYears = filterFactory.members(dim.Years, ['2013-01-01T00:00:00']);

  it('gives a min-date and a max-date filter different compare ids', () => {
    expect(getFilterCompareId(minDate)).not.toBe(getFilterCompareId(maxDate));
  });

  it('keeps both a min-date and a max-date filter when they are merged', () => {
    expect(mergeFilters([minDate], [maxDate])).toHaveLength(2);
  });

  it('does not let a dimension filter replace a measure filter on the same level', () => {
    expect(mergeFilters([maxDate], [plainYears])).toHaveLength(2);
  });

  it('leaves the dimension path identity unchanged', () => {
    expect(getFilterCompareId(plainYears)).toBe('[Table.Date]Years');
  });

  it('still merges two filters built from the same measure and level', () => {
    const sameAgain = filterFactory.dateMeasureMembers(
      measureFactory.max(dim.Days, 'Last Order'),
      dim.Years,
      ['2009-01-01T00:00:00'],
    );

    expect(mergeFilters([maxDate], [sameAgain])).toHaveLength(1);
  });

  describe('value and ranking filters', () => {
    const revenue = new DimensionalAttribute('Revenue', '[Commerce.Revenue]', 'numeric-attribute');
    const cost = new DimensionalAttribute('Cost', '[Commerce.Cost]', 'numeric-attribute');
    const margin = measureFactory.customFormula('Margin', '([R] - [C]) / [R]', {
      R: measureFactory.sum(revenue),
      C: measureFactory.sum(cost),
    });
    const perRevenue = measureFactory.customFormula('Per revenue', '[C] / [R]', {
      R: measureFactory.sum(revenue),
      C: measureFactory.sum(cost),
    });
    const revenueRange = filterFactory.between(revenue, 0, 100);

    it('does not let a formula filter replace a dimension filter on its first operand', () => {
      const marginFilter = filterFactory.measureGreaterThan(margin, 0.1);

      expect(mergeFilters([revenueRange], [marginFilter])).toHaveLength(2);
      expect(
        mergeFilters([revenueRange], [filterFactory.measureTopRanking(margin, 5)]),
      ).toHaveLength(2);
    });

    it('lets a base measure filter replace a dimension filter on its column, as Fusion does', () => {
      const topRevenue = filterFactory.measureTopRanking(measureFactory.sum(revenue), 5);
      const revenueAbove = filterFactory.measureGreaterThan(measureFactory.sum(revenue), 10);

      expect(mergeFilters([revenueRange], [topRevenue])).toEqual([topRevenue]);
      expect(mergeFilters([revenueRange], [revenueAbove])).toEqual([revenueAbove]);
    });

    it('keeps two formula filters whose formulas share a first operand', () => {
      const filters = [
        filterFactory.measureGreaterThan(margin, 0.1),
        filterFactory.measureTopRanking(perRevenue, 5),
      ];

      expect(mergeFilters([], filters)).toHaveLength(2);
    });

    it('keeps two filters on the same formula text with different context', () => {
      const tax = new DimensionalAttribute('Tax', '[Commerce.Tax]', 'numeric-attribute');
      const marginAfterTax = measureFactory.customFormula('Margin after tax', '([R] - [C]) / [R]', {
        R: measureFactory.sum(revenue),
        C: measureFactory.sum(tax),
      });
      const filters = [
        filterFactory.measureTopRanking(margin, 5),
        filterFactory.measureTopRanking(marginAfterTax, 5),
      ];

      expect(mergeFilters([], filters)).toHaveLength(2);
    });

    it('merges two filters on the same formula whose context keys come in another order', () => {
      const reordered = measureFactory.customFormula('Margin', '([R] - [C]) / [R]', {
        C: measureFactory.sum(cost),
        R: measureFactory.sum(revenue),
      });

      expect(
        mergeFilters(
          [filterFactory.measureGreaterThan(margin, 0.1)],
          [filterFactory.measureGreaterThan(reordered, 0.5)],
        ),
      ).toHaveLength(1);
    });

    it('still merges two filters on the same formula', () => {
      expect(
        mergeFilters(
          [filterFactory.measureGreaterThan(margin, 0.1)],
          [filterFactory.measureLessThan(margin, 0.5)],
        ),
      ).toHaveLength(1);
    });
  });
});

describe('getMeasureCompareId', () => {
  const revenue = new DimensionalAttribute('Revenue', '[Commerce.Revenue]');
  const cost = new DimensionalAttribute('Cost', '[Commerce.Cost]');
  const date = createDateDimension({ name: 'Date', expression: '[Commerce.Date]' });

  const rankingMeasureFromJaql = (by: Record<string, unknown>) => {
    const filter = createFilterFromJaqlInternal(
      {
        table: 'Brand',
        column: 'Brand',
        datatype: 'text',
        title: 'Top 5 Brand by measure',
        dim: '[Brand.Brand]',
        filter: { top: 5, by },
      } as unknown as FilterJaqlInternal,
      'ranking-guid',
    );
    if (!isRankingFilter(filter)) throw new Error('expected a ranking filter');
    return filter.measure;
  };

  it('should be the same for one measure however it is titled, formatted or sorted', () => {
    const plain = measureFactory.sum(revenue);
    const dressed = measureFactory.sum(revenue, 'Total').format('0.0a').sort(Sort.Descending);

    expect(getMeasureCompareId(dressed)).toBe(getMeasureCompareId(plain));
  });

  it('should tell apart measures that differ in aggregation or attribute', () => {
    const base = getMeasureCompareId(measureFactory.sum(revenue));

    expect(getMeasureCompareId(measureFactory.average(revenue))).not.toBe(base);
    expect(getMeasureCompareId(measureFactory.sum(cost))).not.toBe(base);
  });

  it('should tell apart one date attribute aggregated at different levels', () => {
    expect(getMeasureCompareId(measureFactory.countDistinct(date.Years))).not.toBe(
      getMeasureCompareId(measureFactory.countDistinct(date.Months)),
    );
  });

  describe('calculated measures', () => {
    const formula = (context: Record<string, unknown>, expression = 'SUM([a]) / SUM([b])') =>
      measureFactory.customFormula('Ratio', expression, context as never);

    it('should ignore the name and the order of the context entries', () => {
      const first = formula({
        '[a]': measureFactory.sum(revenue),
        '[b]': measureFactory.sum(cost),
      });
      const second = measureFactory.customFormula('Other name', 'SUM([a]) / SUM([b])', {
        '[b]': measureFactory.sum(cost),
        '[a]': measureFactory.sum(revenue),
      });

      expect(getMeasureCompareId(second)).toBe(getMeasureCompareId(first));
    });

    it('should tell apart a different expression or a different context entry', () => {
      const context = { '[a]': measureFactory.sum(revenue), '[b]': measureFactory.sum(cost) };
      const base = getMeasureCompareId(formula(context));

      expect(getMeasureCompareId(formula(context, 'SUM([a]) * SUM([b])'))).not.toBe(base);
      expect(
        getMeasureCompareId(formula({ ...context, '[b]': measureFactory.average(cost) })),
      ).not.toBe(base);
    });

    it('should read attributes held in the context as well as measures', () => {
      const byRevenue = formula({ '[a]': revenue }, 'COUNT([a])');
      const byCost = formula({ '[a]': cost }, 'COUNT([a])');

      expect(getMeasureCompareId(byRevenue)).not.toBe(getMeasureCompareId(byCost));
    });
  });

  describe('against a measure rebuilt from a stored ranking filter', () => {
    // The rebuilt measure is titled with the ranking message, which the original never carries.
    it('should match a base measure', () => {
      const rebuilt = rankingMeasureFromJaql({
        table: 'Commerce',
        column: 'Revenue',
        datatype: 'numeric',
        dim: '[Commerce.Revenue]',
        agg: 'sum',
      });

      expect(getMeasureCompareId(rebuilt)).toBe(getMeasureCompareId(measureFactory.sum(revenue)));
    });

    it('should match a base measure over a date level', () => {
      const rebuilt = rankingMeasureFromJaql({
        table: 'Commerce',
        column: 'Date',
        datatype: 'datetime',
        dim: '[Commerce.Date]',
        level: 'years',
        agg: 'count',
      });

      expect(getMeasureCompareId(rebuilt)).toBe(
        getMeasureCompareId(measureFactory.countDistinct(date.Years)),
      );
      expect(getMeasureCompareId(rebuilt)).not.toBe(
        getMeasureCompareId(measureFactory.countDistinct(date.Months)),
      );
    });

    it('should match a calculated measure', () => {
      const rebuilt = rankingMeasureFromJaql({
        formula: 'SUM([a])',
        context: { '[a]': { table: 'Commerce', column: 'Revenue', dim: '[Commerce.Revenue]' } },
      });
      const original = measureFactory.customFormula('Weighted', 'SUM([a])', { '[a]': revenue });

      expect(getMeasureCompareId(rebuilt)).toBe(getMeasureCompareId(original));
    });
  });
});
