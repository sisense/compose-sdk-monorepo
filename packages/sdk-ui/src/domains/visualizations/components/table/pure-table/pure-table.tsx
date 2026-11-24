import { useLayoutEffect, useMemo, useRef } from 'react';

import { useSisenseContext } from '@/infra/contexts/sisense-context/sisense-context.js';

import { DataTableWrapper } from './data-table-wrapper.js';
import { formatNumbers } from './helpers/format-numbers.js';
import styles from './styles/table-chart.module.scss';
import type { TableProps } from './types.js';

/**
 * PureTable Component. Table without any data fetch or aggregation logic.
 *
 * @param props - See {@link TableProps}.
 * @returns Pure Table component.
 */
export const PureTable = (props: TableProps) => {
  const {
    dataTable,
    dataOptions,
    designOptions = {},
    onSortUpdate,
    themeSettings,
    width = 400,
    height = 500,
    onLayoutChange,
  } = props;
  const { app } = useSisenseContext();
  const defaultNumberFormattingEnabled =
    app?.settings?.chartConfig?.defaultNumberFormatting?.enabled ?? true;

  const listRef = useRef<HTMLDivElement>(null);
  const loadedTable = useRef(dataTable);

  const formattedTable = useMemo(
    () => formatNumbers(dataTable, dataOptions, defaultNumberFormattingEnabled),
    [dataTable, dataOptions, defaultNumberFormattingEnabled],
  );

  useLayoutEffect(() => {
    loadedTable.current = dataTable;
  }, [dataTable]);

  const customStyles = useMemo(
    () => ({
      sortIcon: 'caret' as const,
      showFieldTypeIcon: false,
      ...designOptions,
    }),
    [designOptions],
  );

  return (
    <div className={styles.component} ref={listRef}>
      <DataTableWrapper
        dataTable={formattedTable}
        dataOptions={dataOptions}
        onSortUpdate={onSortUpdate}
        height={height}
        width={width}
        customStyles={customStyles}
        themeSettings={themeSettings}
        onLayoutChange={onLayoutChange}
      />
    </div>
  );
};
