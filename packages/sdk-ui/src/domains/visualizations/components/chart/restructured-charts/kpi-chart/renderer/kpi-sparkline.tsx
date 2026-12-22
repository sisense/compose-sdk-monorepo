import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';

import Highcharts from '@sisense/sisense-charts';
import HighchartsReact from 'highcharts-react-official';

import { useDateFormatter } from '@/shared/hooks/useDateFormatter.js';
import type { NumberFormatConfig } from '@/types.js';

import { SparklineArea } from './kpi-card-styles.js';
import type {
  SparklineChartType,
  SparklinePoint,
  SparklinePointEventHandler,
  SparklinePointEventSource,
} from './sparkline-options.js';
import { buildSparklineOptions } from './sparkline-options.js';
import { useElementSize } from './use-element-size.js';

/**
 * Defines the props of {@link KpiSparkline}.
 */
export type KpiSparklineProps = {
  points: SparklinePoint[];
  chartType: SparklineChartType;
  color: string;
  numberFormatConfig?: NumberFormatConfig;
  /**
   * Whether the card's category holds dates, i.e. whether each point's `x` is an epoch. Only then
   * does the tooltip caption a point with a formatted date; otherwise `x` is a plain bucket
   * ordinal (`0`, `1`, …) that would format as January 1970, and each point is named by its own
   * {@link SparklinePoint.categoryDisplayValue} instead.
   *
   * Defaults to `false`: a caller that hasn't established the category's type must not have a
   * date invented for it.
   */
  isDateCategory?: boolean;
  /**
   * Date format for the tooltip's category value, taken from the category data option's
   * `dateFormat`. Falls back to {@link DEFAULT_TOOLTIP_DATE_FORMAT} when unset. Ignored unless
   * `isDateCategory` is set.
   */
  dateFormat?: string;
  /**
   * Headline measure's title, shown as the tooltip's leading label -- the KPI card's counterpart
   * of the series name other chart tooltips lead with.
   */
  valueTitle?: string;
  /**
   * Color of the tooltip's value, defaulting to `color`. The theme accent belongs here: `color` is
   * dimmed or flipped to white for contrast against the card, which the tooltip's own white body
   * doesn't share -- see `SparklineFormatting.valueColor`.
   */
  tooltipValueColor?: string;
  /**
   * Called when a sparkline point is clicked, with the point as drawn. Point events (and a pointer
   * cursor over the points) are wired only when this or `onPointContextMenu` is given.
   */
  onPointClick?: SparklinePointEventHandler;
  /** Called when a sparkline point is right-clicked, with the point as drawn. */
  onPointContextMenu?: SparklinePointEventHandler;
};

/** What a sparkline point event is resolved against: the points and handlers of the latest render. */
type LatestPointEventTargets = Pick<
  KpiSparklineProps,
  'points' | 'onPointClick' | 'onPointContextMenu'
>;

/**
 * Creates a {@link SparklinePointEventSource} that resolves every event against the targets last
 * passed to `update`, so listeners built from any earlier options keep reporting current data to
 * current handlers.
 *
 * @param initial - The targets to resolve against until the first `update`.
 * @returns The event source, and the function that replaces its targets.
 */
function createLatestPointEventSource(initial: LatestPointEventTargets): {
  source: SparklinePointEventSource;
  update: (latest: LatestPointEventTargets) => void;
} {
  let latest = initial;
  return {
    source: {
      handlerFor: (type) => (type === 'click' ? latest.onPointClick : latest.onPointContextMenu),
      pointAt: (index) => latest.points[index],
    },
    update: (next) => {
      latest = next;
    },
  };
}

/**
 * Tooltip date format used when the category data option carries no `dateFormat` of its own.
 * Day-precision, unlike the card's period caption: a tooltip labels one individual bucket, so it
 * has to stay unambiguous at every granularity the sparkline can plot.
 */
const DEFAULT_TOOLTIP_DATE_FORMAT = 'MMM d, yyyy';

/**
 * Renders the KPI card's inline sparkline. Hidden from assistive tech (`aria-hidden`) since it's
 * a decorative echo of data already conveyed by the headline value and comparison readout.
 *
 * The chart is given an explicit `chart.width`/`chart.height` measured from its own cell (via
 * {@link useElementSize}'s `ResizeObserver`), re-applied whenever the cell resizes -- see
 * {@link buildSparklineOptions}'s `size` param for why this is needed instead of relying on
 * Highcharts' own container auto-detection.
 *
 * @param props - The {@link KpiSparklineProps} of the sparkline.
 * @returns The sparkline area.
 */
export function KpiSparkline(props: KpiSparklineProps) {
  const {
    points,
    chartType,
    color,
    numberFormatConfig,
    isDateCategory = false,
    dateFormat,
    valueTitle,
    tooltipValueColor,
    onPointClick,
    onPointContextMenu,
  } = props;
  const dateFormatter = useDateFormatter();
  const areaRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<HighchartsReact.RefObject>(null);
  const { width, height } = useElementSize(areaRef);

  // Highcharts caches the chart's page position on first render and maps every pointer event
  // through it. Its pointer defines a container mouse-enter handler that drops that cache, but the
  // `@sisense/sisense-charts` build never binds it (nor the scroll listeners that do the same), so
  // nothing refreshes the position. The chart can still move after that render without resizing
  // (the card's other rows or the page around it settling), and a stale position puts the pointer
  // off by that much: a click near the plot's edge then lands "outside" it and selects nothing.
  // Called with no event, `reflow` drops the cached position and leaves an explicitly sized chart
  // as it is.
  const refreshChartPosition = useCallback(() => chartRef.current?.chart?.reflow(), []);

  // The latest points and handlers, for listeners Highcharts may have adopted from an earlier
  // options build (see `SparklinePointEventSource`). Written after each commit, never during
  // render, so they are current before any pointer event can reach a listener.
  const [pointEvents] = useState(() =>
    createLatestPointEventSource({ points, onPointClick, onPointContextMenu }),
  );
  useLayoutEffect(() => {
    pointEvents.update({ points, onPointClick, onPointContextMenu });
  }, [pointEvents, points, onPointClick, onPointContextMenu]);
  const hasPointEvents = !!onPointClick || !!onPointContextMenu;

  const options = useMemo(
    () =>
      buildSparklineOptions(
        points,
        chartType,
        color,
        {
          numberFormatConfig,
          // Omitted for a dateless category, which switches the tooltip footer over to the
          // point's own label -- see `SparklineFormatting.formatDate`.
          formatDate: isDateCategory
            ? (epochMs) =>
                dateFormatter(new Date(epochMs), dateFormat ?? DEFAULT_TOOLTIP_DATE_FORMAT)
            : undefined,
          valueTitle,
          valueColor: tooltipValueColor,
        },
        // Not yet measured (0x0) -- omit the size and let Highcharts auto-detect for the very
        // first paint rather than explicitly sizing it to nothing.
        width > 0 && height > 0 ? { width, height } : undefined,
        hasPointEvents ? pointEvents.source : undefined,
      ),
    [
      points,
      chartType,
      color,
      numberFormatConfig,
      isDateCategory,
      dateFormat,
      valueTitle,
      tooltipValueColor,
      dateFormatter,
      width,
      height,
      hasPointEvents,
      pointEvents,
    ],
  );

  return (
    <SparklineArea
      ref={areaRef}
      data-kpi-area="sparkline"
      aria-hidden="true"
      onPointerEnter={refreshChartPosition}
    >
      <HighchartsReact
        ref={chartRef}
        // A fresh chart whenever point events are switched on or off: a point that fired an event
        // while none were wired has adopted its (empty) listeners for good, and would never report
        // a handler added afterwards. The chart type is part of the key too: only line, spline and
        // area charts carry a chart-level click listener, and Highcharts never unregisters it on
        // an in-place switch to column, where a gap click would still fire a point event.
        key={`${chartType}-${hasPointEvents ? 'with' : 'without'}-point-events`}
        highcharts={Highcharts}
        options={options}
        containerProps={{ style: { width: '100%', height: '100%' } }}
      />
    </SparklineArea>
  );
}
