import { useMemo } from 'react';

import type { WidgetPropsUpdate } from '@/domains/dashboarding/persistence/update-types';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';

import { persistenceStrategyOf } from './widget-persistence-strategies';

/**
 * Composition middleware that injects persistable widget-update plumbing into a widget list. Each
 * widget family has its own persistence strategy (see `widget-persistence-strategies`): charts wire
 * `styleOptions.navigator.onScrollerChange` when a navigator exists and
 * `styleOptions.columns.onColumnsResize` for table charts with resizable columns; custom widgets
 * wire `onChange` for `visualizationState/changed`. Families without a strategy are left as they
 * are. Each injected handler reports a {@link WidgetPropsUpdate} through `emit` and then calls the
 * callback it replaces with the same arguments.
 *
 * Applying the update and persisting it (debounced) are the dashboard store's job: the composition
 * layer dispatches `widget/viewState/merge`.
 *
 * @param widgets - The widgets to wire.
 * @param emit - Receives every update, with the id of the widget it belongs to.
 * @returns The wired widgets.
 */
export function useWidgetUpdatesWiring(
  widgets: WidgetProps[],
  emit: (widgetId: string, update: WidgetPropsUpdate) => void,
): { widgets: WidgetProps[] } {
  const wiredWidgets = useMemo(
    () => widgets.map((widget) => wireWidget(widget, (update) => emit(widget.id, update))),
    [widgets, emit],
  );

  return { widgets: wiredWidgets };
}

/**
 * Injects the persistence handlers of the widget's family.
 *
 * @param widget - The widget props.
 * @param emit - Emits a persistable update for this widget.
 * @returns The wired widget, or the same object when its family has no strategy.
 */
function wireWidget(widget: WidgetProps, emit: (update: WidgetPropsUpdate) => void): WidgetProps {
  return persistenceStrategyOf(widget)?.wire(widget, emit) ?? widget;
}
