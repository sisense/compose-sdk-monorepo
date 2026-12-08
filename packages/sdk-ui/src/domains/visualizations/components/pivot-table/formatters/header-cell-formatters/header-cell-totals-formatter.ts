import type { TFunction } from '@sisense/sdk-common';
import { PanelType, UserType } from '@sisense/sdk-pivot-query-client';
import type { PivotTreeNode } from '@sisense/sdk-pivot-ui';

import type { PivotTableDataOptions } from '@/domains/visualizations/core/chart-data-options/types';

/**
 * Creates the pivot header-cell formatter that labels the total headers.
 *
 * The returned formatter mutates the cell: a subtotal header gets the translated
 * `pivotTable.subTotal` text around its own content, and a grand-total header gets the translated
 * `pivotTable.grandTotal` label (row grand totals always, column grand totals only below the top
 * level). When the pivot has a single value and no columns, the row grand total shows that
 * measure's name instead.
 *
 * @param dataOptions - The pivot data options, used for the single-measure grand-total label.
 * @param translate - The translation function for the total labels.
 * @returns A header-cell formatter, run on the data service's cell-format event.
 */
export function createHeaderCellTotalsFormatter(
  dataOptions: PivotTableDataOptions,
  translate: TFunction,
) {
  return (cell: PivotTreeNode) => {
    if (cell.userType === UserType.SUB_TOTAL) {
      cell.content = translate('pivotTable.subTotal', {
        value: cell.content ?? '',
        interpolation: { escapeValue: false },
      });
    }

    if (cell.userType === UserType.GRAND_TOTAL) {
      if (cell.metadataType === PanelType.ROWS) {
        cell.content = translate('pivotTable.grandTotal');
        if (dataOptions.values?.length === 1 && !dataOptions.columns?.length) {
          const [value] = dataOptions.values;
          const column = 'column' in value ? value.column : value;
          cell.content = column.name ?? cell.content;
        }
      }
      if (cell.metadataType === PanelType.COLUMNS && cell.parent) {
        cell.content = translate('pivotTable.grandTotal');
      }
    }
  };
}
