import type Highcharts from '@sisense/sisense-charts';

import {
  colorChineseSilver,
  colorWhite,
} from '@/domains/visualizations/core/chart-data-options/coloring/consts.js';
import {
  applyFormat,
  getCompleteNumberFormatConfig,
} from '@/domains/visualizations/core/chart-options-processor/translations/number-format-config.js';
import {
  spanSegment,
  tooltipSeparator,
  tooltipWrapper,
} from '@/domains/visualizations/core/chart-options-processor/translations/scatter-tooltip.js';
import { applyOpacity } from '@/shared/utils/color/color-interpolation.js';
import type { NumberFormatConfig } from '@/types.js';

import { markHandledBySparkline } from './sparkline-handled-events.js';

/**
 * Opacity of the area gradient's top stop (near-opaque fill) and bottom stop (fully transparent,
 * fading into the card background). Resolved through {@link applyOpacity} (rather than
 * string-concatenating a hex alpha suffix) since `color` isn't guaranteed to be 6-digit hex --
 * it can be a named color, `rgb()`/`hsl()`, or a shorter/8-digit hex, none of which a bare
 * `${color}55`-style suffix would produce a valid color for.
 */
const AREA_GRADIENT_TOP_OPACITY = 0x55 / 0xff;
const AREA_GRADIENT_BOTTOM_OPACITY = 0;

/**
 * A sparkline data point; a `null` `y` is a gap in the line/area, never rendered as zero.
 */
export type SparklinePoint = {
  x: number;
  y: number | null;
  /**
   * Display text of the bucket this point belongs to, e.g. `'Female'`. Carried by a non-date
   * category's points, whose `x` is a plain ordinal and therefore names nothing on its own; it is
   * what the tooltip labels the point with in a formatted date's place.
   */
  categoryDisplayValue?: string;
  /**
   * The bucket's category value as queried (e.g. `'2013-01-01T00:00:00'`), which point events
   * report in `entries.category`. A bucket the card synthesized (a zero-filled missing date bucket)
   * carries its date in the form of the buckets around it, or nothing when that form can't be
   * reproduced.
   */
  categoryValue?: string | number;
  /**
   * Whether a highlight leaves this bucket out. Set on every point while a highlight is active and
   * on none otherwise; see {@link withHighlightStates}.
   */
  blur?: boolean;
};

/**
 * A sparkline point as handed to Highcharts: a {@link SparklinePoint} optionally carrying its own
 * marker override (see {@link withIsolatedPointMarkers} and {@link withHighlightStates}) and its
 * select state (see {@link withHighlightStates}).
 */
export type SparklineSeriesPoint = SparklinePoint & {
  marker?: Highcharts.PointMarkerOptionsObject;
  selected?: boolean;
};

/**
 * Chart type the sparkline is drawn as.
 */
export type SparklineChartType = 'line' | 'spline' | 'area' | 'column';

/**
 * Formatting inputs for the sparkline's tooltip.
 */
export type SparklineFormatting = {
  /** Format config for the `y` value, matching the headline measure's own format. */
  numberFormatConfig?: NumberFormatConfig;
  /**
   * Formats the point's `x` (an epoch-ms date) for the tooltip; omitted when there's no date axis,
   * in which case the tooltip names each point by its own
   * {@link SparklinePoint.categoryDisplayValue} instead.
   */
  formatDate?: (epochMs: number) => string;
  /**
   * Label above the value, the KPI card's counterpart of the series name every other chart's
   * tooltip leads with: the headline measure's title. Omitted when the measure has no title.
   */
  valueTitle?: string;
  /**
   * Color of the tooltip's value, defaulting to the series color.
   *
   * Worth passing explicitly whenever the series color was adjusted for the surface it's drawn on:
   * the KPI sparkline's color is resolved for contrast against the *card* background, so on a dark
   * card it becomes white -- invisible inside a tooltip, whose body is the same opaque white every
   * chart's tooltip uses. Passing the unadjusted theme accent keeps the value both visible and
   * consistent with the series color other charts put in their tooltips.
   */
  valueColor?: string;
};

/** Receives the sparkline point an event landed on, and the native mouse event. */
export type SparklinePointEventHandler = (point: SparklinePoint, nativeEvent: MouseEvent) => void;

/** A sparkline point event: a click, or a right-click (`contextmenu`). */
export type SparklinePointEventType = 'click' | 'contextmenu';

/**
 * Where the sparkline's listeners look up, when an event fires, the handler to call and the point
 * the event landed on.
 *
 * Both are read at event time rather than captured when the options are built. Highcharts adopts a
 * point's listeners once, on the point's first event, and `HighchartsReact` updates the chart in
 * place, so a listener from an earlier build keeps firing after a data refresh or a handler change
 * replaced the options it came with.
 */
export type SparklinePointEventSource = {
  /** The current handler for the event type, or `undefined` when there is none. */
  handlerFor: (type: SparklinePointEventType) => SparklinePointEventHandler | undefined;
  /** The current point at the series index Highcharts reports, or `undefined` when there is none. */
  pointAt: (index: number) => SparklinePoint | undefined;
};

/**
 * The point event object Highcharts passes: the native browser event with the point attached.
 * The `contextmenu` point event comes from the `@sisense/sisense-charts` build, and the Highcharts
 * typings don't declare it, hence this local shape (see also `apply-event-handlers.ts`).
 */
type SparklinePointEventObject = MouseEvent & { point: { index: number } };

/**
 * Point event options the sparkline sets: Highcharts' own `click` plus the `contextmenu` event
 * the `@sisense/sisense-charts` build fires.
 */
type SparklinePointEventsOptions = {
  click: (event: SparklinePointEventObject) => void;
  contextmenu: (event: SparklinePointEventObject) => void;
};

/**
 * Builds the listener for one event type: it looks up the current handler and point, and reports
 * the point when both exist.
 *
 * A reported event is marked as handled by the sparkline (see `sparkline-handled-events.ts`): the
 * card wraps the sparkline and fires its own card-level event on click/right-click, and skips a
 * marked event so a point event doesn't also trigger that one. The event is not stopped: it keeps
 * propagating to every listener above the card, such as a popper's click-away listener or a
 * consumer's own handler around the card. `contextmenu` also suppresses the browser's native menu,
 * as every Highcharts-based renderer does (`apply-event-handlers.ts`). An event with no current
 * handler, or no point, is left untouched and unmarked, so the card's own handler still gets it.
 *
 * @param source - Where the current handler and point are looked up.
 * @param type - The event type the listener reports.
 * @returns The listener, taking the native event and the series index of the point.
 */
function toPointEventListener(
  source: SparklinePointEventSource,
  type: SparklinePointEventType,
): (event: MouseEvent, index: number) => void {
  return (event, index) => {
    const handler = source.handlerFor(type);
    const point = source.pointAt(index);
    if (!handler || !point) {
      return;
    }
    markHandledBySparkline(event);
    if (type === 'contextmenu') {
      event.preventDefault();
    }
    handler(point, event);
  };
}

/**
 * Builds the Highcharts point event options. Both events are always registered, whichever handlers
 * exist when the options are built: a point that has already adopted its listeners never picks up
 * an event type added later, so a handler that appears afterwards still needs its listener there.
 *
 * @param source - Where the current handlers and points are looked up.
 * @returns The point event options.
 */
function toPointEventsOptions(source: SparklinePointEventSource): SparklinePointEventsOptions {
  const onClick = toPointEventListener(source, 'click');
  const onContextMenu = toPointEventListener(source, 'contextmenu');
  return {
    click: (event) => onClick(event, event.point.index),
    contextmenu: (event) => onContextMenu(event, event.point.index),
  };
}

/**
 * Builds the chart-level click listener that turns a click or right-click anywhere in the plot of a
 * line, spline or area sparkline into an event on the point the tooltip shows (the chart's hover
 * point, the one nearest the pointer).
 *
 * Highcharts fires a point event only for a click on the series' tracker, a narrow band around the
 * line, and a click elsewhere in the plot as the chart's own `click` event. The
 * `@sisense/sisense-charts` build routes right-clicks the same way, keeping the native event's
 * `type`, so this one listener covers both. With no hover point, the event is left to the card.
 *
 * Not used for `'column'`: a column is hit only on its bar, so a click between bars reaches the
 * card.
 *
 * @param source - Where the current handlers and points are looked up.
 * @returns The chart click listener.
 */
function toPlotClickListener(
  source: SparklinePointEventSource,
): Highcharts.ChartClickCallbackFunction {
  const onClick = toPointEventListener(source, 'click');
  const onContextMenu = toPointEventListener(source, 'contextmenu');
  return function (this: Highcharts.Chart, event: Highcharts.PointerEventObject) {
    const { hoverPoint } = this;
    if (!hoverPoint) {
      return;
    }
    const listener = event.type === 'contextmenu' ? onContextMenu : onClick;
    listener(event, hoverPoint.index);
  };
}

const noMarker = {
  enabled: false,
  radius: 0,
  states: { hover: { enabled: false }, select: { enabled: false } },
};

/**
 * Radius, in px, of an isolated point's marker (see {@link withIsolatedPointMarkers}). Sized
 * against the 1.5px line width: the resulting 5px dot reads as a data point at the sparkline row's
 * height without dominating the card.
 */
const ISOLATED_POINT_MARKER_RADIUS = 2.5;

/**
 * Builds the marker that makes an isolated point visible, overriding the series-level
 * {@link noMarker}. `radius` must be set explicitly -- Highcharts resolves a point's radius as
 * `pick(pointMarker.radius, seriesMarker.radius)`, so without it the point would inherit
 * `noMarker`'s `radius: 0` and still draw nothing. `symbol` is pinned rather than left to the
 * series' index-derived default so the dot is a circle regardless of series index.
 *
 * A factory rather than a shared constant: Highcharts adopts each data object as the point's own
 * `options`, so no two points (or chart instances) should alias one marker object.
 *
 * @returns A new marker for one isolated point.
 */
const isolatedPointMarker = (): Highcharts.PointMarkerOptionsObject => ({
  enabled: true,
  radius: ISOLATED_POINT_MARKER_RADIUS,
  symbol: 'circle',
});

/**
 * Checks whether a point exists and holds a real value, i.e. can anchor a line segment.
 *
 * @param point - The point, or `undefined` past either end of the series.
 * @returns Whether the point is drawable.
 */
function isDrawable(point: SparklinePoint | undefined): boolean {
  return typeof point?.y === 'number';
}

/**
 * Attaches a visible marker to every point that no line segment can reach -- one whose immediate
 * neighbors are both absent or `null`.
 *
 * `'line'`/`'spline'`/`'area'` series draw only the segments *between* consecutive non-null points,
 * so an isolated point contributes a lone `moveTo` (an area's fill path likewise collapses to zero
 * width) and renders nothing. A single-point series -- e.g. a filter narrowing the category down to
 * one bucket -- therefore drew a completely blank sparkline that nonetheless answered hover with a
 * tooltip. A per-point marker is the narrowest fix: Highcharts honors a point's own `marker` even
 * when the series disables markers (`drawPoints` falls back to its `_hasPointMarkers` path), so
 * every normal, connected sparkline renders exactly as before. Tooltips stay enabled throughout --
 * with the isolated point now drawn, hovering it is consistent with what the card shows.
 *
 * Assumes `connectNulls` stays off (the Highcharts default, never overridden here); with it on, a
 * point flanked by nulls would be connected and would need no marker.
 *
 * `'column'` is left untouched: a column series draws its own bar for a lone point, so it is
 * already visible and markers don't apply to it.
 *
 * @param points - The sparkline points.
 * @param chartType - The series type the points are drawn as.
 * @returns The points, each isolated one carrying its own marker.
 */
export function withIsolatedPointMarkers(
  points: SparklinePoint[],
  chartType: SparklineChartType,
): SparklineSeriesPoint[] {
  if (chartType === 'column') return points;

  return points.map((point, index) =>
    isDrawable(point) && !isDrawable(points[index - 1]) && !isDrawable(points[index + 1])
      ? { ...point, marker: isolatedPointMarker() }
      : point,
  );
}

/** The sparkline's pixel size. */
type SparklineSize = {
  /** Width, in px. */
  width: number;
  /** Height, in px. */
  height: number;
};

/** Opacity of a bucket a highlight leaves out, as every cartesian chart dims a blurred point. */
const BLURRED_OPACITY = 0.3;

/** CSS class of a KPI sparkline's tooltip label, which Highcharts renders outside the card. */
export const SPARKLINE_TOOLTIP_CLASS_NAME = 'csdk-kpi-sparkline-tooltip';

/**
 * Select state of a column sparkline, which draws a column a highlight leaves out (see
 * {@link withHighlightStates}): its own color, dimmed, the same dimming every cartesian chart gives
 * a blurred point (`chart-options-processor/defaults/cartesian.ts`). Without it, Highcharts' own
 * select state would repaint the column grey.
 *
 * `opacity` is honored by the `@sisense/sisense-charts` build, whose typings don't declare it; the
 * declared type is widened here rather than cast.
 */
const BLURRED_COLUMN_SELECT_STATE: Highcharts.SeriesStatesSelectOptionsObject & {
  opacity: number;
} = { color: undefined, opacity: BLURRED_OPACITY };

/**
 * Builds the select state of an isolated point's marker (see {@link isolatedPointMarker}), which
 * draws a lone point a highlight leaves out (see {@link withHighlightStates}): the series color,
 * dimmed like a blurred column. The series' own marker select state paints a marker transparent,
 * so without this the point, which no line segment reaches either, would vanish from the sparkline.
 *
 * `fillOpacity` is honored by the `@sisense/sisense-charts` build (for the marker's fill and
 * stroke alike), whose typings don't declare it; the declared type is widened here rather than
 * cast. A factory, like {@link isolatedPointMarker}, so that no two points share one state object.
 *
 * @param color - The series color.
 * @returns A new select state for one isolated point's marker.
 */
const blurredMarkerSelectState = (
  color: string,
): Highcharts.PointStatesSelectOptionsObject & { fillOpacity: number } => ({
  fillColor: color,
  lineWidth: 0,
  fillOpacity: BLURRED_OPACITY,
});

/**
 * A marker that draws nothing, set on a point explicitly to switch off a marker an earlier render
 * gave it (see {@link withHighlightStates}). A factory, like {@link isolatedPointMarker}, so that no
 * two points share one marker object.
 *
 * @returns A new disabled marker for one point.
 */
const disabledPointMarker = (): Highcharts.PointMarkerOptionsObject => ({ enabled: false });

/**
 * Emphasizes the buckets a highlight selects and dims the rest, as a line or column chart over the
 * same data does (`translations-to-highcharts.ts`).
 *
 * While a highlight is active (some point is blurred), each point the highlight leaves out is
 * `selected`, which the series' select state draws dimmed. On a column sparkline that is all it
 * takes: a highlighted column keeps its full color. A line, spline or area sparkline draws no
 * markers, so each highlighted point that has a value gets one, which is what tells it apart; a
 * blurred point keeps the line. A point that already has a marker (an isolated one) keeps it, and
 * while blurred its marker is drawn dimmed (see {@link blurredMarkerSelectState}).
 *
 * Every point states its highlight explicitly, with or without an active highlight: `selected` is
 * always set, and on a line, spline or area sparkline so is `marker` (disabled where none is
 * drawn). `HighchartsReact` updates the chart in place, and Highcharts merges a point's new options
 * into its old ones, so a state left out would keep the value an earlier highlight gave it: a
 * cleared selection would leave the sparkline dimmed, and a moved one would keep its old marker.
 *
 * @param points - The sparkline points, isolated ones already carrying their marker.
 * @param chartType - The series type the points are drawn as.
 * @param color - The series color, which a blurred isolated point's marker is drawn in, dimmed.
 * @returns The points with their highlight states.
 */
export function withHighlightStates(
  points: SparklineSeriesPoint[],
  chartType: SparklineChartType,
  color: string,
): SparklineSeriesPoint[] {
  const isHighlightActive = points.some((point) => point.blur);

  return points.map((point) => {
    const selected = !!point.blur;
    if (chartType === 'column') return { ...point, selected };
    if (point.marker) {
      return selected
        ? {
            ...point,
            selected,
            marker: {
              ...point.marker,
              states: { ...point.marker.states, select: blurredMarkerSelectState(color) },
            },
          }
        : { ...point, selected };
    }
    const isEmphasized = isHighlightActive && !selected && isDrawable(point);
    return {
      ...point,
      selected,
      marker: isEmphasized ? isolatedPointMarker() : disabledPointMarker(),
    };
  });
}

/**
 * The vertical gradient an area sparkline is filled with, at `scale` times its usual opacity.
 *
 * @param color - The series color.
 * @param scale - Multiplies both gradient stops' opacity; `1` for the usual fill.
 * @returns The fill, as Highcharts takes it.
 */
const areaFillColor = (color: string, scale: number): Highcharts.GradientColorObject => ({
  linearGradient: { x1: 0, y1: 0, x2: 0, y2: 1 },
  stops: [
    [0, applyOpacity(color, AREA_GRADIENT_TOP_OPACITY * scale)],
    [1, applyOpacity(color, AREA_GRADIENT_BOTTOM_OPACITY * scale)],
  ],
});

/**
 * Dims the stretches of a line, spline or area sparkline that a highlight leaves out, as a column
 * sparkline dims its blurred columns (see {@link withHighlightStates}). The markers alone are hard
 * to spot on a small line, and a line whose every bucket is blurred has no marker at all.
 *
 * Returns x-axis zones, one per run of points that are all highlighted or all blurred, each run
 * ending halfway to the next point, so the segment between a highlighted and a blurred point is
 * drawn half in each style. Returns no zones on a column sparkline or while nothing is blurred:
 * the caller always passes the result on, since `HighchartsReact` updates the chart in place and
 * zones left out would keep the dimming a cleared highlight gave the line.
 *
 * @param points - The sparkline points, in x order.
 * @param chartType - The series type the points are drawn as.
 * @param color - The series color.
 * @returns The zones, for a series with `zoneAxis: 'x'`.
 */
export function toHighlightZones(
  points: readonly SparklinePoint[],
  chartType: SparklineChartType,
  color: string,
): Highcharts.SeriesZonesOptionsObject[] {
  if (chartType === 'column' || !points.some((point) => point.blur)) return [];

  const zoneFor = (blurred: boolean, value?: number): Highcharts.SeriesZonesOptionsObject => ({
    ...(value !== undefined && { value }),
    color: blurred ? applyOpacity(color, BLURRED_OPACITY) : color,
    ...(chartType === 'area' && {
      fillColor: areaFillColor(color, blurred ? BLURRED_OPACITY : 1),
    }),
  });

  const runEnds = points.flatMap((point, index) => {
    const next = points[index + 1];
    return next && !!next.blur !== !!point.blur
      ? [zoneFor(!!point.blur, (point.x + next.x) / 2)]
      : [];
  });
  return [...runEnds, zoneFor(!!points[points.length - 1].blur)];
}

/**
 * Builds the Highcharts options for the KPI card's inline sparkline.
 *
 * `'spline'` is a core Highcharts series type -- it's registered directly inside `highcharts.js`
 * (unlike `heatmap`/`sankey`/`streamgraph`/`series-label`, which are separate modules applied in
 * `highcharts-overrides.ts`) -- so no extra module import is needed to support it here.
 * @param points - Sparkline data; `null` `y` values are preserved as gaps, and points no line
 * segment can reach are given their own marker so they stay visible -- see
 * {@link withIsolatedPointMarkers} -- and, while a highlight is active, highlighted points are
 * emphasized and blurred ones dimmed; see {@link withHighlightStates} and
 * {@link toHighlightZones}.
 * @param chartType - Series type to render.
 * @param color - Series (and, for `'area'`, gradient fill) color.
 * @param formatting - Tooltip formatting inputs.
 * @param size - Explicit pixel size for the chart, measured from its cell. `HighchartsReact`'s
 * container div never triggers a Highcharts reflow on its own resize (only on a window resize),
 * so without an explicit `chart.width`/`chart.height` the chart can settle at Highcharts'
 * hardcoded 600x400 default instead of the cell's actual (often much smaller) size. Omitted
 * before the cell has been measured, letting Highcharts fall back to its own auto-detection for
 * the very first paint.
 * @param pointEvents - Where point click / context-menu events look up their handler and point when
 * they fire; see {@link SparklinePointEventSource}. Omitted when there are no handlers at all, in
 * which case no event and no pointer cursor are wired. A line, spline or area sparkline also
 * reports a click anywhere in its plot as one on the point the tooltip shows; see
 * {@link toPlotClickListener}.
 * @returns Highcharts options for the sparkline, with mouse tracking and a tooltip enabled.
 */
export function buildSparklineOptions(
  points: SparklinePoint[],
  chartType: SparklineChartType,
  color: string,
  formatting: SparklineFormatting = {},
  size?: SparklineSize,
  pointEvents?: SparklinePointEventSource,
): Highcharts.Options {
  const { numberFormatConfig, formatDate, valueTitle, valueColor = color } = formatting;
  const completeNumberFormatConfig = getCompleteNumberFormatConfig(numberFormatConfig);
  const pointEventsOptions = pointEvents && toPointEventsOptions(pointEvents);
  const plotClickListener =
    pointEvents && chartType !== 'column' ? toPlotClickListener(pointEvents) : undefined;

  return {
    chart: {
      type: chartType,
      margin: [4, 0, 4, 0],
      spacing: [0, 0, 0, 0],
      backgroundColor: 'transparent',
      animation: false,
      ...(size && { width: size.width, height: size.height }),
      ...(plotClickListener && { events: { click: plotClickListener } }),
    },
    title: { text: undefined },
    subtitle: { text: undefined },
    credits: { enabled: false },
    exporting: { enabled: false },
    // The sparkline is decorative: `KpiSparkline` hides it from assistive tech (`aria-hidden`),
    // since the card's headline value and comparison readout already say what it shows. Highcharts'
    // accessibility module would still make it a Tab stop (the container and its exit anchor get
    // `tabindex="0"`), so a keyboard user would land twice on a nameless, hidden chart (WCAG 2.4.3,
    // 4.1.2; axe `aria-hidden-focus`). Mouse tracking and the tooltip don't depend on the module.
    accessibility: { enabled: false },
    xAxis: { visible: false, labels: { enabled: false } },
    yAxis: { visible: false, labels: { enabled: false } },
    legend: { enabled: false },
    tooltip: {
      enabled: true,
      // `outside` keeps the tooltip from being clipped by the card's own box; the rest is the
      // chrome every other chart's tooltip is built from (opaque white body, 1px silver border,
      // 10px radius, HTML content), so a KPI card's hover readout matches its dashboard neighbors
      // instead of showing Highcharts' own default styling.
      outside: true,
      // Names the tooltip as a KPI sparkline's: `outside` appends its container to the page body,
      // where nothing else ties it to its chart.
      className: SPARKLINE_TOOLTIP_CLASS_NAME,
      animation: false,
      backgroundColor: colorWhite,
      borderColor: colorChineseSilver,
      borderRadius: 10,
      borderWidth: 1,
      useHTML: true,
      formatter(this: Highcharts.TooltipFormatterContextObject) {
        const x = typeof this.x === 'number' ? this.x : undefined;
        // The footer names the bucket: a formatted date when the category is one, else the
        // bucket's own text, read off the point's config object (where Highcharts keeps the
        // properties of the data object it was built from).
        const dateText = x !== undefined && formatDate ? formatDate(x) : undefined;
        const categoryText = (this.point?.options as SparklinePoint | undefined)
          ?.categoryDisplayValue;
        const footerText = dateText ?? categoryText;
        const valueText =
          typeof this.y === 'number' ? applyFormat(completeNumberFormatConfig, this.y) : '';
        // Same three-part layout the other charts use: series label, colored value, then the
        // category value below a separator. Concatenated rather than interpolated into one template
        // so a missing title or date leaves behind no stray `<br />` or whitespace node -- and no
        // `<br />` ahead of the separator, which already breaks the line itself.
        // `tooltipWrapper` sanitizes the result.
        const heading = [valueTitle, spanSegment(valueText, valueColor)]
          .filter(Boolean)
          .join('<br />');
        // The separator divides the heading from the category value, so it only earns its place
        // when there is a heading: a titleless measure at a null point leaves nothing above it, and
        // the tooltip would otherwise open with a stray rule.
        const separator = heading ? tooltipSeparator() : '';
        const footer = footerText ? separator + footerText : '';

        return tooltipWrapper(heading + footer);
      },
    },
    plotOptions: {
      series: {
        animation: false,
        dataLabels: { enabled: false },
        enableMouseTracking: true,
        states: { hover: { enabled: true } },
        marker: noMarker,
        // `contextmenu` is an event of the `@sisense/sisense-charts` build that
        // `Highcharts.PointEventsOptionsObject` doesn't declare; see `SparklinePointEventsOptions`.
        // `as const`: a conditional spread loses the contextual type, which would widen the
        // literal to `string` and fail Highcharts' `CursorValue`.
        ...(pointEventsOptions && {
          cursor: 'pointer' as const,
          point: { events: pointEventsOptions },
        }),
      },
      area: { fillOpacity: 0.25, lineWidth: 1.5, marker: noMarker },
      line: { lineWidth: 1.5, marker: noMarker },
      spline: { lineWidth: 1.5, marker: noMarker },
      column: {
        borderWidth: 0,
        pointPadding: 0.05,
        groupPadding: 0.05,
        states: { select: BLURRED_COLUMN_SELECT_STATE },
      },
    },
    series: [
      {
        type: chartType,
        name: '',
        showInLegend: false,
        data: withHighlightStates(withIsolatedPointMarkers(points, chartType), chartType, color),
        color,
        marker: noMarker,
        zoneAxis: 'x',
        zones: toHighlightZones(points, chartType, color),
        ...(chartType === 'area' ? { fillColor: areaFillColor(color, 1) } : {}),
      },
    ],
  };
}
