import type {
  ChartDataOptions,
  PivotTableDataOptions,
  TableDataOptions,
} from '@/domains/visualizations/core/chart-data-options/types.js';
import type { DynamicChartType } from '@/domains/visualizations/core/chart-options-processor/translations/types.js';

/** Data options of any widget type: chart, table or pivot table. */
export type WidgetDataOptions = ChartDataOptions | TableDataOptions | PivotTableDataOptions;

/**
 * Returns the default data options for a widget type.
 *
 * The result is partial: many data option shapes have required fields that the caller provides.
 *
 * @param chartType - The chart type, or `'pivot'` / `'pivot2'` for a pivot table.
 * @returns The default data options for that type.
 */
export function getWidgetTypeDefaultDataOptions(
  chartType: DynamicChartType | 'pivot' | 'pivot2',
): Partial<WidgetDataOptions> {
  switch (chartType) {
    // Cartesian family
    case 'line':
    case 'area':
    case 'bar':
    case 'column':
    case 'polar':
      return { category: [], value: [], breakBy: [] };

    // Categorical family
    case 'pie':
    case 'funnel':
    case 'treemap':
    case 'sunburst':
      return { category: [], value: [] };

    // Scatter
    case 'scatter':
      return {};

    // Indicator
    case 'indicator':
      return {};

    // Range (AreaRange)
    case 'arearange':
      return { category: [], value: [], breakBy: [] };

    // Boxplot (both variants require non-empty fields, keep defaults empty)
    case 'boxplot':
      return {};

    // Geo charts
    case 'areamap':
      // 'geo' is required in AreamapChartDataOptions. Leave defaults empty as a Partial.
      return {};
    case 'scattermap':
      return { geo: [] };

    // Tabular
    case 'table':
      return { columns: [] };
    case 'pivot':
    case 'pivot2':
      return {};

    // Image and others without data options
    case 'image':
    default:
      return {};
  }
}
