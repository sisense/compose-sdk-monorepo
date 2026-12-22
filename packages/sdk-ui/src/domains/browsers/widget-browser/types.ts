import type { WidgetProps } from '@/domains/widgets/components/widget/types';
import type { ChartType } from '@/types';

import type { BrowserProps } from '../browser/types';

/** What the widget browser shows about a widget besides its own props. */
export type WidgetBrowserItemExtras = {
  /** Oid of the dashboard the widget belongs to. Tells apart widgets of different dashboards. */
  dashboardOid?: string;

  /** Title of the dashboard the widget belongs to, shown on the card and in the Dashboard column. */
  dashboardTitle?: string;

  /** Display name of the widget's author, shown in the Author column. */
  author?: string;

  /** When the widget was last modified, as an ISO date string or a `Date`. */
  lastModified?: string | Date;
};

/** A widget shown in the widget browser: its props, and what the browser shows about it. */
export type WidgetBrowserItemProps = WidgetProps & WidgetBrowserItemExtras;

/** Widget type of a widget in the widget browser. */
export type WidgetBrowserWidgetType = WidgetBrowserItemProps['widgetType'];

/**
 * How the host sets up one filter of the widget browser.
 *
 * @typeParam Value - The filter's value: a dashboard oid, a data source title, a widget type, a
 *   chart type or an author name.
 */
export type WidgetBrowserFilterOption<Value extends string> = {
  /** Hides the filter. The filter still narrows the widgets by its `defaultValue`. */
  hidden?: boolean;

  /** Values picked when the browser opens; none picked when left out. */
  defaultValue?: readonly Value[];

  /** Shows the filter with its values but lets nobody change them. */
  disabled?: boolean;
};

/**
 * The widget browser's filters, each set up by the host: hidden, given starting values, or locked.
 * A filter left out is shown, with nothing picked.
 */
export type WidgetBrowserFilterOptions = {
  /** By dashboard; the values are dashboard oids. */
  dashboard?: WidgetBrowserFilterOption<string>;

  /** By data source; the values are data source titles. */
  dataSource?: WidgetBrowserFilterOption<string>;

  /** By widget type. */
  widgetType?: WidgetBrowserFilterOption<WidgetBrowserWidgetType>;

  /** By chart type, for chart widgets. Shown only while the widget types picked include charts. */
  chartType?: WidgetBrowserFilterOption<ChartType>;

  /** By author, the Author filter; the values are author display names. */
  owner?: WidgetBrowserFilterOption<string>;
};

/** Props of `WidgetBrowserView`, the widget browser that shows the widgets it is given. */
export type WidgetBrowserViewProps = Pick<
  BrowserProps,
  | 'title'
  | 'isSelectionCheckboxVisible'
  | 'searchQuery'
  | 'onSearchQueryChange'
  | 'view'
  | 'onViewChange'
  | 'pageSizeOptions'
  | 'styleOptions'
  | 'itemSize'
  | 'itemMinWidth'
  | 'itemHeight'
  | 'confirmButtonLabel'
  | 'cancelButtonLabel'
  | 'onCancel'
> & {
  /**
   * Widgets to show, in the order to show them until the list is sorted by a column. Two widgets
   * are the same widget when they have the same `id` and `dashboardOid`, so widgets without a
   * `dashboardOid` need ids unique among them.
   */
  items: readonly WidgetBrowserItemProps[];

  /** Sets up the filters: hides one, gives it starting values, or locks it. */
  filterOptions?: WidgetBrowserFilterOptions;

  /** Fires every time a widget is picked or unpicked, with the widget and whether it is picked. */
  onItemSelection?: (item: WidgetBrowserItemProps, isSelected: boolean) => void;

  /**
   * Fires when the user clicks the confirm button, with the picked widgets in the order picked,
   * from every page. Supplying it (or `onCancel`) shows the footer.
   */
  onConfirmItemsSelection?: (items: readonly WidgetBrowserItemProps[]) => void;
};
