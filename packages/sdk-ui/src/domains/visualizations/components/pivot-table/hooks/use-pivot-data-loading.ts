import { useCallback, useEffect, useState } from 'react';

import type { InitPageData, JaqlRequest } from '@sisense/sdk-pivot-query-client';
import type { PivotBuilder } from '@sisense/sdk-pivot-ui';
import { EVENT_QUERY_END, EVENT_QUERY_ERROR, EVENT_QUERY_START } from '@sisense/sdk-pivot-ui';
import { isHttpResponseError } from '@sisense/sdk-rest-client';

import { TranslatableError } from '@/infra/translation/translatable-error';
import { useHasChanged } from '@/shared/hooks/use-has-changed';

interface LoadingState {
  isLoading: boolean;
  /** Whether a query has finished with data, so the pivot shows it and a new query is a reload. */
  hasLoaded: boolean;
  isNoResults: boolean;
  error?: Error;
}

/**
 * Normalizes an error emitted by the pivot data layer into an `Error` instance.
 *
 * Server-streamed failures arrive as a plain object (for example
 * `{ type, subType, details }`), so extract a meaningful message from it.
 *
 * @param error - The emitted error: an `Error`, an object with `details` or `message`, or a string.
 * @returns The error itself, or a new `Error` with the extracted message (`details` first), or a
 *   generic "Pivot query failed" error when nothing usable is found. An HTTP 404 of the pivot query
 *   endpoint becomes a translated error that keeps `httpStatus` and `serverMessage`.
 */
function toError(error: unknown): Error {
  if (isHttpResponseError(error) && error.httpStatus === 404) {
    // Over HTTP, a 404 that outlived the retry means the instance has no pivot query endpoint.
    // The fields stay, so an `onError` callback can tell this case apart.
    return Object.assign(new TranslatableError('errors.pivotQueryHttpNotSupported'), {
      httpStatus: error.httpStatus,
      serverMessage: error.serverMessage,
      cause: error,
    });
  }
  if (error instanceof Error) {
    return error;
  }
  if (error && typeof error === 'object') {
    const { details, message } = error as { details?: string; message?: string };
    if (details || message) {
      return new Error(details ?? message);
    }
  }
  if (typeof error === 'string') {
    return new Error(error);
  }
  return new Error('Pivot query failed');
}

type UsePivotDataLoadingOptions = {
  jaql: JaqlRequest | undefined;
  pivotBuilder: PivotBuilder;
  isForceReload: boolean;
};

/**
 * Hook that initiates loading if jaql is changed or force reload is triggered.
 * Listens to query lifecycle events to update loading state and no results state.
 *
 * @param options - The JAQL request to load (nothing loads while it is `undefined`), the pivot
 *   builder to load it into, and whether to reload the same request.
 * @returns The loading state: whether a query is running, has loaded data, came back empty, or
 *   failed with an error.
 */
export function usePivotDataLoading(options: UsePivotDataLoadingOptions): LoadingState {
  const { jaql, pivotBuilder, isForceReload } = options;

  const [loadingState, setLoadingState] = useState<LoadingState>({
    isLoading: false,
    hasLoaded: false,
    isNoResults: false,
  });

  const isJaqlChanged = useHasChanged(jaql);

  const handleQueryStart = useCallback(() => {
    // The no-results overlay hides as the query starts, so after an empty result there is
    // nothing on screen to reload.
    setLoadingState(({ hasLoaded, isNoResults }) => ({
      isLoading: true,
      hasLoaded: hasLoaded && !isNoResults,
      isNoResults: false,
      error: undefined,
    }));
  }, []);

  const handleQueryEnd = useCallback((data: InitPageData) => {
    setLoadingState({
      isLoading: false,
      hasLoaded: true,
      isNoResults: !data.cellsMetadata,
    });
  }, []);

  const handleQueryError = useCallback((error: unknown) => {
    setLoadingState(({ hasLoaded }) => ({
      isLoading: false,
      hasLoaded,
      isNoResults: false,
      error: toError(error),
    }));
  }, []);

  useEffect(() => {
    const eventHandlers = [
      { event: EVENT_QUERY_START, handler: handleQueryStart },
      { event: EVENT_QUERY_END, handler: handleQueryEnd },
      { event: EVENT_QUERY_ERROR, handler: handleQueryError },
    ];

    eventHandlers.forEach(({ event, handler }) => {
      pivotBuilder.on(event, handler);
    });

    return () => {
      eventHandlers.forEach(({ event, handler }) => {
        pivotBuilder.off(event, handler);
      });
    };
  }, [pivotBuilder, handleQueryStart, handleQueryEnd, handleQueryError]);

  // Declared after the listeners on purpose: effects run in order, and `updateJaql` emits the
  // query start synchronously, so a listener added later would miss the first load.
  useEffect(() => {
    if (jaql && (isJaqlChanged || isForceReload)) {
      pivotBuilder.updateJaql(jaql);
    }
  }, [isForceReload, isJaqlChanged, jaql, pivotBuilder]);

  return loadingState;
}
