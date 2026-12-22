import type {
  Attribute,
  Measure,
  MetadataItem,
  MetadataItemJaql,
  PivotAttribute,
  PivotMeasure,
  PivotRowsSort,
  SortDirection,
} from '@sisense/sdk-data';

/**
 * Represents statistics about a pivot table metadata.
 */
export type PivotMetadataStats = {
  rowsCount: number;
  columnsCount: number;
  measuresCount: number;
};

/**
 * Calculates statistics about the pivot table metadata.
 *
 * @param rowsAttributes - The attributes placed on the pivot rows.
 * @param columnsAttributes - The attributes placed on the pivot columns.
 * @param measures - The measures placed on the pivot values.
 * @returns The number of rows, columns and measures, used to compute JAQL field indexes.
 */
export function getPivotMetadataStats(
  rowsAttributes: (Attribute | PivotAttribute)[],
  columnsAttributes: (Attribute | PivotAttribute)[],
  measures: (Measure | PivotMeasure)[],
): PivotMetadataStats {
  return {
    rowsCount: rowsAttributes.length,
    columnsCount: columnsAttributes.length,
    measuresCount: measures.length,
  };
}

/**
 * Converts sort direction to JAQL sort direction.
 *
 * @param direction - The SDK sort direction.
 * @returns `'asc'` for `sortAsc`, `'desc'` for `sortDesc`, and `'none'` for any other value.
 */
export function convertSortDirectionToJaqlSort(direction: SortDirection) {
  switch (direction) {
    case 'sortAsc':
      return 'asc';
    case 'sortDesc':
      return 'desc';
    default:
      return 'none';
  }
}

/**
 * Prepares JAQL sort options for pivot table row.
 *
 * @param sort - The sort configuration of the row, optionally sorting by a measure (`valuesIndex`)
 * and a columns members path.
 * @param rowIndex - The zero-based index of the row attribute in the pivot rows.
 * @param metadataStats - The pivot rows, columns and measures counts, used to compute field
 * indexes.
 * @returns The JAQL `sort` direction and the `sortDetails` object for the row metadata item.
 */
export function preparePivotRowJaqlSortOptions(
  sort: PivotRowsSort,
  rowIndex: number,
  metadataStats: PivotMetadataStats,
) {
  const sortDirection = convertSortDirectionToJaqlSort(sort.direction);
  const isLastRow = rowIndex === metadataStats.rowsCount - 1;
  const sortDetails: MetadataItemJaql['sortDetails'] = {
    dir: sortDirection,
    initialized: true,
    // A `valuesIndex` key holding `undefined` gives `NaN`, as adding `undefined` always has.
    field:
      sort.by && 'valuesIndex' in sort.by
        ? metadataStats.rowsCount + metadataStats.columnsCount + (sort.by.valuesIndex ?? NaN)
        : rowIndex,
  };

  if (isLastRow) {
    sortDetails.sortingLastDimension = true;
  }

  if (sort.by?.columnsMembersPath?.length) {
    sortDetails.measurePath = sort.by.columnsMembersPath.reduce(
      (path, columnMember, columnIndex) => ({
        ...path,
        [metadataStats.rowsCount + columnIndex]: columnMember,
      }),
      {},
    );
  } else if (metadataStats.rowsCount > 1 && !isLastRow && sort.by && 'valuesIndex' in sort.by) {
    // Emit `measurePath` (even as an empty object when there are no pivot columns) ONLY for a
    // multi-row by-measure sort on a NON-last row. The Sisense backend uses the presence of this
    // field to recognise a by-measure sort: when it is absent the server may ignore the sort
    // direction for row dimensions, producing incorrect ordering.
    //
    // It must NOT be set otherwise, because Fusion omits it and the backend mis-handles its
    // unexpected presence:
    //  - by-dimension sorts (no `valuesIndex`): the backend treats the sort as by-measure,
    //    mis-anchors the empty path and drops the measure column.
    //  - by-measure sorts on the LAST row: that sort is normalised onto the target measure, where an
    //    empty `measurePath` makes the backend sort by the FIRST measure instead of the selected one
    //    when several measures are present.
    sortDetails.measurePath = {};
  }

  return {
    sort: sortDirection,
    sortDetails,
  };
}

/**
 * Normalizes sorting for the last row of the pivot table.
 *
 * According to the existing pivot JAQL structure, the sorting configuration of the last row
 * should be located inside the target measure metadata in some cases.
 * This function moves the sorting configuration from the last row metadata to the target measure metadata
 * if it actually related to that measure.
 *
 * Mutates the `metadata` items in place and returns nothing.
 *
 * @param metadata - The pivot query metadata items, rows first, then columns, then measures.
 * @param metadataStats - The pivot rows, columns and measures counts.
 */
export function normalizeLastRowSorting(
  metadata: MetadataItem[],
  metadataStats: PivotMetadataStats,
) {
  if (metadataStats.rowsCount === 0) {
    return;
  }

  const lastRowIndex = metadataStats.rowsCount - 1;
  const lastRowMetadata = metadata[lastRowIndex];
  const { sortDetails, sort, ...jaqlWithoutSortOptions } = lastRowMetadata.jaql;

  const sortField = sortDetails?.field;

  const isSortedByMeasure =
    sortDetails &&
    sortField !== undefined &&
    sortField !== lastRowIndex &&
    sortField < metadata.length;

  if (isSortedByMeasure) {
    const targetMeasureMetadata = metadata[sortField];
    targetMeasureMetadata.jaql.sortDetails = sortDetails;
    targetMeasureMetadata.jaql.sort = sort;
    lastRowMetadata.jaql = jaqlWithoutSortOptions;
  }
}
