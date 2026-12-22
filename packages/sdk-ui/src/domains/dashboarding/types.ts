import type { DataSource, Filter, FilterRelations } from '@sisense/sdk-data';

import type { DashboardHeaderConfig } from '@/domains/dashboarding/components/dashboard-header/dashboard-header-config';
import type {
  DashboardStyleOptions,
  DashboardUserAuth,
  SpecificWidgetOptions,
  WidgetsOptions,
  WidgetsPanelLayout,
} from '@/domains/dashboarding/dashboard-model';
import type { TabbersConfig } from '@/domains/dashboarding/hooks/use-tabber';
import type { FiltersPanelProps } from '@/domains/filters/components/filters-panel/filters-panel';
import type { FiltersPanelConfig } from '@/domains/filters/components/filters-panel/types';
import type { HeaderItem } from '@/domains/shared/header';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';

import type { DashboardById } from './dashboard-by-id.js';
import type { useGetDashboardModel } from './dashboard-model/use-get-dashboard-model.js';
import type { DashboardPersistenceManager } from './persistence/types.js';
import type { DashboardController } from './state/controller.js';

export type {
  DashboardStyleOptions,
  SpecificWidgetOptions,
  WidgetsPanelColumnLayout,
  WidgetsPanelLayout,
  WidgetsPanelCell,
  WidgetsPanelRow,
  WidgetsPanelColumn,
} from '@/domains/dashboarding/dashboard-model';

export type {
  TabbersConfig,
  TabberConfig,
  TabberTabConfig,
} from '@/domains/dashboarding/hooks/use-tabber';

/**
 * Event triggered when dashboard filters are updated.
 *
 * @public
 */
export interface DashboardFiltersUpdatedEvent {
  /** Event type. */
  type: 'filters/updated';
  /** New filters or filter relations after the update. */
  payload: Filter[] | FilterRelations;
}

/**
 * Event triggered when the user switches "Update on Every Change" in the filters panel.
 *
 * @beta
 */
export interface DashboardFiltersPanelUpdateOnEveryChangeChangedEvent {
  /** Event type. */
  type: 'filtersPanel/updateOnEveryChange/changed';
  /** Are filter changes applied as soon as they are made? */
  payload: boolean;
}

/**
 * Event triggered when filter changes start or stop waiting for the user to apply them, which
 * can only happen while "Update on Every Change" is off.
 *
 * @beta
 */
export interface DashboardFiltersPanelPendingChangesChangedEvent {
  /** Event type. */
  type: 'filtersPanel/pendingChanges/changed';
  /** Is there a filter change the user has not applied yet? */
  payload: boolean;
}

/**
 * Event triggered when the filters panel collapsed state changes.
 *
 * @public
 */
export interface DashboardFiltersPanelCollapseChangedEvent {
  /** Event type. */
  type: 'filtersPanel/collapse/changed';
  /** Is the filters panel collapsed? */
  payload: boolean;
}

/**
 * Event triggered when the widgets panel layout is updated.
 *
 * @remarks
 * When `config.widgetsPanel.editMode.applyChangesAsBatch.enabled` is `true` (default),
 * this event is only triggered when the user applies changes (clicks "Apply"),
 * not during the editing process. When `false`, this event is triggered immediately
 * after each layout change.
 *
 * @public
 */
export interface DashboardWidgetsPanelLayoutUpdatedEvent {
  /** Event type. */
  type: 'widgetsPanel/layout/updated';
  /** The new widgets panel layout. */
  payload: WidgetsPanelLayout;
}

/**
 * Event triggered when the edit mode state changes.
 *
 * @public
 */
export interface DashboardWidgetsPanelIsEditingChangedEvent {
  /** Event type. */
  type: 'widgetsPanel/editMode/isEditing/changed';
  /** Is the widgets panel layout in editing state? */
  payload: boolean;
}

/**
 * Event triggered when widgets are deleted from the dashboard.
 *
 * @remarks
 * When `config.widgetsPanel.editMode.applyChangesAsBatch.enabled` is `true` (default),
 * this event is only triggered when the user applies changes (clicks "Apply"),
 * not during the editing process. When `false`, this event is triggered immediately
 * after widgets are deleted.
 *
 * @public
 */
export interface DashboardWidgetsDeletedEvent {
  /**
   * Event type.
   */
  type: 'widgets/deleted';
  /** The oids of the widgets deleted. */
  payload: string[];
}

/**
 * `DashboardWidgetDateLevelChangedEvent` is emitted when a filter widget's date
 * granularity is changed on the dashboard, letting an embedding host sync the widget's
 * stored dimension metadata to the new level. The payload carries the affected widget's
 * `oid` plus a JAQL-level descriptor of the new date granularity.
 *
 * @beta
 */
export interface DashboardWidgetDateLevelChangedEvent {
  /** Event type. */
  type: 'widget/dateLevelChanged';
  /** Widget oid and the JAQL level descriptor of the new granularity. */
  payload: {
    /** The oid of the changed widget. */
    widgetId: string;
    /** JAQL of the attribute at the new date level. */
    levelJaql: {
      /** Dimension expression (e.g. `[Commerce.Date (Calendar)]`). */
      dim?: string;
      /** Date level of aggregated datetime attributes (e.g. `years`). */
      level?: string;
      /** Date level of non-aggregated datetime attributes. */
      dateTimeLevel?: string;
      /** Bucket size in minutes for the `minutes` level. */
      bucket?: string;
    } & Record<string, unknown>;
    /**
     * The place of the dimension that moved, for a filter widget with several `dimensions`.
     * Omitted for a widget with one.
     */
    index?: number;
  };
}

/**
 * Event triggered when a widget is added to the dashboard, for example by duplicating a widget.
 *
 * @remarks
 * A host that owns `widgets` must apply this event (add the widget, adopt the layout and the
 * widget options) or the widget is dropped on the next props change.
 *
 * @beta
 */
export interface DashboardWidgetsAddedEvent {
  /** Event type. */
  type: 'widgets/added';
  /** The added widget and where it was placed. */
  payload: {
    /** The added widget, with its persisted id when the dashboard is persisted. */
    widget: WidgetProps;
    /** The widgets panel layout including the added widget. */
    widgetsPanelLayout: WidgetsPanelLayout;
    /** The dashboard-level options of the added widget. */
    widgetOptions?: SpecificWidgetOptions;
  };
}

/**
 * Event triggered when a widget's props are updated, for example when it is renamed.
 *
 * @beta
 */
export interface DashboardWidgetUpdatedEvent {
  /** Event type. */
  type: 'widget/updated';
  /** The updated widget and the changed props. */
  payload: {
    /** The id of the updated widget. */
    widgetId: string;
    /** The changed props. */
    delta: Partial<WidgetProps>;
  };
}

/**
 * Events that can be triggered by the Dashboard component.
 *
 * @example
 *
 * Example of a filters update event:
 *
 * ```ts
 * { type: 'filters/updated', payload: filters }
 * ```
 *
 * @public
 */
export type DashboardChangeEvent =
  | DashboardFiltersUpdatedEvent
  | DashboardFiltersPanelCollapseChangedEvent
  | DashboardFiltersPanelUpdateOnEveryChangeChangedEvent
  | DashboardFiltersPanelPendingChangesChangedEvent
  | DashboardWidgetsPanelLayoutUpdatedEvent
  | DashboardWidgetsPanelIsEditingChangedEvent
  | DashboardWidgetsDeletedEvent
  | DashboardWidgetDateLevelChangedEvent
  | DashboardWidgetsAddedEvent
  | DashboardWidgetUpdatedEvent;

/**
 * Props of the {@link DashboardById} component.
 *
 * @public
 */
export interface DashboardByIdProps {
  /**
   * The OID of the dashboard to render.
   */
  dashboardOid: string;

  /**
   * The configuration for the dashboard.
   */
  config?: DashboardByIdConfig;

  /**
   * Receives the dashboard's controller when it is ready, and `null` when it is disposed (on
   * unmount or when another dashboard is loaded).
   * A new callback on a live dashboard receives the same controller, once; the callback it replaces
   * receives nothing more, not even the later `null`. Pass a stable callback (from `useCallback`):
   * an inline function is a new callback on each render and receives the controller after each one.
   *
   * @sisenseInternal
   */
  onControllerReady?: (controller: DashboardController | null) => void;
}

/**
 * Props for the DashboardContainer component.
 */
export interface DashboardContainerProps {
  title: string;
  layoutOptions?: DashboardLayoutOptions;
  config?: DashboardConfig;
  editMode: boolean;
  widgets: WidgetProps[];
  filters: Filter[] | FilterRelations;
  onFiltersChange: (filters: Filter[] | FilterRelations) => void;
  defaultDataSource?: DataSource;
  filterPanelCollapsed: boolean;
  onFilterPanelCollapsedChange: (collapsed: boolean) => void;
  /**
   * Callback to receive layout changes.
   */
  onLayoutChange: (layout: WidgetsPanelLayout) => void;
  /**
   * Built-in action items rendered in the dashboard header.
   */
  headerItems?: HeaderItem[];
  /**
   * User configuration for the dashboard header items.
   */
  headerConfig?: DashboardHeaderConfig;
  /**
   * Guids of filters linked to a live FilterWidget; their panel tiles render read-only.
   */
  filterWidgetLinkedIds?: readonly string[];
  /**
   * Extra props for individual filters panel tiles, keyed by filter guid.
   */
  filterTilePropsMap?: FiltersPanelProps['filterTilePropsMap'];
  /**
   * Whether filter changes are applied as they are made, and what to do when the user switches it.
   */
  updateOnEveryChange?: FiltersPanelProps['updateOnEveryChange'];
  /**
   * Applies the filter changes the dashboard is holding back. Given only while there are such
   * changes: it shows the update ball and blocks the widgets until they are applied.
   */
  onApplyPendingFilters?: () => void;
}

/**
 * Dashboard filters panel configuration.
 *
 * @public
 */
export interface DashboardFiltersPanelConfig extends FiltersPanelConfig {
  /**
   * Determines whether the filters panel is visible.
   *
   * If not specified, the default value is `true`.
   */
  visible?: boolean;
  /**
   * Boolean flag that controls the initial "collapsed" state of the filters panel.
   *
   * If not specified, the default value is `false`.
   */
  collapsedInitially?: boolean;
  /**
   * Setting this to `true` will use the isCollapsed state from local storage, if available, and store any changes to local storage.
   * This state is shared across all dashboards.
   * This state has a higher priority than `collapsedInitially` when enabled.
   */
  persistCollapsedStateToLocalStorage?: boolean;
  /**
   * If enabled, the expand/collapse arrow on the divider between the filters panel and the dashboard content will be replaced with a filter toggle icon on the dashboard toolbar.
   *
   * If the dashboard toolbar is configured to be not visible, this setting will be ignored.
   *
   * If not specified, the default value is `false`.
   */
  showFilterIconInToolbar?: boolean;
  /**
   * Determines whether a filter change is applied to the dashboard as soon as it is made.
   *
   * When `false`, changes made in the filters panel and in filter widgets are held until the user
   * confirms them, and the widgets keep showing the filters last applied. When
   * `actions.toggleUpdateOnEveryChange.enabled` is on, the user can switch this in the panel footer.
   *
   * When using `DashboardById` or a dashboard model translated by
   * `dashboardModelTranslator.toDashboardProps()`, the default is taken from the dashboard's
   * "Update on Every Change" setting.
   *
   * @example
   * Hold filter changes until the user applies them, and let the user switch this in the filters panel:
   * ```ts
   * const dashboardConfig: DashboardConfig = {
   *   filtersPanel: {
   *     updateOnEveryChange: false,
   *     actions: {
   *       toggleUpdateOnEveryChange: {
   *         enabled: true,
   *       },
   *     },
   *   },
   * };
   * ```
   * @beta
   * @default `true`
   */
  updateOnEveryChange?: boolean;
}

/**
 * Widgets panel configuration.
 *
 * @public
 */
export interface WidgetsPanelConfig {
  /**
   * If `true`, adjust layout based on available width of widgets panel.
   *
   * If not specified, the default value is `false`.
   */
  responsive?: boolean;
  /**
   * Edit mode configuration.
   */
  editMode?: EditModeConfig;
  /**
   * Configuration for actions available on all widgets in the panel, such as
   * downloading each widget's data.
   *
   * When using {@link DashboardById} or a dashboard model loaded with
   * {@link useGetDashboardModel} and translated by `dashboardModelTranslator.toDashboardProps()`,
   * each default below will be derived from the current user's permissions on that dashboard, if
   * the Sisense Fusion instance provides it. Otherwise the documented default will be used.
   * Explicit configuration values have the highest precedence, and will override any defaults.
   */
  actions?: {
    /**
     * Configuration for the "Download as CSV" action on all widgets in the panel,
     * which adds an item to each widget's header menu that exports the widget's
     * underlying data as a CSV file.
     *
     * @example
     * Enable CSV download for every widget in a dashboard:
     * ```ts
     * const dashboardConfig: DashboardConfig = {
     *   widgetsPanel: {
     *     actions: {
     *       downloadCsv: {
     *         enabled: true,
     *       },
     *     },
     *   },
     * };
     * ```
     */
    downloadCsv?: {
      /**
       * Whether the "Download as CSV" action is enabled for all widgets in the panel.
       *
       * @default `false`, or the user's permission to export widget data on a Fusion dashboard
       */
      enabled?: boolean;
    };
    /**
     * Configuration for the "Download as Excel" action on all widgets in the panel,
     * which adds an item to each widget's header menu that exports the widget's
     * underlying data as an Excel (XLSX) file.
     *
     * @example
     * Enable Excel download for every widget in a dashboard:
     * ```ts
     * const dashboardConfig: DashboardConfig = {
     *   widgetsPanel: {
     *     actions: {
     *       downloadExcel: {
     *         enabled: true,
     *       },
     *     },
     *   },
     * };
     * ```
     */
    downloadExcel?: {
      /**
       * Whether the "Download as Excel" action is enabled for all widgets in the panel.
       *
       * @default `false`, or the user's permission to export widget data on a Fusion dashboard
       */
      enabled?: boolean;
    };
  };
}

/**
 * Edit mode configuration.
 *
 * When using {@link DashboardById} or a dashboard model loaded with
 * {@link useGetDashboardModel} and translated by `dashboardModelTranslator.toDashboardProps()`,
 * some defaults below may be derived from the current user's permissions on that dashboard, if the
 * Sisense Fusion instance provides it. Otherwise the documented default will be used.
 * Explicit configuration values have the highest precedence, and will override any defaults.
 * If persistence is used when defaults derived from permissions are overridden, the Sisense Fusion
 * API will reject changes where the current user is not allowed to perform the update.
 *
 * @public
 */
export interface EditModeConfig {
  /**
   * If `true` the editable layout feature is enabled for the end user.
   *
   * If `false` the end user is unable to edit the layout of widgets in the dashboard.
   *
   * When persistence is enabled combined with `editMode` for a Fusion dashboard, changes to the layout will saved to Fusion.
   *
   * @default `false`, or the user's permission to toggle edit mode on a Fusion dashboard
   */
  enabled?: boolean;
  /**
   * Indicates whether the dashboard is currently in edit mode.
   *
   * If set, this controls whether editing is currently in progress,
   * which by default is automatically managed from UI interactions with the dashboard toolbar menu/buttons.
   *
   */
  isEditing?: boolean;
  /**
   * Configuration for the edit mode user experience.
   */
  applyChangesAsBatch?: {
    /**
     * If `true`, a history of changes will be accumulated during editing,
     * and users may undo/redo through the history of changes made during the current edit.
     *
     * The current layout state will be applied to the dashboard when the user clicks 'Apply',
     * or discarded when the user clicks 'Cancel'.
     *
     * If `false`, the layout changes will be applied immediately after the user makes each change,
     * without confirmation or the ability to cancel/undo.
     *
     * @default `true`
     */
    enabled: boolean;
    /**
     * The maximum number of history items to keep while applying changes in batch mode.
     *
     * History will be temporarily stored in the browser during editing.
     *
     * @default 20
     */
    historyLimit?: number;
  };
  /**
   * Determines whether the drag handle icon should be displayed on the
   * header of each widget when layout editing is possible.
   *
   * @default true
   */
  showDragHandleIcon?: boolean;
  /**
   * Configuration for the widget deletion feature.
   *
   * @sisenseInternal
   */
  deleteWidget?: {
    /**
     * When `true`, adds a "Delete widget" menu item to each widget header.
     * On click, removes the widget from the layout.
     * Only has effect when edit mode is also enabled (`editMode.enabled`).
     *
     * @sisenseInternal
     * @default `true`, or the user's permission to delete widgets on a Fusion dashboard
     */
    enabled?: boolean;
  };
  /**
   * Configuration for locking a filter widget's filters from its menu.
   *
   * @sisenseInternal
   */
  lockFilterWidget?: {
    /**
     * When `true`, adds "Lock filter" or "Unlock filter" to the menu of each filter widget that
     * shows a filter. Only takes effect while the dashboard is being edited (`editMode.enabled` and
     * `editMode.isEditing`) and the filters panel may lock filters
     * (`filtersPanel.actions.lockFilter.enabled`).
     *
     * @sisenseInternal
     * @default `true`
     */
    enabled?: boolean;
    /**
     * Ids of header items (`config.header.items`) a host adds to its widgets that a locked filter
     * widget does not show — for example the host's own Edit control. The lock is read as the
     * widget is drawn, pending changes included, whatever `enabled` says and for every user.
     *
     * @sisenseInternal
     * @default `[]`
     */
    hiddenHeaderItemIds?: readonly string[];
  };
  /**
   * Configuration for the widget duplication feature.
   */
  duplicateWidget?: {
    /**
     * When `true`, adds a "Duplicate Widget" menu item to each widget header.
     * On click, clones the widget and updates the layout.
     * Only takes effect when:
     * - edit mode is enabled (`editMode.enabled` is `true`).
     * - batch mode is disabled (`editMode.applyChangesAsBatch.enabled` is `false` or unset).
     * @default `false`, or the user's permissions to duplicate and create widgets on a
     * Fusion dashboard (both permissions required)
     */
    enabled: boolean;
  };
  /**
   * Configuration for the widget renaming feature.
   */
  renameWidget?: {
    /**
     * When `true`, adds a "Rename widget" menu item to each widget header.
     * On click, triggers inline title editing of the widget.
     * Only has effect when edit mode is also enabled (`editMode.enabled`) and batch mode is disabled (`editMode.applyChangesAsBatch.enabled`).
     * If batch mode is enabled, the "Rename widget" menu item won't be applied because it would not be possible to undo/redo the rename.
     *
     * @default `false`, or the user's permission to rename widgets on a Fusion dashboard
     */
    enabled: boolean;
  };
}

/**
 * Dashboard configuration.
 *
 * @public
 */
export interface DashboardConfig {
  /**
   * Configuration for the filters panel.
   */
  filtersPanel?: DashboardFiltersPanelConfig;
  /**
   * Configuration for the dashboard header.
   */
  header?: DashboardHeaderConfig;
  /**
   * Configuration for the toolbar.
   *
   * @deprecated Use the `header` configuration section instead (`header.visible`).
   */
  toolbar?: {
    /**
     * Determines whether the toolbar is visible.
     *
     * If not specified, the default value is `true`.
     *
     * @deprecated Use `header.visible` instead.
     */
    visible: boolean;
  };
  /**
   * Configuration for the widgets panel.
   */
  widgetsPanel?: WidgetsPanelConfig;
  /**
   * Configuration for tabber widgets in the dashboard.
   */
  tabbers?: TabbersConfig;
}

/**
 * Dashboard configuration.
 *
 * @public
 */
export interface DashboardByIdConfig extends DashboardConfig {
  /**
   * Boolean flag indicating whether changes to the embedded dashboard should be saved to the dashboard in Fusion.
   *
   * If not specified, the default value is `false`.
   *
   * Limitations:
   * - WAT authentication does not support persistence.
   * - Currently only changes to dashboard filters are persisted.
   */
  persist?: boolean;
  /**
   * Whether to load the dashboard in shared mode (co-authoring feature).
   *
   * @internal
   * @default false
   */
  sharedMode?: boolean;
}

/**
 * Dashboard layout options.
 *
 * @public
 */
export interface DashboardLayoutOptions {
  /**
   * The layout of the dashboard widgets panel
   * If not provided, the widgets will be laid out in one column vertically by default.
   */
  widgetsPanel?: WidgetsPanelLayout;
}

export type { DashboardPersistenceManager };

/**
 * Props for the Dashboard component.
 *
 * @public
 */
export interface DashboardProps {
  /**
   * Optional unique identifier of the dashboard.
   *
   * For dashboards loaded from Fusion (for example, via `DashboardById`), this is populated with the dashboard OID.
   *
   * @internal
   */
  id?: string;
  /** The title of the dashboard. */
  title?: string;
  /**
   * Dashboard layout options.
   */
  layoutOptions?: DashboardLayoutOptions;
  /**
   * The configuration for the dashboard.
   */
  config?: DashboardConfig;
  /** The widgets to render in the dashboard. */
  widgets: WidgetProps[];
  /** The dashboard filters to be applied to each of the widgets based on the widget filter options. */
  filters?: Filter[] | FilterRelations;
  /** The default data source to use for the dashboard. */
  defaultDataSource?: DataSource;
  /** The options for each of the widgets. */
  widgetsOptions?: WidgetsOptions;
  /** The style options for the dashboard. */
  styleOptions?: DashboardStyleOptions;
  /**
   * Callback to receive changes.
   *
   * This callback is invoked when the dashboard state changes, such as filter updates,
   * layout changes, or widget deletions. See {@link DashboardChangeEvent} for all possible event types.
   * A host that owns `widgets` must apply `widgets/added`, or pass server-backed props
   * (`DashboardById`).
   *
   * @param event - The event that occurred.
   */
  onChange?: (event: DashboardChangeEvent) => void;

  /**
   * Receives the dashboard's controller when it is ready, and `null` when it is disposed (on
   * unmount or when the dashboard identity changes). A host that owns `widgets` must apply the
   * `widgets/added` change event, or pass server-backed props as `DashboardById` does.
   * A new callback on a live dashboard receives the same controller, once; the callback it replaces
   * receives nothing more, not even the later `null`. Pass a stable callback (from `useCallback`):
   * an inline function is a new callback on each render and receives the controller after each one.
   *
   * @sisenseInternal
   */
  onControllerReady?: (controller: DashboardController | null) => void;

  /**
   * The current user's rights on the dashboard, exposed through the controller's state.
   *
   * @internal
   */
  userAuth?: DashboardUserAuth;
  /**
   * Persistence manager for the dashboard.
   * @sisenseInternal
   */
  persistence?: DashboardPersistenceManager;
}

/**
 * Props for the Dashboard Header component.
 */
export interface DashboardHeaderProps {
  /** Built-in header items (title, spacer, edit-mode toolbar, toggles, menu) before user config is merged. */
  items?: HeaderItem[];
  /** User configuration for the header items. */
  config?: DashboardHeaderConfig;
}
