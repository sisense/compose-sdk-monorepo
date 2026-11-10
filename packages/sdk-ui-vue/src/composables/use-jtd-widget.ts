import {
  type JumpToDashboardConfigForPivot as JumpToDashboardConfigForPivotPreact,
  type JumpToDashboardConfig as JumpToDashboardConfigPreact,
  useJtdWidget as useJtdWidgetPreact,
  type WidgetProps,
} from '@sisense/sdk-ui-preact';
import { HookAdapter } from '@sisense/sdk-ui-preact/internal';
import { onBeforeUnmount, ref, type Ref, toValue, watch } from 'vue';

import type { DashboardConfig } from '../components/dashboard';
import {
  createPluginContextConnector,
  createSisenseContextConnector,
  createThemeContextConnector,
} from '../helpers/context-connectors';
import type { MaybeRef, MaybeRefOrWithRefs } from '../types';
import { collectRefs, toPlainObject } from '../utils';
import { useTracking } from './use-tracking';

/**
 * Configuration for Jump To Dashboard functionality.
 * Allows users to navigate from a widget to another dashboard with contextual filtering.
 *
 * @public
 */
export interface JumpToDashboardConfig
  extends Omit<JumpToDashboardConfigPreact, 'targetDashboardConfig'> {
  /**
   * {@inheritDoc @sisense/sdk-ui!JumpToDashboardConfig.targetDashboardConfig}
   *
   * @default {}
   */
  targetDashboardConfig?: DashboardConfig;
}

/**
 * Configuration for Jump To Dashboard functionality for pivot widgets.
 * Used for pivot widgets, allowing to configure jumping to different dashboard from different dimensions
 *
 * @see {@link JumpToDashboardConfig}
 * @public
 */
export interface JumpToDashboardConfigForPivot
  extends Omit<JumpToDashboardConfigForPivotPreact, 'targetDashboardConfig'> {
  /**
   * {@inheritDoc @sisense/sdk-ui!JumpToDashboardConfig.targetDashboardConfig}
   *
   * @default {}
   */
  targetDashboardConfig?: DashboardConfig;
}

/**
 * Composable to add Jump To Dashboard (JTD) functionality to individual Widget components.
 *
 * Jump To Dashboard (JTD) allows users to navigate from one dashboard to another when interacting with widgets,
 * such as clicking on chart data points or using context menus. This composable is particularly useful when rendering
 * Widget components directly (not through a Dashboard component), but you still want JTD navigation functionality.
 *
 * For widgets that are part of a dashboard, consider using `applyJtdConfig` or `applyJtdConfigs` instead,
 * as they apply JTD configuration at the dashboard level rather than individual widget level.
 *
 * Note: dashboard-only 'includeDashboardFilters' is not supported and would just be ignored, since we do not have a dashboard in the current context.
 *
 * @example
 * Basic JTD configuration with right-click navigation.
 * ```vue
 * <script setup>
 * import { ref } from 'vue';
 * import { Widget, useJtdWidget } from '@sisense/sdk-ui-vue';
 *
 * const myWidgetProps = ref({
 *   id: 'widget-1',
 *   widgetType: 'chart',
 *   dataSource: 'Sample ECommerce',
 *   // ... other widget props
 * });
 *
 * const jtdConfig = {
 *   targets: [{ id: 'dashboard-1', caption: 'Sales Dashboard' }],
 *   interaction: {
 *     triggerMethod: 'rightclick',
 *     captionPrefix: 'Jump to'
 *   }
 * };
 *
 * const widgetWithJtd = useJtdWidget(myWidgetProps, jtdConfig);
 * </script>
 *
 * <template>
 *   <Widget v-bind="widgetWithJtd" />
 * </template>
 * ```
 *
 * @example
 * JTD configuration with multiple targets and custom styling.
 * ```vue
 * <script setup>
 * import { ref } from 'vue';
 * import { Widget, useJtdWidget } from '@sisense/sdk-ui-vue';
 *
 * const chartProps = ref({ ... });
 *
 * const jtdConfig = {
 *   enabled: true,
 *   targets: [
 *     { id: 'sales-dashboard', caption: 'Sales Analysis' },
 *     { id: 'marketing-dashboard', caption: 'Marketing Insights' }
 *   ],
 *   interaction: {
 *     triggerMethod: 'click',
 *     captionPrefix: 'Navigate to',
 *     showIcon: true
 *   },
 *   filtering: {
 *     mergeWithTargetFilters: true,
 *     includeWidgetFilters: true
 *   }
 * };
 *
 * const widgetWithJtd = useJtdWidget(chartProps, jtdConfig);
 * </script>
 *
 * <template>
 *   <Widget v-bind="widgetWithJtd" />
 * </template>
 * ```
 *
 * @param widgetProps - Widget properties to enhance with JTD functionality (can be a ref or plain object)
 * @param config - Jump To Dashboard configuration
 * @returns Computed ref containing enhanced widget props with JTD navigation capabilities
 * @group Dashboards
 * @public
 */
export const useJtdWidget = (
  widgetProps: MaybeRef<WidgetProps | null>,
  config: MaybeRefOrWithRefs<JumpToDashboardConfig | JumpToDashboardConfigForPivot>,
): Ref<WidgetProps | null> => {
  useTracking('useJtdWidget');

  const hookAdapter = new HookAdapter(useJtdWidgetPreact, [
    createPluginContextConnector(),
    createSisenseContextConnector(),
    createThemeContextConnector(),
  ]);

  const enhancedWidgetProps = ref<WidgetProps | null>(null);

  hookAdapter.subscribe((result) => {
    enhancedWidgetProps.value = result;
  });

  const runHook = () => {
    const props = toValue(widgetProps);
    // The Vue and preact JTD configs differ only in the flavor of custom header item components
    // carried inside `config.targetDashboardConfig.header`; this navigation boundary never renders
    // them, so the config is structurally reused and only re-typed (mirrors the dashboard props
    // helpers).
    const plainConfig = toPlainObject(config) as unknown as
      | JumpToDashboardConfigPreact
      | JumpToDashboardConfigForPivotPreact;
    hookAdapter.run(props, plainConfig);
  };

  // Initial run
  runHook();

  // Watch for changes
  watch([...collectRefs(widgetProps), ...collectRefs(config)], () => {
    runHook();
  });

  onBeforeUnmount(() => {
    hookAdapter.destroy();
  });

  return enhancedWidgetProps;
};
