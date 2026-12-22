import type { CompleteThemeSettingsInternal } from '../../../../../types.js';
import type { TableDataOptionsInternal } from '../../../core/chart-data-options/types.js';
import type { Column, DataTable } from '../../../core/chart-data-processor/table-processor.js';
import type {
  TableBordersOptions,
  TableColorOptions,
  TableDesignOptions,
} from '../../../core/chart-options-processor/translations/design-options.js';

/**
 * Properties needed to setup Table.
 */
export type TableProps = {
  /**
   * Explicit Data, which is made up of an array of columns and a two-dimensional array of data cells.
   *
   */
  dataTable: DataTable;
  /**
   * Configurations for how to interpret and present the data passed to the chart.
   *
   * @category Chart
   */
  dataOptions: TableDataOptionsInternal;
  /**
   * Configuration that defines functional style of the various chart elements.
   *
   */
  designOptions?: TableDesignOptions;
  themeSettings: CompleteThemeSettingsInternal;
  /**
   * Callback that calls when sort of column triggered.
   *
   */
  onSortUpdate: (column: Column) => void;
  /**
   * Define width of table.
   *
   */
  width?: number;
  /**
   * Define height of table.
   *
   */
  height?: number;
  /**
   * Called with the measured header and row heights whenever they change.
   */
  onLayoutChange?: (layout: TableLayout) => void;
};

/**
 * Heights the table renders with. They vary only when word wrap is on.
 */
export type TableLayout = {
  /** Height of the header row, in pixels. */
  headerHeight: number;
  /** Height of each row, in pixels — `undefined` when rows don't wrap and share one height. */
  rowHeights?: readonly number[];
};

/** Props of `DataTableWrapper`, the table grid that renders one page of data. */
export type DataTableWrapperProps = {
  dataTable: DataTable;
  dataOptions: TableDataOptionsInternal;
  height: number;
  width: number;
  customStyles?: TableCustomStyles;
  themeSettings: CompleteThemeSettingsInternal;
  onSortUpdate: (column: Column) => void;
  onLayoutChange?: (layout: TableLayout) => void;
};

/**
 * Styles the table grid renders with: the table's design options plus the sort icon style and
 * whether headers show a field-type icon.
 */
export type TableCustomStyles = {
  showFieldTypeIcon?: boolean;
  sortIcon?: 'caret' | 'standard';
  headerHeight?: number;
  rowHeight?: number;
  paddingVertical?: number;
  paddingHorizontal?: number;
  header?: {
    color?: TableColorOptions;
    wordWrap?: boolean;
  };
  columns?: {
    alternatingColor?: TableColorOptions;
    width?: 'auto' | 'content';
    resizable?: boolean;
    minWidth?: number;
    maxWidth?: number;
    widths?: number[];
    onColumnsResize?: (widths: number[]) => void;
  };
  rows?: {
    alternatingColor?: TableColorOptions;
    wordWrap?: boolean;
  };
  borders?: TableBordersOptions;
};

/**
 * State of a table sort reducer: the sorted table, the column it is sorted by, and the sort
 * columns.
 */
export type TableReducerState = {
  sortedDataTable: DataTable;
  sortedColumn: Column | undefined;
  sortColumns: Column[];
};

/** Table sort reducer action that sorts the table by a column. */
export type TableReducerBaseAction = { type: 'sortBy'; column: Column };

/** Table sort reducer action that resets the state to a new table and optional default sort. */
export type TableReducerResetAction = {
  type: 'reset';
  dataTable: DataTable;
  defaultSortColumn?: Column;
};

/** Any action of the table sort reducer. */
export type TableReducerAction = TableReducerBaseAction | TableReducerResetAction;

/** Table sort reducer state that also carries the rendered items. */
export type TableReducerStateWithItems = TableReducerState & { items: readonly unknown[] };

/** Table sort reducer action whose reset also carries the items to render. */
export type TableReducerActionWithItems =
  | TableReducerBaseAction
  | (TableReducerResetAction & { items: readonly unknown[] });
