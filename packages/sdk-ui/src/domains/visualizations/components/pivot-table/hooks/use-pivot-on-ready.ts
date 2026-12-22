import { useCallback, useEffect, useRef } from 'react';

import type { PivotBuilder } from '@sisense/sdk-pivot-ui';
import { EVENT_FIRST_PAGE_RENDERED, EVENT_QUERY_START } from '@sisense/sdk-pivot-ui';

type UsePivotOnReadyOptions = {
  /** The pivot builder whose render events are observed. */
  pivotBuilder: PivotBuilder;
  /** Whether the last query came back without data, so the no-results overlay is shown. */
  isNoResults: boolean;
  /** Consumer callback to fire once per query, when its result is on screen. */
  onReady?: () => void;
};

/**
 * Fires the consumer `onReady` callback once per query, when the pivot shows its result: after
 * the first page of the grid is drawn, or, for an empty result, when the no-results overlay is
 * shown. A new query starts a new cycle, so a reload (for example after a filter change) fires
 * the callback again. A failed query fires nothing: it reaches the error boundary instead.
 *
 * @param options - The pivot builder, the no-results state and the consumer callback.
 */
export function usePivotOnReady(options: UsePivotOnReadyOptions): void {
  const { pivotBuilder, isNoResults, onReady } = options;

  // Latest consumer callback, so a new callback identity between renders never refires.
  const onReadyRef = useRef(onReady);
  const hasFiredRef = useRef(false);

  // Declared first, so the effects below that may fire read the callback of this render.
  useEffect(() => {
    onReadyRef.current = onReady;
  }, [onReady]);

  // The one place that fires: once per query cycle, whatever showed the result.
  const fireOnce = useCallback(() => {
    if (!hasFiredRef.current) {
      hasFiredRef.current = true;
      onReadyRef.current?.();
    }
  }, []);

  useEffect(() => {
    const resetCycle = () => {
      hasFiredRef.current = false;
    };

    pivotBuilder.on(EVENT_QUERY_START, resetCycle);
    pivotBuilder.on(EVENT_FIRST_PAGE_RENDERED, fireOnce);
    return () => {
      pivotBuilder.off(EVENT_QUERY_START, resetCycle);
      pivotBuilder.off(EVENT_FIRST_PAGE_RENDERED, fireOnce);
    };
  }, [pivotBuilder, fireOnce]);

  useEffect(() => {
    if (isNoResults) {
      fireOnce();
    }
  }, [isNoResults, fireOnce]);
}
