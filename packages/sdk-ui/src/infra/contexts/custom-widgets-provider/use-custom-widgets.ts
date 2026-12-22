import { useCallback } from 'react';

import { useWidgetDefinitionRegistryRoot } from '@/domains/widgets/widget-definitions';
import { customWidgetKey } from '@/domains/widgets/widget-identity';
import { toLegacyWidgetDefinition } from '@/infra/plugins/widget-plugins/to-legacy-widget-definition';
import type { CustomVisualization } from '@/infra/plugins/widget-plugins/types';

import type { CustomWidgetComponent, CustomWidgetComponentProps } from './types';

/**
 * Hook that provides API for configuring custom widgets.
 *
 * @example
 * Example of registering a custom widget in a dashboard:
 * ```tsx
 * import { useEffect } from 'react';
 * import { useCustomWidgets, DashboardById } from '@sisense/sdk-ui';
 * import CustomHistogramWidget from './custom-histogram-widget';
 *
 * const Example = () => {
 *   const { registerCustomWidget, unregisterCustomWidget } = useCustomWidgets();
 *
 *   useEffect(() => {
 *     registerCustomWidget('histogramwidget', CustomHistogramWidget);
 *     // Optionally unregister on unmount (e.g. if the widget should only be available within this component)
 *     return () => unregisterCustomWidget('histogramwidget');
 *   }, [registerCustomWidget, unregisterCustomWidget]);
 *
 *   return <DashboardById dashboardOid="your-dashboard-oid" />;
 * }
 * ```
 * @returns Functions to register, unregister, check and get custom widgets.
 * @group Dashboards
 * @public
 */
export const useCustomWidgets = (): UseCustomWidgetsResult => {
  // The stable root, from its own context: neither this hook's caller re-renders nor its callbacks
  // change on a registration, so an effect that registers does not re-run itself.
  const widgetRegistry = useWidgetDefinitionRegistryRoot();

  const registerCustomWidget = useCallback(
    <T = unknown>(customWidgetType: string, customWidget: CustomWidgetComponent<T>) => {
      widgetRegistry.register(
        toLegacyWidgetDefinition(customWidgetType, customWidget as CustomVisualization),
        'legacy',
      );
    },
    [widgetRegistry],
  );

  const unregisterCustomWidget = useCallback(
    (customWidgetType: string) => {
      widgetRegistry.unregister(customWidgetKey(customWidgetType), 'legacy');
    },
    [widgetRegistry],
  );

  const hasCustomWidget = useCallback(
    (customWidgetType: string) => widgetRegistry.has(customWidgetKey(customWidgetType), 'legacy'),
    [widgetRegistry],
  );

  const getCustomWidget = useCallback(
    (customWidgetType: string) =>
      widgetRegistry.get(customWidgetKey(customWidgetType), 'legacy')?.visualization.Component as
        | CustomWidgetComponent
        | undefined,
    [widgetRegistry],
  );

  return {
    registerCustomWidget,
    unregisterCustomWidget,
    hasCustomWidget,
    getCustomWidget,
  };
};

/**
 * Result of the `useCustomWidgets` hook.
 *
 * @public
 */
export type UseCustomWidgetsResult = {
  /**
   * Registers a custom widget. A key a widget plugin also holds is kept and takes effect when the
   * plugin is removed.
   */
  registerCustomWidget: <T = CustomWidgetComponentProps>(
    customWidgetType: string,
    customWidget: CustomWidgetComponent<T>,
  ) => void;
  /** Unregisters a legacy custom widget for the given type name. */
  unregisterCustomWidget: (customWidgetType: string) => void;
  /**
   * Checks if a custom widget is registered through this hook (or the framework adapter). Answers
   * for that registration only: a widget plugin's widget is not reported, and a registration under
   * a key a plugin also holds is reported although the plugin's widget renders until the plugin is
   * removed.
   */
  hasCustomWidget: (customWidgetType: string) => boolean;
  /**
   * Gets a custom widget registered through this hook (or the framework adapter). Answers for that
   * registration only: a widget plugin's widget is not returned, and a registration under a key a
   * plugin also holds is returned although the plugin's widget renders until the plugin is removed.
   */
  getCustomWidget: (customWidgetType: string) => CustomWidgetComponent | undefined;
};
