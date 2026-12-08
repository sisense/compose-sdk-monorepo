export { DashboardById } from './dashboard-by-id.js';
export { Dashboard } from './dashboard.js';
export {
  useComposedDashboard,
  useComposedDashboardInternal,
  type ComposableDashboardProps,
  type UseComposedDashboardOptions,
  type ComposedDashboardResult,
} from './use-composed-dashboard.js';
export { useDashboardTheme, type DashboardThemeParams } from './use-dashboard-theme.js';

// Dashboard persistence
export { createDashboardPersistenceManager } from './persistence/persistence-manager.js';
export type { DashboardPersistenceManager } from './persistence/types.js';

// Dashboard Hooks
export * from './hooks/index.js';
export type {
  DashboardByIdProps,
  DashboardProps,
  DashboardLayoutOptions,
  DashboardStyleOptions,
  DashboardConfig,
  DashboardByIdConfig,
  WidgetsPanelConfig,
  EditModeConfig,
  DashboardFiltersPanelConfig,
  TabbersConfig,
  TabberConfig,
  TabberTabConfig,
  DashboardChangeEvent,
  DashboardFiltersUpdatedEvent,
  DashboardFiltersPanelCollapseChangedEvent,
  DashboardFiltersPanelUpdateOnEveryChangeChangedEvent,
  DashboardFiltersPanelPendingChangesChangedEvent,
  DashboardWidgetsPanelLayoutUpdatedEvent,
  DashboardWidgetsPanelIsEditingChangedEvent,
  DashboardWidgetsDeletedEvent,
  DashboardWidgetDateLevelChangedEvent,
  DashboardWidgetsAddedEvent,
  DashboardWidgetUpdatedEvent,
} from './types.js';
export type { DashboardController, AddWidgetOptions, DispatchResult } from './state/controller.js';
export {
  DashboardControllerError,
  isDashboardControllerError,
  type DashboardControllerErrorCode,
} from './state/errors.js';
export type { DashboardAction, DashboardActionOf } from './state/actions/index.js';
export type { DashboardDocument, DashboardStateSnapshot } from './state/types.js';
