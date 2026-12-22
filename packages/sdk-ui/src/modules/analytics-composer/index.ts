export * from './types';
export * from './query';

/**
 * Utility functions to compose props and code for widgets.
 *
 * @internal
 * @sisenseInternal
 */
export * as widgetComposer from './widget/widget-composer';

/**
 * Utility functions to compose props and code for dashboards.
 *
 * @sisenseInternal
 */
export * as dashboardComposer from './dashboard/dashboard-composer';

/**
 * Utility functions to compose props and code for executing queries.
 *
 * @sisenseInternal
 */
export * as executeQueryComposer from './execute-query/execute-query-composer';

export * from './common/custom-superjson';

export * from './widget/chart-options/get-widget-options';

export * from './nlq-v3-translator';

// Built-in widget metadata (React-free)
export { getWidgetMetadata } from '@/domains/widgets/built-in-widgets/get-widget-metadata';
export type { CustomWidgetKey, WidgetKey } from '@/domains/widgets/widget-identity/widget-key';
// Every type the metadata reaches is exported here too, except the public ones (`DataPanelInput`,
// `ChartType`, `WidgetType` and the public parts of `FusionWidgetType`): they are released from
// `@sisense/sdk-ui` only, as one declaration cannot be both public and in-company.
export type {
  BuiltInWidgetKey,
  WidgetAbilities,
  WidgetInteraction,
} from '@/domains/widgets/widget-identity/types';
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
  FusionPluginWidgetType,
  FusionWidgetType,
  NarrativeWidgetType,
} from '@/domains/widgets/components/widget-by-id/types';
