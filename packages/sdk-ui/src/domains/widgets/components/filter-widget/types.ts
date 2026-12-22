import type { Attribute, DataSource, Filter, Measure } from '@sisense/sdk-data';

import type { FilterWidgetChangeEvent } from '@/domains/widgets/change-events';
import type { WidgetContainerStyleOptions } from '@/types';

import type { FilterWidgetConfig } from '../widget/widget-config';

/**
 * Height of the filter control, as a step rather than a pixel value.
 * Maps to pixel heights: `xs`=24, `s`=28, `m`=32, `l`=36, `xl`=40.
 *
 * @example
 * ```ts
 * const size: FilterWidgetControlSize = 'l';
 * ```
 *
 * @beta
 */
export type FilterWidgetControlSize = 'xs' | 's' | 'm' | 'l' | 'xl';

/**
 * Corner roundness of the filter control, as a step rather than a pixel value.
 * Maps to pixel radii: `none`=0, `xs`=2, `s`=4, `m`=6, `l`=8, `xl`=20.
 *
 * @example
 * ```ts
 * const cornerRadius: FilterWidgetControlCornerRadius = 'xl';
 * ```
 *
 * @beta
 */
export type FilterWidgetControlCornerRadius = 'none' | 'xs' | 's' | 'm' | 'l' | 'xl';

/**
 * Horizontal placement of the filter control inside the widget.
 *
 * @example
 * ```ts
 * const alignHorizontal: FilterWidgetControlAlignHorizontal = 'center';
 * ```
 *
 * @beta
 */
export type FilterWidgetControlAlignHorizontal = 'left' | 'center' | 'right';

/**
 * Vertical placement of the filter control inside the widget.
 *
 * @example
 * ```ts
 * const alignVertical: FilterWidgetControlAlignVertical = 'middle';
 * ```
 *
 * @beta
 */
export type FilterWidgetControlAlignVertical = 'top' | 'middle' | 'bottom';

/**
 * Styling of the filter control itself — the field the user picks values in — as opposed to
 * the widget container around it.
 *
 * Omitted properties fall back to the dashboard theme, and then to the SDK defaults
 * (`size` and `cornerRadius` `'s'`, left/middle alignment, standard light palette).
 *
 * @example
 * ```tsx
 * <FilterWidget
 *   attribute={DM.Commerce.AgeRange}
 *   styleOptions={{
 *     control: {
 *       primaryText: '#131F29',
 *       background: '#FFFFFF',
 *       accentColor: '#94F5F0',
 *       size: 'l',
 *       cornerRadius: 'm',
 *     },
 *   }}
 * />
 * ```
 *
 * @beta
 */
export type FilterWidgetControlStyleOptions = {
  /** Selected value, chevron, and option text in the open list. */
  primaryText?: string;
  /** Placeholder, search icon, `+N`, disabled and empty copy. */
  secondaryText?: string;
  /** Fill of the control and of the open list. */
  background?: string;
  /** When false, the control has no border. The open list has no border either way. */
  borderEnabled?: boolean;
  /** Border color of the control, when `borderEnabled` is true. */
  borderColor?: string;
  /**
   * Brand / accent for the control's primary action — the date panel's Apply button — and
   * for any selection highlight the design fills with the brand color.
   */
  accentColor?: string;
  /**
   * Height of the control. Rows in the open list stay 30px.
   * @defaultValue 's' (28px)
   */
  size?: FilterWidgetControlSize;
  /**
   * Corner roundness of the control and of the open list.
   * @defaultValue 's' (4px)
   */
  cornerRadius?: FilterWidgetControlCornerRadius;
  /** @defaultValue 'left' */
  alignHorizontal?: FilterWidgetControlAlignHorizontal;
  /** @defaultValue 'middle' */
  alignVertical?: FilterWidgetControlAlignVertical;
};

/**
 * Styling of a filter widget: the container, plus the filter control inside it.
 *
 * @example
 * ```tsx
 * <FilterWidget
 *   attribute={DM.Commerce.AgeRange}
 *   styleOptions={{ backgroundColor: '#F4F4F8', control: { size: 'l', cornerRadius: 'm' } }}
 * />
 * ```
 *
 * @beta
 */
export type FilterWidgetStyleOptions = WidgetContainerStyleOptions & {
  /** Styling of the filter control. */
  control?: FilterWidgetControlStyleOptions;
  /**
   * Sizes the widget to its filters — a row that wraps, or chips that wrap or stack, grow it
   * instead of scrolling. Inside a dashboard it applies to a row whose widgets all have it on. Set
   * by the dashboard for a control drawn as chips (a Time Frame shown as chips, or `'chips'`), or
   * by a host for a widget whose row wraps onto more lines; there is no setting of its own.
   * @internal
   * @sisenseInternal
   */
  isAutoHeight?: boolean;
};

/**
 * `FilterWidgetFilterType` selects the rendering type for a filter widget.
 *
 * - `'members'`      — searchable member-select dropdown. Implemented.
 * - `'calendar'`     — calendar taking one date or several, for datetime attributes only. Implemented.
 * - `'range'`        — range picker for date (From/To fields with a shared calendar) and numeric (Minimum / Maximum fields with a slider) attributes. Implemented.
 * - `'period'`       — Time Frame: one-click list of ready-made relative windows (Today,
 *                     Last 7 days, This month, …) for datetime attributes only. Implemented.
 * - `'condition'`    — condition builder for text (with optional AND/OR chaining), numeric, and date attributes. Implemented.
 * - `'rank'`         — Top / Bottom N ranking of the attribute's members by a measure fixed by the dashboard
 *                     designer (see {@link FilterWidgetProps.rankBy}), for text, numeric, and datetime attributes. Implemented.
 * - `'chips'`        — the attribute's values as a row of chips, one value at a time (single select; a click
 *                     on the selected chip clears the filter), at most the first 50 values, for text and
 *                     numeric attributes. A datetime attribute renders `'members'` — its chips are the
 *                     Time Frame's ({@link FilterWidgetProps.showAsChips}). Implemented.
 *
 * @example
 * The following selects the member-select dropdown rendering:
 * ```ts
 * const filterType: FilterWidgetFilterType = 'members';
 * ```
 *
 * @beta
 */
export type FilterWidgetFilterType =
  | 'members'
  | 'calendar'
  | 'range'
  | 'period'
  | 'condition'
  | 'rank'
  | 'chips';

/**
 * Human-readable UI labels for each {@link FilterWidgetFilterType}.
 * Use these when rendering a type selector in a design panel or settings UI.
 *
 * @example
 * ```tsx
 * filterWidgetFilterTypeLabels['members'] // → 'List'
 * filterWidgetFilterTypeLabels['range'] // → 'Range'
 * ```
 *
 * @alpha
 */
export const filterWidgetFilterTypeLabels: Record<FilterWidgetFilterType, string> = {
  members: 'List',
  calendar: 'Calendar',
  range: 'Range',
  period: 'Time Frame',
  condition: 'Condition',
  rank: 'Rank',
  chips: 'Chips',
};

/**
 * One dimension of a multi-dimension filter widget (see {@link FilterWidgetProps.dimensions}):
 * the attribute it filters and how its filter is drawn — the per-dimension subset of
 * {@link FilterWidgetProps}. Each dimension is a filter of its own, with its own type, options
 * and dashboard filter.
 *
 * @example
 * ```ts
 * const dimension: FilterWidgetDimension = {
 *   attribute: DM.Commerce.AgeRange,
 *   filterType: 'chips',
 * };
 * ```
 *
 * @beta
 */
export type FilterWidgetDimension = {
  /** Attribute (dimension) the filter is on. */
  attribute: Attribute;
  /**
   * The label above the filter. Defaults to `attribute.name`.
   */
  label?: string;
  /**
   * How the filter is rendered — see {@link FilterWidgetProps.filterType}.
   *
   * @defaultValue 'members'
   */
  filterType?: FilterWidgetFilterType;
  /**
   * Whether the filter takes several members — see {@link FilterWidgetProps.isMultiselect}.
   *
   * @defaultValue true
   */
  isMultiselect?: boolean;
  /** Time Frame's curated frames — see {@link FilterWidgetProps.timeFrames}. */
  timeFrames?: string[];
  /** Time Frame drawn as chips — see {@link FilterWidgetProps.showAsChips}. */
  showAsChips?: boolean;
  /** The measure a `'rank'` filter ranks by — see {@link FilterWidgetProps.rankBy}. */
  rankBy?: Measure;
  /**
   * The dimension's current filter. Injected automatically when placed inside a Dashboard.
   */
  filter?: Filter | null;
  /**
   * Date granularities hidden from the dimension's level selector.
   *
   * @sisenseInternal
   */
  excludedDateLevels?: readonly string[];
  /**
   * Remounts the dimension's filter when it changes — for a host that must reset a control
   * whose selection changed from outside, as a React `key` does for a one-dimension widget.
   *
   * @sisenseInternal
   */
  renderKey?: string;
  /**
   * The dimension's `filter` is a placeholder a host shows while it has no filter for the
   * dimension: drawn as it is, with neither an on/off switch nor a lock.
   *
   * @sisenseInternal
   */
  isFilterPlaceholder?: boolean;
};

/**
 * `FilterWidgetProps` configures a filter widget — a compact, dashboard-embeddable
 * control that lets users filter a dashboard by selecting values for a single
 * dimension, without opening the full filter panel.
 *
 * @beta
 */
export interface FilterWidgetProps {
  /**
   * Attribute (dimension) to filter on. A query fetches all members for selection.
   *
   * @category Data
   */
  attribute: Attribute;
  /**
   * Data source the query runs against.
   *
   * If not specified, the query will use the `defaultDataSource` specified in the
   * parent Sisense Context.
   *
   * @category Data
   */
  dataSource?: DataSource;
  /**
   * Widget title. None is taken from the attribute's name: the dimension's name is the label
   * above its filter.
   *
   * @category Widget
   */
  title?: string;
  /**
   * Several dimensions in one widget, each its own filter, in this order: a row of filters, each
   * with a label above it, that wraps to the widget's width.
   *
   * When set, `attribute`, `filter`, `filterType`, `isMultiselect`, `timeFrames`, `showAsChips`,
   * `rankBy` and `excludedDateLevels` are ignored — every dimension carries its own. Without it,
   * those props describe the one dimension, drawn the same way: a row of one, under its label.
   * Change events carry the dimension's `index`.
   * `parentFilters`, `dimensionFilters` and `styleOptions` apply to every dimension.
   *
   * @category Data
   * @beta
   */
  dimensions?: FilterWidgetDimension[];
  /**
   * Whether the widget's header shows while the dashboard is not in edit mode. Off, a dashboard
   * hides the header in view mode and shows it in edit mode. Omitted reads as off.
   *
   * @internal
   */
  showTitleInViewMode?: boolean;
  /**
   * Shows the on/off switch on each filter's label line, which turns the dimension's filter off
   * or on through `onChange` (`'filterDisabled/changed'`). A filter that is off is drawn off
   * whatever this says; a locked filter, or a dimension without a filter, has no switch.
   *
   * @sisenseInternal
   * @default false
   */
  toggleVisible?: boolean;
  /**
   * How the filter is rendered. Defaults to `'members'` (searchable member-select dropdown).
   * `'condition'` renders a condition control for text, numeric, or datetime attributes,
   * `'calendar'` a calendar for datetime attributes, `'range'` a two-field From/To
   * date-range picker for datetime attributes, `'period'` a Time Frame dropdown —
   * a one-click list of ready-made relative windows (Today, Last 7 days, This month, …)
   * for datetime attributes, `'rank'` a Top / Bottom N control that ranks the
   * attribute's members by {@link FilterWidgetProps.rankBy}, and `'chips'` the first 50 values
   * of a text or numeric attribute as a row of single-select chips.
   * Additional types will be added as they are implemented.
   *
   * @defaultValue 'members'
   * @category Widget
   */
  filterType?: FilterWidgetFilterType;
  /**
   * The frames a `'period'` (Time Frame) filter offers, given as an array of canonical
   * frame keys (`tense:count:grain[:c]`, e.g. `'last:7:Day'`, `'last:2:Month:c'`).
   *
   * When omitted, the filter offers the default 11: Today · Yesterday · This week ·
   * Last week · This month · Last month · Last 6 months · This quarter · Last quarter ·
   * This year · Last year — the common set for a fresh widget.
   *
   * A key not in the 47-frame catalogue is dropped on read, and a set of fewer than two
   * valid keys reads as the default 11 — a defensive guard so a saved dashboard can
   * never present an unusable list. Order is canonical (Days → Weeks → Months →
   * Quarters → Years, and within each grain the row order of the catalogue), not the
   * caller's order.
   *
   * Ignored for every filter type other than `'period'`.
   *
   * @category Widget
   * @beta
   */
  timeFrames?: string[];
  /**
   * Shows a `'period'` (Time Frame) filter's frames as a row of chips instead of a dropdown.
   *
   * The frames, the selection and the published filter are the same in both presentations;
   * only the control changes. A click on a chip applies its frame, and a click on the selected
   * chip clears the filter. Frames that do not fit the width go behind a `+N` chip.
   *
   * Ignored for every filter type other than `'period'` — `'chips'` is always drawn as chips.
   *
   * @defaultValue false
   * @category Widget
   * @beta
   */
  showAsChips?: boolean;
  /**
   * Called with the height the filter control needs, in pixels — its padding included, the widget
   * header excluded — whenever it changes. A host that sizes the widget to its content (Fusion's
   * automatic height) reads it, so wrapped or stacked chips grow the widget.
   *
   * @category Callbacks
   * @sisenseInternal
   */
  onContentHeightChange?: (height: number) => void;
  /**
   * Called with how many values the member list holds under the widget's parent filters — the
   * members query's total — whenever it is known or changes. A host's design pane reads it to tell
   * whether there is anything to show as chips. Each dimension's count comes with its place.
   *
   * @category Callbacks
   * @sisenseInternal
   */
  onValuesCountChange?: (count: number, index?: number) => void;
  /**
   * Whether a dashboard is to fit the widget's height to its chips — once, right after the
   * host's editor applied it. Set by the host on the copy it renders, never stored. The control
   * is the dashboard layout's: the widget reports the height through `onFitHeightChange`.
   *
   * @internal
   */
  fitHeight?: boolean;
  /**
   * Called with the whole widget's height its chips need — the control's, the header, borders and
   * space around added — whenever the control's height changes. Only for a control drawn as chips.
   *
   * @category Callbacks
   * @internal
   */
  onFitHeightChange?: (height: number) => void;
  /**
   * The measure a `'rank'` filter ranks the attribute's members by — a base measure with an
   * aggregation, or a calculated measure. It is fixed by whoever configures the widget and is
   * shown, never chosen, in the control.
   *
   * When omitted, a `'rank'` widget shows a disabled control that explains a measure is
   * needed.
   *
   * Ignored for every filter type other than `'rank'`.
   *
   * @category Widget
   * @beta
   */
  rankBy?: Measure;
  /**
   * If true, the dropdown allows selecting multiple members. Ignored by `'chips'`, which is
   * always single select.
   *
   * @defaultValue true
   * @category Widget
   */
  isMultiselect?: boolean;
  /**
   * Current filter state. Injected automatically when placed inside a Dashboard.
   * For standalone use, pass explicitly.
   *
   * @category Data
   */
  filter?: Filter | null;
  /**
   * Called when a widget change event occurs — the unified widget change
   * channel (same pattern as ChartWidget / PivotTableWidget).
   *
   * - `'filter/changed'` — the user changed the filter selection.
   * - `'dateLevel/changed'` — the user picked a different date granularity.
   * - `'title/changed'` — the widget title was renamed inline.
   * - `'filterDisabled/changed'` — the reader turned a dimension's filter off or on.
   *
   * Injected automatically when placed inside a Dashboard.
   *
   * @example
   * ```tsx
   * onChange={(event) => {
   *   if (event.type === 'filter/changed') {
   *     setFilter(event.payload.filter);
   *   }
   * }}
   * ```
   * @internal
   */
  onChange?: (event: FilterWidgetChangeEvent) => void;
  /**
   * Everything that narrows the member list: the widget's own dimension filters, plus any
   * dashboard filters the widget opted in to. Scopes the member query only.
   *
   * @category Data
   */
  parentFilters?: Filter[];
  /**
   * The widget's own dimension filters — the permanent restriction on which members this widget
   * may select, as opposed to the transient dashboard state also present in `parentFilters`.
   *
   * The published filter encodes them, so that selecting all values filters the dashboard by the
   * allowed members rather than by every member of the dimension. Pass the same filters here and
   * in `parentFilters`.
   *
   * @category Data
   */
  dimensionFilters?: Filter[];
  /**
   * Style options for the widget container (look & feel, border, shadow, etc.), and for the
   * filter control inside it under `control`.
   *
   * @category Widget
   */
  styleOptions?: FilterWidgetStyleOptions;
  /**
   * Configuration of the widget.
   *
   * @category Widget
   */
  config?: FilterWidgetConfig;
  /**
   * When true, renders only the dropdown content without the WidgetContainer chrome.
   * Use when the host application already provides its own widget chrome.
   *
   * @sisenseInternal
   */
  containerless?: boolean;
  /**
   * Calls the provided callback each time the widget finishes rendering with
   * fetched data — on initial load and again whenever it re-enters a ready
   * state after a reload (for example a dimension change or refetch).
   * Use this to signal to a host application that the widget content is committed to the DOM.
   *
   * @category Widget
   * @sisenseInternal
   */
  onReady?: () => void;
  /**
   * Hides date granularity levels from the granularity dropdown.
   * Populated automatically by the Dashboard to prevent selecting granularities
   * that already have an active filter on the same date dimension.
   *
   * @sisenseInternal
   */
  excludedDateLevels?: readonly string[];
  /**
   * How to render when no dimension has been selected yet.
   *
   * - `'guide'` (default) — editor empty state (title, subtitle, illustration).
   * - `'setupButton'` — compact dashboard "Set up filter" button.
   *
   * Hosts that pass {@link FilterWidgetProps.onSetup} get the setup button regardless.
   *
   * @sisenseInternal
   */
  emptyState?: 'guide' | 'setupButton';
  /**
   * Opens the widget editor to configure a dimension. When set (or when
   * `emptyState` is `'setupButton'`), an unconfigured widget shows the
   * "Set up filter" button instead of the editor illustration.
   *
   * @sisenseInternal
   */
  onSetup?: () => void;
}
