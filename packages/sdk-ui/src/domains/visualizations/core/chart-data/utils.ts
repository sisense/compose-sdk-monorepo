/* eslint-disable @typescript-eslint/no-use-before-define */
import type {
  CartesianChartDataOptionsInternal,
  StyledColumn,
  StyledMeasureColumn,
} from '../chart-data-options/types';

/**
 * Checks whether cartesian data options have values but neither categories nor break-by.
 *
 * @param dataOptions - The internal cartesian chart data options.
 * @returns `true` when there is at least one y column, no x column and no break-by column.
 */
export const onlyY = (dataOptions: CartesianChartDataOptionsInternal): boolean => {
  const { x, y, breakBy } = dataOptions;
  return hasYColumns(y) && noXColumns(x) && breakBy.length === 0;
};

/**
 * Checks whether cartesian data options have values and break-by but no categories.
 *
 * @param dataOptions - The internal cartesian chart data options.
 * @returns `true` when there is at least one y column, no x column and at least one break-by
 *   column.
 */
export const onlyYAndSeries = (dataOptions: CartesianChartDataOptionsInternal): boolean => {
  const { x, y, breakBy } = dataOptions;
  return noXColumns(x) && hasYColumns(y) && breakBy.length > 0;
};

const noXColumns = (x: StyledColumn[]) => x.length === 0;

const hasYColumns = (y: StyledMeasureColumn[]) => y.length > 0;

/**
 * Reads a data option's `enabled` flag, which defaults to enabled.
 *
 * @param enabled - The flag, or `undefined` when it is not set.
 * @returns `false` only when the flag is explicitly `false`.
 */
export const isEnabled = (enabled?: boolean) => enabled === undefined || enabled === true;

/**
 * Computes a percentage of a base value.
 *
 * @param base - The base value.
 * @param percentage - The percentage, from 0 to 100.
 * @returns `percentage` percent of `base`.
 */
export const fraction = (base: number, percentage: number): number => base * (percentage / 100);
/**
 * Computes what percentage a value is of a base value, ignoring both signs.
 *
 * @param base - The base value.
 * @param value - The value to express as a percentage.
 * @returns The percentage, from 0 upwards, or `0` when `base` is `0`.
 */
export const fromFraction = (base: number, value: number): number =>
  base === 0 ? 0 : (Math.abs(value) / Math.abs(base)) * 100;

/**
 * Appends a percent sign to a value.
 *
 * @param x - The value.
 * @returns The value as text followed by `%`.
 */
export const withPercentSign = (x: number | string): string => `${x}%`;
