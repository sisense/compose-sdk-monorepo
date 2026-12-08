import {
  isMultiDimensionFilterWidget,
  withFilterWidgetDimension,
} from '@/domains/widgets/components/filter-widget/filter-widget-dimensions.js';
import {
  isChartWidgetProps,
  isFilterWidgetProps,
  isPivotTableWidgetProps,
} from '@/domains/widgets/components/widget-by-id/utils';
import type { DrilldownSelection } from '@/types';

import type { WidgetChangeEvent } from './change-events';
import type { WidgetProps } from './components/widget/types';

/**
 * Type guard: chart drilldown payload is an array of DrilldownSelection.
 *
 * @param payload - A `drilldownSelections/changed` event payload.
 * @returns `true` when every entry has `points` and `nextDimension`; an empty array passes.
 */
function isChartDrilldownPayload(payload: unknown): payload is DrilldownSelection[] {
  return Array.isArray(payload) && payload.every(isDrilldownSelection);
}

function isDrilldownSelection(x: unknown): x is DrilldownSelection {
  return typeof x === 'object' && x !== null && 'points' in x && 'nextDimension' in x;
}

/**
 * Type guard: pivot drilldown payload has target and selections.
 *
 * @param payload - A `drilldownSelections/changed` event payload.
 * @returns `true` when the payload is an object with a `target` and an array of drilldown
 *   selections.
 */
function isPivotDrilldownPayload(
  payload: unknown,
): payload is { target: unknown; selections: DrilldownSelection[] } {
  return (
    typeof payload === 'object' &&
    payload !== null &&
    'target' in payload &&
    'selections' in payload &&
    Array.isArray((payload as { selections: unknown }).selections) &&
    (payload as { selections: unknown[] }).selections.every(isDrilldownSelection)
  );
}

/**
 * Reduces a WidgetChangeEvent to a Partial<WidgetProps> delta for state merge.
 *
 * Pure, allocation-only; no mutation. Used by the composition layer (e.g. useComposedDashboard)
 * to translate atomic events into prop updates.
 *
 * Validates that the event payload structure matches the widget type before applying.
 * Returns empty delta when payload structure is incompatible (e.g. chart array payload
 * for a pivot widget), avoiding silent corruption.
 *
 * @param event - The widget change event.
 * @param currentWidget - The current widget state.
 * @returns A partial props object to merge into the widget.
 */
export function widgetChangeEventToDelta(
  event: WidgetChangeEvent,
  currentWidget: WidgetProps,
): Partial<WidgetProps> {
  switch (event.type) {
    case 'title/changed':
      return { title: event.payload.title };
    case 'filter/changed':
      // FilterWidget selection state lives in the dashboard's common filters
      // (written by the useCommonFilters connector) — no widget-prop delta.
      return {};
    case 'dateLevel/changed':
      // FilterWidget only: swap the attribute for the new-granularity LevelAttribute
      // so adoption (isSameAttribute: expression + granularity) keeps matching the
      // re-leveled backing filter.
      if (isFilterWidgetProps(currentWidget)) {
        // A multi-dimension widget re-levels the dimension the event names; the
        // first one is mirrored onto `attribute`.
        if (isMultiDimensionFilterWidget(currentWidget)) {
          const { dimensions, attribute } = withFilterWidgetDimension(
            currentWidget,
            event.payload.index ?? 0,
            { attribute: event.payload.attribute },
          );
          return { dimensions, attribute };
        }
        // Cast rationale: `attribute` exists only on the FilterWidgetProps member of
        // the WidgetProps union; the isFilterWidgetProps guard above ensures the
        // delta is applied to a filter widget, but TS cannot narrow Partial unions.
        return { attribute: event.payload.attribute };
      }
      return {};
    case 'drilldownSelections/changed':
      if (isChartWidgetProps(currentWidget) && isChartDrilldownPayload(event.payload)) {
        return {
          drilldownOptions: {
            ...currentWidget.drilldownOptions,
            drilldownSelections: event.payload,
          },
        };
      }
      if (isPivotTableWidgetProps(currentWidget) && isPivotDrilldownPayload(event.payload)) {
        const { target, selections } = event.payload;
        return {
          drilldownOptions: {
            ...currentWidget.drilldownOptions,
            drilldownTarget: target,
            drilldownSelections: selections,
          },
        };
      }
      return {};
    default:
      return {};
  }
}
