import { useCallback, useEffect, useRef } from 'react';

import type { WidgetsPanelLayout } from '@/domains/dashboarding/dashboard-model';
import { isFilterWidgetProps } from '@/domains/widgets/components/widget-by-id/utils.js';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';
import { useWidgetDefinitionRegistry } from '@/domains/widgets/widget-definitions';

import { WIDGET_HEADER_HEIGHT } from './const';
import { getRowHeight } from './helpers';

/** How long, from the first height a widget reports, its reports still fit the row. */
export const CHIPS_FIT_WINDOW_MS = 1500;

/**
 * Fits a filter widget's row to its chips once, after the host's editor applied the widget
 * (`fitHeight`): the heights the widget reports in a short window after the first become the
 * row's, as a drag of the resize handle would set it, and the height is the designer's from then
 * on. Chips measure themselves after their first paint and may wrap once more as their widths
 * settle, which is why one report is not enough. Beside other widgets the row only grows, so
 * fitting the chips never squeezes a chart.
 *
 * @param layout - The layout as it stands.
 * @param widgets - The dashboard's widgets.
 * @param onRowHeightChange - Sets a row's height, the layout's row header included.
 * @returns A transform that wires a widget asking for a fit to its row; other widgets pass through.
 */
export function useChipsHeightFit(
  layout: WidgetsPanelLayout,
  widgets: WidgetProps[],
  onRowHeightChange: (height: number, columnIndex: number, rowIndex: number) => void,
) {
  const widgetRegistry = useWidgetDefinitionRegistry();
  /* Widget id → when its window closes. A widget no longer asking for a fit is forgotten, so
     the next Apply fits it again. */
  const windowsRef = useRef(new Map<string, number>());
  /* Row ('column,row') → the height last asked for it. Reports can come faster than the layout
     re-renders, so a row's current height is what was last asked for, not the stale layout's —
     otherwise a later, smaller report beside other widgets would undo an earlier increase. Cleared
     once the layout has caught up. */
  const requestedRef = useRef(new Map<string, number>());

  useEffect(() => {
    requestedRef.current.clear();
  }, [layout]);

  useEffect(() => {
    const fitting = new Set(
      widgets.filter((w) => isFilterWidgetProps(w) && w.fitHeight).map((w) => w.id),
    );
    [...windowsRef.current.keys()]
      .filter((id) => !fitting.has(id))
      .forEach((id) => windowsRef.current.delete(id));
  }, [widgets]);

  return useCallback(
    (widgetProps: WidgetProps, columnIndex: number, rowIndex: number): WidgetProps => {
      if (!isFilterWidgetProps(widgetProps) || !widgetProps.fitHeight) {
        return widgetProps;
      }
      const onFitHeightChange = (height: number) => {
        const now = Date.now();
        const closesAt = windowsRef.current.get(widgetProps.id);
        if (closesAt === undefined) {
          windowsRef.current.set(widgetProps.id, now + CHIPS_FIT_WINDOW_MS);
        } else if (now > closesAt) {
          return;
        }
        const row = layout.columns[columnIndex]?.rows[rowIndex];
        if (!row) {
          return;
        }
        const rowKey = `${columnIndex},${rowIndex}`;
        const current =
          requestedRef.current.get(rowKey) ?? getRowHeight(row, widgets, widgetRegistry);
        const hasNeighbours = row.cells.filter((cell) => !cell.hidden).length > 1;
        const next = Math.round(hasNeighbours ? Math.max(height, current) : height);
        if (next !== current) {
          requestedRef.current.set(rowKey, next);
          onRowHeightChange(next + WIDGET_HEADER_HEIGHT, columnIndex, rowIndex);
        }
      };
      const fitted: WidgetProps = { ...widgetProps, onFitHeightChange };
      return fitted;
    },
    [layout, widgets, widgetRegistry, onRowHeightChange],
  );
}
