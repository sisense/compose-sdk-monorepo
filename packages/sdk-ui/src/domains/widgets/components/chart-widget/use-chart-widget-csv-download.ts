import { useMemo } from 'react';

import type { Attribute, Measure } from '@sisense/sdk-data';
import { isLevelAttribute } from '@sisense/sdk-data';

import { getTranslatedDataOptions } from '@/domains/visualizations/components/chart/helpers/use-translated-data-options.js';
import { getTableAttributesAndMeasures } from '@/domains/visualizations/components/table/hooks/use-table-data.js';
import { hasAdvancedAnalyticsMeasure } from '@/domains/visualizations/core/chart-data-options/apply-styled-options-to-query.js';
import { translateTableDataOptions } from '@/domains/visualizations/core/chart-data-options/translate-data-options.js';
import type { TableDataOptions } from '@/domains/visualizations/core/chart-data-options/types';
import { isTable } from '@/domains/visualizations/core/chart-options-processor/translations/types.js';
import { mapMeasuresForCsvExport } from '@/domains/widgets/helpers/export-map-dimensions-measures.js';
import { useCsvQueryFileLoader } from '@/domains/widgets/hooks/use-csv-query-file-loader.js';
import { useWithCsvDownloadMenuItem } from '@/domains/widgets/hooks/use-with-csv-download-menu-item.js';
import type { WidgetContainer } from '@/domains/widgets/shared/widget-container/widget-container.js';
import type { WidgetHeaderConfig } from '@/domains/widgets/shared/widget-header/types.js';
import { isBuiltInChartKey } from '@/domains/widgets/widget-identity';

import type { ChartWidgetProps } from './types.js';

const DEFAULT_DATE_FORMAT = 'YYYY-MM-DD HH:mm:ss.S';

/** No columns to export, for a widget whose chart type names no chart. */
const NO_EXPORT_COLUMNS: { attributes: Attribute[]; measures: Measure[] } = {
  attributes: [],
  measures: [],
};

/**
 * The attributes and measures an export of a non-table chart widget queries.
 *
 * A chart type that names no built-in chart — an unknown string, or a built-in key of another
 * family — has no translation, and asking for one throws `errors.unexpectedChartType`. That throw
 * would happen while the host renders, so the error boundary would replace the whole widget before
 * the host could render the unsupported widget box it resolved for such a type. There is nothing to
 * export for a widget that cannot render, so the columns are empty instead. The download menu item
 * then switches itself off, which is intended: a widget with no body offers no download.
 *
 * @param chartType - The widget's chart type, from a possibly untyped caller.
 * @param dataOptions - The widget's data options.
 * @returns The columns to export; none when the chart type names no chart.
 */
const chartExportColumns = (
  chartType: ChartWidgetProps['chartType'],
  dataOptions: ChartWidgetProps['dataOptions'],
): { attributes: Attribute[]; measures: Measure[] } =>
  isBuiltInChartKey(chartType)
    ? getTranslatedDataOptions(dataOptions, chartType)
    : NO_EXPORT_COLUMNS;

/**
 * Input of {@link useChartWidgetCsvDownload}: the chart widget props the CSV query needs, plus the
 * header config to extend.
 */
export type UseChartWidgetCsvDownloadParams = Pick<
  ChartWidgetProps,
  'title' | 'dataOptions' | 'chartType' | 'filters' | 'highlights' | 'config' | 'dataSource'
> & {
  /** Base header config. */
  baseHeaderConfig: WidgetHeaderConfig;
};

/**
 * Result of {@link useChartWidgetCsvDownload}.
 */
export type UseChartWidgetCsvDownloadResult = {
  headerConfig: WidgetHeaderConfig;
};

/**
 * Enhances a chart widget's header with CSV download capabilities:
 * - Adds the "Download → CSV File" header menu item.
 * - Executes the CSV query and downloads the result as a CSV file.
 *
 * @param props - Chart widget props and base header config.
 * @returns Header config for {@link WidgetContainer}.
 */
export function useChartWidgetCsvDownload(
  props: UseChartWidgetCsvDownloadParams,
): UseChartWidgetCsvDownloadResult {
  const {
    chartType,
    dataOptions,
    dataSource,
    filters,
    highlights,
    title,
    config,
    baseHeaderConfig,
  } = props;
  const csvLoader = useCsvQueryFileLoader();

  const csvQueryParams = useMemo(() => {
    const isTableWidget = isTable(chartType);
    const { attributes, measures } = isTableWidget
      ? getTableAttributesAndMeasures(translateTableDataOptions(dataOptions as TableDataOptions))
      : chartExportColumns(chartType, dataOptions);

    const attributesWithUnformattedDates = attributes.map((attribute) => {
      // A date column or a datetime calculated dimension at a date level
      if (isLevelAttribute(attribute)) {
        return attribute.format(DEFAULT_DATE_FORMAT);
      }
      return attribute;
    });

    return {
      dataSource,
      dimensions: attributesWithUnformattedDates,
      measures: mapMeasuresForCsvExport(measures),
      filters,
      highlights,
      ungroup: isTableWidget && !hasAdvancedAnalyticsMeasure(measures),
      filename: title ? `${title}.csv` : undefined,
    };
  }, [chartType, dataOptions, dataSource, filters, highlights, title]);

  const isChartWidgetAllowCsvDownload =
    csvQueryParams.dimensions.length > 0 || csvQueryParams.measures.length > 0;
  const isCsvDownloadEnabled =
    !!config?.actions?.downloadCsv?.enabled && isChartWidgetAllowCsvDownload;

  const headerConfig = useWithCsvDownloadMenuItem({
    baseHeaderConfig,
    enabled: isCsvDownloadEnabled,
    onClick: () => isChartWidgetAllowCsvDownload && csvLoader.execute(csvQueryParams),
  });

  return { headerConfig };
}
