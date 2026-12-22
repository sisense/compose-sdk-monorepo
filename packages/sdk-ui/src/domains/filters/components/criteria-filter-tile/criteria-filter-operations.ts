import type { TFunction } from '@sisense/sdk-common';
import type {
  Attribute,
  ExcludeFilter,
  Filter,
  Measure,
  NumericFilter,
  RankingFilter,
  TextFilter,
} from '@sisense/sdk-data';
import {
  filterFactory,
  FilterTypes,
  MetadataTypes,
  NumericOperators,
  RankingOperators,
  TextOperators,
} from '@sisense/sdk-data';

import { TranslatableError } from '@/infra/translation/translatable-error';

/**
 * Collection of filter options for the `CriteriaFilterMenu`,
 * to be provided to subcomponents as the `filterType` prop.
 */
export const FilterOption = {
  // exclude - special case, contains numeric filter as attribute
  NOT_BETWEEN: `${FilterTypes.exclude}${NumericOperators.From}${NumericOperators.To}`,
  // ranking
  TOP: `${FilterTypes.ranking}${RankingOperators.Top}`,
  BOTTOM: `${FilterTypes.ranking}${RankingOperators.Bottom}`,
  // numeric
  BETWEEN: `${FilterTypes.numeric}${NumericOperators.From}${NumericOperators.To}`,
  EQUALS_NUMERIC: `${FilterTypes.numeric}${NumericOperators.Equals}`,
  NOT_EQUALS_NUMERIC: `${FilterTypes.numeric}${NumericOperators.DoesntEqual}`,
  LESS_THAN: `${FilterTypes.numeric}${NumericOperators.ToNotEqual}`,
  LESS_THAN_OR_EQUAL: `${FilterTypes.numeric}${NumericOperators.To}`,
  GREATER_THAN: `${FilterTypes.numeric}${NumericOperators.FromNotEqual}`,
  GREATER_THAN_OR_EQUAL: `${FilterTypes.numeric}${NumericOperators.From}`,
  // text
  EQUALS_TEXT: `${FilterTypes.text}${TextOperators.Equals}`,
  NOT_EQUALS_TEXT: `${FilterTypes.text}${TextOperators.DoesntEqual}`,
  CONTAINS: `${FilterTypes.text}${TextOperators.Contains}`,
  NOT_CONTAIN: `${FilterTypes.text}${TextOperators.DoesntContain}`,
  STARTS_WITH: `${FilterTypes.text}${TextOperators.StartsWith}`,
  NOT_STARTS_WITH: `${FilterTypes.text}${TextOperators.DoesntStartWith}`,
  ENDS_WITH: `${FilterTypes.text}${TextOperators.EndsWith}`,
  NOT_ENDS_WITH: `${FilterTypes.text}${TextOperators.DoesntEndWith}`,
  LIKE: `${FilterTypes.text}${TextOperators.Like}`,
} as const;

/**
 * Criteria filter option. Typed as a key of {@link FilterOption}, although the components pass
 * around, and {@link CRITERIA_FILTER_MAP} is keyed by, the option values.
 */
export type FilterOptionType = keyof typeof FilterOption;

/**
 * Object containing related information for a filter option,
 * including the function to be used for filtering, the number of inputs,
 * and the symbols to be displayed in the UI as field labels.
 * Ranked indicates whether the filter is ranked (e.g. Top 10).
 */
export type FilterInfo = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- filter factories with different signatures share this field
  fn: (...args: any[]) => Filter;
  inputCount: number;
  symbols: string[];
  message: string;
  ranked: boolean;
  type: string;
};

/**
 * Map of {@link FilterOption} to {@link FilterInfo}
 * for each type of filter available.
 */
export const CRITERIA_FILTER_MAP: { [key: string]: FilterInfo } = {
  [FilterOption.EQUALS_NUMERIC]: {
    fn: filterFactory.equals,
    inputCount: 1,
    symbols: ['='],
    message: 'criteriaFilter.equals',
    ranked: false,
    type: FilterTypes.numeric,
  },
  [FilterOption.NOT_EQUALS_NUMERIC]: {
    fn: filterFactory.doesntEqual,
    inputCount: 1,
    symbols: ['≠'],
    message: 'criteriaFilter.notEquals',
    ranked: false,
    type: FilterTypes.numeric,
  },
  [FilterOption.LESS_THAN]: {
    fn: filterFactory.lessThan,
    inputCount: 1,
    symbols: ['<'],
    message: 'criteriaFilter.lessThan',
    ranked: false,
    type: FilterTypes.numeric,
  },
  [FilterOption.LESS_THAN_OR_EQUAL]: {
    fn: filterFactory.lessThanOrEqual,
    inputCount: 1,
    symbols: ['≤'],
    message: 'criteriaFilter.lessThanOrEqual',
    ranked: false,
    type: FilterTypes.numeric,
  },
  [FilterOption.GREATER_THAN]: {
    fn: filterFactory.greaterThan,
    inputCount: 1,
    symbols: ['>'],
    message: 'criteriaFilter.greaterThan',
    ranked: false,
    type: FilterTypes.numeric,
  },
  [FilterOption.GREATER_THAN_OR_EQUAL]: {
    fn: filterFactory.greaterThanOrEqual,
    inputCount: 1,
    symbols: ['≥'],
    message: 'criteriaFilter.greaterThanOrEqual',
    ranked: false,
    type: FilterTypes.numeric,
  },
  [FilterOption.BETWEEN]: {
    fn: filterFactory.between,
    inputCount: 2,
    symbols: ['≥', '≤'],
    message: 'criteriaFilter.between',
    ranked: false,
    type: FilterTypes.numeric,
  },
  [FilterOption.NOT_BETWEEN]: {
    fn: (attribute: Attribute, valueA: number, valueB: number): Filter => {
      return filterFactory.exclude(filterFactory.between(attribute, valueA, valueB), undefined);
    },
    inputCount: 2,
    symbols: ['≤', '≥'],
    message: 'criteriaFilter.notBetween',
    ranked: false,
    type: FilterTypes.exclude,
  },
  [FilterOption.TOP]: {
    fn: filterFactory.topRanking,
    inputCount: 2,
    symbols: ['Top', 'by'],
    message: 'criteriaFilter.top',
    ranked: true,
    type: FilterTypes.ranking,
  },
  [FilterOption.BOTTOM]: {
    fn: filterFactory.bottomRanking,
    inputCount: 2,
    symbols: ['Bottom', 'by'],
    message: 'criteriaFilter.bottom',
    ranked: true,
    type: FilterTypes.ranking,
  },
  [FilterOption.EQUALS_TEXT]: {
    fn: filterFactory.equals,
    inputCount: 1,
    symbols: [],
    message: 'criteriaFilter.equals',
    ranked: false,
    type: FilterTypes.text,
  },
  [FilterOption.NOT_EQUALS_TEXT]: {
    fn: filterFactory.doesntEqual,
    inputCount: 1,
    symbols: [],
    message: 'criteriaFilter.notEquals',
    ranked: false,
    type: FilterTypes.text,
  },
  [FilterOption.CONTAINS]: {
    fn: filterFactory.contains,
    inputCount: 1,
    symbols: [],
    message: 'criteriaFilter.contains',
    ranked: false,
    type: FilterTypes.text,
  },
  [FilterOption.NOT_CONTAIN]: {
    fn: filterFactory.doesntContain,
    inputCount: 1,
    symbols: [],
    message: 'criteriaFilter.notContains',
    ranked: false,
    type: FilterTypes.text,
  },
  [FilterOption.STARTS_WITH]: {
    fn: filterFactory.startsWith,
    inputCount: 1,
    symbols: [],
    message: 'criteriaFilter.startsWith',
    ranked: false,
    type: FilterTypes.text,
  },
  [FilterOption.NOT_STARTS_WITH]: {
    fn: filterFactory.doesntStartWith,
    inputCount: 1,
    symbols: [],
    message: 'criteriaFilter.notStartsWith',
    ranked: false,
    type: FilterTypes.text,
  },
  [FilterOption.ENDS_WITH]: {
    fn: filterFactory.endsWith,
    inputCount: 1,
    symbols: [],
    message: 'criteriaFilter.endsWith',
    ranked: false,
    type: FilterTypes.text,
  },
  [FilterOption.NOT_ENDS_WITH]: {
    fn: filterFactory.doesntEndWith,
    inputCount: 1,
    symbols: [],
    message: 'criteriaFilter.notEndsWith',
    ranked: false,
    type: FilterTypes.text,
  },
  [FilterOption.LIKE]: {
    fn: filterFactory.like,
    inputCount: 1,
    symbols: [],
    message: 'criteriaFilter.like',
    ranked: false,
    type: FilterTypes.text,
  },
};

class UnsupportedFilterError extends TranslatableError {
  constructor(filter: Filter) {
    super('errors.unsupportedFilter', { filter: JSON.stringify(filter) });
  }
}

/**
 * Given an input filter, use the filterType and operators to determine
 * the corresponding {@link FilterOption} and {@link FilterInfo}.
 *
 * @param filter - Exclude (of a numeric filter), ranking, numeric or text filter.
 * @returns The {@link FilterOption} value that matches the filter type and operators.
 * @throws An `UnsupportedFilterError` for any other filter type, or when no option matches.
 */
export const filterToOption = (filter: Filter): FilterOptionType => {
  let operatorA: string | undefined = '';
  let operatorB: string | undefined = '';
  switch (filter.filterType) {
    case FilterTypes.exclude:
      operatorA = ((filter as ExcludeFilter).filter as NumericFilter).operatorA;
      operatorB = ((filter as ExcludeFilter).filter as NumericFilter).operatorB;
      break;
    case FilterTypes.ranking:
      operatorA = (filter as RankingFilter).operator;
      break;
    case FilterTypes.numeric:
      operatorA = (filter as NumericFilter).operatorA;
      operatorB = (filter as NumericFilter).operatorB;
      break;
    case FilterTypes.text:
      operatorA = (filter as TextFilter).operatorA;
      operatorA = (filter as TextFilter).operatorA;
      break;
    default:
      throw new UnsupportedFilterError(filter);
  }
  const opStr = `${filter.filterType}${operatorA ?? ''}${operatorB ?? ''}`;
  const key = Object.keys(FilterOption).find(
    (option) => FilterOption[option as keyof typeof FilterOption] == opStr,
  ) as keyof typeof FilterOption;
  if (FilterOption[key] === undefined) throw new UnsupportedFilterError(filter);
  return FilterOption[key] as FilterOptionType;
};

/** Value of a criteria filter input: a number, a text, or the measure to rank by. */
export type CriteriaFilterValueType = string | number | Measure;

/**
 * Reads the input values of a criteria filter: its `valueA` and `valueB`, the inner numeric
 * filter's values for an exclude filter, or the count and measure of a ranking filter.
 *
 * @param filter - Exclude, ranking, numeric or text filter.
 * @returns The defined values in input order; an empty array for any other filter type.
 */
export const filterToDefaultValues = (filter: Filter): CriteriaFilterValueType[] => {
  const values: CriteriaFilterValueType[] = [];
  let valA: CriteriaFilterValueType | undefined = undefined;
  let valB: CriteriaFilterValueType | undefined = undefined;
  switch (filter.filterType) {
    case FilterTypes.exclude:
      valA = ((filter as ExcludeFilter).filter as NumericFilter).valueA;
      valB = ((filter as ExcludeFilter).filter as NumericFilter).valueB;
      break;
    case FilterTypes.ranking:
      valA = (filter as RankingFilter).count;
      valB = (filter as RankingFilter).measure;
      break;
    case FilterTypes.numeric:
      valA = (filter as NumericFilter).valueA;
      valB = (filter as NumericFilter).valueB;
      break;
    case FilterTypes.text:
      valA = (filter as TextFilter).valueA;
      valB = (filter as TextFilter).valueB;
      break;
    default:
  }
  if (valA !== undefined) values.push(valA);
  if (valB !== undefined) values.push(valB);
  return values;
};

/**
 * Converts criteria filter values to displayable values, replacing each measure with its name.
 *
 * @param values - Criteria filter values.
 * @returns The values, with every measure replaced by its name.
 */
export const valuesToDisplayValues = (values: CriteriaFilterValueType[]): (string | number)[] => {
  return values.map((value) => {
    if (MetadataTypes.isMeasure(value)) return (value as Measure).name;
    return value as string | number;
  });
};

/**
 * Gets the translated label of a ranking filter option: top or bottom.
 *
 * @param filterType - Filter option; any option other than {@link FilterOption}.TOP counts as
 *   bottom.
 * @param t - Translation function.
 * @returns The translated "top" or "bottom" label.
 */
export const getRankingTypeLabel = (filterType: FilterOptionType, t: TFunction): string => {
  return filterType === (FilterOption.TOP as FilterOptionType)
    ? t('filterEditor.conditions.top')
    : t('filterEditor.conditions.bottom');
};

/**
 * Translates a criteria filter message with its value placeholder left empty, to be used as a
 * field label.
 *
 * @param message - Translation key of the message.
 * @param t - Translation function.
 * @returns The translated message without a value.
 */
export const translatedMsgNoVal = (message: string, t: TFunction) => {
  return t(message, { val: '---' }).replace('---', '');
};

/**
 * Maps a filter type to the type of the HTML input that edits its values.
 *
 * @param filterType - Filter type, as in {@link FilterInfo}.type.
 * @returns `'number'` for exclude, ranking and numeric filters; `'text'` otherwise.
 */
export const filterTypeToInputType = (filterType: string): string => {
  switch (filterType) {
    case FilterTypes.exclude:
    case FilterTypes.ranking:
    case FilterTypes.numeric:
      return 'number';
    case FilterTypes.text:
    default:
      return 'text';
  }
};
