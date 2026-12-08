import type {
  SpecificWidgetOptions,
  WidgetsPanelLayout,
} from '@/domains/dashboarding/dashboard-model';
import type { TabberConfig } from '@/domains/dashboarding/hooks/use-tabber';
import type { WidgetDto } from '@/domains/widgets/components/widget-by-id/types';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';

import type { WidgetPropsUpdate } from './update-types.js';

export type { WidgetPropsUpdate, OnWidgetUpdate } from './update-types.js';

/**
 * Interface for persisting dashboard changes from the composition layer (e.g. add widget).
 *
 * @sisenseInternal
 */
export type DashboardPersistenceManager = {
  /**
   * Adds a widget to the dashboard.
   * @sisenseInternal
   */
  addWidget: (
    /**
     * The new widget to add.
     */
    widget: WidgetProps,
    /**
     * The layout with the new widget added to it.
     */
    widgetsPanelLayout: WidgetsPanelLayout,
    /**
     * The dashboard-level options for the new widget.
     */
    widgetOptions?: SpecificWidgetOptions,
    /**
     * The dashboard-level tabber config for the new widget (from `config.tabbers[id]`).
     * Projected back onto the widget DTO and stored under the new widget id.
     */
    tabberConfig?: TabberConfig,
  ) => Promise<{
    /**
     * The persisted widget (possibly modified by the server, e.g. new id).
     */
    widget: WidgetProps;
    /**
     * The layout with updated widget (after server modifications).
     */
    widgetsPanelLayout: WidgetsPanelLayout;
    /**
     * The options for the widget (after server modifications).
     */
    widgetOptions?: SpecificWidgetOptions;
    /**
     * The tabber config for the widget (after server modifications).
     */
    tabberConfig?: TabberConfig;
    /**
     * The widget DTO as written to the server, including the server-assigned oid and the panel
     * items carried over from the source widget. Prefer it over rebuilding a DTO from `widget`,
     * which drops panel data the widget model does not hold. Absent when the dashboard is not
     * persisted.
     *
     * @sisenseInternal
     */
    widgetDto?: WidgetDto;
  }>;

  /**
   * Apply a props-shaped partial update to an existing widget. The composition
   * layer's preferred write channel for visualization-originated state
   * (scroll, customOptions, future title/description). Internally routed
   * through the per-field DTO patch table in `persist-dashboard-model-middleware`.
   *
   * Fire-and-forget; errors are logged at the call site. The REST call is
   * issued without being awaited, and the reducer then applies the update to the
   * canonical `WidgetModel`, so the model does not wait for the server.
   *
   * A filter widget's update is saved as the whole widget's dimension panel and style; the result
   * then carries the widget DTO as written, for a host that mirrors the widget.
   *
   * @sisenseInternal
   */
  updateWidget: (
    widgetOid: string,
    update: WidgetPropsUpdate,
  ) => Promise<{ widgetDto?: WidgetDto } | undefined | void>;
};
