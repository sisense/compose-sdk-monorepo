import { useCallback } from 'react';

import { type PivotTableDataOptionsInternal } from '@/domains/visualizations/core/chart-data-options/types';
import type { PivotTableDataPointEventHandler } from '@/props';

import { getPivotTableDataPoint } from './get-pivot-table-data-point';
import type { PivotTableCellPayload } from './types';

type UseApplyPivotTableCellEventsProps = {
  dataOptions: PivotTableDataOptionsInternal;
  onDataPointClick?: PivotTableDataPointEventHandler;
  onDataPointContextMenu?: PivotTableDataPointEventHandler;
};

type UseApplyPivotTableCellEventsResult = {
  handlePivotTableCellClick: (payload: PivotTableCellPayload) => void;
};

/**
 * A hook that applies pivot table cell events.
 *
 * @param props - The internal pivot data options, used to build the data point of the clicked
 *   cell, and the optional `onDataPointClick` / `onDataPointContextMenu` handlers. A context-menu
 *   event also has its default browser menu prevented and its propagation stopped.
 * @returns The `handlePivotTableCellClick` callback to pass to the pivot renderer.
 */
export const useApplyPivotTableCellEvents = (
  props: UseApplyPivotTableCellEventsProps,
): UseApplyPivotTableCellEventsResult => {
  const { dataOptions, onDataPointClick, onDataPointContextMenu } = props;
  const handlePivotTableCellClick = useCallback(
    (payload: PivotTableCellPayload) => {
      const dataPoint = getPivotTableDataPoint(payload, dataOptions);

      if (payload.event.type === 'click') {
        onDataPointClick?.(dataPoint, payload.event);
      }

      if (payload.event.type === 'contextmenu') {
        payload.event.preventDefault();
        payload.event.stopPropagation();

        onDataPointContextMenu?.(dataPoint, payload.event);
      }
    },
    [dataOptions, onDataPointClick, onDataPointContextMenu],
  );

  return {
    handlePivotTableCellClick,
  };
};
