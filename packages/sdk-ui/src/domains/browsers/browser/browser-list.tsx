import type { ReactNode } from 'react';
import { useCallback, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import styled from '@emotion/styled';

import { isInteractiveDescendantClick } from './browser-activation';
import { SortArrowGlyph } from './browser-icons';
import { ITEM_DATA_ATTR } from './browser-item';
import { BrowserSelectionControl } from './browser-selection-control';
import { useBrowserTheme } from './hooks/use-browser-theme';
import { useElementWidth } from './hooks/use-element-width';
import type { ResolvedBrowserTheme } from './resolve-browser-theme';
import type {
  BrowserItemProps,
  BrowserListColumn,
  BrowserListSort,
  BrowserSortDirection,
} from './types';

const CHECKBOX_TRACK = '16px';
const NAME_TRACK = 'minmax(0, 2fr)';
const DEFAULT_COLUMN_TRACK = 'minmax(0, 1fr)';

/** Id of the built-in name column, for {@link BrowserListSort.columnId} and the column widths. */
export const BROWSER_LIST_NAME_COLUMN_ID = 'name';

/** Narrowest a resized column gets when its definition sets no `minWidth`. */
export const DEFAULT_BROWSER_LIST_COLUMN_MIN_WIDTH = 64;

/** Widest a resized column gets. */
export const BROWSER_LIST_COLUMN_MAX_WIDTH = 960;

/** How far one arrow key press resizes a column. */
export const BROWSER_LIST_RESIZE_STEP = 16;

/** Widths in pixels of the columns the user resized, keyed by column id. */
export type BrowserListColumnWidths = Readonly<Record<string, number>>;

const NO_COLUMN_WIDTHS: BrowserListColumnWidths = {};

/**
 * @param header - A column header.
 * @returns Whether the header is text with something to read; an icon or a blank one is not.
 */
const isTextHeader = (header: ReactNode): header is string =>
  typeof header === 'string' && header.trim() !== '';

/**
 * @param columnWidths - Widths of the columns the user resized.
 * @param columnId - The column to read.
 * @returns The width stored for the column, if the user resized it.
 */
const getStoredColumnWidth = (
  columnWidths: BrowserListColumnWidths,
  columnId: string,
): number | undefined =>
  // Own entries only: a column id such as `constructor` must not read an inherited property.
  Object.prototype.hasOwnProperty.call(columnWidths, columnId) ? columnWidths[columnId] : undefined;

/**
 * @param width - Width asked for, in pixels.
 * @param minWidth - Narrowest the column may get.
 * @returns The width kept within the column's bounds, rounded to whole pixels.
 */
export const clampBrowserListColumnWidth = (width: number, minWidth: number): number =>
  Math.round(Math.min(BROWSER_LIST_COLUMN_MAX_WIDTH, Math.max(minWidth, width)));

/**
 * @param columns - Extra list columns.
 * @param hasCheckboxTrack - Whether the checkbox track is present.
 * @param columnWidths - Widths of the columns the user resized; they win over the definitions.
 * @returns The CSS `grid-template-columns` value shared by the header and every row.
 */
export const buildBrowserListTemplateColumns = (
  columns: readonly BrowserListColumn[],
  hasCheckboxTrack: boolean,
  columnWidths: BrowserListColumnWidths = NO_COLUMN_WIDTHS,
): string => {
  const resized = (id: string): string | undefined => {
    const width = getStoredColumnWidth(columnWidths, id);
    return width === undefined ? undefined : `${width}px`;
  };
  return [
    ...(hasCheckboxTrack ? [CHECKBOX_TRACK] : []),
    resized(BROWSER_LIST_NAME_COLUMN_ID) ?? NAME_TRACK,
    ...columns.map(({ id, width }) => resized(id) ?? width ?? DEFAULT_COLUMN_TRACK),
  ].join(' ');
};

/**
 * @param sort - The sort in use, if any.
 * @param columnId - The column picked.
 * @param initialDirection - Direction the column starts in when it is not the one in use.
 * @returns The sort after picking the column: the same column turns round, another one starts in
 *   its initial direction.
 */
export const getNextBrowserListSort = (
  sort: BrowserListSort | undefined,
  columnId: string,
  initialDirection: BrowserSortDirection = 'ascending',
): BrowserListSort =>
  sort?.columnId === columnId
    ? { columnId, direction: sort.direction === 'ascending' ? 'descending' : 'ascending' }
    : { columnId, direction: initialDirection };

/** How many of the selectable rows on the page are selected. */
export type BrowserListSelectAllState = 'none' | 'some' | 'all';

/** Props of the inner `BrowserList` renderer. */
export type BrowserListProps = {
  /** Props of the items to render, already filtered, ordered and paged. */
  items: readonly BrowserItemProps[];
  /** Columns shown after the built-in name column. */
  columns: readonly BrowserListColumn[];
  /** Ids of the selected items. */
  selectedIds: ReadonlySet<string>;
  /** Whether each row shows the selection checkbox, and the header the Select all checkbox. */
  isSelectionCheckboxVisible: boolean;
  /** Called with an item id when its row is activated by click, Enter, or Space. */
  onToggle: (id: string) => void;
  /** How many of the rows shown are selected; drives the Select all checkbox. */
  selectAllState: BrowserListSelectAllState;
  /** Called when the Select all checkbox is toggled. */
  onToggleAll: () => void;
  /** Column the list is sorted by, marked in its header. */
  sort?: BrowserListSort;
  /**
   * Called with the new sort when a sortable header is picked. Without it no header sorts.
   */
  onSortChange?: (sort: BrowserListSort) => void;
  /** Whether the columns can be resized from their header's edge. */
  isResizable?: boolean;
  /** Widths of the columns the user resized. */
  columnWidths?: BrowserListColumnWidths;
  /** Called with a column id and its new width when the user resizes it. */
  onColumnWidthChange?: (columnId: string, width: number) => void;
};

/**
 * Table-like list renderer used by `Browser` in its list view.
 *
 * Presentational only: selection state, search, paging and ordering are owned by `Browser`. Each
 * row shows the item `title` in the name column and the item's `listCells` in the remaining
 * columns.
 *
 * @param props - List props.
 * @returns The list header and one selectable row per item.
 */
export const BrowserList = (props: BrowserListProps) => {
  const {
    items,
    columns,
    selectedIds,
    isSelectionCheckboxVisible,
    onToggle,
    selectAllState,
    onToggleAll,
    sort,
    onSortChange,
    isResizable = false,
    columnWidths = NO_COLUMN_WIDTHS,
    onColumnWidthChange,
  } = props;
  const { t } = useTranslation();
  const theme = useBrowserTheme();
  const templateColumns = useMemo(
    () => buildBrowserListTemplateColumns(columns, isSelectionCheckboxVisible, columnWidths),
    [columns, isSelectionCheckboxVisible, columnWidths],
  );
  const isSelectAllDisabled = items.every((item) => item.isDisabled);
  const nameColumnLabel = t('browser.list.nameColumn');
  const headerCells: readonly BrowserListHeaderCellProps[] = [
    {
      columnId: BROWSER_LIST_NAME_COLUMN_ID,
      header: nameColumnLabel,
      label: nameColumnLabel,
      isSortable: onSortChange !== undefined,
      initialSortDirection: 'ascending' as BrowserSortDirection,
      minWidth: DEFAULT_BROWSER_LIST_COLUMN_MIN_WIDTH,
    },
    ...columns.map((column) => ({
      columnId: column.id,
      header: column.header,
      label: column.label ?? (isTextHeader(column.header) ? column.header : undefined) ?? column.id,
      isSortable: onSortChange !== undefined && column.isSortable === true,
      initialSortDirection: column.initialSortDirection ?? 'ascending',
      minWidth: column.minWidth ?? DEFAULT_BROWSER_LIST_COLUMN_MIN_WIDTH,
    })),
  ].map((cell) => ({
    ...cell,
    sortDirection: sort?.columnId === cell.columnId ? sort.direction : undefined,
    onSort: () =>
      onSortChange?.(getNextBrowserListSort(sort, cell.columnId, cell.initialSortDirection)),
    isResizable,
    width: getStoredColumnWidth(columnWidths, cell.columnId),
    onResize: onColumnWidthChange
      ? (width: number) => onColumnWidthChange(cell.columnId, width)
      : undefined,
    theme,
  }));

  return (
    <ListRoot
      borderColor={theme.itemBorderColor}
      backgroundColor={theme.itemBackgroundColor}
      cornerRadius={theme.itemCornerRadius}
    >
      <HeaderRow
        templateColumns={templateColumns}
        borderColor={theme.itemDividerColor}
        textColor={theme.itemTextColor}
        fontFamily={theme.fontFamily}
      >
        {isSelectionCheckboxVisible && (
          <BrowserSelectionControl
            label={t('browser.list.selectAll')}
            isSelected={selectAllState === 'all'}
            isMixed={selectAllState === 'some'}
            isDisabled={isSelectAllDisabled}
            isIndicatorVisible
            color={theme.itemTitleColor}
            hoverColor={theme.hoverSurfaceColor}
            onToggle={onToggleAll}
          />
        )}
        {headerCells.map((cell) => (
          <BrowserListHeaderCell key={cell.columnId} {...cell} />
        ))}
      </HeaderRow>
      <div role="list">
        {items.map((item) => (
          <BrowserListRow
            key={item.id}
            item={item}
            columns={columns}
            isSelected={selectedIds.has(item.id)}
            isSelectionCheckboxVisible={isSelectionCheckboxVisible}
            templateColumns={templateColumns}
            onToggle={onToggle}
          />
        ))}
      </div>
    </ListRoot>
  );
};

type BrowserListHeaderCellProps = {
  readonly columnId: string;
  readonly header: ReactNode;
  /** Plain-text name of the column, for its controls. */
  readonly label: string;
  readonly isSortable: boolean;
  readonly initialSortDirection: BrowserSortDirection;
  readonly minWidth: number;
  /** Direction the list is sorted in by this column; none when it sorts by another. */
  readonly sortDirection?: BrowserSortDirection;
  readonly onSort?: () => void;
  readonly isResizable?: boolean;
  /** Width the user gave the column; none until it is resized. */
  readonly width?: number;
  readonly onResize?: (width: number) => void;
  readonly theme?: ResolvedBrowserTheme;
};

/**
 * One header cell of the list: the column's name, as a button that sorts by it when the column is
 * sortable, and a handle on its edge that resizes it when the columns are resizable.
 *
 * @param props - The column, its sort state and its width.
 * @returns The header cell.
 */
const BrowserListHeaderCell = (props: BrowserListHeaderCellProps) => {
  const {
    header,
    label,
    isSortable,
    minWidth,
    sortDirection,
    onSort,
    isResizable = false,
    width,
    onResize,
    theme,
  } = props;
  const { t } = useTranslation();
  const { ref: cellRef, width: cellWidth } = useElementWidth<HTMLDivElement>();

  const sortName = isTextHeader(header) ? header : label;
  const content = isSortable ? (
    <SortButton
      type="button"
      onClick={onSort}
      focusColor={theme?.brandColor ?? 'currentColor'}
      hoverColor={theme?.hoverSurfaceColor ?? 'transparent'}
    >
      {/* A text header names the button, so its name holds the words on screen; a header that is
          not text (an icon) is named by the column's label. The header is shown but not read
          twice, and the name and the direction are one text, so they are never run together. */}
      <HeaderText aria-hidden="true">{header}</HeaderText>
      {sortDirection && <SortArrowGlyph direction={sortDirection} />}
      <VisuallyHidden>
        {sortDirection === 'ascending'
          ? `${sortName} ${t('browser.list.sortedAscending')}`
          : sortDirection === 'descending'
          ? `${sortName} ${t('browser.list.sortedDescending')}`
          : sortName}
      </VisuallyHidden>
    </SortButton>
  ) : (
    <HeaderText>{header}</HeaderText>
  );

  return (
    <HeaderCell ref={cellRef}>
      {content}
      {isResizable && onResize && (
        <BrowserListResizeHandle
          label={t('browser.list.resizeColumn', {
            column: label,
            // React escapes the text it renders; i18next escaping would show entities instead.
            interpolation: { escapeValue: false },
          })}
          width={width ?? cellWidth}
          minWidth={minWidth}
          onResize={onResize}
          color={theme?.itemDividerColor ?? 'currentColor'}
          focusColor={theme?.brandColor ?? 'currentColor'}
        />
      )}
    </HeaderCell>
  );
};

type BrowserListResizeHandleProps = {
  /** Accessible name of the handle. */
  readonly label: string;
  /** The column's width: the one the user gave it, or the one it is laid out at. */
  readonly width: number;
  readonly minWidth: number;
  readonly onResize: (width: number) => void;
  readonly color: string;
  readonly focusColor: string;
};

/**
 * The edge of a column header: dragging it, or pressing the left and right arrow keys while it has
 * the focus, makes the column narrower or wider.
 *
 * @param props - The column's width, its bounds and the resize handler.
 * @returns A focusable vertical separator.
 */
const BrowserListResizeHandle = (props: BrowserListResizeHandleProps) => {
  const { label, width, minWidth, onResize, color, focusColor } = props;
  const dragRef = useRef<{ startX: number; startWidth: number } | null>(null);
  // Until it is laid out (or where nothing is), the column counts as its narrowest.
  const currentWidth = clampBrowserListColumnWidth(width, minWidth);

  const handlePointerDown = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      event.preventDefault();
      event.currentTarget.setPointerCapture?.(event.pointerId);
      dragRef.current = { startX: event.clientX, startWidth: currentWidth };
    },
    [currentWidth],
  );

  const handlePointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;
      if (!drag) return;
      onResize(
        clampBrowserListColumnWidth(drag.startWidth + event.clientX - drag.startX, minWidth),
      );
    },
    [minWidth, onResize],
  );

  const handlePointerEnd = useCallback(() => {
    dragRef.current = null;
  }, []);

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      const step =
        event.key === 'ArrowRight'
          ? BROWSER_LIST_RESIZE_STEP
          : event.key === 'ArrowLeft'
          ? -BROWSER_LIST_RESIZE_STEP
          : 0;
      if (step === 0) return;
      event.preventDefault();
      onResize(clampBrowserListColumnWidth(currentWidth + step, minWidth));
    },
    [currentWidth, minWidth, onResize],
  );

  return (
    <ResizeHandle
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      aria-valuenow={currentWidth}
      aria-valuemin={minWidth}
      aria-valuemax={BROWSER_LIST_COLUMN_MAX_WIDTH}
      tabIndex={0}
      lineColor={color}
      focusColor={focusColor}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onKeyDown={handleKeyDown}
      // The header is not a row; a click on its edge must not reach anything under it.
      onClick={(event) => event.stopPropagation()}
    />
  );
};

type BrowserListRowProps = {
  item: BrowserItemProps;
  columns: readonly BrowserListColumn[];
  isSelected: boolean;
  isSelectionCheckboxVisible: boolean;
  templateColumns: string;
  onToggle: (id: string) => void;
};

const BrowserListRow = ({
  item,
  columns,
  isSelected,
  isSelectionCheckboxVisible,
  templateColumns,
  onToggle,
}: BrowserListRowProps) => {
  const { id, title, isDisabled = false, listCells } = item;
  const { t } = useTranslation();
  const theme = useBrowserTheme();

  const handleClick = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (isDisabled || isInteractiveDescendantClick(event)) return;
      onToggle(id);
    },
    [isDisabled, id, onToggle],
  );

  const handleToggle = useCallback(() => onToggle(id), [id, onToggle]);
  const selectionControl = (
    <BrowserSelectionControl
      label={title?.trim() ? title : t('browser.selectItem')}
      isSelected={isSelected}
      isDisabled={isDisabled}
      isIndicatorVisible={isSelectionCheckboxVisible}
      color={theme.itemTitleColor}
      hoverColor={theme.hoverSurfaceColor}
      onToggle={handleToggle}
    />
  );

  return (
    <div role="listitem">
      <Row
        templateColumns={templateColumns}
        isSelected={isSelected}
        isDisabled={isDisabled}
        borderColor={theme.itemDividerColor}
        hoverBackgroundColor={theme.listRowHoverBackgroundColor}
        selectedBackgroundColor={theme.listRowSelectedBackgroundColor}
        selectedHoverBackgroundColor={theme.listRowSelectedHoverBackgroundColor}
        focusOutlineColor={theme.itemFocusOutlineColor}
        textColor={theme.itemTitleColor}
        fontFamily={theme.fontFamily}
        onClick={handleClick}
        {...{ [ITEM_DATA_ATTR]: id }}
      >
        {isSelectionCheckboxVisible && selectionControl}
        <Cell title={title}>
          {!isSelectionCheckboxVisible && selectionControl}
          {title}
        </Cell>
        {columns.map(({ id: columnId }) => (
          <Cell key={columnId}>
            {listCells && Object.prototype.hasOwnProperty.call(listCells, columnId)
              ? listCells[columnId]
              : null}
          </Cell>
        ))}
      </Row>
    </div>
  );
};

const ListRoot = styled.div<{
  borderColor: string;
  backgroundColor: string;
  cornerRadius: string;
}>`
  display: flex;
  flex-direction: column;
  min-width: 0;
  /* Resized columns can add up to more than the list's width; the list then scrolls sideways. */
  overflow-x: auto;
  overflow-y: hidden;
  border: 1px solid ${({ borderColor }) => borderColor};
  border-radius: ${({ cornerRadius }) => cornerRadius};
  background-color: ${({ backgroundColor }) => backgroundColor};

  /* The table's own border closes the last row. */
  & [role='list'] > :last-child > [data-browser-item-id] {
    border-bottom: none;
  }
`;

const HeaderRow = styled.div<{
  templateColumns: string;
  borderColor: string;
  textColor: string;
  fontFamily: string;
}>`
  display: grid;
  grid-template-columns: ${({ templateColumns }) => templateColumns};
  align-items: center;
  column-gap: 16px;
  padding: 16px;
  border-bottom: 1px solid ${({ borderColor }) => borderColor};
  font-family: ${({ fontFamily }) => fontFamily};
  font-size: 13px;
  font-weight: 500;
  color: ${({ textColor }) => textColor};
`;

const HeaderCell = styled.div`
  position: relative;
  display: flex;
  align-items: center;
  min-width: 0;
`;

const HeaderText = styled.span`
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const SortButton = styled.button<{ focusColor: string; hoverColor: string }>`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  max-width: 100%;
  margin: -4px;
  padding: 4px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;

  & > svg {
    flex: 0 0 auto;
  }

  &:hover {
    background: ${({ hoverColor }) => hoverColor};
  }

  &:focus-visible {
    outline: 2px solid ${({ focusColor }) => focusColor};
    outline-offset: -2px;
  }
`;

// Reaches into the 16px gap after the cell, so it sits between this column and the next.
const ResizeHandle = styled.div<{ lineColor: string; focusColor: string }>`
  position: absolute;
  top: -8px;
  right: -12px;
  bottom: -8px;
  z-index: 1;
  width: 8px;
  cursor: col-resize;
  touch-action: none;

  &::after {
    content: '';
    position: absolute;
    top: 4px;
    bottom: 4px;
    left: 3px;
    width: 2px;
    border-radius: 1px;
    background: transparent;
  }

  &:hover::after {
    background: ${({ lineColor }) => lineColor};
  }

  &:focus-visible {
    outline: 2px solid ${({ focusColor }) => focusColor};
    outline-offset: 0;
  }
`;

const VisuallyHidden = styled.span`
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
`;

const Row = styled.div<{
  templateColumns: string;
  isSelected: boolean;
  isDisabled: boolean;
  borderColor: string;
  hoverBackgroundColor: string;
  selectedBackgroundColor: string;
  selectedHoverBackgroundColor: string;
  focusOutlineColor: string;
  textColor: string;
  fontFamily: string;
}>`
  position: relative;
  display: grid;
  grid-template-columns: ${({ templateColumns }) => templateColumns};
  align-items: center;
  column-gap: 16px;
  padding: 16px;
  border-bottom: 1px solid ${({ borderColor }) => borderColor};
  background-color: ${({ isSelected, selectedBackgroundColor }) =>
    isSelected ? selectedBackgroundColor : 'transparent'};
  font-family: ${({ fontFamily }) => fontFamily};
  font-size: 13px;
  color: ${({ textColor }) => textColor};
  opacity: ${({ isDisabled }) => (isDisabled ? 0.5 : 1)};
  cursor: ${({ isDisabled }) => (isDisabled ? 'not-allowed' : 'pointer')};

  &:hover {
    background-color: ${({
      isDisabled,
      isSelected,
      selectedBackgroundColor,
      selectedHoverBackgroundColor,
      hoverBackgroundColor,
    }) =>
      isDisabled
        ? isSelected
          ? selectedBackgroundColor
          : 'transparent'
        : isSelected
        ? selectedHoverBackgroundColor
        : hoverBackgroundColor};
  }

  &:focus-within {
    outline: 2px solid ${({ focusOutlineColor }) => focusOutlineColor};
    outline-offset: -2px;
  }
`;

const Cell = styled.div`
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;
