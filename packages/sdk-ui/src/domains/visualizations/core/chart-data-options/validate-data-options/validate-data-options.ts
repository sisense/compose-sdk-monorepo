import type { Attribute, Data, Filter, Measure } from '@sisense/sdk-data';
import { merge } from 'ts-deepmerge';

import { TranslatableError } from '../../../../../infra/translation/translatable-error';
import type { ChartType } from '../../../../../types';
import type { DataTable } from '../../chart-data-processor/table-processor';
import type {
  CategoricalChartDataOptions,
  CategoricalChartDataOptionsInternal,
  ChartDataOptions,
  ChartDataOptionsInternal,
} from '../types';
import { validateCategoricalChartDataOptions } from './validate-categorical-data-options';

/**
 * Maps each unique measure alias (`$measure<index>_<name>`) back to the measure's original name.
 */
export type DataColumnNamesMapping = Record<string, string>;

const getMeasurePrefix = (id: number): string => `$measure${id}_`;

/**
 * Generates and applies unique data column names and creates a mapping of new names to original names.
 *
 * @param measures - An array of Value objects representing measures.
 * @returns - The mapping of unique names to original names.
 */
export const generateUniqueDataColumnsNames = (measures: Measure[]): DataColumnNamesMapping => {
  const dataColumnNamesMapping: DataColumnNamesMapping = {};

  measures.forEach((measure, index) => {
    const originalName = measure.name;
    const uniqueName = `${getMeasurePrefix(index)}${originalName}`;

    measure.name = uniqueName;
    dataColumnNamesMapping[uniqueName] = originalName;
  });

  return dataColumnNamesMapping;
};

/**
 * Pure variant of {@link generateUniqueDataColumnsNames}: returns a fresh array of
 * measure clones whose `name` is the unique alias, alongside the mapping. The
 * input measures are not mutated.
 *
 * @param measures - The measures to alias, in query order.
 * @returns The renamed measure clones, and the mapping of aliases to original names.
 */
export const applyUniqueDataColumnsNames = (
  measures: Measure[],
): { measures: Measure[]; mapping: DataColumnNamesMapping } => {
  const mapping: DataColumnNamesMapping = {};

  const renamedMeasures = measures.map((measure, index) => {
    const originalName = measure.name;
    const uniqueName = `${getMeasurePrefix(index)}${originalName}`;
    mapping[uniqueName] = originalName;
    return Object.assign(Object.create(measure as object), { name: uniqueName }) as Measure;
  });

  return { measures: renamedMeasures, mapping };
};

/**
 * Applies default chart data options based on input chart type.
 *
 * For a funnel with a category and no sort on the category or the first value, the first value
 * is sorted descending, on a copy; every other input is returned as is.
 *
 * @param chartDataOptions - Internal data options.
 * @param chartType - The chart type the options are for.
 * @returns The options with their defaults applied.
 */
export const applyDefaultChartDataOptions = (
  chartDataOptions: ChartDataOptionsInternal,
  chartType: ChartType,
): ChartDataOptionsInternal => {
  if (chartType === 'funnel') {
    const updatedOptions = merge(chartDataOptions) as CategoricalChartDataOptionsInternal;
    // apply descending sort to the value if no sort is specified
    if (
      updatedOptions.breakBy.length > 0 &&
      updatedOptions.breakBy[0].sortType === undefined &&
      updatedOptions.y.length > 0 &&
      updatedOptions.y[0].sortType === undefined
    ) {
      updatedOptions.y[0].sortType = 'sortDesc';
      return updatedOptions;
    }
  }

  return chartDataOptions;
};

/**
 * Validates attributes, measures, filters, and highlights against the columns in data.
 *
 * @param data - The query result. With none, nothing is checked.
 * @param attributes - Attributes that must have a result column of the same name.
 * @param measures - Measures that must have a result column, under their name or its alias.
 * @param dataColumnNamesMapping - Map of measure aliases to original names.
 * @param filters - Filters whose attribute must have a result column.
 * @param highlights - Highlights whose attribute must have a result column.
 * @returns `true` when every item is found.
 * @throws TranslatableError naming the first item with no matching column, or when there are
 *   no attributes and no measures.
 */
export const validateDataOptionsAgainstData = (
  data: Data | DataTable,
  attributes: Attribute[],
  measures: Measure[],
  dataColumnNamesMapping: DataColumnNamesMapping,
  filters?: Filter[],
  highlights?: Filter[],
): boolean => {
  if (!data) return true;

  if (attributes.length + measures.length === 0) {
    throw new TranslatableError('errors.dataOptions.noDimensionsAndMeasures');
  }

  attributes.forEach((attribute) => {
    const index = data.columns.findIndex((column) => column.name === attribute.name);
    if (index === -1) {
      throw new TranslatableError('errors.dataOptions.attributeNotFound', {
        attributeName: attribute.name,
      });
    }
  });

  measures.forEach((measure) => {
    const index = data.columns.findIndex(
      (column) =>
        column.name === measure.name || column.name === dataColumnNamesMapping[measure.name],
    );
    if (index === -1) {
      throw new TranslatableError('errors.dataOptions.measureNotFound', {
        measureName: dataColumnNamesMapping[measure.name],
      });
    }
  });

  if (filters) {
    filters.forEach((filter) => {
      const index = data.columns.findIndex((column) => column.name === filter.attribute.name);
      if (index === -1) {
        throw new TranslatableError('errors.dataOptions.filterAttributeNotFound', {
          attributeName: filter.attribute.name,
        });
      }
    });
  }

  if (highlights) {
    highlights.forEach((highlight) => {
      const index = data.columns.findIndex((column) => column.name === highlight.attribute.name);
      if (index === -1) {
        throw new TranslatableError('errors.dataOptions.highlightAttributeNotFound', {
          attributeName: highlight.attribute.name,
        });
      }
    });
  }

  return true;
};

/**
 * Applies the limits of the chart type to its data options: pie, funnel and treemap charts keep at
 * most as many categories and values as they can show. Other chart types pass through.
 *
 * @param chartType - The chart type the options are for.
 * @param dataOptions - Data options as the user passed them.
 * @returns The data options within the chart type's limits.
 */
export function validateDataOptions(
  chartType: ChartType,
  dataOptions: ChartDataOptions,
): ChartDataOptions {
  switch (chartType) {
    case 'pie':
    case 'funnel':
    case 'treemap':
      return validateCategoricalChartDataOptions(
        chartType,
        dataOptions as CategoricalChartDataOptions,
      );
    default:
      return dataOptions;
  }
}
