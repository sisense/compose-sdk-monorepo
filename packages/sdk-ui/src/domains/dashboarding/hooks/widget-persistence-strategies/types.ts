import type {
  OnWidgetUpdate,
  WidgetPropsUpdate,
} from '@/domains/dashboarding/persistence/update-types';
import type { WidgetProps, WidgetType } from '@/domains/widgets/components/widget/types';

/**
 * Props of the widgets of one family.
 */
export type WidgetPropsOfFamily<F extends WidgetType> = Extract<WidgetProps, { widgetType: F }>;

/**
 * Persistence of one widget family: which runtime-state callbacks emit persistable updates, and
 * how an emitted update applies to local widget state. The checks inside a strategy read props,
 * never a list of widget types.
 */
export interface WidgetPersistenceStrategy<P extends WidgetProps = WidgetProps> {
  /**
   * Injects the handlers that emit persistable updates. Each injected handler emits, then
   * synchronously calls the callback it replaces with the same arguments, so consumer callbacks
   * keep firing. Returns the same object when nothing applies.
   *
   * @param widget - The widget props.
   * @param emit - Emits a persistable update for this widget.
   * @returns The widget with the handlers injected.
   */
  readonly wire: (widget: P, emit: OnWidgetUpdate) => P;
  /**
   * Applies an emitted update to local widget state (the optimistic apply). Returns the same
   * object when the update carries nothing for this widget.
   *
   * @param widget - The widget props.
   * @param update - The emitted update.
   * @returns The widget with the update applied.
   */
  readonly apply: (widget: P, update: WidgetPropsUpdate) => P;
}

/**
 * Persistence strategies keyed by widget family. The map is partial: a family without a strategy
 * persists nothing, and its widgets are returned as they are.
 */
export type WidgetPersistenceStrategies = {
  readonly [F in WidgetType]?: WidgetPersistenceStrategy<WidgetPropsOfFamily<F>>;
};
