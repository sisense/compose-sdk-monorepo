import * as React from 'react';
import { useCallback, useEffect, useRef } from 'react';

import type { ChartData } from '@/domains/visualizations/core/chart-data/types';
import type { ChartType } from '@/types';

import type { ChartBuilder } from '../restructured-charts/types.js';

/**
 * Runs before every layout effect of the commit, children's included: `useInsertionEffect`
 * where React has it (18+), else `useLayoutEffect` (React 17, which sdk-ui still supports). Read
 * off the namespace so React 17 builds, which have no such export, get `undefined` instead of a
 * failed import.
 */
const useBeforeLayoutEffect = React.useInsertionEffect ?? React.useLayoutEffect;

type UseChartOnReadyInput = {
  /** The chart type, handed to the builder's readiness predicate. */
  chartType: ChartType;
  /**
   * Builder of the chart type, as the chart body of that type closes over it, or `undefined` for a
   * chart type that has none. Its `renderer.isReady` is the readiness predicate. Required, so a
   * caller that forgets the builder does not compile.
   */
  chartBuilder: ChartBuilder | undefined;
  /** Whether a query / data sync is in progress. */
  isLoading: boolean;
  /** Whether data options have no attributes or measures. */
  hasNoDimensions: boolean;
  /** Prepared chart data, or `null` while unavailable. */
  chartData: ChartData | null;
  /** Consumer `onReady` callback to fire on each rising edge of readiness. */
  onReady?: () => void;
};

type UseChartOnReadyResult = {
  /**
   * Paint signal handler to forward to the renderer via
   * `ChartRendererProps.onReady`, or `undefined` when the chart type has no
   * `ChartBuilder` (non-restructured types do not participate).
   */
  onRendererReady: (() => void) | undefined;
};

/**
 * Fires the consumer `onReady` prop (Fusion `domready` / PDF) on each rising edge of
 * the chart's `ChartBuilder.renderer.isReady` predicate, feeding it the renderer paint
 * signal alongside the loading and data signals.
 *
 * Readiness lives here rather than in the renderer because `onReady` must still fire
 * for the empty / no-results case, where RegularChart shows a terminal overlay and the
 * renderer never mounts.
 *
 * @param input - The chart's readiness signals, including the builder of its chart type, whose
 * `renderer.isReady` decides readiness; a chart type without a builder does not participate.
 * @returns The paint handler to forward to the renderer, or `undefined`.
 */
export function useChartOnReady(input: UseChartOnReadyInput): UseChartOnReadyResult {
  const { chartType, chartBuilder, isLoading, hasNoDimensions, chartData, onReady } = input;
  const readinessCheck = chartBuilder?.renderer.isReady;

  const rendererPaintedRef = useRef(false);
  const wasReadyRef = useRef(false);
  // Latest consumer callback, so re-creating it between renders never refires.
  const onReadyRef = useRef(onReady);

  const fireIfReady = useCallback(() => {
    if (!readinessCheck) {
      rendererPaintedRef.current = false;
      wasReadyRef.current = false;
      return;
    }

    const isReady = readinessCheck({
      chartType,
      isLoading,
      rendererPainted: rendererPaintedRef.current,
      hasNoDimensions,
      chartData,
    });

    if (isReady && !wasReadyRef.current) {
      onReadyRef.current?.();
    }
    wasReadyRef.current = isReady;
  }, [readinessCheck, chartType, isLoading, hasNoDimensions, chartData]);

  // `onRendererReady` reaches Highcharts inside the chart options, where a new identity
  // would rebuild them and force an extra `chart.update()`. Keep it stable and read the
  // current evaluator through a ref.
  const fireIfReadyRef = useRef(fireIfReady);

  // Both refs move to the render being committed before any layout effect runs: Highcharts
  // draws, and so reports paint, in a layout effect of a child component, which React runs
  // before any effect of this one.
  useBeforeLayoutEffect(() => {
    onReadyRef.current = onReady;
    fireIfReadyRef.current = fireIfReady;
  });

  const onRendererReady = useCallback(() => {
    rendererPaintedRef.current = true;
    fireIfReadyRef.current();
  }, []);

  useEffect(() => {
    // A new query invalidates the previous paint, so an empty → empty refetch still
    // produces a false → true edge.
    if (isLoading) {
      rendererPaintedRef.current = false;
    }
    // Covers readiness reached without a paint at all (terminal empty state) and
    // re-checks after each loading / data change.
    fireIfReady();
  }, [fireIfReady, isLoading]);

  return { onRendererReady: readinessCheck ? onRendererReady : undefined };
}
