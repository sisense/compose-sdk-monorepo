import { act, renderHook } from '@testing-library/react';

import type { ChartDataOptions } from '@/domains/visualizations/core/chart-data-options/types';
import type { HighchartsOptions } from '@/domains/visualizations/core/chart-options-processor/chart-options-service';
import type { ChartType, DataPoint, ScatterDataPoint } from '@/types';

import { useHighlightSelection } from './use-highlight-selection.js';

type Point = {
  x?: number;
  y?: number;
  z?: number;
  selected?: boolean;
  custom?: { xValue?: unknown[]; maskedBreakByPoint?: string; maskedBreakByColor?: string };
};

const cartesianDataOptions = { category: [{ name: 'Category' }], value: [] } as ChartDataOptions;

const categoryPoint = (category: string): Point => ({ y: 1, custom: { xValue: [category] } });

const optionsWith = (data: Point[]) =>
  ({ chart: { type: 'column' }, series: [{ data }] } as HighchartsOptions);

const pointsOf = (options: HighchartsOptions) =>
  (options as { series: { data: Point[] }[] }).series[0].data;

const renderSelection = (chartType: ChartType, enabled = true) =>
  renderHook(() =>
    useHighlightSelection({ chartType, dataOptions: cartesianDataOptions, enabled }),
  );

describe('useHighlightSelection', () => {
  it('unmarks every point while nothing is selected', () => {
    const { result } = renderSelection('column');

    const options = result.current.onBeforeRender(
      optionsWith([categoryPoint('A'), { ...categoryPoint('B'), selected: true }]),
    );

    expect(pointsOf(options).map((point) => point.selected)).toEqual([false, false]);
  });

  it('marks the points outside the clicked category, leaving the rest as they are', () => {
    const { result } = renderSelection('column');
    const pointA = categoryPoint('A');

    act(() => result.current.onDataPointClick({ categoryValue: 'A', value: 1 }));
    const options = result.current.onBeforeRender(optionsWith([pointA, categoryPoint('B')]));

    expect(pointsOf(options)[0]).toBe(pointA);
    expect(pointsOf(options)[1].selected).toBe(true);
  });

  it('marks the points outside the selected categories', () => {
    const { result } = renderSelection('line');

    act(() =>
      result.current.onDataPointsSelected([
        { categoryValue: 'A', value: 1 },
        { categoryValue: 'C', value: 2 },
      ] as DataPoint[]),
    );
    const options = result.current.onBeforeRender(
      optionsWith([categoryPoint('A'), categoryPoint('B'), categoryPoint('C')]),
    );

    expect(pointsOf(options).map((point) => point.selected)).toEqual([undefined, true, undefined]);
  });

  it('matches scatter points on their coordinates, size and break-by values', () => {
    const { result } = renderSelection('scatter');

    act(() =>
      result.current.onDataPointsSelected([
        { x: 1, y: 2, size: 3, breakByPoint: 'p', breakByColor: 'c' },
      ] as ScatterDataPoint[]),
    );
    const options = result.current.onBeforeRender(
      optionsWith([
        { x: 1, y: 2, z: 3, custom: { maskedBreakByPoint: 'p', maskedBreakByColor: 'c' } },
        { x: 1, y: 2, z: 4, custom: { maskedBreakByPoint: 'p', maskedBreakByColor: 'c' } },
      ]),
    );

    expect(pointsOf(options).map((point) => point.selected)).toEqual([false, true]);
  });

  it('clears the selection on a click on the chart background', () => {
    const { result } = renderSelection('column');
    act(() => result.current.onDataPointClick({ categoryValue: 'A', value: 1 }));

    const withSelection = result.current.onBeforeRender(optionsWith([categoryPoint('B')]));
    act(() => (withSelection.chart?.events?.click as () => void)());
    const options = result.current.onBeforeRender(optionsWith([categoryPoint('B')]));

    expect(pointsOf(options)[0].selected).toBe(false);
  });

  it('gives a new onBeforeRender on every selection change, even to an empty one again', () => {
    const { result } = renderSelection('column');
    const initial = result.current.onBeforeRender;

    const options = result.current.onBeforeRender(optionsWith([categoryPoint('A')]));
    act(() => (options.chart?.events?.click as () => void)());

    expect(result.current.onBeforeRender).not.toBe(initial);
  });

  it('leaves the options and the selection alone when highlighting is disabled', () => {
    const { result } = renderSelection('column', false);
    const options = optionsWith([categoryPoint('A')]);

    act(() => result.current.onDataPointClick({ categoryValue: 'B', value: 1 }));

    expect(result.current.onBeforeRender(options)).toBe(options);
  });

  it('leaves the options alone for a chart that does not support highlighting', () => {
    const { result } = renderSelection('pie');
    const options = optionsWith([categoryPoint('A')]);

    expect(result.current.onBeforeRender(options)).toBe(options);
  });
});
