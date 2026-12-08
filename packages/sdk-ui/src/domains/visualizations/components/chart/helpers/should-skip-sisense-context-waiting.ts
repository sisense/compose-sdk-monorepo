import type { ChartProps } from '@/props';

/**
 * Checks whether a chart can render without waiting for the Sisense context, which it can when it
 * is given complete `Data` rather than a data source.
 *
 * @param props - The chart props.
 * @returns `true` when `dataSet` is `Data` with `rows` and `columns`.
 */
export const shouldSkipSisenseContextWaiting = (props: ChartProps) => {
  const { dataSet } = props;
  // check if complete dataset
  return !!dataSet && typeof dataSet !== 'string' && 'rows' in dataSet && 'columns' in dataSet;
};
