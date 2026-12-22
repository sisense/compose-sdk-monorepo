import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import Pagination from '@mui/material/Pagination';
import { isDataSource } from '@sisense/sdk-data';
import { getFilterListAndRelationsJaql } from '@sisense/sdk-data';
import isEqual from 'lodash-es/isEqual';

import { isData } from '@/domains/visualizations/components/chart/components/regular-chart';
import { table as tableManifest } from '@/domains/widgets/built-in-widgets/table/manifest';
import { useThemeContext } from '@/infra/contexts/theme-provider';
import { TranslatableError } from '@/infra/translation/translatable-error';
import {
  DynamicSizeContainer,
  getChartDefaultSize,
} from '@/shared/components/dynamic-size-container';
import { NoResultsOverlay } from '@/shared/components/no-results-overlay/no-results-overlay';
import { VisualizationLoadingIndicator } from '@/shared/components/visualization-loading-indicator/visualization-loading-indicator';

import type { TableProps } from '../../../../props';
import { withForecastRangeColumns } from '../../core/chart-data-options/advanced-analytics-table-columns';
import {
  translateTableDataOptions,
  withUniqueMeasureNames,
} from '../../core/chart-data-options/translate-data-options';
import type { TableDataOptionsInternal } from '../../core/chart-data-options/types';
import { isDataTableEmpty } from '../../core/chart-data-processor/table-creators';
import type { Column as DataTableColumn } from '../../core/chart-data-processor/table-processor';
import { orderBy } from '../../core/chart-data-processor/table-processor';
import { updateInnerDataOptionsSort } from '../../core/chart-data/table-data';
import { calcTableContentHeight, TABLE_NO_RESULTS_HEIGHT } from './calc-table-height';
import { formatRowCount } from './helpers/format-row-count';
import {
  getPaginationFooterLayout,
  PAGINATION_FOOTER_PADDING,
  ROWS_RANGE_FONT_SIZE,
  TOTAL_ROWS_FONT_SIZE,
} from './helpers/pagination-footer-layout';
import { useTableData } from './hooks/use-table-data';
import { useTableDataTable } from './hooks/use-table-datatable';
import { PureTable } from './pure-table';
import { PAGINATION_HEIGHT } from './pure-table/styles/style-constants';
import type { TableLayout } from './pure-table/types';
import { getCustomPaginationStyles } from './styles/get-custom-pagination-styles';
import { translateTableStyleOptionsToDesignOptions } from './translations/design-options';

export const DEFAULT_TABLE_ROWS_PER_PAGE = 25;

/**
 * Whether the data options a caller passed are shaped like table data options.
 *
 * @param dataOptions - The data options as the caller passed them, of any shape.
 * @returns `true` when they carry a `columns` array. Only its presence is checked — what the
 *   columns hold is the translator's business.
 */
const hasColumns = (dataOptions: unknown): boolean =>
  typeof dataOptions === 'object' &&
  dataOptions !== null &&
  'columns' in dataOptions &&
  Array.isArray(dataOptions.columns);

/**
 * Whether two records hold the same values, each compared by identity.
 *
 * @param previous - The record from an earlier render.
 * @param next - The record from this render, with the same keys.
 * @returns `true` when every value is identical.
 */
const haveSameValues = <T extends Record<string, unknown>>(previous: T, next: T): boolean =>
  Object.keys(next).every((key) => Object.is(previous[key], next[key]));

/** How many pages of data will be loaded in one query. */
export const PAGES_BATCH_SIZE = 10;

/**
 * Component that renders a table with aggregation and pagination.
 *
 * @param props - The table props: the data set, data options, style options (row height, paging,
 *   colors, sizing), filters, whether to show the total row count, the `onDataReady` hook, and
 *   `onHeightChange`, called with the content height in auto-height mode.
 * @returns The table with its pagination footer, a loading indicator while data loads, or `null`
 *   while the data options are not ready.
 * @throws TranslatableError when the data options carry no `columns`, or when `onDataReady`
 *   returns something other than table data.
 */
export const TableComponent = (props: TableProps) => {
  // `TableProps.dataOptions` is a type, not a guarantee: a caller reaches this body with whatever
  // object it passed, and the translator would fail on it with a bare `TypeError`. Both ways of
  // rendering a table now arrive here — a direct `Table` render, and `Chart` with chart type
  // `table`, which resolves this body in the registry — so this check, at the boundary that
  // accepts the input, is the single one both hit, and both report the same translatable error.
  if (!hasColumns(props.dataOptions)) {
    throw new TranslatableError('errors.tableNoColumns');
  }

  const {
    dataSet,
    dataOptions,
    styleOptions = {},
    filters,
    includeTotalRows,
    onDataReady,
    onHeightChange,
  } = props;
  const {
    rowsPerPage = DEFAULT_TABLE_ROWS_PER_PAGE,
    width,
    height,
    isAutoHeight = false,
  } = styleOptions;
  const { t, i18n } = useTranslation();
  const { themeSettings } = useThemeContext();
  const [offset, setOffset] = useState(0);
  const { filters: filterList, relations: filterRelations } = useMemo(
    () => getFilterListAndRelationsJaql(filters),
    [filters],
  );
  const [currentPage, setCurrentPage] = useState(1);

  const { dataOptions: translatedDataOptions, mapping: translatedDataColumnNamesMapping } =
    useMemo(() => {
      // Trend/forecast synthesizes measures the backend computes from a live query — with no
      // query (a static in-memory `dataSet`), there's no result for them, so leave `.trend`/
      // `.forecast` unexpanded rather than crash on a measure the static data can't satisfy.
      const { dataOptions: uniqueNamedOptions, mapping } = withUniqueMeasureNames(
        translateTableDataOptions(dataOptions, { includeTrendAndForecast: isDataSource(dataSet) }),
      );
      return { dataOptions: withForecastRangeColumns(uniqueNamedOptions), mapping };
    }, [dataOptions, dataSet]);

  const designOptions = useMemo(
    () => translateTableStyleOptionsToDesignOptions(styleOptions),
    [styleOptions],
  );

  const [innerDataOptions, setInnerDataOptions] =
    useState<TableDataOptionsInternal>(translatedDataOptions);
  const [innerDataColumnNamesMapping, setInnerDataColumnNamesMapping] = useState(
    translatedDataColumnNamesMapping,
  );

  const [usedDataSet, setUsedDataset] = useState(dataSet);
  const {
    data,
    dataOptions: updatedDataOptions,
    dataColumnNamesMapping: updatedDataColumnNamesMapping,
    loadedRowRange,
    rowCount,
  } = useTableData({
    dataSet: usedDataSet,
    dataOptions: innerDataOptions,
    dataColumnNamesMapping: innerDataColumnNamesMapping,
    filters: filterList,
    filterRelations,
    count: rowsPerPage * PAGES_BATCH_SIZE,
    offset,
    includeTotalRows,
  });

  const finalData = useMemo(() => {
    if (data && onDataReady) {
      const customizedData = onDataReady(data);
      if (!isData(customizedData)) {
        throw new TranslatableError('errors.incorrectOnDataReadyHandler');
      }
      return customizedData;
    }
    return data;
    // Ignore rule to avoid unnecessary calls "onDataReady"
    // Trigger only on "data" update
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  const dataTable = useTableDataTable({
    data: finalData,
    innerDataOptions: updatedDataOptions,
    dataColumnNamesMapping: updatedDataColumnNamesMapping,
    needToAggregate: !isDataSource(usedDataSet),
  });

  // A new data set, data options or filters replace the inner state and go back to the first page.
  // Filters can shrink the result set out from under a page the user is already on, so a filter
  // change resets pagination the same way a dataset change does. Done during render, so the
  // table never queries the new filters at the previous offset.
  const resetInputs = {
    dataSet,
    translatedDataOptions,
    translatedDataColumnNamesMapping,
    filterList,
    filterRelations,
  };
  const [previousResetInputs, setPreviousResetInputs] = useState(resetInputs);
  if (!haveSameValues(previousResetInputs, resetInputs)) {
    setPreviousResetInputs(resetInputs);
    setInnerDataOptions(translatedDataOptions);
    setInnerDataColumnNamesMapping(translatedDataColumnNamesMapping);
    setUsedDataset(dataSet);
    setCurrentPage(1);
    setOffset(0);
  }

  // `dataTable` can shrink to fewer pages than `currentPage` (a narrower live cross-filter, or
  // `onDataReady` returning fewer rows) — clamp so a page the shrunk data no longer has doesn't
  // render an inverted "Rows 26-25" range.
  //
  // The bound is absolute, not relative to `dataTable`: for a query-backed table `dataTable` holds
  // only the loaded batch, so its length alone would clamp every page past the first batch away.
  const clampInputs = { dataTable, rowsPerPage, rowCount, loadedRowRange };
  const [previousClampInputs, setPreviousClampInputs] = useState(clampInputs);
  if (!haveSameValues(previousClampInputs, clampInputs)) {
    setPreviousClampInputs(clampInputs);
    if (dataTable) {
      const lastAvailableRow = rowCount ?? (loadedRowRange?.start ?? 0) + dataTable.rows.length;
      const maxPage = Math.max(Math.ceil(lastAvailableRow / rowsPerPage), 1);
      setCurrentPage((page) => Math.min(page, maxPage));
    }
  }

  const onPageChange = useCallback(
    (page: number) => {
      if (loadedRowRange) {
        const neededStart = (page - 1) * rowsPerPage;
        const neededEnd = page * rowsPerPage;
        const isWithinLoadedRange =
          neededStart >= loadedRowRange.start && neededEnd <= loadedRowRange.end;

        if (!isWithinLoadedRange) {
          const isSequentialExtension = neededStart === loadedRowRange.end;
          const nextOffset = isSequentialExtension
            ? loadedRowRange.end
            : Math.floor((page - 1) / PAGES_BATCH_SIZE) * PAGES_BATCH_SIZE * rowsPerPage;
          setOffset(nextOffset);
        }
      }
      setCurrentPage(page);
    },
    [loadedRowRange, rowsPerPage],
  );

  const onSortUpdate = useCallback(
    (column: DataTableColumn) => {
      setCurrentPage(1);
      setOffset(0);
      if (innerDataOptions) {
        setInnerDataOptions(updateInnerDataOptionsSort(innerDataOptions, column));
      }
    },
    [innerDataOptions],
  );

  const sortedTable = useMemo(() => {
    if (!dataTable) {
      return dataTable;
    }
    if (isDataSource(usedDataSet)) {
      return dataTable;
    }
    const columnWithSorting = dataTable.columns.find((c) => c.direction !== 0);
    if (!columnWithSorting) {
      return dataTable;
    }
    return orderBy(dataTable, [columnWithSorting]);
  }, [dataTable, usedDataSet]);

  const paginatedTable = useMemo(() => {
    if (!sortedTable) return undefined;
    // Rows loaded via a DataSource query may start at a non-zero absolute offset
    // (e.g. after jumping to a distant page), so the slice is relative to that.
    const rangeStart = loadedRowRange?.start ?? 0;
    const start = (currentPage - 1) * rowsPerPage - rangeStart;
    return {
      columns: sortedTable.columns,
      rows: sortedTable.rows.slice(start, start + rowsPerPage),
    };
  }, [sortedTable, currentPage, rowsPerPage, loadedRowRange]);

  // Header and row heights the table renders with, reported by the table itself. Only consulted when
  // word wrap is on, since otherwise they are the fixed defaults.
  const [tableLayout, setTableLayout] = useState<TableLayout | undefined>(undefined);
  const onTableLayoutChange = useCallback((layout: TableLayout) => {
    setTableLayout((previous) => (isEqual(previous, layout) ? previous : layout));
  }, []);
  const isWordWrap = !!designOptions.header?.wordWrap || !!designOptions.rows?.wordWrap;
  const wrappedLayout = isWordWrap ? tableLayout : undefined;

  // Derived from the row count and style metrics, plus the measured row heights when word wrap is
  // on — never from a measured container size, which would close a feedback loop with the
  // surrounding DynamicSizeContainer.
  //
  // Without row wrap it is sized for a full page rather than the current page's row count, so
  // paging onto a shorter last page does not resize the widget. This matches Fusion, which emits a
  // height on widget render but not on page change — unless `wordwrap/rows` is on, when it
  // re-measures per page, as the measured `rowHeights` of the current page do here.
  //
  // `undefined` while there is no data yet: the height is unknown, not zero.
  const measuredAutoHeight = useMemo(() => {
    if (!isAutoHeight || !dataTable) {
      return undefined;
    }
    if (isDataTableEmpty(dataTable)) {
      return TABLE_NO_RESULTS_HEIGHT;
    }
    return calcTableContentHeight({
      rowsToFit: Math.min(rowsPerPage, dataTable.rows.length),
      paddingVertical: designOptions.paddingVertical,
      headerHeight: wrappedLayout?.headerHeight,
      rowHeights: wrappedLayout?.rowHeights,
    });
  }, [isAutoHeight, dataTable, rowsPerPage, designOptions.paddingVertical, wrappedLayout]);

  // Height used until the first result arrives. A page of data can only be navigated to if a full
  // page of rows exists for it, so this equals the measured height in every case except a dataset
  // shorter than one page (or an empty one), which settles on the first result.
  const estimatedAutoHeight = useMemo(
    () =>
      isAutoHeight
        ? calcTableContentHeight({
            rowsToFit: rowsPerPage,
            paddingVertical: designOptions.paddingVertical,
          })
        : undefined,
    [isAutoHeight, rowsPerPage, designOptions.paddingVertical],
  );

  // Last measured height, so a reload never falls back to an estimate that differs from what is
  // already on screen (a dataset shorter than one page would otherwise stretch and snap back).
  const [lastMeasuredAutoHeight, setLastMeasuredAutoHeight] = useState(measuredAutoHeight);
  if (measuredAutoHeight !== undefined && measuredAutoHeight !== lastMeasuredAutoHeight) {
    setLastMeasuredAutoHeight(measuredAutoHeight);
  }

  // Must never become `undefined` once auto height is on: `DynamicSizeContainer` then falls back to
  // inheriting its parent's height, and in auto-height mode the parent has no height of its own to
  // inherit — it is being sized by this value — so the whole table collapses. `useTableData`
  // returns `null` for the duration of every query, which makes that the normal loading state.
  const autoHeight = isAutoHeight
    ? measuredAutoHeight ?? lastMeasuredAutoHeight ?? estimatedAutoHeight
    : undefined;

  useEffect(() => {
    if (autoHeight !== undefined) {
      onHeightChange?.(autoHeight);
    }
  }, [autoHeight, onHeightChange]);

  if (!updatedDataOptions) return null;

  return (
    <DynamicSizeContainer
      defaultSize={getChartDefaultSize('table')}
      size={{
        width,
        height: autoHeight ?? height,
      }}
    >
      {(size) => {
        if (!dataTable || !paginatedTable) {
          // Once a query has finished, a later one reloads data the table already showed.
          return (
            <VisualizationLoadingIndicator
              variant={tableManifest.loadingSkeleton}
              phase={loadedRowRange ? 'refresh' : 'initial'}
            />
          );
        }

        if (isDataTableEmpty(dataTable)) {
          return <NoResultsOverlay iconType={'table'} />;
        }

        const pagesCount =
          rowCount !== undefined
            ? Math.max(1, Math.ceil(rowCount / rowsPerPage))
            : Math.ceil(dataTable.rows.length / rowsPerPage);
        const firstRowOnPage = (currentPage - 1) * rowsPerPage + 1;
        const lastRowOnPage = firstRowOnPage + paginatedTable.rows.length - 1;
        const rowsRangeText = t('chart.table.rowsRange', {
          start: firstRowOnPage,
          end: lastRowOnPage,
        });
        const totalRowsText =
          rowCount !== undefined
            ? t('chart.table.totalRows', {
                formattedCount: formatRowCount(rowCount, i18n.language),
              })
            : undefined;
        const { paginationSize, boundaryCount, siblingCount, showTotalRows, showRowsRange } =
          getPaginationFooterLayout({
            width: size.width,
            pagesCount,
            widestRowsRangeText: t('chart.table.rowsRange', {
              start: (pagesCount - 1) * rowsPerPage + 1,
              end: rowCount ?? pagesCount * rowsPerPage,
            }),
            totalRowsText,
          });

        return (
          <div
            className="csdk-table-root"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              backgroundColor: themeSettings.chart.backgroundColor,
            }}
            data-testid="table-root"
            role="region"
            aria-label={t('chart.table.label')}
          >
            <PureTable
              dataTable={paginatedTable}
              dataOptions={updatedDataOptions}
              designOptions={designOptions}
              themeSettings={themeSettings}
              width={size.width}
              height={size.height - PAGINATION_HEIGHT}
              onSortUpdate={onSortUpdate}
              onLayoutChange={onTableLayoutChange}
            />
            {/*
             * Three equal-sided columns keep the control centred whichever labels end up rendered.
             * The footer's height is fixed, so it clips: every child is pinned to a single line and
             * `getPaginationFooterLayout` drops whatever no longer fits.
             */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'minmax(0, 1fr) auto minmax(0, 1fr)',
                width: '100%',
                alignItems: 'center',
                height: PAGINATION_HEIGHT,
                paddingInline: PAGINATION_FOOTER_PADDING,
                boxSizing: 'border-box',
                overflow: 'hidden',
              }}
            >
              <div style={{ justifySelf: 'start', minWidth: 0, overflow: 'hidden' }}>
                {showTotalRows && (
                  <span
                    data-testid="table-total-rows"
                    style={{
                      whiteSpace: 'nowrap',
                      color: themeSettings.chart.secondaryTextColor,
                      fontFamily: themeSettings.typography.fontFamily,
                      fontSize: TOTAL_ROWS_FONT_SIZE,
                    }}
                  >
                    {totalRowsText}
                  </span>
                )}
              </div>
              <Pagination
                page={currentPage}
                count={pagesCount}
                size={paginationSize}
                boundaryCount={boundaryCount}
                siblingCount={siblingCount}
                onChange={(event, page) => onPageChange(page)}
                sx={getCustomPaginationStyles(themeSettings)}
              />
              <div style={{ justifySelf: 'end', minWidth: 0, overflow: 'hidden' }}>
                {showRowsRange && (
                  <span
                    data-testid="table-pagination-rows-range"
                    style={{
                      whiteSpace: 'nowrap',
                      color: themeSettings.typography.primaryTextColor,
                      fontSize: ROWS_RANGE_FONT_SIZE,
                    }}
                  >
                    {rowsRangeText}
                  </span>
                )}
              </div>
            </div>
          </div>
        );
      }}
    </DynamicSizeContainer>
  );
};
