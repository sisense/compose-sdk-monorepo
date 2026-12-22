import type Highcharts from '@sisense/sisense-charts';

import { applyOpacity } from '@/shared/utils/color/color-interpolation.js';

import { isHandledBySparkline } from './sparkline-handled-events.js';
import type {
  SparklinePoint,
  SparklinePointEventHandler,
  SparklinePointEventSource,
  SparklinePointEventType,
} from './sparkline-options.js';
import {
  buildSparklineOptions,
  toHighlightZones,
  withHighlightStates,
  withIsolatedPointMarkers,
} from './sparkline-options.js';

// Every point here is connected to at least one neighbor (the interior null only breaks the line
// between two otherwise-connected runs), so none of them qualifies for an isolated-point marker --
// keeping the shared fixture free of the markers asserted on in `withIsolatedPointMarkers` below.
const points: SparklinePoint[] = [
  { x: 1, y: 100 },
  { x: 2, y: 90 },
  { x: 3, y: null },
  { x: 4, y: 80 },
  { x: 5, y: 70 },
];

const seriesDataOf = (options: Highcharts.Options) =>
  (options.series?.[0] as Highcharts.SeriesLineOptions).data;

describe('buildSparklineOptions', () => {
  it('enables mouse tracking and a tooltip', () => {
    const options = buildSparklineOptions(points, 'line', '#123456');
    expect(options.tooltip?.enabled).toBe(true);
    expect(options.plotOptions?.series?.enableMouseTracking).toBe(true);
  });

  it('maps the spline chart type to both the chart and series', () => {
    const options = buildSparklineOptions(points, 'spline', '#123456');
    expect(options.chart?.type).toBe('spline');
    expect(options.series?.[0].type).toBe('spline');
  });

  it('preserves null points as gaps rather than coercing them to zero', () => {
    const options = buildSparklineOptions(points, 'line', '#123456');
    const data = seriesDataOf(options) as Highcharts.PointOptionsObject[];
    expect(data.map(({ x, y }) => ({ x, y }))).toEqual(points);
  });

  it('disables chrome not relevant to a sparkline', () => {
    const options = buildSparklineOptions(points, 'line', '#123456');
    expect(options.legend?.enabled).toBe(false);
    expect(options.credits?.enabled).toBe(false);
    expect(options.xAxis).toMatchObject({ visible: false });
    expect(options.yAxis).toMatchObject({ visible: false });
  });

  it('sets accessibility.enabled to false for every sparkline chart type', () => {
    (['line', 'spline', 'area', 'column'] as const).forEach((chartType) => {
      const options = buildSparklineOptions(points, chartType, '#123456');
      expect(options.accessibility).toEqual({ enabled: false });
    });
  });

  it('applies a gradient fill for the area chart type only', () => {
    const area = buildSparklineOptions(points, 'area', '#123456');
    expect(area.series?.[0]).toHaveProperty('fillColor');

    const line = buildSparklineOptions(points, 'line', '#123456');
    expect(line.series?.[0]).not.toHaveProperty('fillColor');
  });

  it('produces valid gradient stop colors even when the series color is not 6-digit hex', () => {
    // A named color/rgb()/short hex can't take a bare `${color}55`-style hex alpha suffix (that
    // produced invalid CSS like 'green55'); every stop must still be a real, parseable color.
    const area = buildSparklineOptions(points, 'area', 'green');
    const series = area.series?.[0] as Highcharts.SeriesAreaOptions;
    const fillColor = series.fillColor as { stops: [number, string][] };

    fillColor.stops.forEach(([, stopColor]) => {
      expect(stopColor).not.toBe('green55');
      expect(stopColor).not.toBe('green00');
      expect(stopColor).toMatch(/^#[0-9a-f]{6,8}$/i);
    });
  });

  /**
   * A Highcharts point stand-in carrying only what the tooltip formatter reads off it: the custom
   * property of the data object the point was built from. Double-cast because a real `Point` has
   * ~20 more members, none of which the formatter touches.
   */
  const pointLabeled = (categoryDisplayValue: string) =>
    ({ options: { categoryDisplayValue } } as unknown as Highcharts.Point);

  describe('tooltip', () => {
    const formatTooltip = (
      options: Highcharts.Options,
      point: Partial<Highcharts.TooltipFormatterContextObject> = { x: 1, y: 1500 },
    ) => {
      const formatter = options.tooltip?.formatter as (
        this: Highcharts.TooltipFormatterContextObject,
      ) => string;
      return formatter.call(point as Highcharts.TooltipFormatterContextObject);
    };

    it('carries the same chrome as every other chart tooltip', () => {
      const options = buildSparklineOptions(points, 'line', '#123456');
      expect(options.tooltip).toMatchObject({
        animation: false,
        backgroundColor: '#FFFFFF',
        borderColor: '#CCCCCC',
        borderRadius: 10,
        borderWidth: 1,
        useHTML: true,
      });
    });

    it('escapes the card box so a small card cannot clip it', () => {
      const options = buildSparklineOptions(points, 'line', '#123456');
      expect(options.tooltip?.outside).toBe(true);
    });

    it('names the tooltip as a KPI sparkline one, since it renders outside the card', () => {
      const options = buildSparklineOptions(points, 'line', '#123456');
      expect(options.tooltip?.className).toBe('csdk-kpi-sparkline-tooltip');
    });

    it('formats the value with the format config and the date with the injected formatter', () => {
      const options = buildSparklineOptions(points, 'line', '#123456', {
        numberFormatConfig: { name: 'Currency', symbol: '$' },
        formatDate: (epochMs) => `date:${epochMs}`,
      });
      const result = formatTooltip(options);

      expect(result).toContain('$1.5K');
      expect(result).toContain('date:1');
    });

    it('leads with the value title and separates the date from the value', () => {
      const options = buildSparklineOptions(points, 'line', '#123456', {
        formatDate: () => 'Jun 2020',
        valueTitle: 'Total Revenue',
      });
      const result = formatTooltip(options);

      // Series label, colored value, separator, category value -- the standard tooltip layout.
      expect(result).toMatch(/Total Revenue[\s\S]*1\.5K[\s\S]*<hr[\s\S]*Jun 2020/);
    });

    it('omits the leading label when the measure has no title', () => {
      const options = buildSparklineOptions(points, 'line', '#123456', {
        formatDate: () => 'Jun 2020',
      });
      const result = formatTooltip(options);

      expect(result).toContain('1.5K');
      expect(result).not.toContain('<br');
    });

    it('omits the date and its separator when no date formatter is provided', () => {
      const options = buildSparklineOptions(points, 'line', '#123456');
      const result = formatTooltip(options);

      expect(result).toContain('1.5K');
      expect(result).not.toContain('<hr');
    });

    it('names the point by its own category text when there is no date axis', () => {
      // A non-date category has no epoch in `x` (it holds the bucket ordinal), so the bucket's
      // display text is what identifies the point -- the footer other chart tooltips fill with
      // the category value.
      const options = buildSparklineOptions(points, 'line', '#123456', {
        valueTitle: 'Total Revenue',
      });
      const result = formatTooltip(options, {
        x: 1,
        y: 1500,
        point: pointLabeled('Female'),
      });

      expect(result).toMatch(/Total Revenue[\s\S]*1\.5K[\s\S]*<hr[\s\S]*Female/);
    });

    it('prefers the formatted date over the point text when a date axis is in play', () => {
      const options = buildSparklineOptions(points, 'line', '#123456', {
        formatDate: () => 'Jun 2020',
      });
      const result = formatTooltip(options, {
        x: 1,
        y: 1500,
        point: pointLabeled('ignored'),
      });

      expect(result).toContain('Jun 2020');
      expect(result).not.toContain('ignored');
    });

    it('colors the value with the series color by default', () => {
      const options = buildSparklineOptions(points, 'line', '#123456');
      expect(formatTooltip(options)).toContain('color:#123456');
    });

    it('prefers an explicit value color over the series color', () => {
      // A dark card resolves the sparkline itself to white (see `resolveSparklineColor`), which
      // would be invisible against the tooltip's own white body; the accent is passed instead.
      const options = buildSparklineOptions(points, 'line', '#ffffff', {
        valueColor: '#ffcb05',
      });
      const result = formatTooltip(options);

      expect(result).toContain('color:#ffcb05');
      expect(result).not.toContain('color:#ffffff');
    });

    it('renders no value span at all for a null point', () => {
      const options = buildSparklineOptions(points, 'line', '#123456', {
        formatDate: () => 'Jun 2020',
      });
      const result = formatTooltip(options, { x: 1, y: undefined });

      expect(result).not.toContain('<span');
      expect(result).toContain('Jun 2020');
      // Nothing above the date to divide it from, so the tooltip must not open with a stray rule.
      expect(result).not.toContain('<hr');
    });

    it('keeps the separator above the date when only the title survives a null point', () => {
      const options = buildSparklineOptions(points, 'line', '#123456', {
        formatDate: () => 'Jun 2020',
        valueTitle: 'Total Revenue',
      });
      const result = formatTooltip(options, { x: 1, y: undefined });

      expect(result).toMatch(/Total Revenue[\s\S]*<hr[\s\S]*Jun 2020/);
    });
  });

  describe('single-point series', () => {
    const singlePoint: SparklinePoint[] = [{ x: 1, y: 100 }];

    it.each(['line', 'spline', 'area'] as const)(
      'draws a visible marker for the lone point of a %s series, which would otherwise render nothing',
      (chartType) => {
        const options = buildSparklineOptions(singlePoint, chartType, '#123456');
        const [point] = seriesDataOf(options) as Highcharts.PointOptionsObject[];

        expect(point.marker?.enabled).toBe(true);
        // Must be explicit: a point inheriting the series' `radius: 0` still draws nothing.
        expect(point.marker?.radius).toBeGreaterThan(0);
      },
    );

    it('leaves a column series untouched, since its bar is already visible', () => {
      const options = buildSparklineOptions(singlePoint, 'column', '#123456');
      const [point] = seriesDataOf(options) as Highcharts.PointOptionsObject[];
      expect(point.marker).toBeUndefined();
    });

    it('keeps the tooltip enabled, so hovering the now-visible point stays consistent', () => {
      const options = buildSparklineOptions(singlePoint, 'line', '#123456');
      expect(options.tooltip?.enabled).toBe(true);
      expect(options.plotOptions?.series?.enableMouseTracking).toBe(true);
    });
  });

  describe('withIsolatedPointMarkers', () => {
    const markedIndexesOf = (points: SparklinePoint[], chartType: 'line' | 'column' = 'line') =>
      withIsolatedPointMarkers(points, chartType).flatMap((point, index) =>
        point.marker ? [index] : [],
      );

    it('marks the lone point of a single-point series', () => {
      expect(markedIndexesOf([{ x: 1, y: 100 }])).toEqual([0]);
    });

    it('marks a point flanked by nulls on both sides', () => {
      expect(
        markedIndexesOf([
          { x: 1, y: null },
          { x: 2, y: 100 },
          { x: 3, y: null },
        ]),
      ).toEqual([1]);
    });

    it('marks the first and last point when the only interior value is null', () => {
      // The pre-fix rendering of this series: three points, two of them real, and nothing drawn --
      // neither run of values is long enough to stroke a segment.
      expect(
        markedIndexesOf([
          { x: 1, y: 100 },
          { x: 2, y: null },
          { x: 3, y: 90 },
        ]),
      ).toEqual([0, 2]);
    });

    it('leaves points that a line segment reaches unmarked', () => {
      expect(markedIndexesOf(points)).toEqual([]);
    });

    it('never marks a null point itself', () => {
      const marked = withIsolatedPointMarkers(
        [
          { x: 1, y: null },
          { x: 2, y: null },
        ],
        'line',
      );
      expect(marked.every((point) => point.marker === undefined)).toBe(true);
    });

    it('treats y: 0 as a real value rather than a gap', () => {
      expect(markedIndexesOf([{ x: 1, y: 0 }])).toEqual([0]);
      expect(
        markedIndexesOf([
          { x: 1, y: 0 },
          { x: 2, y: 0 },
        ]),
      ).toEqual([]);
    });

    it('returns the original points for a column series', () => {
      expect(markedIndexesOf([{ x: 1, y: 100 }], 'column')).toEqual([]);
    });

    it('does not mutate the input points', () => {
      const input: SparklinePoint[] = [{ x: 1, y: 100 }];
      withIsolatedPointMarkers(input, 'line');
      expect(input).toEqual([{ x: 1, y: 100 }]);
    });

    it('handles an empty series', () => {
      expect(withIsolatedPointMarkers([], 'line')).toEqual([]);
    });
  });

  describe('withHighlightStates', () => {
    const COLOR = '#123456';
    // FEB and APR highlighted, the rest blurred; MAR is a gap.
    const highlighted: SparklinePoint[] = [
      { x: 1, y: 100, blur: true },
      { x: 2, y: 90, blur: false },
      { x: 3, y: null, blur: true },
      { x: 4, y: 80, blur: false },
      { x: 5, y: 70, blur: true },
    ];

    it('clears every highlight state explicitly without an active highlight', () => {
      // `HighchartsReact` updates the chart in place, and Highcharts merges a point's new options
      // into its old ones: a state left out keeps the value an earlier highlight gave it, so a
      // cleared selection would leave the sparkline dimmed.
      const line = withHighlightStates(points, 'line', COLOR);
      expect(line.every((point) => point.selected === false)).toBe(true);
      expect(line.every((point) => point.marker?.enabled === false)).toBe(true);

      const column = withHighlightStates(points, 'column', COLOR);
      expect(column.every((point) => point.selected === false)).toBe(true);
      expect(column.some((point) => point.marker)).toBe(false);
    });

    it('keeps the marker of an isolated point without an active highlight', () => {
      const isolatedMarker = { enabled: true, radius: 9 };
      const [point] = withHighlightStates(
        [{ x: 1, y: 100, marker: isolatedMarker }],
        'line',
        COLOR,
      );
      expect(point.marker).toBe(isolatedMarker);
    });

    it.each(['line', 'spline', 'area'] as const)(
      'marks the highlighted points of a %s series and selects the blurred ones',
      (chartType) => {
        const result = withHighlightStates(highlighted, chartType, COLOR);

        expect(result.flatMap((point, index) => (point.marker?.enabled ? [index] : []))).toEqual([
          1, 3,
        ]);
        // A blurred point's marker is switched off explicitly, for the same in-place-update reason.
        expect(result[0].marker?.enabled).toBe(false);
        expect(result.flatMap((point, index) => (point.selected ? [index] : []))).toEqual([
          0, 2, 4,
        ]);
      },
    );

    it('selects the blurred columns and adds no marker to the highlighted ones', () => {
      const result = withHighlightStates(highlighted, 'column', COLOR);

      expect(result.some((point) => point.marker)).toBe(false);
      expect(result.flatMap((point, index) => (point.selected ? [index] : []))).toEqual([0, 2, 4]);
    });

    it('marks no highlighted gap, and keeps the marker of an isolated point, dimmed while blurred', () => {
      const isolatedMarker = { enabled: true, radius: 9 };
      const result = withHighlightStates(
        [
          { x: 1, y: null, blur: false },
          { x: 2, y: 100, blur: true, marker: isolatedMarker },
          { x: 3, y: 90, blur: false },
          { x: 4, y: null, blur: true },
          { x: 5, y: 80, blur: false, marker: isolatedMarker },
        ],
        'line',
        COLOR,
      );

      expect(result[0].marker?.enabled).toBe(false);
      // The series' own marker select state paints a marker transparent: a blurred isolated point,
      // which no line segment reaches either, would vanish without a select state of its own.
      expect(result[1]).toMatchObject({
        selected: true,
        marker: {
          enabled: true,
          radius: 9,
          states: { select: { fillColor: COLOR, lineWidth: 0, fillOpacity: 0.3 } },
        },
      });
      expect(result[2].marker?.enabled).toBe(true);
      // A highlighted isolated point keeps its marker as it is.
      expect(result[4].marker).toBe(isolatedMarker);
      expect(isolatedMarker).toEqual({ enabled: true, radius: 9 });
    });

    it('feeds the series data and dims a blurred column through the select state', () => {
      const options = buildSparklineOptions(highlighted, 'column', '#123456');
      const data = seriesDataOf(options) as Highcharts.PointOptionsObject[];

      expect(data.map((point) => !!point.selected)).toEqual([true, false, true, false, true]);
      // The column keeps its own color, dimmed, rather than Highcharts' grey select color.
      expect(options.plotOptions?.column?.states?.select).toMatchObject({
        color: undefined,
        opacity: 0.3,
      });
    });
  });

  describe('toHighlightZones', () => {
    const COLOR = '#123456';
    const DIMMED = applyOpacity(COLOR, 0.3);
    /** Points at x = 1..5, blurred where `blurs` is `true`. */
    const withBlurs = (blurs: readonly (boolean | undefined)[]): SparklinePoint[] =>
      blurs.map((blur, index) => ({ x: index + 1, y: 10, blur }));

    it('dims each blurred run up to halfway to its highlighted neighbor', () => {
      expect(toHighlightZones(withBlurs([true, false, false, true, true]), 'line', COLOR)).toEqual([
        { value: 1.5, color: DIMMED },
        { value: 3.5, color: COLOR },
        { color: DIMMED },
      ]);
    });

    it('dims the whole line while every bucket is blurred', () => {
      expect(toHighlightZones(withBlurs([true, true, true, true, true]), 'spline', COLOR)).toEqual([
        { color: DIMMED },
      ]);
    });

    it('dims the fill of an area along with its line', () => {
      const [blurred, highlighted] = toHighlightZones(withBlurs([true, false]), 'area', COLOR);
      const stopsOf = (zone: Highcharts.SeriesZonesOptionsObject) =>
        (zone.fillColor as Highcharts.GradientColorObject).stops;

      // The usual fill's top stop is 0x55 / 0xff opaque; a blurred one is 30% of that.
      expect(stopsOf(blurred)[0][1]).toBe(applyOpacity(COLOR, (0x55 / 0xff) * 0.3));
      expect(stopsOf(highlighted)[0][1]).toBe(applyOpacity(COLOR, 0x55 / 0xff));
    });

    it('gives no zones while nothing is blurred', () => {
      expect(toHighlightZones(withBlurs([undefined, false, undefined]), 'line', COLOR)).toEqual([]);
    });

    it('gives no zones to a column sparkline, which its select state dims', () => {
      expect(toHighlightZones(withBlurs([true, false]), 'column', COLOR)).toEqual([]);
    });

    it('passes the zones on to the series, and empty ones once a highlight clears', () => {
      const series = (blurs: readonly (boolean | undefined)[]) =>
        buildSparklineOptions(withBlurs(blurs), 'line', COLOR)
          .series?.[0] as Highcharts.SeriesLineOptions;

      expect(series([true, false])).toMatchObject({ zoneAxis: 'x', zones: [{ value: 1.5 }, {}] });
      // `HighchartsReact` merges new series options into the old ones, so an omitted `zones` would
      // keep the dimming of the highlight that was just cleared.
      expect(series([undefined, undefined]).zones).toEqual([]);
    });
  });

  describe('explicit size', () => {
    it('sets chart.width/height from the measured cell when size is provided', () => {
      const options = buildSparklineOptions(
        points,
        'line',
        '#123456',
        {},
        { width: 274, height: 32 },
      );
      expect(options.chart?.width).toBe(274);
      expect(options.chart?.height).toBe(32);
    });

    it('omits chart.width/height (letting Highcharts auto-detect) when size is not provided', () => {
      const options = buildSparklineOptions(points, 'line', '#123456');
      expect(options.chart?.width).toBeUndefined();
      expect(options.chart?.height).toBeUndefined();
    });
  });
});

describe('buildSparklineOptions point events', () => {
  type PointEventFn = (this: unknown, event: unknown) => void;

  /** Reads the series-level point event handler Highcharts would call, failing loudly if unset. */
  const pointHandlerOf = (options: Highcharts.Options, name: 'click' | 'contextmenu') => {
    const events = options.plotOptions?.series?.point?.events as
      | Record<string, PointEventFn | undefined>
      | undefined;
    const handler = events?.[name];
    if (!handler) {
      throw new Error(`Expected a ${name} point handler`);
    }
    return handler;
  };

  /**
   * Spies on a native event's `stopPropagation`/`preventDefault`, still calling through.
   *
   * @param event - The native event to spy on.
   * @returns The event and its spies.
   */
  const withSpies = <E extends Event>(event: E) => {
    const nativeEvent: Event = event;
    return {
      event,
      spies: {
        stopPropagation: vi.spyOn(nativeEvent, 'stopPropagation'),
        preventDefault: vi.spyOn(nativeEvent, 'preventDefault'),
      },
    };
  };

  /** Highcharts' point event object: the native event, extended in place with `point`. */
  const fakePointEvent = (index: number, type: 'click' | 'contextmenu' = 'click') =>
    withSpies(
      Object.assign(new MouseEvent(type, { bubbles: true, cancelable: true }), {
        point: { index },
      }),
    );

  /** An event source over fixed points and handlers, as `KpiSparkline` builds one over its props. */
  const sourceOf = (
    handlers: Partial<Record<SparklinePointEventType, SparklinePointEventHandler>>,
    sourcePoints: readonly SparklinePoint[] = points,
  ): SparklinePointEventSource => ({
    handlerFor: (type) => handlers[type],
    pointAt: (index) => sourcePoints[index],
  });

  it('wires no point events and no pointer cursor without an event source', () => {
    const options = buildSparklineOptions(points, 'line', '#123456');

    expect(options.plotOptions?.series?.point).toBeUndefined();
    expect(options.plotOptions?.series?.cursor).toBeUndefined();
  });

  it('forwards a click with the clicked point, marking it handled while letting it propagate', () => {
    const onClick = vi.fn();
    const options = buildSparklineOptions(
      points,
      'line',
      '#123456',
      {},
      undefined,
      sourceOf({ click: onClick }),
    );
    const { event, spies } = fakePointEvent(1);

    pointHandlerOf(options, 'click').call(undefined, event);

    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onClick).toHaveBeenCalledWith(points[1], event);
    expect(isHandledBySparkline(event)).toBe(true);
    expect(spies.stopPropagation).not.toHaveBeenCalled();
    expect(spies.preventDefault).not.toHaveBeenCalled();
    expect(options.plotOptions?.series?.cursor).toBe('pointer');
  });

  it('forwards a context menu, suppressing the native menu while letting it propagate', () => {
    const onContextMenu = vi.fn();
    const options = buildSparklineOptions(
      points,
      'column',
      '#123456',
      {},
      undefined,
      sourceOf({ contextmenu: onContextMenu }),
    );
    const { event, spies } = fakePointEvent(4, 'contextmenu');

    pointHandlerOf(options, 'contextmenu').call(undefined, event);

    expect(onContextMenu).toHaveBeenCalledTimes(1);
    expect(onContextMenu).toHaveBeenCalledWith(points[4], event);
    expect(spies.preventDefault).toHaveBeenCalled();
    expect(isHandledBySparkline(event)).toBe(true);
    expect(spies.stopPropagation).not.toHaveBeenCalled();
  });

  it('wires both events even with one handler, since Highcharts adopts point events only once', () => {
    const options = buildSparklineOptions(
      points,
      'line',
      '#123456',
      {},
      undefined,
      sourceOf({ click: vi.fn() }),
    );

    expect(pointHandlerOf(options, 'click')).toBeTypeOf('function');
    expect(pointHandlerOf(options, 'contextmenu')).toBeTypeOf('function');
  });

  it('leaves an event untouched for the card when no handler is current for its type', () => {
    const options = buildSparklineOptions(
      points,
      'line',
      '#123456',
      {},
      undefined,
      sourceOf({ click: vi.fn() }),
    );
    const { event, spies } = fakePointEvent(1, 'contextmenu');

    pointHandlerOf(options, 'contextmenu').call(undefined, event);

    expect(isHandledBySparkline(event)).toBe(false);
    expect(spies.stopPropagation).not.toHaveBeenCalled();
    expect(spies.preventDefault).not.toHaveBeenCalled();
  });

  it('resolves the handler and the point when the event fires, not when the options are built', () => {
    // Highcharts keeps the listeners of the first build a point fired an event with, and updates
    // the chart in place, so a later build's points and handlers must reach the earlier listener.
    const firstClick = vi.fn();
    const latest: { handlers: { click?: SparklinePointEventHandler }; points: SparklinePoint[] } = {
      handlers: { click: firstClick },
      points,
    };
    const source: SparklinePointEventSource = {
      handlerFor: (type) => (type === 'click' ? latest.handlers.click : undefined),
      pointAt: (index) => latest.points[index],
    };
    const firstBuild = buildSparklineOptions(points, 'line', '#123456', {}, undefined, source);

    const refreshedPoints: SparklinePoint[] = [{ x: 1, y: 999 }];
    const refreshedClick = vi.fn();
    latest.handlers = { click: refreshedClick };
    latest.points = refreshedPoints;
    const { event } = fakePointEvent(0);
    pointHandlerOf(firstBuild, 'click').call(undefined, event);

    expect(firstClick).not.toHaveBeenCalled();
    expect(refreshedClick).toHaveBeenCalledWith(refreshedPoints[0], event);
  });

  it('leaves an event untouched when its point index is outside the drawn points', () => {
    const onClick = vi.fn();
    const options = buildSparklineOptions(
      points,
      'line',
      '#123456',
      {},
      undefined,
      sourceOf({ click: onClick }),
    );
    const { event, spies } = fakePointEvent(99);

    pointHandlerOf(options, 'click').call(undefined, event);

    expect(onClick).not.toHaveBeenCalled();
    expect(isHandledBySparkline(event)).toBe(false);
    expect(spies.stopPropagation).not.toHaveBeenCalled();
  });

  describe('clicks on the plot area away from the series', () => {
    type PlotClickFn = (this: unknown, event: unknown) => void;

    /** Reads the chart-level click listener Highcharts calls for a plot click off the series. */
    const plotClickListenerOf = (options: Highcharts.Options) => {
      const listener = options.chart?.events?.click as PlotClickFn | undefined;
      if (!listener) {
        throw new Error('Expected a chart click listener');
      }
      return listener;
    };

    /**
     * A plot click as the `@sisense/sisense-charts` build reports it, for either button: the native
     * event itself.
     */
    const fakePlotEvent = (type: 'click' | 'contextmenu') =>
      withSpies(new MouseEvent(type, { bubbles: true, cancelable: true }));

    it.each(['line', 'spline', 'area'] as const)(
      'reports a %s plot click as a click on the point the tooltip shows',
      (chartType) => {
        const onClick = vi.fn();
        const options = buildSparklineOptions(
          points,
          chartType,
          '#123456',
          {},
          undefined,
          sourceOf({ click: onClick }),
        );
        const { event, spies } = fakePlotEvent('click');

        plotClickListenerOf(options).call({ hoverPoint: { index: 3 } }, event);

        expect(onClick).toHaveBeenCalledTimes(1);
        expect(onClick).toHaveBeenCalledWith(points[3], event);
        expect(isHandledBySparkline(event)).toBe(true);
        expect(spies.stopPropagation).not.toHaveBeenCalled();
        expect(spies.preventDefault).not.toHaveBeenCalled();
      },
    );

    it('reports a plot right-click as a context menu on the point the tooltip shows', () => {
      // The `@sisense/sisense-charts` build routes a right-click through the same chart-level
      // click event, keeping the native event's type.
      const onContextMenu = vi.fn();
      const options = buildSparklineOptions(
        points,
        'area',
        '#123456',
        {},
        undefined,
        sourceOf({ contextmenu: onContextMenu }),
      );
      const { event, spies } = fakePlotEvent('contextmenu');

      plotClickListenerOf(options).call({ hoverPoint: { index: 1 } }, event);

      expect(onContextMenu).toHaveBeenCalledWith(points[1], event);
      expect(spies.preventDefault).toHaveBeenCalled();
      expect(isHandledBySparkline(event)).toBe(true);
      expect(spies.stopPropagation).not.toHaveBeenCalled();
    });

    it('leaves a plot click to the card when no point is hovered', () => {
      const onClick = vi.fn();
      const options = buildSparklineOptions(
        points,
        'line',
        '#123456',
        {},
        undefined,
        sourceOf({ click: onClick }),
      );
      const { event, spies } = fakePlotEvent('click');

      plotClickListenerOf(options).call({ hoverPoint: null }, event);

      expect(onClick).not.toHaveBeenCalled();
      expect(isHandledBySparkline(event)).toBe(false);
      expect(spies.stopPropagation).not.toHaveBeenCalled();
    });

    it('leaves a click between columns to the card, since a column is hit only on its bar', () => {
      const options = buildSparklineOptions(
        points,
        'column',
        '#123456',
        {},
        undefined,
        sourceOf({ click: vi.fn() }),
      );

      expect(options.chart?.events).toBeUndefined();
    });

    it('wires no chart click listener without an event source', () => {
      expect(buildSparklineOptions(points, 'line', '#123456').chart?.events).toBeUndefined();
    });
  });
});
