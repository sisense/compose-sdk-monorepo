import { useCallback, useMemo } from 'react';

import type { Attribute, Measure } from '@sisense/sdk-data';

import { getTranslatedDataOptions } from '@/domains/visualizations/components/chart/helpers/use-translated-data-options.js';
import { translateTableDataOptions } from '@/domains/visualizations/core/chart-data-options/translate-data-options.js';
import type { TableDataOptions } from '@/domains/visualizations/core/chart-data-options/types';
import {
  isDerivedResultColumn,
  isMeasureColumn,
  translateColumnToAttribute,
} from '@/domains/visualizations/core/chart-data-options/utils.js';
import { isTable } from '@/domains/visualizations/core/chart-options-processor/translations/types.js';
import {
  mapAttributesForExcelExport,
  mapMeasureColumnsForExcelExport,
  mapMeasuresForExcelExport,
} from '@/domains/widgets/helpers/export-map-dimensions-measures.js';
import { useExcelQueryFileLoader } from '@/domains/widgets/hooks/use-excel-query-file-loader.js';
import { useWithExcelDownloadMenuItem } from '@/domains/widgets/hooks/use-with-excel-download-menu-item.js';
import type { WidgetContainer } from '@/domains/widgets/shared/widget-container/widget-container.js';
import type { WidgetHeaderConfig } from '@/domains/widgets/shared/widget-header/types.js';
import { isBuiltInChartKey } from '@/domains/widgets/widget-identity';

import type { ChartWidgetProps } from './types.js';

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
 * Input of {@link useChartWidgetExcelDownload}: the chart widget props the Excel query needs, plus
 * the header config to extend.
 */
export type UseChartWidgetExcelDownloadParams = Pick<
  ChartWidgetProps,
  'title' | 'dataOptions' | 'chartType' | 'config' | 'dataSource' | 'filters' | 'id'
> & {
  baseHeaderConfig: WidgetHeaderConfig;
};

/**
 * Result of {@link useChartWidgetExcelDownload}.
 */
export type UseChartWidgetExcelDownloadResult = {
  headerConfig: WidgetHeaderConfig;
};

/**
 * Enhances a chart widget header with Excel download menu items.
 * Excel menu is shown only when the widget/dashboard allows download.
 * **Repeat rows** sets `mergeRows: false`; **Merge rows** sets `mergeRows: true`.
 *
 * @param props - Chart data/config plus `baseHeaderConfig`. `id` is optional; when present it is forwarded as `widgetId` without validation.
 * @returns Header config for {@link WidgetContainer}.
 */
export function useChartWidgetExcelDownload(
  props: UseChartWidgetExcelDownloadParams,
): UseChartWidgetExcelDownloadResult {
  const { chartType, dataOptions, dataSource, title, config, baseHeaderConfig, id, filters } =
    props;
  const excelLoader = useExcelQueryFileLoader();
  const downloadExcelRequested = !!config?.actions?.downloadExcel?.enabled;

  const excelQueryParams = useMemo(() => {
    if (!downloadExcelRequested) {
      return {
        dataSource,
        dimensions: [] as Attribute[],
        measures: [] as Measure[],
        ungroup: false,
        filename: title ? `${title}.xlsx` : undefined,
        widgetType: chartType,
        widgetId: id,
        widgetTitle: title ?? '',
      };
    }

    const isTableWidget = isTable(chartType);
    const { attributes, measures } = isTableWidget
      ? (() => {
          const translated = translateTableDataOptions(dataOptions as TableDataOptions);
          const tableAttributes: Attribute[] = [];
          const tableMeasureColumns = [];
          for (const column of translated.columns) {
            if (isDerivedResultColumn(column)) {
              continue;
            }
            if (isMeasureColumn(column)) {
              tableMeasureColumns.push(column);
            } else {
              tableAttributes.push(translateColumnToAttribute(column));
            }
          }
          return {
            attributes: mapAttributesForExcelExport(tableAttributes),
            measures: mapMeasureColumnsForExcelExport(tableMeasureColumns),
          };
        })()
      : chartExportColumns(chartType, dataOptions);

    return {
      dataSource,
      dimensions: mapAttributesForExcelExport(attributes),
      measures: isTableWidget ? measures : mapMeasuresForExcelExport(measures),
      ungroup: false,
      filename: title ? `${title}.xlsx` : undefined,
      widgetType: chartType,
      widgetId: id,
      widgetTitle: title ?? '',
    };
  }, [chartType, dataOptions, dataSource, downloadExcelRequested, id, title]);

  const isChartWidgetAllowExcelDownload =
    excelQueryParams.dimensions.length > 0 || excelQueryParams.measures.length > 0;
  const isExcelDownloadEnabled =
    !!config?.actions?.downloadExcel?.enabled && isChartWidgetAllowExcelDownload;

  const onDownloadExcel = useCallback(
    (mergeRows: boolean) => {
      if (!isExcelDownloadEnabled || !isChartWidgetAllowExcelDownload) {
        return;
      }
      void excelLoader.execute({ ...excelQueryParams, mergeRows, filters });
    },
    [
      excelLoader,
      excelQueryParams,
      filters,
      isChartWidgetAllowExcelDownload,
      isExcelDownloadEnabled,
    ],
  );

  const headerConfig = useWithExcelDownloadMenuItem({
    baseHeaderConfig,
    enabled: isExcelDownloadEnabled,
    onDownloadExcel,
  });

  return { headerConfig };
}
