/** @vitest-environment jsdom */
import type { CSSProperties, Ref } from 'react';

import type Highcharts from '@sisense/sisense-charts';
import { act, fireEvent, render } from '@testing-library/react';

import { KpiSparkline } from './kpi-sparkline.js';
import { isHandledBySparkline } from './sparkline-handled-events.js';
import type { SparklinePoint } from './sparkline-options.js';

const optionsSpy = vi.fn();

const mountSpy = vi.fn();

const reflowSpy = vi.fn();

vi.mock('highcharts-react-official', async () => {
  const { useEffect, useImperativeHandle } = await import('react');
  return {
    default: function MockHighchartsReact(props: {
      options: Highcharts.Options;
      containerProps?: { style?: CSSProperties };
      ref?: Ref<{ chart: Pick<Highcharts.Chart, 'reflow'> }>;
    }) {
      optionsSpy(props.options);
      useImperativeHandle(props.ref, () => ({ chart: { reflow: reflowSpy } }), []);
      useEffect(() => {
        mountSpy();
      }, []);
      return <div data-testid="mock-highcharts-container" style={props.containerProps?.style} />;
    },
  };
});

const points: SparklinePoint[] = [
  { x: 1, y: 100 },
  { x: 2, y: 90 },
];

const JUNE_15_2020 = Date.UTC(2020, 5, 15);
const datePoints: SparklinePoint[] = [{ x: JUNE_15_2020, y: 100 }];

/** Runs the built tooltip formatter over the given point, as Highcharts would. */
function formatTooltip(point: Partial<Highcharts.TooltipFormatterContextObject>): string {
  const options = optionsSpy.mock.calls.at(-1)?.[0] as Highcharts.Options;
  const formatter = options.tooltip?.formatter as (
    this: Highcharts.TooltipFormatterContextObject,
  ) => string;
  return formatter.call(point as Highcharts.TooltipFormatterContextObject);
}

/**
 * A Highcharts point stand-in carrying only what the tooltip formatter reads off it: the custom
 * property of the data object the point was built from. Double-cast because a real `Point` has
 * ~20 more members, none of which the formatter touches.
 */
const pointLabeled = (categoryDisplayValue: string) =>
  ({ options: { categoryDisplayValue } } as unknown as Highcharts.Point);

describe('KpiSparkline', () => {
  beforeEach(() => {
    optionsSpy.mockClear();
    mountSpy.mockClear();
    reflowSpy.mockClear();
    vi.mocked(ResizeObserver).mockClear();
  });

  it('omits an explicit chart size before the cell is measured (0x0)', () => {
    render(<KpiSparkline points={points} chartType="line" color="#123456" />);

    const options = optionsSpy.mock.calls.at(-1)?.[0] as Highcharts.Options;
    expect(options.chart?.width).toBeUndefined();
    expect(options.chart?.height).toBeUndefined();
  });

  it('sets an explicit chart.width/height matching the measured cell, avoiding the sparkline-overflow bug', () => {
    const { container } = render(<KpiSparkline points={points} chartType="line" color="#123456" />);

    const sparklineArea = container.querySelector('[data-kpi-area="sparkline"]') as HTMLElement;
    Object.defineProperty(sparklineArea, 'getBoundingClientRect', {
      value: () => ({
        width: 274,
        height: 32,
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      }),
      configurable: true,
    });

    const observerCallback = vi.mocked(ResizeObserver).mock.calls[0]?.[0];
    act(() => {
      observerCallback?.([], {} as ResizeObserver);
    });

    const options = optionsSpy.mock.calls.at(-1)?.[0] as Highcharts.Options;
    expect(options.chart?.width).toBe(274);
    expect(options.chart?.height).toBe(32);
  });

  it('re-applies the explicit size when the cell resizes to a new size', () => {
    const { container } = render(<KpiSparkline points={points} chartType="line" color="#123456" />);
    const sparklineArea = container.querySelector('[data-kpi-area="sparkline"]') as HTMLElement;

    const setRect = (width: number, height: number) =>
      Object.defineProperty(sparklineArea, 'getBoundingClientRect', {
        value: () => ({
          width,
          height,
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          x: 0,
          y: 0,
          toJSON: () => ({}),
        }),
        configurable: true,
      });
    const observerCallback = vi.mocked(ResizeObserver).mock.calls[0]?.[0];

    setRect(274, 32);
    act(() => {
      observerCallback?.([], {} as ResizeObserver);
    });
    expect((optionsSpy.mock.calls.at(-1)?.[0] as Highcharts.Options).chart).toMatchObject({
      width: 274,
      height: 32,
    });

    setRect(500, 120);
    act(() => {
      observerCallback?.([], {} as ResizeObserver);
    });
    expect((optionsSpy.mock.calls.at(-1)?.[0] as Highcharts.Options).chart).toMatchObject({
      width: 500,
      height: 120,
    });
  });

  it("formats the tooltip's date with the category's dateFormat when one is set", () => {
    render(
      <KpiSparkline
        points={datePoints}
        chartType="line"
        color="#123456"
        isDateCategory
        dateFormat="yyyy Q"
      />,
    );

    expect(formatTooltip({ x: JUNE_15_2020, y: 100 })).toContain('2020 Q2');
  });

  it("falls back to the card's default date format when the category carries none", () => {
    render(<KpiSparkline points={datePoints} chartType="line" color="#123456" isDateCategory />);

    expect(formatTooltip({ x: JUNE_15_2020, y: 100 })).toContain('Jun 15, 2020');
  });

  it("names a non-date category's point by its own bucket text, never as a date", () => {
    // `x` is the bucket ordinal for a non-date category, so formatting it as an epoch would
    // caption every point 'Jan 1, 1970'.
    const genderPoints: SparklinePoint[] = [
      { x: 0, y: 120, categoryDisplayValue: 'Male' },
      { x: 1, y: 90, categoryDisplayValue: 'Female' },
    ];
    render(<KpiSparkline points={genderPoints} chartType="line" color="#123456" />);

    const result = formatTooltip({
      x: 1,
      y: 90,
      point: pointLabeled('Female'),
    });

    expect(result).toContain('Female');
    expect(result).not.toContain('1970');
  });

  it("leads the tooltip with the measure's title when one is passed", () => {
    render(
      <KpiSparkline
        points={datePoints}
        chartType="line"
        color="#123456"
        valueTitle="Total Revenue"
      />,
    );

    expect(formatTooltip({ x: JUNE_15_2020, y: 100 })).toContain('Total Revenue');
  });

  it('keeps the sparkline container aria-hidden, and its wrapped Highcharts container stretches to 100% of the cell', () => {
    const { getByLabelText, getByTestId, container } = render(
      <div aria-label="card">
        <KpiSparkline points={points} chartType="line" color="#123456" />
      </div>,
    );
    const sparklineArea = container.querySelector('[data-kpi-area="sparkline"]');
    expect(sparklineArea).toHaveAttribute('aria-hidden', 'true');
    expect(getByLabelText('card')).toBeTruthy();
    expect(getByTestId('mock-highcharts-container')).toHaveStyle({
      width: '100%',
      height: '100%',
    });
  });

  it("refreshes Highcharts' cached chart position whenever the pointer enters the sparkline", () => {
    const { container } = render(<KpiSparkline points={points} chartType="area" color="#123456" />);
    const sparklineArea = container.querySelector('[data-kpi-area="sparkline"]') as HTMLElement;
    expect(reflowSpy).not.toHaveBeenCalled();

    fireEvent.pointerEnter(sparklineArea);
    fireEvent.pointerLeave(sparklineArea);
    fireEvent.pointerEnter(sparklineArea);

    // Called with no event, `reflow` drops the page position Highcharts caches on first render
    // (and never refreshes on its own), and leaves the explicitly sized chart as it is.
    expect(reflowSpy).toHaveBeenCalledTimes(2);
    expect(reflowSpy).toHaveBeenCalledWith();
  });

  describe('point events', () => {
    type PointEventFn = (event: unknown) => void;

    /** The point listener a given options build handed Highcharts, failing loudly if unset. */
    const pointListenerOf = (options: Highcharts.Options | undefined, name: string) => {
      const events = options?.plotOptions?.series?.point?.events as
        | Record<string, PointEventFn | undefined>
        | undefined;
      const listener = events?.[name];
      if (!listener) {
        throw new Error(`Expected a ${name} point listener`);
      }
      return listener;
    };

    const pointEvent = (index: number) =>
      Object.assign(new MouseEvent('click'), { point: { index } });

    it('reports the latest point to the latest handler through a listener from an earlier build', () => {
      // Highcharts adopts a point's listeners once, on its first event, and `HighchartsReact`
      // updates the chart in place: after a data refresh, the first build's listener is the one
      // that still fires.
      const firstClick = vi.fn();
      const { rerender } = render(
        <KpiSparkline points={points} chartType="line" color="#123456" onPointClick={firstClick} />,
      );
      const firstListener = pointListenerOf(optionsSpy.mock.calls.at(-1)?.[0], 'click');

      const refreshedPoints: SparklinePoint[] = [
        { x: 1, y: 555, categoryValue: 'a' },
        { x: 2, y: 666, categoryValue: 'b' },
      ];
      const refreshedClick = vi.fn();
      rerender(
        <KpiSparkline
          points={refreshedPoints}
          chartType="line"
          color="#123456"
          onPointClick={refreshedClick}
        />,
      );
      const event = pointEvent(1);
      firstListener(event);

      expect(firstClick).not.toHaveBeenCalled();
      expect(refreshedClick).toHaveBeenCalledTimes(1);
      expect(refreshedClick).toHaveBeenCalledWith(refreshedPoints[1], event);
      expect(isHandledBySparkline(event)).toBe(true);
    });

    it('stops reporting a context menu once its handler is removed, leaving it to the card', () => {
      const onPointContextMenu = vi.fn();
      const { rerender } = render(
        <KpiSparkline
          points={points}
          chartType="line"
          color="#123456"
          onPointClick={vi.fn()}
          onPointContextMenu={onPointContextMenu}
        />,
      );
      const firstListener = pointListenerOf(optionsSpy.mock.calls.at(-1)?.[0], 'contextmenu');

      rerender(
        <KpiSparkline points={points} chartType="line" color="#123456" onPointClick={vi.fn()} />,
      );
      const event = Object.assign(new MouseEvent('contextmenu', { cancelable: true }), {
        point: { index: 0 },
      });
      firstListener(event);

      expect(onPointContextMenu).not.toHaveBeenCalled();
      expect(event.defaultPrevented).toBe(false);
      expect(isHandledBySparkline(event)).toBe(false);
    });

    it('wires no point events without handlers', () => {
      render(<KpiSparkline points={points} chartType="line" color="#123456" />);

      const options = optionsSpy.mock.calls.at(-1)?.[0] as Highcharts.Options;
      expect(options.plotOptions?.series?.point).toBeUndefined();
      expect(options.plotOptions?.series?.cursor).toBeUndefined();
    });

    it('remounts the chart when handlers first appear, since Highcharts never adopts listeners added later', () => {
      const { rerender } = render(
        <KpiSparkline points={points} chartType="line" color="#123456" />,
      );
      expect(mountSpy).toHaveBeenCalledTimes(1);

      rerender(
        <KpiSparkline points={points} chartType="line" color="#123456" onPointClick={vi.fn()} />,
      );
      expect(mountSpy).toHaveBeenCalledTimes(2);

      // Swapping one handler for another needs no remount: the listeners read the latest handler.
      rerender(
        <KpiSparkline points={points} chartType="line" color="#123456" onPointClick={vi.fn()} />,
      );
      expect(mountSpy).toHaveBeenCalledTimes(2);
    });

    it('remounts the chart when the chart type changes, so a stale chart-level click listener is dropped', () => {
      const { rerender } = render(
        <KpiSparkline points={points} chartType="line" color="#123456" onPointClick={vi.fn()} />,
      );
      expect(mountSpy).toHaveBeenCalledTimes(1);

      rerender(
        <KpiSparkline points={points} chartType="column" color="#123456" onPointClick={vi.fn()} />,
      );
      expect(mountSpy).toHaveBeenCalledTimes(2);
    });
  });
});
