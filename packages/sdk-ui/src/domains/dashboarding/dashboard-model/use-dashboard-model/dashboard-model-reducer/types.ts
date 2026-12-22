import type { Filter, FilterRelations } from '@sisense/sdk-data';

import type {
  DashboardModel,
  SpecificWidgetOptions,
  WidgetsPanelLayout,
} from '@/domains/dashboarding/dashboard-model';
import type { TabberConfig } from '@/domains/dashboarding/hooks/use-tabber';
import type { WidgetPropsUpdate } from '@/domains/dashboarding/persistence/update-types.js';
import type { WidgetDto } from '@/domains/widgets/components/widget-by-id/types';
import type { WidgetModel } from '@/domains/widgets/widget-model';

import type { useDashboardModel } from '../use-dashboard-model';

/**
 * State of the dashboard model reducer: the dashboard model, or `null` before it is loaded.
 */
export type UseDashboardModelState = DashboardModel | null;

/**
 * Internal action types for the dashboard model state used in {@link useDashboardModel}.
 */
export enum UseDashboardModelActionTypeInternal {
  DASHBOARD_INIT = 'DASHBOARD.INIT',
  UPDATE_WIDGETS_PANEL_LAYOUT_AND_WIDGETS_DELETE = 'UPDATE_WIDGETS_PANEL_LAYOUT_AND_WIDGETS_DELETE',
}

/**
 * Action types for the dashboard model state used in {@link useDashboardModel}.
 *
 * @sisenseInternal
 */
export enum UseDashboardModelActionType {
  FILTERS_UPDATE = 'FILTERS.UPDATE',
  ADD_WIDGET = 'WIDGETS.ADD',
  UPDATE_WIDGET = 'WIDGETS.UPDATE',
  WIDGETS_PANEL_LAYOUT_UPDATE = 'WIDGETS_PANEL_LAYOUT.UPDATE',
  WIDGETS_DELETE = 'WIDGETS.DELETE',
  UPDATE_ON_EVERY_CHANGE_UPDATE = 'UPDATE_ON_EVERY_CHANGE.UPDATE',
}

/**
 * Fields that can be safely patched on a widget without full DTO reconstruction.
 * Intentionally narrow — extend only when lossless roundtrip is guaranteed.
 */
export type WidgetPatch = {
  /**
   * The title of the widget.
   */
  title?: string;
  /**
   * Full widget options to send in the PATCH request.
   * Must include all existing option fields alongside the changed ones, because
   * the server replaces the entire options object rather than merging.
   */
  options?: Partial<NonNullable<WidgetDto['options']>> & {
    previousScrollerLocation: { min: number; max: number };
  };
  /**
   * Full opaque widget style to send in the PATCH request. Used for custom
   * (plugin) widgets whose `styleOptions` round-trip through `WidgetDto.style`.
   * Must reconstruct the entire style object (the server replaces it on PATCH).
   */
  style?: WidgetDto['style'];
  /**
   * Full custom-widget options bag to send in the PATCH request.
   * Must include all existing keys alongside the changed ones, because the
   * server replaces the entire object rather than merging.
   */
  customOptions?: Record<string, unknown>;
};

/**
 * Internal actions for the dashboard model state used in {@link useDashboardModel}.
 */
export type UseDashboardModelInternalAction =
  | UseDashboardModelAction
  | {
      type: UseDashboardModelActionTypeInternal.DASHBOARD_INIT;
      payload: DashboardModel;
    }
  | {
      type: UseDashboardModelActionTypeInternal.UPDATE_WIDGETS_PANEL_LAYOUT_AND_WIDGETS_DELETE;
      payload: {
        widgetsPanel: WidgetsPanelLayout;
        widgets: string[];
      };
    };

/**
 * Props-shaped widget update action. Carries a partial `WidgetPropsUpdate` that
 * the reducer applies to the in-memory `WidgetModel` and the persist middleware
 * translates to a targeted DTO patch via its per-field mapping table.
 */
export type UseDashboardModelUpdateWidgetAction = {
  type: UseDashboardModelActionType.UPDATE_WIDGET;
  payload: {
    widgetOid: string;
    update: WidgetPropsUpdate;
    /** The widget as written, for an update saved as a whole widget (a filter widget's). */
    widgetDto?: WidgetDto;
  };
};

/**
 * Actions for the dashboard model state used in {@link useDashboardModel}.
 */
export type UseDashboardModelAction =
  | UseDashboardModelFilterUpdateAction
  | UseDashboardModelAddWidgetAction
  | UseDashboardModelUpdateWidgetAction
  | UseDashboardModelLayoutUpdateAction
  | UseDashboardWidgetsDeleteAction
  | UseDashboardModelUpdateOnEveryChangeAction;

/**
 * Filter update actions for the dashboard model state used in {@link useDashboardModel}.
 */
export type UseDashboardModelFilterUpdateAction = {
  type: UseDashboardModelActionType.FILTERS_UPDATE;
  payload: Filter[] | FilterRelations;
};

/**
 * Add widget action for the dashboard model state used in {@link useDashboardModel}.
 * If widgetsPanelLayout is not provided, the widget will be appended to the first cell of the first column.
 *
 * WidgetModel plain payload will be deprecated in the future.
 * Instead, use the object payload: `widget` (a `WidgetModel`) with the optional
 * `widgetsPanelLayout` and `widgetOptions`.
 */
export type UseDashboardModelAddWidgetAction = {
  type: UseDashboardModelActionType.ADD_WIDGET;
  payload:
    | WidgetModel
    | {
        widget: WidgetModel;
        widgetsPanelLayout?: WidgetsPanelLayout;
        widgetOptions?: SpecificWidgetOptions;
        /**
         * Dashboard-level tabber config for the widget (from `config.tabbers[id]`),
         * carried so the persist middleware can project it back onto the widget DTO
         * and the reducer can store it under the new widget id on duplication.
         */
        tabberConfig?: TabberConfig;
        /**
         * Set only on the action the persist middleware returns: the widget DTO it sent to the
         * server, with the saved panels overlaid and the server's oid. Use this instead of
         * rebuilding the DTO from the widget model.
         */
        widgetDto?: WidgetDto;
      };
};

/**
 * Layout update action for the dashboard model state used in {@link useDashboardModel}.
 */
export type UseDashboardModelLayoutUpdateAction = {
  type: UseDashboardModelActionType.WIDGETS_PANEL_LAYOUT_UPDATE;
  payload: WidgetsPanelLayout;
};

/**
 * Widgets delete action for the dashboard model state used in {@link useDashboardModel}.
 * It is dispatched with
 * {@link UseDashboardModelActionType.WIDGETS_DELETE}.
 */
export type UseDashboardWidgetsDeleteAction = {
  type: UseDashboardModelActionType.WIDGETS_DELETE;
  payload: string[];
};

/**
 * Update-on-every-change action for the dashboard model state: the dashboard's "Update on Every
 * Change" setting, which tells whether filter changes apply as soon as they are made. Persisted as
 * the dashboard's `autoUpdateOnFiltersChange` setting.
 */
export type UseDashboardModelUpdateOnEveryChangeAction = {
  type: UseDashboardModelActionType.UPDATE_ON_EVERY_CHANGE_UPDATE;
  payload: boolean;
};

/**
 * Payload of the add widget action: a plain widget model, or a widget model with its layout,
 * options and tabber config.
 */
export type AddWidgetPayload = UseDashboardModelAddWidgetAction['payload'];
