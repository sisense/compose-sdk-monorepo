import './translation/initialize-i18n.js';

/**
 * @packageDocumentation
 * @group Factories
 * Functions for creating measures, filters, and advanced analytics elements.
 * @group Data Model Utilities
 * Utility functions for creating attributes and dimensions in code.
 */
export * from './dimensional-model/attributes/attributes.js';
export * from './dimensional-model/base.js';
export * from './dimensional-model/data-model.js';
export * from './dimensional-model/dimensions/index.js';
export * from './dimensional-model/factory.js';
export * from './dimensional-model/filters/filter-config-utils.js';
export * from './dimensional-model/filters/filters.js';
export { createFilterMatcher } from './dimensional-model/filters/utils/filter-matcher-utils.js';
export { isIncludeAllMembersFilter } from './dimensional-model/filters/utils/is-include-all-members-filter.js';
export * from './dimensional-model/interfaces.js';
export * from './dimensional-model/jaql-element.js';
export * from './dimensional-model/types.js';
export * from './interfaces.js';
export * from './dimensional-model/parse-compose-code.js';

/**
 * Functions to create date, text, or numeric filters on specified data.
 *
 * Filters created with these functions can be used to:
 *
 * + Filter explicit queries by query components or query functions
 * + Filter or highlight queries used by UI components, such as charts
 * + Set the filters of filter components.
 *
 * @example
 * Example of using React hook `useExecuteQuery` to query the `Sample ECommerce` data source.
 * Factory function `filterFactory.greaterThan()` is used to create a filter on `Revenue` to get values
 * greater than 1000.
 * ```tsx
 *   const { data, isLoading, isError } = useExecuteQuery({
 *     dataSource: DM.DataSource,
 *     dimensions: [DM.Commerce.AgeRange],
 *     measures: [measureFactory.sum(DM.Commerce.Revenue)],
 *     filters: [filterFactory.greaterThan(DM.Commerce.Revenue, 1000)],
 *   });
 *   if (isLoading) {
 *     return <div>Loading...</div>;
 *   }
 *   if (isError) {
 *     return <div>Error</div>;
 *   }
 *   if (data) {
 *     return <div>{`Total Rows: ${data.rows.length}`}</div>;
 *   }
 *   return null;
 * ```
 * @group Factories
 */
export * as filterFactory from './dimensional-model/filters/factory.js';
export * from './dimensional-model/measures/measures.js';
/**
 * Functions to create measures that aggregate, summarize, and accumulate data,
 * plus show changes in data over time.
 *
 * Measures created with these functions can be used in the data options of UI components such as
 * {@link @sisense/sdk-ui!ChartProps | Chart}, {@link @sisense/sdk-ui!ChartWidgetProps | ChartWidget},
 * and {@link @sisense/sdk-ui!ExecuteQueryProps | ExecuteQuery}.
 *
 * @example
 * Example of using React hook useExecuteQuery to query the `Sample ECommerce` data source.
 * Factory function `measureFactory.sum()` is used to create a measure that sums the `Revenue` column.
 * ```tsx
 *   const { data, isLoading, isError } = useExecuteQuery({
 *     dataSource: DM.DataSource,
 *     dimensions: [DM.Commerce.AgeRange],
 *     measures: [measureFactory.sum(DM.Commerce.Revenue)],
 *     filters: [filterFactory.greaterThan(DM.Commerce.Revenue, 1000)],
 *   });
 *   if (isLoading) {
 *     return <div>Loading...</div>;
 *   }
 *   if (isError) {
 *     return <div>Error</div>;
 *   }
 *   if (data) {
 *     return <div>{`Total Rows: ${data.rows.length}`}</div>;
 *   }
 *   return null;
 * ```
 * @group Factories
 */
export * as measureFactory from './dimensional-model/measures/factory.js';
/**
 * Functions to create calculated attributes — formula-based attributes that produce
 * categorical/grouping values.
 *
 * Calculated attributes created with these functions can be used wherever attributes are accepted,
 * in UI component data options or in the `dimensions` of a query.
 *
 * @example
 * Combine two attributes into a single text dimension from the `Sample ECommerce` data model.
 * ```ts
 *   const ageAndGender = attributeFactory.customFormula(
 *     'Age & Gender',
 *     'Concat([ageRange], " ", [gender])',
 *     { ageRange: DM.Commerce.AgeRange, gender: DM.Commerce.Gender },
 *   );
 * ```
 * @group Factories
 */
export * as attributeFactory from './dimensional-model/attributes/factory.js';
export * from './dimensional-model/simple-column-types.js';

/**
 * Functions to create elements for advanced analytics – for example, attributes and measures for constructing a custom Boxplot chart.
 *
 * @group Factories
 */
export * as analyticsFactory from './dimensional-model/analytics/factory.js';
export * from './dimensional-model/filters/index.js';
export {
  type TranslationDictionary,
  PACKAGE_NAMESPACE as translationNamespace,
} from './translation/resources/index.js';
export * from './utils.js';
