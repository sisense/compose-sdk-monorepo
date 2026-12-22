import { createElement, useLayoutEffect } from 'react';

import { act, render, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { columnChartBuilder } from '@/domains/visualizations/components/chart/restructured-charts/highchart-based-charts/cartesians/stackable/column-chart/column-chart-builder';
import { sankeyChartBuilder } from '@/domains/visualizations/components/chart/restructured-charts/highchart-based-charts/sankey-chart/sankey-chart-builder';
import type { ChartBuilder } from '@/domains/visualizations/components/chart/restructured-charts/types';
import type { ChartData } from '@/domains/visualizations/core/chart-data/types';
import type { ChartType } from '@/types';

import { useChartOnReady } from './use-chart-on-ready.js';

const sankeyWithLinks = {
  type: 'sankey',
  nodes: [{ id: 'a' }, { id: 'b' }],
  links: [{ source: 'a', target: 'b', value: 1 }],
} as unknown as ChartData;

const sankeyEmptyLinks = {
  type: 'sankey',
  nodes: [],
  links: [],
} as unknown as ChartData;

type HookInput = {
  chartType: ChartType;
  chartBuilder: ChartBuilder | undefined;
  isLoading: boolean;
  hasNoDimensions: boolean;
  chartData: ChartData | null;
  onReady?: () => void;
};

describe('useChartOnReady', () => {
  it('returns a paint handler for a participating chart type (sankey)', () => {
    const { result } = renderHook(() =>
      useChartOnReady({
        chartType: 'sankey',
        chartBuilder: sankeyChartBuilder,
        isLoading: false,
        hasNoDimensions: false,
        chartData: sankeyWithLinks,
      }),
    );
    expect(result.current.onRendererReady).toBeTypeOf('function');
  });

  it('returns a paint handler for a participating chart type (column)', () => {
    const { result } = renderHook(() =>
      useChartOnReady({
        chartType: 'column',
        chartBuilder: columnChartBuilder,
        isLoading: false,
        hasNoDimensions: false,
        chartData: null,
      }),
    );
    expect(result.current.onRendererReady).toBeTypeOf('function');
  });

  it('returns no paint handler for a non-restructured chart type', () => {
    const { result } = renderHook(() =>
      useChartOnReady({
        chartType: 'indicator',
        chartBuilder: undefined,
        isLoading: false,
        hasNoDimensions: false,
        chartData: null,
      }),
    );
    expect(result.current.onRendererReady).toBeUndefined();
  });

  it('fires onReady after renderer paint when not loading (sankey)', () => {
    const onReady = vi.fn();
    const { result } = renderHook(() =>
      useChartOnReady({
        chartType: 'sankey',
        chartBuilder: sankeyChartBuilder,
        isLoading: false,
        hasNoDimensions: false,
        chartData: sankeyWithLinks,
        onReady,
      }),
    );

    expect(onReady).not.toHaveBeenCalled();

    act(() => {
      result.current.onRendererReady?.();
    });

    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it('fires onReady for the empty state without waiting for paint (sankey)', () => {
    const onReady = vi.fn();
    renderHook(() =>
      useChartOnReady({
        chartType: 'sankey',
        chartBuilder: sankeyChartBuilder,
        isLoading: false,
        hasNoDimensions: false,
        chartData: sankeyEmptyLinks,
        onReady,
      }),
    );

    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it('fires again on a loading → paint refetch cycle (sankey)', () => {
    const onReady = vi.fn();
    let isLoading = false;
    const { result, rerender } = renderHook(() =>
      useChartOnReady({
        chartType: 'sankey',
        chartBuilder: sankeyChartBuilder,
        isLoading,
        hasNoDimensions: false,
        chartData: sankeyWithLinks,
        onReady,
      }),
    );

    act(() => {
      result.current.onRendererReady?.();
    });
    expect(onReady).toHaveBeenCalledTimes(1);

    // Refetch: loading resets the paint flag, so readiness falls back to false.
    act(() => {
      isLoading = true;
    });
    rerender();

    act(() => {
      isLoading = false;
    });
    rerender();
    act(() => {
      result.current.onRendererReady?.();
    });

    expect(onReady).toHaveBeenCalledTimes(2);
  });

  // `onRendererReady` reaches Highcharts inside the chart options: a new identity, or a
  // re-render triggered by the paint signal, forces an extra `chart.update()` that re-runs
  // axis layout and visibly rescales charts.
  it('keeps the paint handler identity stable across re-renders', () => {
    const { result, rerender } = renderHook((props: HookInput) => useChartOnReady(props), {
      initialProps: {
        chartType: 'column',
        chartBuilder: columnChartBuilder,
        isLoading: true,
        hasNoDimensions: false,
        chartData: null,
      },
    });
    const handlerBefore = result.current.onRendererReady;

    rerender({
      chartType: 'column',
      chartBuilder: columnChartBuilder,
      isLoading: false,
      hasNoDimensions: false,
      chartData: sankeyWithLinks,
    });

    expect(result.current.onRendererReady).toBe(handlerBefore);
  });

  it('does not re-render when the renderer signals paint', () => {
    const onReady = vi.fn();
    let renderCount = 0;
    const { result } = renderHook(() => {
      renderCount++;
      return useChartOnReady({
        chartType: 'column',
        chartBuilder: columnChartBuilder,
        isLoading: false,
        hasNoDimensions: false,
        chartData: sankeyWithLinks,
        onReady,
      });
    });
    const renderCountBeforePaint = renderCount;

    act(() => {
      result.current.onRendererReady?.();
    });

    expect(onReady).toHaveBeenCalledTimes(1);
    expect(renderCount).toBe(renderCountBeforePaint);
  });

  it('never fires for a non-participating chart type', () => {
    const onReady = vi.fn();
    const { rerender } = renderHook((props: HookInput) => useChartOnReady(props), {
      initialProps: {
        chartType: 'column',
        chartBuilder: columnChartBuilder,
        isLoading: true,
        hasNoDimensions: false,
        chartData: null,
        onReady,
      },
    });

    rerender({
      chartType: 'column',
      chartBuilder: columnChartBuilder,
      isLoading: false,
      hasNoDimensions: false,
      chartData: sankeyWithLinks,
      onReady,
    });

    expect(onReady).not.toHaveBeenCalled();
  });
});

describe('useChartOnReady callback freshness', () => {
  it('calls the latest onReady after the handler is replaced, and does not refire for it', () => {
    const firstOnReady = vi.fn();
    const nextOnReady = vi.fn();
    const input = (overrides: Partial<HookInput>): HookInput => ({
      chartType: 'sankey',
      chartBuilder: sankeyChartBuilder,
      isLoading: false,
      hasNoDimensions: false,
      chartData: sankeyWithLinks,
      ...overrides,
    });
    const { result, rerender } = renderHook((props: HookInput) => useChartOnReady(props), {
      initialProps: input({ onReady: firstOnReady }),
    });
    act(() => result.current.onRendererReady?.());
    expect(firstOnReady).toHaveBeenCalledTimes(1);

    rerender(input({ onReady: nextOnReady }));
    expect(nextOnReady).not.toHaveBeenCalled();

    rerender(input({ onReady: nextOnReady, isLoading: true }));
    rerender(input({ onReady: nextOnReady, isLoading: false }));
    act(() => result.current.onRendererReady?.());

    expect(firstOnReady).toHaveBeenCalledTimes(1);
    expect(nextOnReady).toHaveBeenCalledTimes(1);
  });

  it('evaluates a paint reported from a child layout effect against the render being committed', () => {
    // Highcharts draws in a layout effect of a child component, which React runs before any
    // effect of the chart that renders it; the paint must already see that render's inputs.
    const log: string[] = [];
    const onReady = vi.fn(() => log.push('onReady'));
    type Props = { isLoading: boolean; chartData: ChartData | null };
    const Renderer = ({
      onPaint,
      chartData,
    }: {
      onPaint?: () => void;
      chartData: ChartData | null;
    }) => {
      useLayoutEffect(() => {
        if (!chartData) return;
        onPaint?.();
        log.push('painted');
      }, [chartData, onPaint]);
      return null;
    };
    const Chart = ({ isLoading, chartData }: Props) => {
      const { onRendererReady } = useChartOnReady({
        chartType: 'sankey',
        chartBuilder: sankeyChartBuilder,
        isLoading,
        hasNoDimensions: false,
        chartData,
        onReady,
      });
      return createElement(Renderer, { onPaint: onRendererReady, chartData });
    };

    const { rerender } = render(createElement(Chart, { isLoading: true, chartData: null }));
    expect(onReady).not.toHaveBeenCalled();

    rerender(createElement(Chart, { isLoading: false, chartData: sankeyWithLinks }));

    // fired from the paint itself, inside the child's layout effect, and only once
    expect(log).toEqual(['onReady', 'painted']);
    expect(onReady).toHaveBeenCalledTimes(1);
  });
});
