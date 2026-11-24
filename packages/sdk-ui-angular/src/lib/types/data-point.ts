import type {
  AreamapDataPoint,
  BoxplotDataPoint,
  CalendarHeatmapDataPoint,
  DataPoint,
  IndicatorDataPoint,
  KpiDataPoint,
  PivotTableDataPoint,
  ScatterDataPoint,
  ScattermapDataPoint,
} from '@sisense/sdk-ui-preact';
import type { TextWidgetDataPoint } from '@sisense/sdk-ui-preact/internal';

/** @public */
export type DataPointEvent = {
  /** Data point that was clicked. */
  point: DataPoint;
  /** Native PointerEvent. */
  nativeEvent: PointerEvent;
};

/** @public */
export type ScatterDataPointEvent = {
  /** Data point that was clicked. */
  point: ScatterDataPoint;
  /** Native PointerEvent. */
  nativeEvent: PointerEvent;
};

/** @public */
export type AreamapDataPointEvent = {
  /** Data point that was clicked. */
  point: AreamapDataPoint;
  /** Native MouseEvent. */
  nativeEvent: MouseEvent;
};

/** @public */
export type ScattermapDataPointEvent = {
  /** Data point that was clicked. */
  point: ScattermapDataPoint;
  /** Native MouseEvent. */
  nativeEvent: MouseEvent;
};

/** @public */
export type BoxplotDataPointEvent = {
  /** Data point that was clicked. */
  point: BoxplotDataPoint;
  /** Native PointerEvent. */
  nativeEvent: PointerEvent;
};

/** @public */
export type IndicatorDataPointEvent = {
  /** Data point that was clicked. */
  point: IndicatorDataPoint;
  /** Native MouseEvent. */
  nativeEvent: MouseEvent;
};

/**
 * Event of a data point on a KPI card.
 *
 * @public
 */
export type KpiDataPointEvent = {
  /** Data point that was clicked or right-clicked. */
  point: KpiDataPoint;
  /** Native MouseEvent. */
  nativeEvent: MouseEvent;
};

/** @public */
export type CalendarHeatmapDataPointEvent = {
  /** Data point that was clicked. */
  point: CalendarHeatmapDataPoint;
  /** Native PointerEvent. */
  nativeEvent: PointerEvent;
};

/** @public */
export type CalendarHeatmapDataPointsEvent = {
  /** Data points that were selected. */
  points: CalendarHeatmapDataPoint[];
  /** Native MouseEvent. */
  nativeEvent: MouseEvent;
};

/** @public */
export type TextWidgetDataPointEvent = {
  /** Data point that was clicked. */
  point: TextWidgetDataPoint;
  /** Native MouseEvent. */
  nativeEvent: MouseEvent;
};

/** @public */
export type ChartDataPointClickEvent =
  | DataPointEvent
  | ScatterDataPointEvent
  | BoxplotDataPointEvent
  | AreamapDataPointEvent
  | ScattermapDataPointEvent
  | IndicatorDataPointEvent
  | CalendarHeatmapDataPointEvent
  | KpiDataPointEvent;

/** @public */
export type WidgetDataPointClickEvent =
  | ChartDataPointClickEvent
  | TextWidgetDataPointEvent
  | PivotTableDataPointEvent;

/** @public */
export type ChartDataPointContextMenuEvent =
  | DataPointEvent
  | ScatterDataPointEvent
  | BoxplotDataPointEvent
  | CalendarHeatmapDataPointEvent
  | KpiDataPointEvent;

/** @public */
export type WidgetDataPointContextMenuEvent =
  | ChartDataPointContextMenuEvent
  | PivotTableDataPointEvent;

/** @public */
export type DataPointsEvent = {
  /** Data points that were selected. */
  points: DataPoint[];
  /** Native MouseEvent. */
  nativeEvent: MouseEvent;
};

/** @public */
export type ScatterDataPointsEvent = {
  /** Data points that were selected. */
  points: ScatterDataPoint[];
  /** Native MouseEvent. */
  nativeEvent: MouseEvent;
};

/** @public */
export type BoxplotDataPointsEvent = {
  /** Data point that were selected. */
  points: BoxplotDataPoint[];
  /** Native MouseEvent. */
  nativeEvent: MouseEvent;
};

/** @public */
export type PivotTableDataPointEvent = {
  /** Data point that was clicked. */
  point: PivotTableDataPoint;
  /** Native MouseEvent. */
  nativeEvent: MouseEvent;
};

/** @public */
export type ChartDataPointsEvent =
  | DataPointsEvent
  | ScatterDataPointsEvent
  | CalendarHeatmapDataPointsEvent;

/**
 * A handler function that allows you to customize what happens when certain events occur to
 * a data point.
 *
 * @public
 */
export type DataPointEventHandler = (event: DataPointEvent) => void;

/**
 * Click handler for when a scatter data point is clicked.
 *
 * @public
 */
export type ScatterDataPointEventHandler = (event: ScatterDataPointEvent) => void;

/**
 * Click handler for when a data point on Areamap is clicked.
 *
 * @public
 */
export type AreamapDataPointEventHandler = (event: AreamapDataPointEvent) => void;

/**
 * Click handler for when a data point on Scattermap is clicked.
 *
 * @public
 */
export type ScattermapDataPointEventHandler = (event: ScattermapDataPointEvent) => void;

/**
 * Click handler for when a data point on Boxplot is clicked.
 *
 * @public
 */
export type BoxplotDataPointEventHandler = (event: BoxplotDataPointEvent) => void;

/**
 * Click handler for when a data point on Indicator is clicked.
 *
 * @public
 */
export type IndicatorDataPointEventHandler = (event: IndicatorDataPointEvent) => void;

/**
 * Handler for when a data point on a KPI card is clicked or right-clicked.
 *
 * @public
 */
export type KpiDataPointEventHandler = (event: KpiDataPointEvent) => void;

/**
 * Click handler for when a data point on Chart is clicked.
 *
 * @public
 */
export type ChartDataPointClickEventHandler = (event: ChartDataPointClickEvent) => void;

/** Click handler for when a data point on TextWidget is clicked. */
export type TextWidgetDataPointEventHandler = (event: TextWidgetDataPointEvent) => void;

/**
 * Click handler for when a data point on Widget is clicked.
 *
 * @public
 */
export type WidgetDataPointClickEventHandler = (event: WidgetDataPointClickEvent) => void;

/**
 * Context menu handler for when a data point on the Chart is right-clicked.
 *
 * @public
 */
export type ChartDataPointContextMenuEventHandler = (event: ChartDataPointContextMenuEvent) => void;

/**
 * Context menu handler for when a data point on Widget is right-clicked.
 *
 * @public
 */
export type WidgetDataPointContextMenuEventHandler = (
  event: WidgetDataPointContextMenuEvent,
) => void;

/**
 * Click handler for when multiple scatter data points are selected.
 *
 * @public
 */
export type ScatterDataPointsEventHandler = (event: ScatterDataPointsEvent) => void;

/**
 * Click handler for when multiple data points are selected.
 *
 * @public
 */
export type DataPointsEventHandler = (event: DataPointsEvent) => void;

/**
 * Click handler for when a calendar-heatmap data point is clicked.
 *
 * @public
 */
export type CalendarHeatmapDataPointEventHandler = (event: CalendarHeatmapDataPointEvent) => void;

/**
 * Click handler for when multiple calendar-heatmap data points are selected.
 *
 * @public
 */
export type CalendarHeatmapDataPointsEventHandler = (event: CalendarHeatmapDataPointsEvent) => void;

/**
 * Click handler for when multiple data points on Chart are selected.
 *
 * @public
 */
export type ChartDataPointsEventHandler = (event: ChartDataPointsEvent) => void;

/**
 * Click handler for when a pivot table data point is clicked.
 *
 * @public
 */
export type PivotTableDataPointEventHandler = (event: PivotTableDataPointEvent) => void;
