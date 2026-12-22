import type { ReactNode } from 'react';

import type { DataSource, Filter, FilterRelations } from '@sisense/sdk-data';

import type {
  CustomDataCellFormatter,
  CustomHeaderCellFormatter,
} from '@/domains/visualizations/components/pivot-table/formatters/types';
import type {
  PivotScriptCellEventHandler,
  PivotScripts,
} from '@/domains/visualizations/components/pivot-table/pivot-scripts';
import type { PivotTableDataOptions } from '@/domains/visualizations/core/chart-data-options/types';
import type {
  PivotTableWidgetChangeEvent,
  PivotTableWidgetDrilldownSelectionsChangedEvent,
} from '@/domains/widgets/change-events';
import type { PivotTableDataPointEventHandler } from '@/props';
import type { PivotTableDrilldownOptions, PivotTableWidgetStyleOptions } from '@/types';

import type { PivotTableWidgetConfig } from '../widget/widget-config';
import type { PivotTableWidget } from './pivot-table-widget';

export type { PivotTableWidgetChangeEvent, PivotTableWidgetDrilldownSelectionsChangedEvent };

/**
 * Props for the {@link PivotTableWidget} component.
 *
 * @public
 */
export interface PivotTableWidgetProps {
  /**
   * Data source the query is run against - e.g. `Sample ECommerce`.
   *
   * If not specified, the query will use the `defaultDataSource` specified in the parent Sisense Context.
   *
   * @category Data
   */
  dataSource?: DataSource;

  /**
   * Filters that will slice query results.
   *
   * @category Data
   */
  filters?: Filter[] | FilterRelations;

  /**
   * Filters that will highlight query results.
   *
   * @category Data
   */
  highlights?: Filter[];

  /**
   * Configurations for how to interpret and present the data passed to the table.
   *
   * @category Chart
   */
  dataOptions: PivotTableDataOptions;

  /**
   * Style options for both the table and widget including the widget header.
   *
   * @category Widget
   */
  styleOptions?: PivotTableWidgetStyleOptions;

  /**
   * Configuration of the widget.
   *
   * @category Widget
   */
  config?: PivotTableWidgetConfig;

  /**
   * React nodes to be rendered at the top of component, before the table.
   *
   * @category Widget
   * @internal
   */
  topSlot?: ReactNode;

  /**
   * React nodes to be rendered at the bottom of component, after the table.
   *
   * @category Widget
   * @internal
   */
  bottomSlot?: ReactNode;

  /**
   * Title of the widget.
   *
   * @category Widget
   */
  title?: string;

  /**
   * Widget identifier.
   *
   * Used to identify the widget when exporting its data (for example, the "Download as Excel" action).
   *
   * @category Widget
   */
  id?: string;

  /**
   *  Description of the widget.
   *
   * @category Widget
   */
  description?: string;

  /**
   * Configuration for the pivot table drilldown.
   *
   * @category Widget
   */
  drilldownOptions?: PivotTableDrilldownOptions;

  /**
   * Callback function that is called when the pivot table cell is clicked.
   *
   * @category Callbacks
   */
  onDataPointClick?: PivotTableDataPointEventHandler;

  /**
   * Callback function that is called when the pivot table cell is right-clicked.
   *
   * @category Callbacks
   */
  onDataPointContextMenu?: PivotTableDataPointEventHandler;

  /**
   * Applies custom styling and behavior to pivot table data cells.
   *
   * This formatter function returns formatting objects instead of mutating parameters,
   * following functional programming principles. Use this single callback to combine
   * multiple handlers and control the call sequence from outside the pivot.
   *
   * @example
   * ```typescript
   * const customDataFormatter: CustomDataCellFormatter = (cell, jaqlPanelItem, dataOption, id) => {
   *   if (cell.value > 1000) {
   *     return {
   *       style: { backgroundColor: 'lightgreen' },
   *       content: `${cell.value} (High)`
   *     };
   *   }
   * };
   * ```
   * @internal
   */
  onDataCellFormat?: CustomDataCellFormatter;

  /**
   * Applies custom styling and behavior to pivot table row and column headers.
   *
   * This formatter function returns formatting objects instead of mutating parameters,
   * following functional programming principles. Use this single callback to combine
   * multiple handlers and control the call sequence from outside the pivot.
   *
   * @example
   * ```typescript
   * const customHeaderFormatter: CustomHeaderCellFormatter = (cell, jaqlPanelItem, dataOption, id) => {
   *   if (cell.content === 'Total') {
   *     return {
   *       style: { fontWeight: 'bold', color: 'blue' },
   *       className: 'total-header'
   *     };
   *   }
   * };
   * ```
   * @internal
   */
  onHeaderCellFormat?: CustomHeaderCellFormatter;
  /**
   * Callback to receive widget change events.
   *
   * Invoked when the widget state changes (e.g. drilldown selections).
   * See {@link PivotTableWidgetChangeEvent} for event types.
   *
   * @param event - The change event that occurred.
   * @internal
   */
  onChange?: (event: PivotTableWidgetChangeEvent) => void;

  /**
   * Sanitizes the HTML of pivot cells in place of the built-in sanitizing, so the host app owns
   * the policy, including whether HTML is sanitized at all. It is called with the HTML of each
   * cell that renders HTML and returns the HTML to render.
   *
   * Without it, cell HTML is sanitized with DOMPurify when the app's HTML content settings ask for
   * it. Pass the same function on every render: a new one sanitizes every HTML cell on screen
   * again.
   *
   * @internal
   */
  htmlSanitizer?: (html: string) => string;

  /**
   * The widget's own filters: the ones header filtering edits, as opposed to `filters`, the
   * filters the query applies. Inside a `Dashboard` it defaults to the widget's `filters` as
   * passed, before the dashboard filters are merged in.
   *
   * @sisenseInternal
   */
  widgetFilters?: Filter[];

  /**
   * Whether the user can filter the pivot from its Rows and Columns headers. Header filtering also
   * needs `onFiltersChange`. Off by default.
   *
   * @sisenseInternal
   */
  allowHeaderFilters?: boolean;

  /**
   * Called when the user applies a header filter, with the widget's full new filter list:
   * `widgetFilters` with the field's filter replaced or removed, the others unchanged.
   *
   * The widget does not apply the list itself: the host saves it and passes it back as the
   * widget's filters.
   *
   * @param filters - The widget's new filters.
   * @sisenseInternal
   */
  onFiltersChange?: (filters: Filter[]) => void;

  /**
   * Filters the user cannot override from the headers: the header filter of a field one of them
   * filters opens read-only, showing the field's filter. Inside a `Dashboard`, it defaults to the
   * locked dashboard filters outside edit mode.
   *
   * @sisenseInternal
   */
  lockedFilters?: Filter[];

  /**
   * Calls the provided callback each time the pivot table shows the result of a query: once the
   * first page of the table is drawn, or once the no-results overlay is shown for an empty result.
   * A reload (for example after a filter change) calls it again. A failed query calls the error
   * boundary's `onError` instead.
   *
   * @category Callbacks
   * @sisenseInternal
   */
  onReady?: () => void;

  /**
   * Cell transforms and global styles that the host app collects from its widget scripts. They are
   * applied after the cell formatters. Pass the same object while nothing changes: a change loads
   * the data again.
   *
   * @sisenseInternal
   */
  pivotScripts?: PivotScripts;

  /**
   * Callback function that is called when any pivot cell is clicked or right-clicked, totals and
   * headers included, before `onDataPointClick` and `onDataPointContextMenu`.
   *
   * @sisenseInternal
   */
  onPivotCellClick?: PivotScriptCellEventHandler;

  /**
   * Callback function that is called when the pointer stays on a pivot cell for a moment.
   *
   * @sisenseInternal
   */
  onPivotCellEnter?: PivotScriptCellEventHandler;

  /**
   * Callback function that is called when the pointer leaves a pivot cell that
   * `onPivotCellEnter` was called for.
   *
   * @sisenseInternal
   */
  onPivotCellLeave?: PivotScriptCellEventHandler;
}
