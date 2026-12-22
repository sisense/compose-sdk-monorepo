import { useEffect, useState } from 'react';

import type {
  Attribute,
  Data,
  DataSource,
  Filter,
  FilterRelationsJaql,
  Measure,
} from '@sisense/sdk-data';
import { isDataSource } from '@sisense/sdk-data';
import isEqual from 'lodash-es/isEqual';

import { hasAdvancedAnalyticsMeasure } from '@/domains/visualizations/core/chart-data-options/apply-styled-options-to-query';
import {
  isDerivedResultColumn,
  isMeasureColumn,
  translateColumnToAttribute,
  translateColumnToMeasure,
} from '@/domains/visualizations/core/chart-data-options/utils';
import type { ClientApplication } from '@/infra/app/types';
import { useSisenseContext } from '@/infra/contexts/sisense-context/sisense-context';
import { useSetError } from '@/infra/error-boundary/use-set-error';
import { TranslatableError } from '@/infra/translation/translatable-error';
import type { TableProps } from '@/props';

import {
  executeQueryWithCache,
  executeQuery as executeQueryWithoutCache,
  executeQueryWithRowCount,
} from '../../../../query-execution/core/execute-query';
import type { TableDataOptionsInternal } from '../../../core/chart-data-options/types';
import type { DataColumnNamesMapping } from '../../../core/chart-data-options/validate-data-options';

type UseDataProps = {
  dataSet: Data | DataSource | undefined;
  dataOptions: TableDataOptionsInternal | null;
  dataColumnNamesMapping: DataColumnNamesMapping;
  filters: Filter[] | undefined;
  filterRelations: FilterRelationsJaql | undefined;
  count: number;
  offset: number;
  /**
   * Whether to additionally request the query's total row count, ignoring
   * `count`/`offset` paging. See {@link TableProps.includeTotalRows}.
   */
  includeTotalRows?: boolean;
};

/**
 * Represents the absolute row range covered by `data` for a query-backed (`DataSource`) table.
 *
 * `start` is inclusive. `end` is exclusive.
 */
export type LoadedRowRange = { start: number; end: number };

type UseTableDataResult = {
  data: Data | null;
  dataOptions: TableDataOptionsInternal | null;
  dataColumnNamesMapping: DataColumnNamesMapping;
  /** `null` for static (already fully in-memory) data. */
  loadedRowRange: LoadedRowRange | null;
  /**
   * Total row count of the table's query, ignoring `count`/`offset` paging.
   * Populated only when `includeTotalRows` is enabled and the Sisense instance
   * supports the row count API; `undefined` otherwise.
   */
  rowCount?: number;
};

/**
 * Splits the table's columns into the attributes and measures to query. Derived result columns
 * (such as a forecast's confidence bounds) are skipped: they come back in their measure's result.
 *
 * @param dataOptions - The internal table data options.
 * @returns The `attributes` and `measures` of the table query, in column order.
 */
export const getTableAttributesAndMeasures = (dataOptions: TableDataOptionsInternal) => {
  const attributes: Attribute[] = [];
  const measures: Measure[] = [];

  for (const column of dataOptions.columns) {
    // Not requested — sourced from an already-requested measure's own query result
    // (e.g. a forecast measure's confidence-interval bounds).
    if (isDerivedResultColumn(column)) {
      continue;
    }
    if (isMeasureColumn(column)) {
      measures.push(translateColumnToMeasure(column));
    } else {
      attributes.push(translateColumnToAttribute(column));
    }
  }

  return { attributes, measures };
};

/** What the previous query established about the rows after its loaded window. */
type Continuation = {
  /** Absolute row range loaded by the current query, `null` before its first result. */
  range: LoadedRowRange | null;
  /** Whether the last result had rows past the requested `count`. */
  hasMore: boolean;
};

const INITIAL_CONTINUATION: Continuation = { range: null, hasMore: true };

/** Inputs whose change, by reference, makes the hook decide again what to load. */
type LoadInputs = {
  app: ClientApplication | undefined;
  dataSet: Data | DataSource | undefined;
  originalDataOptions: TableDataOptionsInternal | null;
  originalDataColumnNamesMapping: DataColumnNamesMapping;
  filters: Filter[] | undefined;
  filterRelations: FilterRelationsJaql | undefined;
  offset: number;
  count: number;
  includeTotalRows: boolean | undefined;
  isInitialized: boolean;
  setError: (error: Error) => void;
};

/** What the hook loads for a given set of inputs. */
type LoadRequest =
  | { kind: 'none' }
  | { kind: 'missingContext' }
  | { kind: 'static'; data: Data; dataOptions: TableDataOptionsInternal }
  | {
      kind: 'query';
      app: ClientApplication;
      dataSource: DataSource | undefined;
      dataOptions: TableDataOptionsInternal;
      dataColumnNamesMapping: DataColumnNamesMapping;
      filters: Filter[] | undefined;
      filterRelations: FilterRelationsJaql | undefined;
      count: number;
      offset: number;
      includeTotalRows: boolean | undefined;
      /** The loaded window the result extends when it starts where the window ends. */
      previousRange: LoadedRowRange | null;
    };

/**
 * Decides what to load for the given inputs.
 *
 * @param inputs - The hook inputs.
 * @param continuation - What the current query established so far.
 * @returns The static data to show, the query to run, a missing Sisense context to report, or
 *   nothing — when the data options are missing, there is no app yet, or the offset continues a
 *   window already known to be exhausted.
 */
const decideLoadRequest = (inputs: LoadInputs, continuation: Continuation): LoadRequest => {
  const { app, dataSet, originalDataOptions, offset } = inputs;
  if (!originalDataOptions) return { kind: 'none' };
  if (!isDataSource(dataSet)) {
    return { kind: 'static', data: dataSet, dataOptions: originalDataOptions };
  }
  if (!inputs.isInitialized) return { kind: 'missingContext' };

  // Skip only when extending sequentially past a window already known to be exhausted.
  // A jump to a different (e.g. earlier) offset must still fetch even if the last
  // sequential fetch ran out of data further ahead.
  const isSequentialContinuation = continuation.range !== null && offset === continuation.range.end;
  if (!app || (isSequentialContinuation && !continuation.hasMore)) return { kind: 'none' };

  return {
    kind: 'query',
    app,
    dataSource: dataSet,
    dataOptions: originalDataOptions,
    dataColumnNamesMapping: inputs.originalDataColumnNamesMapping,
    filters: inputs.filters,
    filterRelations: inputs.filterRelations,
    count: inputs.count,
    offset,
    includeTotalRows: inputs.includeTotalRows,
    previousRange: continuation.range,
  };
};

/**
 * Whether two records hold the same values, each compared by identity.
 *
 * @param previous - The record from an earlier render.
 * @param next - The record from this render, with the same keys.
 * @returns `true` when every value is identical.
 */
const haveSameValues = <T extends Record<string, unknown>>(previous: T, next: T): boolean =>
  Object.keys(next).every((key) => Object.is(previous[key], next[key]));

/**
 * Loads the rows a table shows. Static data is passed through as is. For a data source, it queries
 * `count` rows from `offset` (asking for one extra row to tell whether more data exists), and
 * appends the result to the loaded rows when it starts where they end, or replaces them otherwise.
 * Query errors go to the error boundary.
 *
 * @param props - The data set (static data or a data source), the internal data options and their
 *   column names mapping, the filters and filter relations, the page `count` and `offset`, and
 *   whether to request the total row count.
 * @returns The loaded data (`null` while a query runs), the data options and column names mapping
 *   that match it, the absolute row range it covers, and the total row count when requested.
 */
export const useTableData = (props: UseDataProps): UseTableDataResult => {
  const {
    dataSet,
    dataOptions: originalDataOptions,
    dataColumnNamesMapping: originalDataColumnNamesMapping,
    filters,
    filterRelations,
    count,
    offset,
    includeTotalRows,
  } = props;
  const setError = useSetError();
  const { isInitialized, app } = useSisenseContext();
  const [data, setData] = useState(isDataSource(dataSet) ? null : dataSet);
  const [dataOptions, setDataOptions] = useState(originalDataOptions);
  const [dataColumnNamesMapping, setDataColumnNamesMapping] = useState(
    originalDataColumnNamesMapping,
  );
  const [rowCount, setRowCount] = useState<number | undefined>(undefined);
  const [loadedRowRange, setLoadedRowRange] = useState<LoadedRowRange | null>(null);
  const [continuation, setContinuation] = useState(INITIAL_CONTINUATION);

  // Identifies the query itself, independent of `offset`. When it changes, the loaded window
  // and exhaustion flag from the previous query no longer apply and must not suppress the
  // first fetch of the new one (e.g. an empty result landing at the same offset as a reset).
  // Compared by value, not reference, since callers may pass new but equivalent object/array
  // literals across renders (e.g. plain page-forward navigation) without that being a real
  // query change.
  const queryIdentity = {
    dataSet,
    originalDataOptions,
    filters,
    filterRelations,
    count,
    includeTotalRows,
  };
  const [continuationQueryIdentity, setContinuationQueryIdentity] = useState(queryIdentity);
  const isNewQuery = !isEqual(continuationQueryIdentity, queryIdentity);
  if (isNewQuery) {
    setContinuationQueryIdentity(queryIdentity);
    setContinuation(INITIAL_CONTINUATION);
  }
  const currentContinuation = isNewQuery ? INITIAL_CONTINUATION : continuation;

  // Decided during render, whenever an input changes by reference, so the loading state and the
  // static data switch on the render that shows the new inputs. The effect below runs the query.
  const loadInputs: LoadInputs = {
    app,
    dataSet,
    originalDataOptions,
    originalDataColumnNamesMapping,
    filters,
    filterRelations,
    offset,
    count,
    includeTotalRows,
    isInitialized,
    setError,
  };
  const [request, setRequest] = useState(() => decideLoadRequest(loadInputs, INITIAL_CONTINUATION));
  const [isLoading, setIsLoading] = useState(request.kind === 'query');
  const [requestInputs, setRequestInputs] = useState(loadInputs);
  if (!haveSameValues(requestInputs, loadInputs)) {
    const nextRequest = decideLoadRequest(loadInputs, currentContinuation);
    setRequestInputs(loadInputs);
    setRequest(nextRequest);
    if (nextRequest.kind === 'query') {
      setIsLoading(true);
      if (!nextRequest.includeTotalRows) {
        setRowCount(undefined);
      }
    } else if (nextRequest.kind === 'static') {
      // A query decided earlier in this render may never commit, so its `finally` would never
      // clear the loading state.
      setIsLoading(false);
      setData(nextRequest.data);
      setDataOptions(nextRequest.dataOptions);
      setDataColumnNamesMapping(originalDataColumnNamesMapping);
      setContinuation({ ...currentContinuation, range: null });
      setLoadedRowRange(null);
      setRowCount(undefined);
    }
  }

  useEffect(() => {
    if (request.kind === 'missingContext') {
      setError(new TranslatableError('errors.chartNoSisenseContext'));
      return;
    }
    if (request.kind !== 'query') return;

    let ignore = false;
    const { app, dataOptions, count, offset, includeTotalRows, previousRange } = request;
    const { attributes, measures } = getTableAttributesAndMeasures(dataOptions);

    const baseExecuteQuery = app.settings.queryCacheConfig?.enabled
      ? executeQueryWithCache
      : executeQueryWithoutCache;

    const queryDescription = {
      dataSource: request.dataSource,
      dimensions: attributes,
      measures,
      filters: request.filters,
      filterRelations: request.filterRelations,
      count: count + 1,
      offset,
      // ungroup is needed so query without aggregation returns correct result. Skipped when a
      // trend/forecast measure is present — those backend functions require a grouped,
      // monotonically-sorted-by-date query.
      ungroup: !hasAdvancedAnalyticsMeasure(measures),
    };

    const dataPromise = includeTotalRows
      ? executeQueryWithRowCount(queryDescription, app, undefined, baseExecuteQuery).then(
          (result) => {
            if (!ignore) setRowCount(result.rowCount);
            return result.data;
          },
        )
      : baseExecuteQuery(queryDescription, app);

    dataPromise
      .then((queryResult) => {
        if (ignore) return;

        const hasMore = queryResult.rows.length > count;
        const rows = hasMore ? queryResult.rows.slice(0, count) : queryResult.rows;

        // Appends only when this batch picks up exactly where the loaded window left off;
        // any other offset (e.g. a jump to a distant page) replaces the loaded window instead.
        const isContiguousExtension = previousRange !== null && offset === previousRange.end;

        setData((d) =>
          isContiguousExtension && d
            ? { columns: queryResult.columns, rows: [...d.rows, ...rows] }
            : { columns: queryResult.columns, rows },
        );

        const newRange: LoadedRowRange = {
          start: isContiguousExtension ? previousRange.start : offset,
          end: offset + rows.length,
        };
        setContinuation({ range: newRange, hasMore });
        setLoadedRowRange(newRange);

        setDataOptions(dataOptions);
        setDataColumnNamesMapping(request.dataColumnNamesMapping);
      })
      .finally(() => {
        setIsLoading(false);
      })
      .catch((e: Error) => {
        if (!ignore) {
          setError(e);
        }
      });

    // Set up cleanup function to ignore async fetch results of previous render
    // when the Effect is firing twice in Strict Mode
    // Reference: https://react.dev/learn/synchronizing-with-effects#fetching-data
    return () => {
      ignore = true;
    };
  }, [request, setError]);

  return {
    data: isLoading ? null : data,
    dataOptions,
    dataColumnNamesMapping,
    loadedRowRange,
    rowCount,
  };
};
