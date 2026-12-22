import type { ReactNode } from 'react';

/** Orientation in which items are laid out within a `Browser`. */
export type BrowserOrientation = 'horizontal' | 'vertical';

/**
 * Preset dimensions for browser item cards.
 *
 * Item cards measure 240 × 255 px for `'compact'`, 320 × 340 px for `'default'` and 400 × 425 px for
 * `'large'` (minimum width × minimum height).
 */
export type BrowserItemSize = 'compact' | 'default' | 'large';

/** How a `Browser` lays out its items: a card grid or a table-like list. */
export type BrowserView = 'grid' | 'list';

/** Direction a list column is sorted in. */
export type BrowserSortDirection = 'ascending' | 'descending';

/** The column the list view is sorted by, and in which direction. */
export type BrowserListSort = {
  /**
   * Id of the column: a {@link BrowserListColumn.id}, or `BROWSER_LIST_NAME_COLUMN_ID` for the
   * built-in name column.
   */
  columnId: string;

  /** Sort direction. */
  direction: BrowserSortDirection;
};

/**
 * Definition of one column of the list view, in addition to the built-in name column.
 *
 * Cell content for each item comes from {@link BrowserItemProps.listCells}, keyed by
 * {@link BrowserListColumn.id}. Items without a cell for a column render it empty.
 */
export type BrowserListColumn = {
  /** Unique column id. Matches the keys of {@link BrowserItemProps.listCells}. */
  id: string;

  /** Column header content. */
  header: ReactNode;

  /**
   * Plain-text name of the column, read out by its resize control, and by its sort control when
   * `header` is not text (a text header names the sort control itself).
   *
   * Defaults to `header` when that is a string, and to the column id otherwise.
   */
  label?: string;

  /**
   * CSS grid track size for the column (for example `'120px'` or `'2fr'`).
   *
   * Defaults to an equal share of the remaining width. A column the user resized takes the width
   * it was given instead.
   */
  width?: string;

  /**
   * When `true`, the column header sorts the list by this column. Only takes effect when the
   * browser has {@link BrowserProps.onListSortChange}.
   */
  isSortable?: boolean;

  /**
   * Direction the column sorts in when it is picked; picking it again turns the order round.
   * Defaults to `'ascending'`.
   */
  initialSortDirection?: BrowserSortDirection;

  /** Narrowest width in pixels the user can resize the column to. Defaults to `64`. */
  minWidth?: number;
};

/** Style options for a `Browser`. */
export type BrowserStyleOptions = {
  /**
   * Overall height of the browser. Accepts any CSS length or a pixel number.
   *
   * Defaults to `'100%'` so the browser fills a parent container (for example a modal body).
   */
  height?: number | string;

  /**
   * Overall width of the browser. Accepts any CSS length or a pixel number.
   *
   * Defaults to `'100%'`.
   */
  width?: number | string;

  /**
   * Orientation in which items are laid out.
   *
   * Defaults to `'horizontal'` which arranges items in a wrapping grid.
   */
  orientation?: BrowserOrientation;

  /**
   * Minimum width of each item in pixels. Used to size the internal grid track.
   *
   * Defaults to `320`.
   */
  itemMinWidth?: number;

  /**
   * Height of each item in pixels. Acts as a minimum: a row grows when an item's details need more
   * room, and every item in a row shares the row's height.
   *
   * Defaults to `340`.
   */
  itemHeight?: number;

  /**
   * Largest height of each item in pixels. A row grows from {@link BrowserStyleOptions.itemHeight}
   * only as far as this when an item's details need more room, whatever the number of rows.
   *
   * Defaults to 1.25 times the resolved item height. Values below the item height are raised to it.
   */
  itemMaxHeight?: number;

  /**
   * Preset card size. Defaults to `'default'`. Gives each dimension that no `itemMinWidth` or
   * `itemHeight` sets, here or on the browser.
   */
  itemSize?: BrowserItemSize;
};

/**
 * Props for a single item rendered inside a `Browser`.
 *
 * Each item contributes a stable `id` and renders arbitrary `children`. Selection state is managed
 * by the parent `Browser`.
 */
export type BrowserItemProps = {
  /** Stable identifier used for selection tracking. Must be unique within the browser. */
  id: string;

  /**
   * Optional label shown in the item header. Also the accessible name of the item's checkbox and
   * the target of the search.
   */
  title?: string;

  /**
   * Optional searchable metadata. When present it is appended to `title` for search matching but is
   * not rendered.
   */
  searchText?: string;

  /** When `true`, the item cannot be selected. */
  isDisabled?: boolean;

  /**
   * Optional toolbar rendered below the preview, outside the selectable region.
   *
   * Only shown in the grid view.
   */
  toolbar?: ReactNode;

  /**
   * Optional details rendered under the content, set off by a divider, inside the selectable region.
   *
   * Only shown in the grid view. Collapses when it renders nothing.
   */
  footer?: ReactNode;

  /**
   * Cell content for the list view, keyed by {@link BrowserListColumn.id}.
   *
   * The list view renders the item's `title` in the name column and these cells in the remaining
   * columns; `children`, `toolbar` and `footer` are not rendered there. Ignored in the grid view.
   */
  listCells?: Readonly<Record<string, ReactNode>>;

  /** Content of the item (for example, a `<Widget>` or a custom preview). */
  children: ReactNode;
};

/** State of the browser's search and filters, handed to {@link BrowserProps.renderEmptyState}. */
export type BrowserEmptyStateContext = {
  /** The search text as typed, untrimmed. Empty when nothing is searched for. */
  searchQuery: string;

  /** Empties the search. */
  clearSearch: () => void;

  /** Whether the caller's filters narrow the items ({@link BrowserProps.hasActiveFilters}). */
  hasActiveFilters: boolean;

  /** Clears the caller's filters ({@link BrowserProps.onClearFilters}); does nothing without it. */
  clearFilters: () => void;
};

/** Range of items on the current page, handed to {@link BrowserProps.pageRangeLabel}. */
export type BrowserPageRange = {
  /** One-based position of the first item on the page. */
  from: number;

  /** One-based position of the last item on the page. */
  to: number;

  /** Number of items over all pages. */
  total: number;
};

/** Props for the generic `Browser` component. */
export type BrowserProps = {
  /** Optional title shown in the header. Also the accessible name of the browser region. */
  title?: string;

  /**
   * When `true`, a search input is shown in the controls row and filters items by their `title` /
   * `searchText` props. "/" moves the focus to it, unless the user is typing in another field;
   * Escape empties it. Defaults to `true`.
   */
  isSearchable?: boolean;

  /**
   * Search text. When provided, the search is controlled and changes only through
   * {@link BrowserProps.onSearchQueryChange}. When omitted, the browser keeps it internally.
   */
  searchQuery?: string;

  /** Fires when the user types in or clears the search. */
  onSearchQueryChange?: (searchQuery: string) => void;

  /**
   * When `true`, renders the selection checkbox on each card and row, and the Select all checkbox
   * in the list header.
   *
   * Selection still works via card click and keyboard when `false`; selected state is reflected by
   * the card border and `aria-checked`. Defaults to `true`.
   */
  isSelectionCheckboxVisible?: boolean;

  /**
   * IDs of items that should start selected. Ids of items not among the children are ignored. The
   * browser keeps selection state internally after the initial render when uncontrolled. Read at
   * mount; ids of children that arrive later are not selected. Use `selectedIds` for that.
   */
  initiallySelectedIds?: readonly string[];

  /**
   * Controlled selection ids, in the order picked. When provided with
   * {@link BrowserProps.onSelectedIdsChange}, the browser operates in controlled selection mode.
   */
  selectedIds?: readonly string[];

  /** Fires when controlled selection changes, with the ids in the order picked. */
  onSelectedIdsChange?: (ids: readonly string[]) => void;

  /** Optional filter controls rendered in the controls row beside the search input. */
  filters?: ReactNode;

  /**
   * Whether the caller's filters narrow the items. With none left to show and no search typed, the
   * default empty state then says that the filters exclude them all and offers Clear filters.
   */
  hasActiveFilters?: boolean;

  /** Clears the caller's filters: the empty state's Clear filters button, shown only with it. */
  onClearFilters?: () => void;

  /**
   * Text of the default empty state when the filters exclude every item and no search is typed,
   * for example "No widgets fit these filters". Defaults to "No items fit these filters".
   */
  noFilterMatchesLabel?: string;

  /**
   * Layout of the items. Defaults to `'grid'`.
   *
   * When provided, the view is controlled and changes only through
   * {@link BrowserProps.onViewChange}. When omitted, the browser keeps the view internally.
   */
  view?: BrowserView;

  /** Fires when the user picks a different view with the grid/list toggle. */
  onViewChange?: (view: BrowserView) => void;

  /**
   * Columns of the list view, in addition to the built-in name column (checkbox and title).
   *
   * The grid/list toggle is shown only when this is provided, because the list view has nothing
   * to show beyond the name otherwise.
   */
  listColumns?: readonly BrowserListColumn[];

  /**
   * Column the list view is sorted by. The browser does not sort; it marks the column header, and
   * the caller passes the items in that order as `children`.
   */
  listSort?: BrowserListSort;

  /**
   * Fires when the user picks a column header to sort by, with the column and its direction.
   *
   * When supplied, the name column and every column with {@link BrowserListColumn.isSortable}
   * sort the list from their header.
   */
  onListSortChange?: (sort: BrowserListSort) => void;

  /**
   * When `true`, the user can resize the list view's columns by dragging the edge of their header,
   * or with the arrow keys once the edge has the focus. Defaults to `false`.
   *
   * The widths are kept while the browser is shown, through view changes too.
   */
  isListColumnResizable?: boolean;

  /**
   * Optional sort control rendered at the end of the controls row, before the view toggle.
   *
   * The browser does not sort; the owner of the control reorders the items it passes as
   * `children`.
   */
  sort?: ReactNode;

  /** Optional summary line rendered under the controls row (for example a result count). */
  summary?: ReactNode;

  /**
   * Renders the content shown in place of the items when no item is left to show, either because
   * there are none or because the search or the caller's filters exclude them all.
   *
   * Defaults to `Nothing matches “<search>”` with a Clear search button while a search is typed,
   * to `No items fit these filters` with a Clear filters button while
   * {@link BrowserProps.hasActiveFilters} is `true`, and to `No items to show` otherwise.
   */
  renderEmptyState?: (context: BrowserEmptyStateContext) => ReactNode;

  /**
   * Text of the default empty state when no search is typed, for example "No widgets to show".
   * Defaults to "No items to show". Ignored with {@link BrowserProps.renderEmptyState}.
   */
  noItemsLabel?: string;

  /**
   * Page sizes offered by the pager's Rows per page control. The first one is the starting page
   * size. Defaults to `[12, 24, 48]`.
   */
  pageSizeOptions?: readonly number[];

  /**
   * Text of the pager's range, for example "1–12 of 40 widgets". Defaults to
   * "1–12 of 40 items".
   */
  pageRangeLabel?: (range: BrowserPageRange) => string;

  /**
   * Text of the footer's selection count while at least one item is selected, for example
   * "2 widgets selected". Called with counts from 1 up; with nothing selected the footer reads
   * "Nothing selected". Defaults to "1 item selected" / "N items selected".
   */
  selectedCountLabel?: (selectedCount: number) => string;

  /** Visual layout options. */
  styleOptions?: BrowserStyleOptions;

  /**
   * Preset card size. Merged into {@link BrowserProps.styleOptions} before render.
   *
   * When no item size is set here or in the style options (`itemSize`, `itemMinWidth` or
   * `itemHeight`), the cards are laid out in 1 to 4 equal columns by the browser's width (two from
   * 512px, three from 896px, four from 1280px), each as tall as its 16:9 preview and details need.
   */
  itemSize?: BrowserItemSize;

  /**
   * Minimum width of each item in pixels. Merged into {@link BrowserProps.styleOptions} before render.
   *
   * Each card dimension resolves on its own: `styleOptions.itemMinWidth` wins over this prop, which
   * wins over the size preset; whether the height is set does not change that.
   */
  itemMinWidth?: number;

  /**
   * Height of each item in pixels. Merged into {@link BrowserProps.styleOptions} before render.
   *
   * Resolves as {@link BrowserProps.itemMinWidth} does: `styleOptions.itemHeight` wins over this
   * prop, which wins over the size preset.
   */
  itemHeight?: number;

  /**
   * Caption of the confirm button shown in the footer. Defaults to `'Select'`.
   *
   * Pass a function to derive the caption from the number of selected items, so the button can
   * read "Add 2 widgets".
   */
  confirmButtonLabel?: string | ((selectedCount: number) => string);

  /**
   * Caption of the cancel button shown in the footer. Defaults to `'Cancel'`.
   *
   * The cancel button is only rendered when an `onCancel` callback is supplied.
   * The whole footer is only rendered when `onConfirmItemsSelection` or `onCancel` is supplied.
   */
  cancelButtonLabel?: string;

  /**
   * Fires every time an item is selected or deselected, by its checkbox, Select all or Clear
   * selection. Receives the item id and whether it is now selected.
   */
  onItemSelection?: (id: string, isSelected: boolean) => void;

  /**
   * Fires when the user clicks the confirm button. Receives the selected ids in the order picked,
   * from every page.
   *
   * Supplying this (or `onCancel`) turns the footer on; browse-only browsers omit both. The
   * confirm button itself is only rendered when this callback is supplied.
   */
  onConfirmItemsSelection?: (selectedIds: readonly string[]) => void;

  /**
   * Fires when the user clicks the cancel button. When omitted, the cancel button is hidden.
   *
   * Supplying this (or `onConfirmItemsSelection`) turns the footer on.
   */
  onCancel?: () => void;

  /** One or more `BrowserItem` children to render. */
  children: ReactNode;
};
