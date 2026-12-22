import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

import Tooltip from '@mui/material/Tooltip';
import { isNumber } from '@sisense/sdk-data';
import classnames from 'classnames';
import DOMPurify from 'dompurify';
import { Cell, Column, Table } from 'fixed-data-table-2';
import 'fixed-data-table-2/dist/fixed-data-table.css';

import { getDataOptionTitle } from '@/domains/visualizations/core/chart-data-options/utils.js';
import { useSisenseContext } from '@/infra/contexts/sisense-context/sisense-context';
import { getScrollbarWidth } from '@/shared/utils/get-scrollbar-width';

import { SortableTableColumnHeader } from './header/sortable-table-column-header.js';
import { calcColumnWidths } from './helpers/calc-column-widths.js';
import { calcWrappedHeight, createCanvasTextMeasurer } from './helpers/calc-wrapped-heights.js';
import { getCellStyles } from './helpers/get-cell-styles.js';
import { isHtmlCellValue } from './helpers/is-html-cell-value.js';
import styles from './styles/data-table-wrapper.module.scss';
import {
  CELL_BORDERS_WIDTH,
  CELL_CONTENT_HORIZONTAL_PADDING,
  DATA_ELLIPSIZED_LENGTH,
  DATA_PADDING,
  DEFAULT_PADDING,
  HEADER_ELLIPSIZED_LENGTH,
  HEADER_HEIGHT,
  HEADER_PADDING,
  HEADER_TYPE_ICON_SPACING,
  MAX_WIDTH,
  MIN_WIDTH,
  ROW_HEIGHT,
} from './styles/style-constants.js';
import type { DataTableWrapperProps } from './types.js';

const alignmentForColumnType = (columnType: string) => (isNumber(columnType) ? 'right' : 'left');

const isObject = (value: unknown): value is object => typeof value === 'object' && value !== null;

/**
 * Returns the table's `updateRowHeights`, which makes it re-read every row height once the wrapped
 * heights change. `Table` exposes it at runtime through `getApi()`, but its type definitions don't
 * declare it, so a future version may drop or rename it: then this returns `undefined` and the table
 * still renders.
 *
 * @param table - The `Table` instance from its ref.
 * @returns The bound `updateRowHeights`, if available.
 */
const getUpdateRowHeights = (table: unknown): ((firstRowIndex: number) => void) | undefined => {
  if (!isObject(table) || !('getApi' in table) || typeof table.getApi !== 'function') {
    return undefined;
  }
  const api: unknown = table.getApi();
  if (!isObject(api) || !('updateRowHeights' in api)) {
    return undefined;
  }
  const { updateRowHeights } = api;
  return typeof updateRowHeights === 'function'
    ? (firstRowIndex) => updateRowHeights.call(api, firstRowIndex)
    : undefined;
};

type CellDisplayValueProps = {
  /** The string value to display in the cell. */
  displayValue: string;
  /** The width of the cell in pixels. */
  width: number;
  /** The padding to apply inside the cell. */
  padding: number;
  /** The maximum length before the value is truncated and shown with a tooltip. */
  ellipsizedLength: number;
  /** Optional flag to force HTML rendering for the value. */
  isHtml?: boolean;
  /** Wraps the value onto several lines instead of cutting it off. HTML values never wrap. */
  wordWrap?: boolean;
};

/**
 * Renders a table cell value, optionally as HTML and/or with ellipsis and tooltip for long content.
 * If HTML rendering is enabled and the value contains HTML, it can be sanitized before rendering.
 *
 * @param props - See {@link CellDisplayValueProps}.
 * @returns The rendered cell value.
 */
const CellDisplayValue = (props: CellDisplayValueProps) => {
  const { displayValue, width, padding, ellipsizedLength, isHtml, wordWrap = false } = props;
  const { app } = useSisenseContext();
  const allowHtml = app?.settings?.chartConfig?.tabular?.htmlContent?.enabled;
  const sanitizeContents = app?.settings?.chartConfig?.tabular?.htmlContent?.sanitizeContents;

  const { isHtmlValue, value } = useMemo(() => {
    const isHtmlValue = isHtmlCellValue(displayValue, isHtml, allowHtml);
    const value = isHtmlValue && sanitizeContents ? DOMPurify.sanitize(displayValue) : displayValue;
    return { isHtmlValue, value };
  }, [allowHtml, isHtml, displayValue, sanitizeContents]);

  const isWrapped = wordWrap && !isHtmlValue;
  // A wrapped value is shown in full, so it needs no tooltip.
  const maybeEllipsizedLength = !isWrapped && value.length > ellipsizedLength;
  return (
    <div
      className={classnames(styles.tableCellContent, {
        [styles.tableCellContentWrapped]: isWrapped,
      })}
      style={{
        maxWidth: `${width - padding}px`,
      }}
    >
      {isHtmlValue ? (
        <div dangerouslySetInnerHTML={{ __html: value }} />
      ) : maybeEllipsizedLength ? (
        <Tooltip title={value}>
          <div>{value}</div>
        </Tooltip>
      ) : (
        <div>{value}</div>
      )}
    </div>
  );
};

/**
 * Renders the table grid (fixed-data-table) for one page of data: sortable headers, cells (HTML,
 * ellipsized with a tooltip, or wrapped), column widths (auto, content-sized, set or resized),
 * alternating colors and word wrap. `PureTable` renders it with the number-formatted page.
 *
 * @param props - The page's data table, the internal data options, the grid's height and width in
 *   pixels, the custom styles, the theme, the sort handler called with a clicked header's column,
 *   and `onLayoutChange`, called with the measured header and row heights.
 * @returns The table grid element.
 */
export const DataTableWrapper = (props: DataTableWrapperProps) => {
  const {
    dataTable,
    dataOptions,
    height,
    width,
    customStyles,
    themeSettings,
    onSortUpdate,
    onLayoutChange,
  } = props;
  const showFieldTypeIcon =
    customStyles && customStyles.showFieldTypeIcon !== undefined
      ? customStyles.showFieldTypeIcon
      : true;
  // 'auto' spreads the columns evenly over the available width. It is authoritative: per-column
  // widths, persisted widths and drag-resizing are all ignored while it is on, so the table always
  // fits its container without a horizontal scroll — matching Fusion's automatic width mode.
  const isAutoColumnWidth = customStyles?.columns?.width === 'auto';
  const isResizable = !isAutoColumnWidth && customStyles?.columns?.resizable !== false;
  const controlledWidths = isAutoColumnWidth ? undefined : customStyles?.columns?.widths;
  const columnMinWidth = customStyles?.columns?.minWidth ?? MIN_WIDTH;
  const columnMaxWidth = customStyles?.columns?.maxWidth ?? MAX_WIDTH;
  // Guard against a misconfigured bounds pair (e.g. minWidth > maxWidth) so drag-resize
  // constraints stay consistent with {@link calcColumnWidths}.
  const effectiveColumnMinWidth = Math.min(columnMinWidth, columnMaxWidth);
  const effectiveColumnMaxWidth = Math.max(columnMinWidth, columnMaxWidth);
  const headerPadding = HEADER_PADDING + (showFieldTypeIcon ? HEADER_TYPE_ICON_SPACING : 0);
  const showOuterBorders = customStyles?.borders?.outer ?? true;
  const showRowBorders = customStyles?.borders?.rows ?? true;
  const showColumnBorders = customStyles?.borders?.columns ?? true;
  const lastColumnIndex = dataTable.columns.length - 1;
  const lastRowIndex = dataTable.rows.length - 1;
  const rowClassNameGetter = useCallback(
    (rowIndex: number) => (rowIndex === lastRowIndex ? styles.lastRow : ''),
    [lastRowIndex],
  );
  const verticalPadding = customStyles?.paddingVertical || DEFAULT_PADDING;
  const horizontalPadding = customStyles?.paddingHorizontal || DEFAULT_PADDING;

  // Subtract the scrollbar width to avoid horizontal scroll and crop of the right border.
  const autoColumnWidth = isAutoColumnWidth
    ? (width - horizontalPadding * 2 - getScrollbarWidth()) / dataOptions.columns.length
    : undefined;

  const columnsOptions = useMemo(
    () =>
      dataOptions.columns.map((col) => ({
        isHtml: 'isHtml' in col && !!col.isHtml,
        // In 'auto' mode the even share wins over a per-column width — a width carried over from
        // a Fusion widget's saved column sizes would otherwise reintroduce horizontal scroll.
        width: autoColumnWidth ?? ('width' in col ? col.width : undefined),
      })),
    [dataOptions.columns, autoColumnWidth],
  );

  const [fontsLoaded, setFontsLoaded] = useState(document.fonts?.status === 'loaded');
  const [resizedWidths, setResizedWidths] = useState<Record<number, number>>({});

  const fontFamily = themeSettings.typography?.fontFamily;
  const columnWidths = useMemo(() => {
    void fontsLoaded;
    return calcColumnWidths(dataTable, showFieldTypeIcon, columnsOptions, {
      fontFamily,
      minWidth: effectiveColumnMinWidth,
      maxWidth: effectiveColumnMaxWidth,
    });
  }, [
    effectiveColumnMaxWidth,
    effectiveColumnMinWidth,
    dataTable,
    showFieldTypeIcon,
    columnsOptions,
    fontFamily,
    fontsLoaded,
  ]);

  // Identifies the column schema (not the paginated row data), so that resized widths
  // survive paging through TableComponent and only reset when the columns themselves change.
  const columnsSchemaKey = useMemo(
    () =>
      dataTable.columns.map((column) => `${column.index}:${column.name}:${column.type}`).join('|'),
    [dataTable.columns],
  );

  const [resizedWidthsSchemaKey, setResizedWidthsSchemaKey] = useState(columnsSchemaKey);
  if (resizedWidthsSchemaKey !== columnsSchemaKey) {
    setResizedWidthsSchemaKey(columnsSchemaKey);
    setResizedWidths({});
  }

  const effectiveColumnWidths = useMemo(
    () =>
      dataTable.columns.map((_column, colIndex) => {
        // Widths resized before switching to 'auto' must not linger over the even share.
        if (isAutoColumnWidth) {
          return columnWidths[colIndex];
        }
        const controlledWidth = controlledWidths?.[colIndex];
        if (controlledWidth !== undefined) {
          return controlledWidth;
        }
        const resizedWidth = resizedWidths[colIndex];
        if (resizedWidth !== undefined) {
          return resizedWidth;
        }
        return columnWidths[colIndex];
      }),
    [isAutoColumnWidth, controlledWidths, dataTable.columns, columnWidths, resizedWidths],
  );

  // `columnKey` is set to the column's index (see the `<Column>` element below) rather than
  // `column.name`, since column names are not guaranteed to be unique.
  const onColumnResizeEndCallback = useCallback(
    (newWidth: number, columnKey: string) => {
      const resizedColIndex = Number(columnKey);
      const nextWidths = dataTable.columns.map((_column, colIndex) =>
        colIndex === resizedColIndex
          ? newWidth
          : effectiveColumnWidths[colIndex] ?? columnWidths[colIndex],
      );

      if (controlledWidths === undefined) {
        setResizedWidths((prev) => ({ ...prev, [resizedColIndex]: newWidth }));
      }

      customStyles?.columns?.onColumnsResize?.(nextWidths);
    },
    [
      columnWidths,
      controlledWidths,
      customStyles?.columns,
      dataTable.columns,
      effectiveColumnWidths,
    ],
  );

  const { app } = useSisenseContext();
  const allowHtml = app?.settings?.chartConfig?.tabular?.htmlContent?.enabled;
  const isHeaderWordWrap = !!customStyles?.header?.wordWrap;
  const isRowsWordWrap = !!customStyles?.rows?.wordWrap;
  const baseRowHeight = customStyles?.rowHeight || ROW_HEIGHT;
  const baseHeaderHeight = customStyles?.headerHeight || HEADER_HEIGHT;

  // Canvas measurement, like `calcColumnWidths`: no DOM layout, and cheap on a full page since a
  // value that fits on one line costs a single `measureText`. Recomputed whenever the effective
  // column widths change, which covers resizing.
  const measureText = useMemo(() => {
    void fontsLoaded;
    return isHeaderWordWrap || isRowsWordWrap ? createCanvasTextMeasurer(fontFamily) : undefined;
  }, [isHeaderWordWrap, isRowsWordWrap, fontFamily, fontsLoaded]);

  const headerHeight = useMemo(() => {
    if (!isHeaderWordWrap || !measureText) {
      return baseHeaderHeight;
    }
    const cells = dataOptions.columns.map((columnOptions, colIndex) => {
      const title = getDataOptionTitle(columnOptions);
      return {
        text: title,
        textWidth: (effectiveColumnWidths[colIndex] ?? 0) - headerPadding - CELL_BORDERS_WIDTH,
        isWrappable: !isHtmlCellValue(title, undefined, allowHtml),
      };
    });
    return calcWrappedHeight(cells, baseHeaderHeight, measureText);
  }, [
    isHeaderWordWrap,
    measureText,
    baseHeaderHeight,
    dataOptions.columns,
    effectiveColumnWidths,
    headerPadding,
    allowHtml,
  ]);

  const rowHeights = useMemo(() => {
    if (!isRowsWordWrap || !measureText) {
      return undefined;
    }
    const columnsIsHtml = dataOptions.columns.map((columnOptions) =>
      'isHtml' in columnOptions ? columnOptions.isHtml : undefined,
    );
    const textWidths = effectiveColumnWidths.map(
      (columnWidth) => (columnWidth ?? 0) - CELL_CONTENT_HORIZONTAL_PADDING - CELL_BORDERS_WIDTH,
    );
    return dataTable.rows.map((row) =>
      calcWrappedHeight(
        row.map(({ displayValue }, colIndex) => ({
          text: displayValue,
          textWidth: textWidths[colIndex] ?? 0,
          isWrappable: !isHtmlCellValue(displayValue, columnsIsHtml[colIndex], allowHtml),
        })),
        baseRowHeight,
        measureText,
      ),
    );
  }, [
    isRowsWordWrap,
    measureText,
    dataOptions.columns,
    effectiveColumnWidths,
    dataTable.rows,
    baseRowHeight,
    allowHtml,
  ]);

  const rowHeightGetter = useMemo(
    () => (rowHeights ? (rowIndex: number) => rowHeights[rowIndex] ?? baseRowHeight : undefined),
    [rowHeights, baseRowHeight],
  );

  // fixed-data-table reads a row's height only when the row is first laid out, so rows with a stale
  // height (another page, a resized column, wrap just turned off) must be re-read explicitly.
  const tableRef = useRef<Table>(null);
  useLayoutEffect(() => {
    getUpdateRowHeights(tableRef.current)?.(0);
  }, [rowHeights]);

  // A layout effect, so an auto-height parent settles on the measured height before paint instead
  // of painting one frame with the previous heights.
  useLayoutEffect(() => {
    onLayoutChange?.({ headerHeight, rowHeights });
  }, [onLayoutChange, headerHeight, rowHeights]);

  useEffect(() => {
    document.fonts?.ready
      .then(() => {
        setFontsLoaded(true);
      })
      .catch((e) => {
        console.warn('Failed to observe font loading', e);
      });
  }, []);

  const columns = useMemo(
    () =>
      dataTable.columns.map((column, colIndex) => {
        const columnWidth = effectiveColumnWidths[colIndex];
        const columnOptions = dataOptions.columns[colIndex];
        const headerCellStyle = getCellStyles({
          isHeaderCell: true,
          themeSettings,
          customStyles,
        });
        return columnWidth ? (
          <Column
            key={`col${colIndex}`}
            columnKey={`${colIndex}`}
            cellClassName={colIndex === lastColumnIndex ? styles.lastColumn : undefined}
            isResizable={isResizable}
            minWidth={effectiveColumnMinWidth}
            maxWidth={effectiveColumnMaxWidth}
            allowCellsRecycling
            width={columnWidth}
            header={
              <Cell className={classnames(styles.tableHeader)} style={headerCellStyle}>
                <SortableTableColumnHeader
                  column={column}
                  onClick={onSortUpdate}
                  isSelected={!!Math.abs(column.direction)}
                  showFieldTypeIcon={showFieldTypeIcon}
                  sortIcon={customStyles?.sortIcon || 'standard'}
                >
                  <CellDisplayValue
                    displayValue={getDataOptionTitle(columnOptions)}
                    width={columnWidth}
                    padding={headerPadding}
                    ellipsizedLength={HEADER_ELLIPSIZED_LENGTH}
                    wordWrap={isHeaderWordWrap}
                  />
                </SortableTableColumnHeader>
              </Cell>
            }
            cell={({ rowIndex, ...props }) => (
              <Cell
                className={classnames(styles.tableCell)}
                style={getCellStyles({
                  colIndex,
                  rowIndex,
                  themeSettings,
                  customStyles,
                })}
                {...props}
              >
                <CellDisplayValue
                  displayValue={dataTable.rows[rowIndex][colIndex].displayValue}
                  width={columnWidth}
                  padding={DATA_PADDING}
                  ellipsizedLength={DATA_ELLIPSIZED_LENGTH}
                  isHtml={'isHtml' in columnOptions ? columnOptions.isHtml : undefined}
                  wordWrap={isRowsWordWrap}
                />
              </Cell>
            )}
            align={alignmentForColumnType(column.type)}
          />
        ) : null;
      }),
    [
      dataTable,
      effectiveColumnWidths,
      themeSettings,
      customStyles,
      onSortUpdate,
      showFieldTypeIcon,
      dataOptions,
      headerPadding,
      isResizable,
      effectiveColumnMinWidth,
      effectiveColumnMaxWidth,
      isHeaderWordWrap,
      isRowsWordWrap,
      lastColumnIndex,
    ],
  );

  return useMemo(
    () => (
      <div
        data-testid="data-table-wrapper"
        className={classnames(styles.tableWrapper, {
          [styles.noOuterBorders]: !showOuterBorders,
          [styles.noRowBorders]: !showRowBorders,
          [styles.noColumnBorders]: !showColumnBorders,
        })}
        style={{
          padding: `${verticalPadding}px ${horizontalPadding}px`,
          ['--csdk-table-column-resizer-color' as string]: themeSettings.general.brandColor,
        }}
      >
        <Table
          ref={tableRef}
          className={styles.table}
          rowHeight={baseRowHeight}
          rowHeightGetter={rowHeightGetter}
          rowsCount={dataTable.rows.length}
          width={width - horizontalPadding * 2}
          height={height - verticalPadding * 2}
          headerHeight={headerHeight}
          isColumnResizing={false}
          onColumnResizeEndCallback={isResizable ? onColumnResizeEndCallback : undefined}
          rowClassNameGetter={rowClassNameGetter}
        >
          {columns}
        </Table>
      </div>
    ),
    [
      columns,
      baseRowHeight,
      rowHeightGetter,
      headerHeight,
      dataTable,
      height,
      horizontalPadding,
      isResizable,
      onColumnResizeEndCallback,
      rowClassNameGetter,
      showColumnBorders,
      showOuterBorders,
      showRowBorders,
      themeSettings.general.brandColor,
      verticalPadding,
      width,
    ],
  );
};
