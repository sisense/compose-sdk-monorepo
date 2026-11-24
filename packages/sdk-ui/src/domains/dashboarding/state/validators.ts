import { getFiltersArray, isFilter, isFilterRelations } from '@sisense/sdk-data';
import type { Filter, FilterRelations } from '@sisense/sdk-data';
import isEqual from 'lodash-es/isEqual';

import { isValidWidgetsPanelLayout } from '@/domains/dashboarding/components/editable-layout/helpers.js';
import type { WidgetsPanelLayout } from '@/domains/dashboarding/dashboard-model';
import {
  isChartWidgetProps,
  isCustomWidgetProps,
  isFilterWidgetProps,
  isNarrativeWidgetProps,
  isPivotTableWidgetProps,
  isTextWidgetProps,
} from '@/domains/widgets/components/widget-by-id/utils.js';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';

import type { DashboardAction } from './actions/index.js';
import { DashboardControllerError } from './errors.js';
import { toWidgetPropsUpdate } from './persistence-port.js';
import type { DashboardStoreState } from './types.js';

/**
 * What validation needs to know besides the action and the state.
 */
export type ValidationContext = {
  /** Whether the dashboard persists changes (some updates are rejected rather than lost). */
  hasPersistence: boolean;
};

const isValidWidget = (widget: unknown): widget is WidgetProps => {
  if (
    typeof widget !== 'object' ||
    widget === null ||
    !('id' in widget) ||
    typeof widget.id !== 'string' ||
    widget.id === ''
  ) {
    return false;
  }
  const candidate = widget as WidgetProps;
  // Guards are read at call time, not captured at module load.
  return [
    isChartWidgetProps,
    isPivotTableWidgetProps,
    isTextWidgetProps,
    isCustomWidgetProps,
    isFilterWidgetProps,
    isNarrativeWidgetProps,
  ].some((guard) => guard(candidate));
};

const isValidFilters = (filters: Filter[] | FilterRelations): boolean =>
  Array.isArray(filters)
    ? filters.every(isFilter)
    : isFilterRelations(filters) && getFiltersArray(filters).every(isFilter);

const layoutReferences = (layout: WidgetsPanelLayout, widgetId: string) =>
  layout.columns.some(({ rows }) =>
    rows.some(({ cells }) => cells.some((cell) => cell.widgetId === widgetId)),
  );

const widgetIdsOf = (state: DashboardStoreState) =>
  new Set(state.document.widgets.map(({ id }) => id));

const reject = (
  code: DashboardControllerError['code'],
  message: string,
  action: DashboardAction,
): DashboardControllerError => new DashboardControllerError(code, message, action);

function validateLayout(
  layout: WidgetsPanelLayout,
  knownWidgetIds: ReadonlySet<string>,
  action: DashboardAction,
): DashboardControllerError | undefined {
  return isValidWidgetsPanelLayout(layout, knownWidgetIds)
    ? undefined
    : reject(
        'invalidLayout',
        'The layout must have a columns array, rows with cells, widths in (0, 100], and reference each known widget at most once',
        action,
      );
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

/**
 * Checks the payload parts the rules below dereference, so a caller that bypasses the types (plain
 * JavaScript) gets a rejection instead of a synchronous `TypeError`.
 *
 * @param action - The action.
 * @returns The error to reject with, or `undefined` when the payload has the expected shape.
 */
function validatePayloadShape(action: DashboardAction): DashboardControllerError | undefined {
  const payload: unknown = action.payload;
  const invalid = (message: string) => reject('invalidPayload', message, action);
  if (!isRecord(payload)) return invalid(`The "${action.type}" action needs a payload object`);
  switch (action.type) {
    case 'widget/update':
      return isRecord(payload.delta) && !Array.isArray(payload.delta)
        ? undefined
        : invalid('A widget update needs a `delta` object');
    case 'widgets/remove':
      return Array.isArray(payload.widgetIds) &&
        Array.from(payload.widgetIds, (id: unknown) => typeof id === 'string').every(Boolean)
        ? undefined
        : invalid('Removing widgets needs a `widgetIds` array of strings');
    default:
      return undefined;
  }
}

/**
 * Validates a public action issued by an outside caller before it is reduced. Exhaustive over
 * {@link DashboardAction}: every public action has its rules here.
 *
 * @param action - The action.
 * @param state - The current state.
 * @param ctx - The validation context.
 * @returns The error to reject with, or `undefined` when the action is valid.
 */
export function validateAction(
  action: DashboardAction,
  state: DashboardStoreState,
  ctx: ValidationContext,
): DashboardControllerError | undefined {
  const payloadError = validatePayloadShape(action);
  if (payloadError) return payloadError;

  const knownIds = widgetIdsOf(state);
  const unknownWidget = (widgetId: string) =>
    reject('unknownWidget', `No widget with id "${widgetId}" on the dashboard`, action);

  switch (action.type) {
    case 'widgets/add': {
      const { widget, layout } = action.payload;
      if (!isValidWidget(widget)) {
        return reject(
          'invalidWidget',
          'The widget must have a non-empty id and a known widgetType',
          action,
        );
      }
      const existing = state.document.widgets.find(({ id }) => id === widget.id);
      // A deep-equal widget is accepted: the reducer makes it a no-op (the `DashboardById` echo
      // can deliver the persisted widget before the add commits).
      if (existing && !isEqual(existing, widget)) {
        return reject(
          'duplicateWidgetId',
          `A widget with id "${widget.id}" already exists`,
          action,
        );
      }
      if (layout) {
        const layoutError = validateLayout(layout, new Set([...knownIds, widget.id]), action);
        if (layoutError) return layoutError;
        if (!layoutReferences(layout, widget.id)) {
          return reject('invalidLayout', `The layout must place the widget "${widget.id}"`, action);
        }
      }
      return undefined;
    }
    case 'widget/update': {
      const { widgetId, delta } = action.payload;
      if (!knownIds.has(widgetId)) return unknownWidget(widgetId);
      if ('id' in delta || 'widgetType' in delta) {
        return reject(
          'unsupportedUpdate',
          'A widget update cannot change `id` or `widgetType`',
          action,
        );
      }
      const widget = state.document.widgets.find(({ id }) => id === widgetId);
      if (ctx.hasPersistence && !toWidgetPropsUpdate(delta, widget)) {
        return reject(
          'unsupportedUpdate',
          'None of the updated props can be persisted; the change would be lost on reload',
          action,
        );
      }
      return undefined;
    }
    case 'widgets/remove': {
      const unknownId = action.payload.widgetIds.find((id) => !knownIds.has(id));
      return unknownId === undefined ? undefined : unknownWidget(unknownId);
    }
    case 'layout/set':
      return validateLayout(action.payload.layout, knownIds, action);
    case 'filters/set':
      return isValidFilters(action.payload.filters)
        ? undefined
        : reject(
            'invalidFilters',
            'Filters must be Filter instances or valid filter relations',
            action,
          );
    default: {
      // A new public action without validation rules fails to compile here.
      const unhandled: never = action;
      return unhandled;
    }
  }
}
