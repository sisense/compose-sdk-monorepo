import type { TableDesignOptions } from '@/domains/visualizations/core/chart-options-processor/translations/design-options';
import type { TableStyleOptions } from '@/types';

/**
 * Picks the table's design options (padding, header, rows, columns and borders) out of its public
 * style options. Sizing and paging options are left out: the table component reads those itself.
 *
 * @param styleOptions - The table style options.
 * @returns The design options the pure table renders with.
 */
export const translateTableStyleOptionsToDesignOptions = (
  styleOptions: TableStyleOptions,
): TableDesignOptions => {
  return {
    paddingVertical: styleOptions.paddingVertical,
    paddingHorizontal: styleOptions.paddingHorizontal,
    header: styleOptions.header,
    rows: styleOptions.rows,
    columns: styleOptions.columns,
    borders: styleOptions.borders,
  };
};
