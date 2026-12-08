import type {
  FilterWidgetPropsUpdate,
  OnWidgetUpdate,
  WidgetPropsUpdate,
} from '@/domains/dashboarding/persistence/update-types';
import type { WidgetProps, WidgetType } from '@/domains/widgets/components/widget/types';

/**
 * Props of the widgets of one family.
 */
export type WidgetPropsOfFamily<F extends WidgetType> = Extract<WidgetProps, { widgetType: F }>;

/**
 * A loose view of a widget delta: a partial of the widget props union, read through one shape so
 * that a family's own keys need no cast per key. Only the keys a strategy may persist are named.
 */
export type LooseWidgetDelta = {
  readonly title?: unknown;
  readonly styleOptions?: {
    readonly navigator?: { readonly scrollerLocation?: { min: number; max: number } } & Record<
      string,
      unknown
    >;
    readonly columns?: { readonly widths?: ReadonlyArray<number> } & Record<string, unknown>;
  } & Record<string, unknown>;
  readonly customOptions?: Record<string, unknown>;
} & FilterWidgetPropsUpdate;

/**
 * Persistence of one widget family: which runtime-state callbacks emit persistable updates, which
 * fields of a widget delta the family persists, and how an emitted update applies to local widget
 * state. The checks inside a strategy read props, never a list of widget types.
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
   * Picks the subset of a widget delta that this family persists through
   * `DashboardPersistenceManager.updateWidget`, beyond the family-independent title. The single
   * place that says what a family's update writes.
   *
   * @param delta - The widget delta.
   * @returns The persistable update, or `undefined` when the delta carries nothing this family
   * persists.
   */
  readonly persistable: (delta: LooseWidgetDelta) => WidgetPropsUpdate | undefined;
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
 * persists nothing beyond its title, and its widgets are returned as they are.
 */
export type WidgetPersistenceStrategies = {
  readonly [F in WidgetType]?: WidgetPersistenceStrategy<WidgetPropsOfFamily<F>>;
};
