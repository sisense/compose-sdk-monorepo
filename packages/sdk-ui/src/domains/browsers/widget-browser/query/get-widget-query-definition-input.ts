import type { ExecuteQueryParams } from '@/domains/query-execution/types';
import { getTranslatedDataOptions } from '@/domains/visualizations/components/chart/helpers/use-translated-data-options.js';
import { getTableAttributesAndMeasures } from '@/domains/visualizations/components/table/hooks/use-table-data';
import {
  translatePivotTableDataOptions,
  translateTableDataOptions,
} from '@/domains/visualizations/core/chart-data-options/translate-data-options';
import {
  translateColumnToAttribute,
  translateColumnToMeasure,
} from '@/domains/visualizations/core/chart-data-options/utils';

import type { WidgetBrowserItemProps } from '../types';

/**
 * Maps a browser item to query params, throwing when its data options are invalid.
 *
 * @param item - Browser item.
 * @returns Query params, or `undefined` for widgets without a query.
 */
const toQueryParams = (item: WidgetBrowserItemProps): ExecuteQueryParams | undefined => {
  if (item.widgetType === 'chart') {
    const { dataOptions, chartType, filters } = item;
    if (chartType === 'table' && 'columns' in dataOptions) {
      const { attributes: dimensions, measures } = getTableAttributesAndMeasures(
        translateTableDataOptions(dataOptions),
      );
      return { dimensions, measures, filters };
    }
    const { attributes: dimensions, measures } = getTranslatedDataOptions(dataOptions, chartType);
    return { dimensions, measures, filters };
  }

  if (item.widgetType === 'pivot') {
    const {
      rows = [],
      columns = [],
      values = [],
    } = translatePivotTableDataOptions(item.dataOptions);
    return {
      dimensions: [...rows, ...columns].map(translateColumnToAttribute),
      measures: values.map(translateColumnToMeasure),
      filters: item.filters,
    };
  }

  return undefined;
};

/**
 * Derives the query a browser card shows as pills.
 *
 * Chart and table widgets map through their data options; pivot widgets list rows and columns as
 * dimensions and values as measures. Other widget types have no query.
 *
 * @param item - Browser item.
 * @returns Query params for `QueryDefinition`, or `undefined` when the widget has no query or its
 * data options are invalid. An invalid widget reports its own error in the preview, so the pills
 * just stay out instead of failing the whole browser.
 */
export const getWidgetQueryDefinitionInput = (
  item: WidgetBrowserItemProps,
): ExecuteQueryParams | undefined => {
  try {
    return toQueryParams(item);
  } catch {
    return undefined;
  }
};
