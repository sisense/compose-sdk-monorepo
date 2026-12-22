import type { Measure } from '@sisense/sdk-data';

import { FilterOption } from '../../../criteria-filter-tile/criteria-filter-operations.js';

/** Conditions of the numeric condition section, by name. */
export const NumericCondition = {
  EXCLUDE: 'exclude',
  EQUALS: FilterOption.EQUALS_NUMERIC,
  NOT_EQUALS: FilterOption.NOT_EQUALS_NUMERIC,
  LESS_THAN: FilterOption.LESS_THAN,
  LESS_THAN_OR_EQUAL: FilterOption.LESS_THAN_OR_EQUAL,
  GREATER_THAN: FilterOption.GREATER_THAN,
  GREATER_THAN_OR_EQUAL: FilterOption.GREATER_THAN_OR_EQUAL,
  TOP: FilterOption.TOP,
  BOTTOM: FilterOption.BOTTOM,
} as const;

/** A condition of the numeric condition section. */
export type NumericConditionType = (typeof NumericCondition)[keyof typeof NumericCondition];

/** State of the numeric condition section that a filter is built from. */
export type NumericConditionFilterData = {
  condition: NumericConditionType;
  value: string;
  selectedMembers: string[];
  multiSelectEnabled: boolean;
  rankingCount?: number;
  rankingMeasure?: Measure | null;
};
