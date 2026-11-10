import { useEffect, useState } from 'react';

import type { DataSource, Filter, LevelAttribute } from '@sisense/sdk-data';
import { convertDataSource, measureFactory } from '@sisense/sdk-data';

import { useSisenseContext } from '../../../../../infra/contexts/sisense-context/sisense-context';
import { useSetError } from '../../../../../infra/error-boundary/use-set-error';
import { useSyncedState } from '../../../../../shared/hooks/use-synced-state';
import type { QueryDescription } from '../../../../query-execution/core/execute-query';
import { executeQuery } from '../../../../query-execution/core/execute-query';
import { haveQueryParamsChanged } from '../../../../query-execution/hooks/shared/query-params-comparator';

/** Earliest and latest dates a date range filter tile lets the user pick. */
export type DateLimits = {
  minDate?: string;
  maxDate?: string;
};

const isSameQuery = (current: QueryDescription, next: QueryDescription) =>
  !haveQueryParamsChanged(current, next);

type UseDateLimitsParams = {
  /** Limits set by the user; when both are set, no query runs. */
  userLimits: DateLimits;
  /** Date level attribute of the filter. */
  attribute: LevelAttribute;
  /** Data source of the query, unless the attribute names its own. */
  dataSource?: DataSource;
  /** Filters the query runs under. */
  parentFilters?: Filter[];
  /** Whether the query may run. Defaults to `true`. */
  enabled?: boolean;
};

/**
 * Returns the date limits of a date range filter tile: the ones the user set, completed by the
 * `min`/`max` of the attribute queried under the parent filters.
 *
 * @param params - Limits, attribute and query settings.
 * @returns The limits (`null` until both are known), and whether they are still unknown because
 * the first query is running. Later queries keep the previous limits until they answer.
 */
export const useDateLimits = (
  params: UseDateLimitsParams,
): { dateLimits: Required<DateLimits> | null; isInitialLoading: boolean } => {
  const { userLimits, attribute, dataSource, parentFilters, enabled = true } = params;
  const [fetchedLimits, setFetchedLimits] = useState<Required<DateLimits> | null>(null);
  const { isInitialized: isAppInitialized, app } = useSisenseContext();
  const setError = useSetError();
  const shouldFetchLimits =
    enabled && !isLimitsDefinedByUser(userLimits) && isAppInitialized && app;
  // A tile gets a deep clone of its filter, attribute included, on every change (expand and
  // collapse too), so the query is kept by value and runs again only when it really changes
  const [query] = useSyncedState<QueryDescription>(
    {
      // prioritize attribute dataSource for the use case of multi-source dashboard
      dataSource: attribute.dataSource ? convertDataSource(attribute.dataSource) : dataSource,
      measures: [measureFactory.min(attribute), measureFactory.max(attribute)],
      filters: parentFilters,
    },
    { syncCompareFn: isSameQuery },
  );

  useEffect(() => {
    if (!shouldFetchLimits) {
      return;
    }

    // A query replaced before its answer arrives must not overwrite the newer limits
    let ignore = false;
    void executeQuery(query, app)
      .then((data) => {
        if (ignore) {
          return;
        }
        const queryMembers = data.rows[0];
        setFetchedLimits({
          minDate: queryMembers[0].data as string,
          maxDate: queryMembers[1].data as string,
        });
      })
      .catch((error) => {
        if (!ignore) {
          setError(error);
        }
      });
    return () => {
      ignore = true;
    };
  }, [app, query, shouldFetchLimits, setError]);
  return {
    dateLimits: mergeDateLimits(userLimits, fetchedLimits),
    isInitialLoading: !!shouldFetchLimits && !fetchedLimits,
  };
};

function isLimitsDefinedByUser(userLimits: DateLimits): userLimits is Required<DateLimits> {
  return userLimits.minDate !== undefined && userLimits.maxDate !== undefined;
}

function mergeDateLimits(
  userLimits: DateLimits,
  serverLimits: Required<DateLimits> | null,
): Required<DateLimits> | null {
  const minDate = userLimits.minDate ?? serverLimits?.minDate;
  const maxDate = userLimits.maxDate ?? serverLimits?.maxDate;
  return minDate && maxDate ? { minDate, maxDate } : null;
}
