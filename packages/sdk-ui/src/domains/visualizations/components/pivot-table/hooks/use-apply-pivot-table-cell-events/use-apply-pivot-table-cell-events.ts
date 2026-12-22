import { type MouseEvent as ReactMouseEvent, useCallback } from 'react';

import { type PivotTableDataOptionsInternal } from '@/domains/visualizations/core/chart-data-options/types';
import type { PivotTableDataPointEventHandler } from '@/props';

import type { PivotScriptCellEventHandler } from '../../pivot-scripts';
import { getPivotTableDataPoint } from './get-pivot-table-data-point';
import type { PivotTableCellPayload } from './types';

type UseApplyPivotTableCellEventsProps = {
  dataOptions: PivotTableDataOptionsInternal;
  onDataPointClick?: PivotTableDataPointEventHandler;
  onDataPointContextMenu?: PivotTableDataPointEventHandler;
  onPivotCellClick?: PivotScriptCellEventHandler;
};

type UseApplyPivotTableCellEventsResult = {
  handlePivotTableCellClick: (payload: PivotTableCellPayload) => void;
};

/**
 * A hook that applies pivot table cell events.
 *
 * @param props - The internal pivot data options, used to build the data point of the clicked
 *   cell, the optional `onDataPointClick` / `onDataPointContextMenu` handlers, and the optional
 *   `onPivotCellClick` handler, called before them for both events. A context-menu event also has its default browser menu prevented and its propagation stopped.
 * @returns The `handlePivotTableCellClick` callback to pass to the pivot renderer.
 */
export const useApplyPivotTableCellEvents = (
  props: UseApplyPivotTableCellEventsProps,
): UseApplyPivotTableCellEventsResult => {
  const { dataOptions, onDataPointClick, onDataPointContextMenu, onPivotCellClick } = props;
  const handlePivotTableCellClick = useCallback(
    (payload: PivotTableCellPayload) => {
      // First, so that a script sees the click before the host acts on it.
      onPivotCellClick?.({
        // The renderer passes React's event, which the payload types as the DOM one.
        domEvent: payload.event as unknown as ReactMouseEvent,
        metadata: payload.cellMetadata,
        cell: payload.cellMetadata?.cellData,
      });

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
    [dataOptions, onDataPointClick, onDataPointContextMenu, onPivotCellClick],
  );

  return {
    handlePivotTableCellClick,
  };
};
