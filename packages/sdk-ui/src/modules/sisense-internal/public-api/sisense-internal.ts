/**
 * Sisense-internal API exports.
 *
 * Such APIs are for in-company usage only.
 * These APIs may change for in-company needs and are not part of the public contract.
 */

// Dashboarding
export { translateFiltersAndRelationsToDto } from '@/domains/dashboarding/dashboard-model/use-dashboard-model/dashboard-model-reducer/utils.js';
export { UseDashboardModelActionType } from '@/domains/dashboarding/dashboard-model/use-dashboard-model/dashboard-model-reducer/types.js';
export { type DashboardDto } from '@/infra/api/types/dashboard-dto';
export {
  type WidgetDto,
  type FusionWidgetType,
  type FusionPluginWidgetType,
  type NarrativeWidgetType,
} from '@/domains/widgets/components/widget-by-id/types';
export { getDashboardModel } from '@/domains/dashboarding/dashboard-model/get-dashboard-model.js';
export { useDashboardModel } from '@/domains/dashboarding/dashboard-model';
export {
  getDashboardWidgetQueryParams,
  type DashboardWidgetQueryParams,
} from '@/domains/dashboarding/common-filters/dashboard-widget-query.js';

// Scroll to a widget and highlight it — one animation for every dashboard host.
export {
  revealWidget,
  type RevealWidgetOptions,
} from '@/domains/dashboarding/reveal-widget/reveal-widget.js';

// Add a dashboard filter to the dashboard as filter widgets — one plan for every host's tile menu.
// The same mapping gives the type a filter widget dimension takes to show a filter it follows.
export {
  planFilterConversion,
  resolveFollowedFilterType,
} from '@/domains/dashboarding/convert-filter-to-widget';
export type {
  ConversionReasonCode,
  ConversionWidgetType,
  FilterConversionOptions,
  FilterToWidgetPlan,
  FollowedFilterType,
  DashboardFilterJaql,
  PlannedDimensionJaql,
  PlannedWidget,
} from '@/domains/dashboarding/convert-filter-to-widget';

// Tracking Decorators
export { withTracking } from '@/infra/decorators/component-decorators/with-tracking';

// Tracking of the Assistant's own product events
export {
  useTrackAssistantEvent,
  type TrackAssistantEvent,
} from '@/shared/hooks/use-track-assistant-event';

// Widget metadata — for hosts that read the built-in widget types (data panels, assistants) from
// Compose SDK instead of keeping their own copies.
export { getWidgetMetadata } from '@/domains/widgets/built-in-widgets/get-widget-metadata';
export type { CustomWidgetKey, WidgetKey } from '@/domains/widgets/widget-identity/widget-key';
export type {
  BuiltInWidgetKey,
  WidgetAbilities,
  WidgetInteraction,
} from '@/domains/widgets/widget-identity/types';
export { resolvePluginAbilities } from '@/infra/plugins/widget-plugins/resolve-plugin-abilities';

// Widget data slots — for host editors that build data panels from Compose SDK slot descriptions.
export {
  evaluateCondition,
  isDataPanelInputVisible,
  isValidCondition,
} from '@/domains/widgets/widget-metadata/condition';
export type {
  Condition,
  ConditionContext,
  WithVisibleWhen,
} from '@/domains/widgets/widget-metadata/condition';
export type {
  DataPanelColoringMode,
  DataPanelConfig,
  DataPanelItemCapability,
  JsonSchema,
  VisualizationSkeletonVariant,
  WidgetMetadata,
} from '@/domains/widgets/widget-metadata/types';
// The data options keys of a widget type, projected from its metadata (React-free)
export { dataOptionsKeysOf } from '@/domains/widgets/widget-metadata/data-options-keys';
export type {
  DataOptionsKey,
  DataOptionsKeyCardinality,
  DataOptionsKeyKind,
} from '@/domains/widgets/widget-metadata/data-options-keys';

// The registered widget types — the React twin of `getWidgetMetadata`, for a host that needs every
// widget type the app can render, plugins included. Registration stays with `useCustomWidgets`.
export { useWidgetMetadata } from '@/domains/widgets/widget-definitions';

// Plugins
export { createDataOptionsFromPanels } from '@/domains/widgets/components/widget-by-id/translate-widget-data-options';
export { extractCombinedFilters } from '@/domains/widgets/components/widget-by-id/translate-dashboard-filters';

// Theming
export { useThemeContext } from '@/infra/contexts/theme-provider';

// Filter widget control theming — for a host design panel that has to show, and recognize,
// the colors a control takes from the dashboard theme when nothing has been restyled.
export {
  filterWidgetThemeColorsFromDesignSettings,
  getFilterWidgetControlDefaults,
} from '@/domains/widgets/components/filter-widget/filter-widget-theme';
export type {
  FilterWidgetControlColorDefaults,
  FilterWidgetDesignSettingsLike,
} from '@/domains/widgets/components/filter-widget/filter-widget-theme';

// Time Frame catalogue — for a host design panel that curates the offered frames.
export {
  CATALOGUE_ORDER as TIME_FRAME_CATALOGUE_ORDER,
  DEFAULT_TIME_FRAME_KEYS,
  LEVEL_FRAMES as TIME_FRAME_LEVEL_FRAMES,
  RANGE_GRAINS as TIME_FRAME_RANGE_GRAINS,
  readTimeFramesInput,
  resolveTimeFrameKey,
  specKey as timeFrameSpecKey,
} from '@/domains/widgets/components/filter-widget/time-frame';
export type {
  RelativeSpec as TimeFrameSpec,
  RangeGrain as TimeFrameGrain,
  Tense as TimeFrameTense,
} from '@/domains/widgets/components/filter-widget/time-frame';

// App settings hook and type
export { useAppSettings } from '@/shared/hooks/use-app-settings';
export { useHttpClient } from '@/shared/hooks/use-http-client';
export type { AiFeatureFlags, AppSettings } from '@/infra/app/settings/settings';

// Mark every request of a subtree with telemetry headers (e.g. requests made by an assistant).
export {
  RequestHeadersProvider,
  type RequestHeadersProviderProps,
} from '@/infra/contexts/sisense-context/request-headers-provider';

// One connection shared by every SisenseContextProvider of the page, through its `client` prop.
export { createSisenseClient } from '@/infra/client/create-sisense-client';
export type { SisenseClient, SisenseClientOptions } from '@/infra/client/types';
export type { GlobalsObject } from '@/infra/app/settings/types';

// QuotaNotification component and hooks
export { QuotaNotification } from '@/shared/components/quota-notification/quota-notification.js';
export type { QuotaNotificationProps } from '@/shared/components/quota-notification/quota-notification.js';
export { useQuotaNotification } from '@/shared/hooks/use-quota-notification.js';
export type {
  QuotaNotificationOptions,
  QuotaApiResponse,
  QuotaState,
} from '@/shared/hooks/use-quota-notification.js';

// Components
export { LoadingIndicator } from '@/shared/components/loading-indicator.js';
export { DataSchemaBrowser } from '@/domains/data-browser/data-schema-browser/data-schema-browser.js';

// Narrative
export { type NarrativeQueryParams } from '@/domains/narrative/core/build-narrative-request.js';
export {
  useGetWidgetNarrative,
  type UseGetWidgetNarrativeParams,
  type UseGetWidgetNarrativeResult,
} from '@/domains/narrative/hooks/use-get-widget-narrative.js';
export {
  WidgetNarrative,
  type WidgetNarrativeProps,
} from '@/domains/narrative/components/widget-narrative.js';
export {
  withNarrativeRequestOptions,
  type NarrativeRequestOptions,
} from '@/domains/narrative/core/with-narrative-request-options.js';

// Dashboard narrative — for a host that shows a dashboard's narrative outside the narrative widget
export {
  getNarrativeFromDashboard,
  type DashboardNarrativeResult,
  type GetNarrativeFromDashboardOptions,
} from '@/domains/narrative/core/get-narrative-from-dashboard.js';
export type {
  NarrativeData,
  NarrativeInsight,
} from '@/domains/narrative/components/narrative/types.js';

// Others
export type { NlqChartWidgetStyleOptions } from '@/types';
export { isChartWidgetProps } from '@/domains/widgets/components/widget-by-id/utils.js';
export { isPivotTableWidgetProps } from '@/domains/widgets/components/widget-by-id/utils.js';
// The pivot cell transforms, global styles and cell events of a host's widget scripts.
export type {
  PivotScriptCellEvent,
  PivotScriptCellEventHandler,
  PivotScripts,
} from '@/domains/visualizations/components/pivot-table/pivot-scripts.js';
export { isCustomWidgetProps } from '@/domains/widgets/components/widget-by-id/utils';
// Read by the Fusion Embed code popup from the host's runtime bundle.
export { getChartType } from '@/domains/widgets/components/widget-by-id/utils.js';

// Dashboard module
export {
  DashboardModule,
  type DashboardModuleApi,
} from '@/domains/dashboarding/dashboard-module/dashboard-module.js';
export type {
  DashboardCustomization,
  DashboardStateApi,
} from '@/domains/dashboarding/dashboard-module/types.js';

// Dashboard controller
export type {
  AddWidgetOptions,
  DashboardController,
  DispatchResult,
} from '@/domains/dashboarding/state/controller.js';
export {
  DashboardControllerError,
  isDashboardControllerError,
  type DashboardControllerErrorCode,
} from '@/domains/dashboarding/state/errors.js';
export type {
  DashboardAction,
  DashboardActionOf,
} from '@/domains/dashboarding/state/actions/index.js';
export type {
  DashboardDocument,
  DashboardStateSnapshot,
} from '@/domains/dashboarding/state/types.js';
export type { DashboardUserAuth } from '@/domains/dashboarding/dashboard-model';
export { withHeaderItem } from '@/domains/dashboarding/dashboard-helpers.js';

// Dashboard persistence
/* legacy */
export { useDashboardPersistence } from '@/domains/dashboarding/dashboard-model';

/* recommended approach */
export { createDashboardPersistenceManager } from '@/domains/dashboarding/persistence/persistence-manager.js';
export type { DashboardPersistenceManager } from '@/domains/dashboarding/persistence/types.js';

export { type ChartTableToggleLabels } from '@/domains/widgets/chart-table-toggle/chart-table-toggle-button.js';
export {
  useChartTableToggle,
  type UseChartTableToggleOptions,
} from '@/domains/widgets/chart-table-toggle/use-chart-table-toggle.js';
export {
  useWidgetsChartTableToggle,
  type ChartTableToggleWidget,
  type UseWidgetsChartTableToggleOptions,
} from '@/domains/widgets/chart-table-toggle/use-widgets-chart-table-toggle.js';

// Query Definition (read-only pills above widget in canvas)
export {
  QueryDefinition,
  type QueryDefinitionProps,
  type QueryDefinitionCustomPill,
  type QueryPillColor,
} from '@/domains/visualizations/core/query-definition';

// Query params comparison
export { haveQueryParamsChanged } from '@/domains/query-execution/hooks/shared/query-params-comparator.js';
export type { BaseQueryParams } from '@/domains/query-execution/types.js';

// Data browser popover — Fusion uses it as the FilterWidget
// dimension picker (the host's runtime bundle exposes it to the AngularJS host).
export { AddFilterPopover } from '@/domains/data-browser/add-filter-popover/add-filter-popover.js';
export { AddFilterDataBrowser } from '@/domains/data-browser/add-filter-popover/add-filter-data-browser.js';

// Formula editor — mounted by the Fusion widget editor through the sisense-client
// `formula-editor` wrapper app, in place of the legacy formula editor.
export { FormulaEditor, useSharedFormulas } from '@/domains/formulas/formula-editor';
// Shared formula Manage dialog — one shared formula on its overview, for a host page that lists them.
export { SharedFormulaManageDialog } from '@/domains/formulas/formula-editor';
// Shared formula Create dialog — a new shared formula from + Add new on a host page that lists them.
export { SharedFormulaCreateDialog } from '@/domains/formulas/formula-editor';
// Shared formula Delete dialog — the confirmation before a delete, for a host page that lists them.
export { SharedFormulaDeleteDialog } from '@/domains/formulas/formula-editor';
// Also in `./internal`: the wrapper lists a data source's columns for the editor with it.
export { useGetDataSourceFields } from '@/domains/data-browser/data-source-dimensional-model';
export type {
  AiExplainRequest,
  AiFormulaRequest,
  AiFormulaResult,
  FormulaEditorProps,
  FormulaColumn,
  FormulaColumnType,
  FormulaEditorAiConfig,
  FormulaEditorBox,
  FormulaEditorConfig,
  FormulaEditorInset,
  FormulaEditorSize,
  FormulaDraft,
  FunctionEntry,
  SharedFormula,
  SharedFormulaAccess,
  SharedFormulaCreateDetails,
  SharedFormulaCreateDialogProps,
  SharedFormulaDeleteDialogProps,
  SharedFormulaDetails,
  SharedFormulaItem,
  SharedFormulaManageDialogProps,
} from '@/domains/formulas/formula-editor';

// Translations — for a host that builds its own runtime bundle from the package entries
export { registerAllTranslations } from '@/infra/translation/register-all-translations.js';
