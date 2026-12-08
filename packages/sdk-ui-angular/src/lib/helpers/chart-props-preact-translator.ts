import type {
  ChartProps as ChartPropsPreact,
  PivotTableProps as PivotTablePropsPreact,
  TableProps as TablePropsPreact,
} from '@sisense/sdk-ui-preact';

import type { ChartProps, PivotTableProps, TableProps } from '../components';

/**
 * Converts preact `Chart` props into the props of the Angular `Chart` component, renaming the
 * `onBeforeRender` and `onDataReady` callbacks to `beforeRender` and `dataReady`.
 *
 * @param preactProps - The props of the preact `Chart` component.
 * @returns The equivalent props for the Angular `Chart` component.
 */
export function toChartProps(preactProps: ChartPropsPreact): ChartProps {
  const { onBeforeRender, onDataReady, ...rest } = preactProps;

  return {
    ...rest,
    beforeRender: onBeforeRender,
    dataReady: onDataReady,
  };
}

/**
 * Converts preact `Table` props into the props of the Angular `Table` component, renaming the
 * `onDataReady` callback to `dataReady`.
 *
 * @param preactProps - The props of the preact `Table` component.
 * @returns The equivalent props for the Angular `Table` component.
 */
export function toTableProps(preactProps: TablePropsPreact): TableProps {
  const { onDataReady, ...rest } = preactProps;
  return {
    ...rest,
    dataReady: onDataReady,
  };
}

/**
 * Converts preact `PivotTable` props into the props of the Angular `PivotTable` component. The two
 * shapes are identical, so this returns a shallow copy.
 *
 * @param preactProps - The props of the preact `PivotTable` component.
 * @returns A shallow copy of `preactProps`, typed as the Angular `PivotTable` props.
 */
export function toPivotTableProps(preactProps: PivotTablePropsPreact): PivotTableProps {
  const { ...rest } = preactProps;

  return {
    ...rest,
  };
}
