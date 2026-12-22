import { useCallback, useMemo } from 'react';

import type { DataSource, DimensionalLevelAttribute, Filter } from '@sisense/sdk-data';
import { convertDataSource, isDatetime, isMembersFilter, isNumber } from '@sisense/sdk-data';

import {
  formatDateValue,
  getDefaultDateMask,
} from '@/domains/query-execution/core/date-formats/apply-date-format.js';
import { useExecuteQueryInternal } from '@/domains/query-execution/hooks/use-execute-query/use-execute-query.js';
import { useSisenseContext } from '@/infra/contexts/sisense-context/sisense-context';
import { withTracking } from '@/infra/decorators/hook-decorators';
import { TranslatableError } from '@/infra/translation/translatable-error';
import type { HookEnableParam } from '@/shared/hooks/types';
import { parseISOWithTimezoneCheck } from '@/shared/utils/parseISOWithTimezoneCheck';

import type { Member, SelectedMember } from '../components/member-filter-tile/index.js';

/**
 * Returns new `members` array with members transformed to required type.
 *
 * @param members - Members as the query returned them.
 * @param type - Data type of the filter attribute.
 * @returns The members as strings for a non-numeric attribute, or as numbers for a numeric one;
 *   a member that is not a number stays as it is.
 */
function castMembersToType(members: string[], type: string) {
  return members.map((member) => {
    if (!isNumber(type)) {
      return member.toString();
    }
    // A numeric column can still hold a non-numeric member, such as the missing-value sentinel
    // `N\A`, which the query returns as a string. Keep it as is: NaN would match nothing.
    const numericMember = Number(member);
    return Number.isNaN(numericMember) ? member : numericMember;
  });
}

/**
 * The platform's "not available" member: what a cube returns for a missing value, and the
 * member Fusion translates back to NULL before a query is sent.
 */
const NOT_AVAILABLE_MEMBER = 'N\\A';

/**
 * Returns the member a queried value stands for.
 *
 * A live source such as Snowflake returns a NULL member as `{ data: null, text: null }`, and
 * the member query reaches this hook through `sdk-query-client` with no missing-value
 * normalisation. A members filter cannot hold `null`, so the null member becomes `N\A`:
 * the same member a cube returns, which can be listed, selected and matched like any other.
 *
 * @param value - The `data` of a member-query cell.
 * @returns The value itself, or `N\A` when it is `null` or `undefined`.
 */
function toQueriedMember<T>(value: T | null | undefined): T | string {
  return value === null || value === undefined ? NOT_AVAILABLE_MEMBER : value;
}

/**
 * Params for {@link useGetFilterMembers}.
 *
 * @public
 */
export interface GetFilterMembersParams extends HookEnableParam {
  /** Provided members filter. */
  filter: Filter;
  /** Default data source to use if filter does not have one. */
  defaultDataSource?: DataSource;
  /** List of filters this filter is dependent on. */
  parentFilters?: Filter[];
  /**
   * Number of requested members to return in the query result.
   *
   * If not specified, the default value is `20000`.
   *
   * @internal
   */
  count?: number;
  /**
   * Whether to allow original filter members to be included in the result even if they are not present in the loaded data.
   *
   * When enabled, filter members that are not found in the queried results will still be included
   * in the `selectedMembers` and `allMembers` arrays.
   *
   * Example case: there's no value for a specific date, but user still have to be able to select it in the filter.
   *
   * If not specified, the default value is `false`.
   *
   * @internal
   */
  allowMissingMembers?: boolean;
  /**
   * When true, also fetches the total member count (via query `includeRowCount`)
   * without loading every page. Exposed as {@link GetFilterMembersResult.totalMembersCount}.
   *
   * If not specified, the default value is `false`.
   *
   * @internal
   */
  includeTotalCount?: boolean;
}

/**
 * Result data of retrieving filter members.
 *
 * @public
 */
export interface GetFilterMembersData {
  /** Array of members that are currently selected. */
  selectedMembers: SelectedMember[];
  /** Array of all available members. */
  allMembers: Member[];
  /** Flag indicating whether members are excluded. */
  excludeMembers: boolean;
  /** Flag indicating if multiple selection is enabled. */
  enableMultiSelection: boolean;
  /** Flag indicating if there is a background filter applied. */
  hasBackgroundFilter: boolean;
}

/**
 * State of a filter members load that has succeeded.
 *
 * @public
 */
export interface FilterMembersSuccessState {
  /** Whether the data fetching is loading. */
  isLoading: false;
  /** Whether the data fetching has failed. */
  isError: false;
  /** Whether the data fetching has succeeded. */
  isSuccess: true;
  /** The status of the data fetching execution. */
  status: 'success';
  /** The error if any occurred. */
  error: undefined;
  /** The result data. */
  data: GetFilterMembersData;
}

/**
 * State of a filter members load that is loading.
 *
 * @public
 */
export interface FilterMembersLoadingState {
  /** Whether the data fetching is loading. */
  isLoading: true;
  /** Whether the data fetching has failed. */
  isError: false;
  /** Whether the data fetching has succeeded. */
  isSuccess: false;
  /** The status of the data fetching execution. */
  status: 'loading';
  /** The error if any occurred. */
  error: undefined;
  /** The result data. */
  data: GetFilterMembersData;
}

/**
 * State of a filter members load that has failed.
 *
 * @public
 */
export interface FilterMembersErrorState {
  /** Whether the data fetching is loading. */
  isLoading: false;
  /** Whether the data fetching has failed. */
  isError: true;
  /** Whether the data fetching has succeeded. */
  isSuccess: false;
  /** The status of the data fetching execution. */
  status: 'error';
  /** The error if any occurred. */
  error: Error;
  /** The result data. */
  data: undefined;
}

/**
 * States of the {@link useGetFilterMembers} hook.
 *
 * @public
 */
export type FilterMembersState =
  | FilterMembersLoadingState
  | FilterMembersErrorState
  | FilterMembersSuccessState;

/**
 * Result of the {@link useGetFilterMembers} hook.
 *
 * @public
 */
export type GetFilterMembersResult = FilterMembersState & {
  /**
   * Function to load more data rows.
   *
   * @internal
   */
  loadMore: (count: number) => void;
  /**
   * Flag indicating whether all items have been loaded.
   *
   * @internal
   */
  isAllItemsLoaded: boolean;
  /**
   * Total member count for the executed member query (ignores page `count`/`offset`,
   * but reflects `parentFilters` and the background filter, including any text search).
   * Populated only when {@link GetFilterMembersParams.includeTotalCount} is enabled
   * and the Sisense instance supports the row-count API; otherwise `undefined`.
   *
   * @internal
   */
  totalMembersCount?: number;
};

/**
 * {@link useGetFilterMembers} without tracking to be used inside other hooks or components in Compose SDK.
 *
 * @param params - Parameters of the query.
 * @returns The query state, the filter's selected, excluded and available members, and the
 *   paging helpers.
 */
export const useGetFilterMembersInternal = (
  params: GetFilterMembersParams,
): GetFilterMembersResult => {
  const {
    filter,
    defaultDataSource,
    parentFilters = [],
    count,
    enabled,
    allowMissingMembers = false,
    includeTotalCount = false,
  } = params;
  if (!isMembersFilter(filter)) {
    throw new TranslatableError('errors.notAMembersFilter');
  }

  const {
    attribute: filterAttribute,
    config: { backgroundFilter, enableMultiSelection, excludeMembers },
  } = filter;

  // TODO: this is a temporary fix for useExecuteQuery so the reference to
  // "dimensions" does not change on every render, causing infinite rerenders.
  const dimensions = useMemo(() => [filterAttribute], [filterAttribute]);
  const queryFilters = [...parentFilters];

  if (backgroundFilter) {
    queryFilters.push(backgroundFilter);
  }
  const { data, loadMore, isAllItemsLoaded, rowCount, ...loadState } = useExecuteQueryInternal({
    // prioritize attribute dataSource for the use case of multi-source dashboard
    dataSource: filterAttribute.dataSource
      ? convertDataSource(filterAttribute.dataSource)
      : defaultDataSource,
    dimensions,
    filters: queryFilters,
    count,
    enabled,
    includeRowCount: includeTotalCount,
  });

  const { app } = useSisenseContext();

  const formatDate = useCallback(
    (value: Date | string) => {
      // `data` is preserved across a dimension change (the query-state reducer keeps the
      // previous rows while the next query reloads), so there is a transient render where
      // `filterAttribute` is already a datelevel but `data.rows` still holds the previous
      // dimension's non-date values. Formatting those throws "Invalid time value" and
      // crashes the widget; fall back to the raw string until the new query resolves.
      const date = value instanceof Date ? value : parseISOWithTimezoneCheck(value);
      if (Number.isNaN(date.getTime())) {
        return String(value);
      }
      return formatDateValue(
        value,
        getDefaultDateMask((filterAttribute as DimensionalLevelAttribute).granularity),
        app?.settings?.locale,
      );
    },
    [filterAttribute, app?.settings?.locale],
  );

  const members = useMemo(
    () => castMembersToType(filter.members, filterAttribute.type),
    [filter.members, filterAttribute.type],
  );

  const deactivatedMembers = useMemo(
    () => castMembersToType(filter.config.deactivatedMembers ?? [], filterAttribute.type),
    [filter.config.deactivatedMembers, filterAttribute.type],
  );

  // Queried members with missing members when allowMissingMembers is enabled
  const availableMembers = useMemo(() => {
    // Queried members with applied date formatting
    const queriedMembers = (data?.rows || []).map((row) => {
      const member = toQueriedMember(row[0].data);
      return {
        data: member,
        text: isDatetime(filterAttribute.type) ? formatDate(member) : member.toString(),
      };
    });

    if (!allowMissingMembers) {
      return queriedMembers;
    }

    const queriedMemberData = queriedMembers.map((m) => m.data);

    // Find members that are in the filter but not in the queried data
    const missingMembers = members
      .filter((member) => !queriedMemberData.includes(member))
      .map((member) => ({
        data: member,
        // A date attribute is not numeric, so its members are already strings
        text: isDatetime(filterAttribute.type) ? formatDate(String(member)) : member.toString(),
      }));

    // Find deactivated members that are not in the queried data
    const missingDeactivatedMembers = deactivatedMembers
      .filter((member) => !queriedMemberData.includes(member) && !members.includes(member))
      .map((member) => ({
        data: member,
        // A date attribute is not numeric, so its members are already strings
        text: isDatetime(filterAttribute.type) ? formatDate(String(member)) : member.toString(),
      }));

    return [...missingMembers, ...missingDeactivatedMembers, ...queriedMembers];
  }, [data, allowMissingMembers, members, deactivatedMembers, filterAttribute.type, formatDate]);

  const selectedMembers: SelectedMember[] = useMemo(() => {
    // Find members that exist in the available data (includes missing members when allowMissingMembers is enabled)
    return availableMembers
      .filter(
        (availableMember) =>
          members.includes(availableMember.data) ||
          deactivatedMembers.includes(availableMember.data),
      )
      .map((availableMember) => ({
        key: availableMember.data.toString(),
        title: availableMember.text ?? availableMember.data.toString(),
        inactive: deactivatedMembers.includes(availableMember.data),
      }));
  }, [deactivatedMembers, members, availableMembers]);

  const allMembers: Member[] = useMemo(
    () =>
      availableMembers.map((availableMember) => ({
        key: availableMember.data.toString(),
        title: availableMember.text ?? availableMember.data.toString(),
      })),
    [availableMembers],
  );

  const hasBackgroundFilter = !!backgroundFilter && parentFilters.length === 0;
  const resultData = {
    selectedMembers,
    allMembers,
    excludeMembers,
    enableMultiSelection,
    hasBackgroundFilter,
  };

  if (loadState.isError) {
    return {
      ...loadState,
      data: undefined,
      loadMore,
      isAllItemsLoaded,
      totalMembersCount: includeTotalCount ? rowCount : undefined,
    };
  }

  return {
    ...loadState,
    data: resultData,
    loadMore,
    isAllItemsLoaded,
    totalMembersCount: includeTotalCount ? rowCount : undefined,
  };
};

/**
 * Hook that fetches members of the provided filter.
 *
 * Those members can be used to display a list of members in a third-party filter component such as Material UI Select.
 *
 * @example
 * Retrieve selected members from a Filter on Country of the Sample ECommerce data model.
 *
 * ```tsx
 * const {
 *   isLoading,
 *   data: { selectedMembers, allMembers, excludeMembers, enableMultiSelection },
 * } = useGetFilterMembers({ filter: filterFactory.members(DM.Country.Country, ['United States', 'Canada']) });
 *
 * if (isLoading) {
 *   return <div>Loading...</div>;
 * }
 * console.log('selectedMembers', selectedMembers);
 * ```
 *
 * @returns Results that contains the status of the filter query execution, the result data, or the error if any occurred.
 * @shortDescription Hook to fetch members of a filter
 * @group Filter Tiles
 * @public
 */
export const useGetFilterMembers = withTracking('useGetFilterMembers')(useGetFilterMembersInternal);
