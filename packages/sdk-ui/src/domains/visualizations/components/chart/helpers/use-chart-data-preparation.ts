import { useMemo } from 'react';

import type { Attribute, Data, DataSource, Measure } from '@sisense/sdk-data';
import { isDataSource } from '@sisense/sdk-data';

import type { ChartDataOptionsInternal } from '@/domains/visualizations/core/chart-data-options/types.js';
import type { DataColumnNamesMapping } from '@/domains/visualizations/core/chart-data-options/validate-data-options/index.js';
import { createDataTableFromData } from '@/domains/visualizations/core/chart-data-processor/table-creators.js';
import type { DataTable } from '@/domains/visualizations/core/chart-data-processor/table-processor.js';
import { chartDataService as legacyChartDataService } from '@/domains/visualizations/core/chart-data/chart-data-service.js';
import { filterAndAggregateChartData } from '@/domains/visualizations/core/chart-data/filter-and-aggregate-chart-data.js';
import type { ChartData } from '@/domains/visualizations/core/chart-data/types.js';
import { useSisenseContext } from '@/infra/contexts/sisense-context/sisense-context.js';
import { TranslatableError } from '@/infra/translation/translatable-error';
import type { ChartType } from '@/types';

import { isData } from '../components/regular-chart/regular-chart.js';
import type { ChartBuilder } from '../restructured-charts/types.js';

type UseChartDataPreparationProps = {
  dataSet: DataSource | Data | undefined;
  data: Data;
  chartDataOptions: ChartDataOptionsInternal;
  chartType: ChartType;
  /**
   * Builder of the chart type, as the chart body of that type closes over it, or `undefined` for a
   * chart type that has none. This hook resolves no builder of its own. Required, so a caller that
   * forgets the builder does not compile and silently fall back to the legacy path.
   */
  chartBuilder: ChartBuilder | undefined;
  /** Indicates if the chart is a forecast or trend chart for temporal routing between legacy and restructured charts processing. */
  isForecastOrTrendChart: boolean;
  attributes: Attribute[];
  measures: Measure[];
  dataColumnNamesMapping: DataColumnNamesMapping;
  onDataReady?: (data: Data) => Data;
};

/**
 * Turns loaded data into the chart data the renderer draws.
 *
 * It runs `onDataReady` on the data first, then builds a data table from it. Explicit `Data` (not
 * a data source) is grouped by the chart's attributes and its measures are aggregated; it is not
 * filtered. The table is then converted for the chart type.
 *
 * @param props - The data set, the loaded data and the data options it was loaded for, the chart
 *   type and the builder of its chart type (handed in, never resolved here), the attributes and
 *   measures, and `onDataReady`.
 * @returns The chart data, or `null` while there is no data.
 * @throws When `onDataReady` returns something that is not `Data`.
 */
export function useChartDataPreparation(props: UseChartDataPreparationProps): ChartData | null {
  const {
    dataSet,
    data,
    chartDataOptions,
    chartType,
    chartBuilder,
    isForecastOrTrendChart,
    attributes,
    measures,
    dataColumnNamesMapping,
    onDataReady,
  } = props;
  const { app } = useSisenseContext();
  const defaultNumberFormattingEnabled =
    app?.settings?.chartConfig?.defaultNumberFormatting?.enabled ?? true;

  return useMemo((): ChartData | null => {
    if (!data || !chartDataOptions) {
      return null;
    }
    let customizedData: Data | undefined;
    if (onDataReady) {
      customizedData = onDataReady(data);
      if (!isData(customizedData)) {
        throw new TranslatableError('errors.incorrectOnDataReadyHandler');
      }
    }
    const dataToProcess = customizedData || data;
    let dataTable = createDataTableFromData(dataToProcess);

    if (!isDataSource(dataSet)) {
      dataTable = filterAndAggregateChartData(
        dataTable,
        attributes,
        measures,
        dataColumnNamesMapping,
      );
    }

    return getChartData(
      chartBuilder,
      chartType,
      chartDataOptions,
      dataTable,
      isForecastOrTrendChart,
      defaultNumberFormattingEnabled,
    );
    // `chartDataOptions` must be a dependency of its own: on explicit `Data` the date-format pass
    // hands back the very same object when it has nothing to format, so `data` alone never changes
    // identity when only the options do. Callers pass the options that `useSyncedData` updates
    // together with `data`, which keeps the query path to one recomputation per load.
    // `attributes`/`measures`/`dataColumnNamesMapping` are derived from those same options and are
    // deliberately left out so a single options change doesn't recompute several times.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    data,
    chartDataOptions,
    onDataReady,
    chartType,
    chartBuilder,
    isForecastOrTrendChart,
    defaultNumberFormattingEnabled,
  ]);
}

function getChartData(
  chartBuilder: ChartBuilder | undefined,
  chartType: ChartType,
  chartDataOptions: ChartDataOptionsInternal,
  dataTable: DataTable,
  isForecastOrTrendChart = false,
  defaultNumberFormattingEnabled = true,
): ChartData {
  if (chartBuilder && !isForecastOrTrendChart) {
    if (chartBuilder.dataOptions.isCorrectDataOptionsInternal(chartDataOptions)) {
      return chartBuilder.data.getChartData(chartDataOptions, dataTable, {
        defaultNumberFormattingEnabled,
      });
    }
    throw new Error('Incorrect internal data options for restructured chart');
  }
  return legacyChartDataService(
    chartType,
    chartDataOptions,
    dataTable,
    defaultNumberFormattingEnabled,
  );
}
