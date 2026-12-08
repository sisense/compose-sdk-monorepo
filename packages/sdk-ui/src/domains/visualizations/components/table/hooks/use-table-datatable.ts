import { useMemo } from 'react';

import type { Data } from '@sisense/sdk-data';

import { useSisenseContext } from '../../../../../infra/contexts/sisense-context/sisense-context';
import { applyDateFormats } from '../../../../query-execution/core/query-result-date-formatting';
import type { TableDataOptionsInternal } from '../../../core/chart-data-options/types';
import type { DataColumnNamesMapping } from '../../../core/chart-data-options/validate-data-options';
import { validateDataOptionsAgainstData } from '../../../core/chart-data-options/validate-data-options';
import { createDataTableFromData } from '../../../core/chart-data-processor/table-creators';
import { filterAndAggregateChartData } from '../../../core/chart-data/filter-and-aggregate-chart-data';
import { tableData } from '../../../core/chart-data/table-data';
import { getTableAttributesAndMeasures } from './use-table-data';

type UseTableDataTableProps = {
  data: null | Data;
  innerDataOptions: TableDataOptionsInternal | null;
  dataColumnNamesMapping: DataColumnNamesMapping;
  needToAggregate?: boolean;
};

/**
 * Turns the loaded table data into the data table the table renders: dates formatted to the app's
 * locale, columns checked against the data options (throws when one is missing), optionally
 * filtered and aggregated in memory, then reduced to the data options' columns in their order and
 * sorted by them.
 *
 * @param props - The loaded data, the internal table data options and their column names mapping,
 *   and whether to aggregate the rows in memory (default `false`).
 * @returns The data table to render, or `null` while there is no data or no data options.
 */
export const useTableDataTable = (props: UseTableDataTableProps) => {
  const { data, innerDataOptions, dataColumnNamesMapping, needToAggregate = false } = props;
  const { app } = useSisenseContext();
  return useMemo(() => {
    if (!data || !innerDataOptions) return null;

    let table = createDataTableFromData(
      applyDateFormats(data, innerDataOptions, app?.settings.locale, app?.settings.dateConfig),
    );
    const { attributes, measures } = getTableAttributesAndMeasures(innerDataOptions);

    validateDataOptionsAgainstData(table, attributes, measures, dataColumnNamesMapping);

    if (needToAggregate) {
      table = filterAndAggregateChartData(table, attributes, measures, dataColumnNamesMapping);
    }

    return tableData(innerDataOptions, table);
  }, [data, innerDataOptions, needToAggregate, dataColumnNamesMapping, app]);
};
