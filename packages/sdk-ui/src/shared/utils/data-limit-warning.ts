/**
 * Builds the warning shown when a chart has more series than it can display.
 *
 * @param seriesLength - Number of series in the data.
 * @param seriesCapacity - Maximum number of series the chart displays.
 * @returns The warning message.
 */
export const seriesSliceWarning = (seriesLength: number, seriesCapacity: number): string =>
  `Maximum number of series (${seriesCapacity}) exceeded (${seriesLength})`;

/**
 * Builds the warning shown when an axis has more categories than the chart can display.
 *
 * @param axis - Axis name, such as `x` or `y`.
 * @param categoriesLength - Number of categories in the data.
 * @param categoriesCapacity - Maximum number of categories the axis displays.
 * @returns The warning message.
 */
export const categoriesSliceWarning = (
  axis: string,
  categoriesLength: number,
  categoriesCapacity: number,
): string =>
  `'${axis.toUpperCase()}-Axis:' Maximum number of categories (${categoriesCapacity}) exceeded (${categoriesLength})`;
