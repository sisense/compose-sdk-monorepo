import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import { type Filter } from '@sisense/sdk-data';

import type { WidgetsOptions } from '@/domains/dashboarding/dashboard-model/types';
import { canJumpToDashboard } from '@/domains/dashboarding/hooks/jtd/can-jump-to-dashboard';
import { normalizeToJtdConfig } from '@/domains/dashboarding/hooks/jtd/jtd-config-transformers';
import {
  type JtdActions,
  type JtdWidgetTransformConfig,
} from '@/domains/dashboarding/hooks/jtd/jtd-types';
import type { JtdConfig } from '@/domains/dashboarding/hooks/jtd/jtd-types';
// Import JTD-specific functions and types
import {
  addJtdIconToHeader,
  applyClickNavigationForChart,
  applyClickNavigationForPivot,
  applyClickNavigationForText,
  applyPivotLinkStyling,
  applyRightClickNavigation,
  applyRightClickNavigationForPivot,
} from '@/domains/dashboarding/hooks/jtd/jtd-widget-transforms';
import {
  isChartWidgetProps,
  isPivotTableWidgetProps,
  isTextWidgetProps,
} from '@/domains/widgets/components/widget-by-id/utils';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';
import type { OpenMenuFn } from '@/infra/contexts/menu-provider/types.js';
import { useModal } from '@/infra/contexts/modal-provider/use-modal';
import { useSisenseContext } from '@/infra/contexts/sisense-context/sisense-context';
import { useThemeContext } from '@/infra/contexts/theme-provider';
import { getDefaultThemeSettings } from '@/infra/contexts/theme-provider/default-theme-settings';

/**
 * Configuration for applying JTD functionality to a widget.
 */
type JtdApplyConfig = {
  /** The widget's JTD config, in the internal format. */
  normalizedJtdConfig: JtdConfig;
  /** The dashboard filters. */
  dashboardFilters: Filter[];
  /** The widget's own filters. */
  originalWidgetFilters: Filter[];
  /** Extra filters to apply with highest priority. */
  extraFilters?: Filter[];
  /** Functions that open the target dashboard and the menu. */
  actions: JtdActions;
  /** The color of pivot cells that link to a dashboard. */
  hyperlinkColor?: string;
};

/**
 * Shared function to apply JTD functionality to a widget.
 * Extracted to avoid code duplication between use-jtd.ts and use-jtd-widget.ts.
 *
 * Widgets that JTD does not apply to at run time in the config's trigger mode (see
 * `canJumpToDashboard`), and configs without a trigger mode, are returned unchanged.
 *
 * @param widgetProps - The widget props to enhance.
 * @param config - JTD application configuration.
 * @returns Enhanced widget props with JTD functionality.
 */
export const applyJtdToWidget = (widgetProps: WidgetProps, config: JtdApplyConfig): WidgetProps => {
  const {
    normalizedJtdConfig,
    dashboardFilters,
    originalWidgetFilters,
    extraFilters,
    actions,
    hyperlinkColor = getDefaultThemeSettings().typography.hyperlinkColor,
  } = config;

  const { navigateType } = normalizedJtdConfig;
  if (
    !normalizedJtdConfig.enabled ||
    !normalizedJtdConfig.jumpTargets?.length ||
    !navigateType ||
    !canJumpToDashboard(widgetProps, navigateType)
  ) {
    return widgetProps;
  }

  let updatedProps = widgetProps;

  // Create config object for JTD transforms
  const jtdTransformConfig: JtdWidgetTransformConfig = {
    jtdConfig: normalizedJtdConfig,
    dashboardFilters,
    originalWidgetFilters,
    extraFilters,
  };

  // Apply navigation handlers based on configuration
  if (normalizedJtdConfig.navigateType === 'click' && !isPivotTableWidgetProps(updatedProps)) {
    if (isChartWidgetProps(updatedProps)) {
      updatedProps = applyClickNavigationForChart(updatedProps, jtdTransformConfig, actions);
    } else if (isTextWidgetProps(updatedProps)) {
      updatedProps = applyClickNavigationForText(updatedProps, jtdTransformConfig, actions);
    }
  } else if (normalizedJtdConfig.navigateType === 'rightclick') {
    if (isChartWidgetProps(updatedProps)) {
      updatedProps = applyRightClickNavigation(updatedProps, jtdTransformConfig, actions);
    } else if (isPivotTableWidgetProps(updatedProps)) {
      updatedProps = applyRightClickNavigationForPivot(updatedProps, jtdTransformConfig, actions);
    }
  } else if (
    normalizedJtdConfig.navigateType === 'click' &&
    isPivotTableWidgetProps(updatedProps)
  ) {
    updatedProps = applyClickNavigationForPivot(updatedProps, jtdTransformConfig, actions);

    updatedProps = applyPivotLinkStyling(updatedProps, jtdTransformConfig, hyperlinkColor);
  }

  // Add JTD icon if configured
  if (normalizedJtdConfig.showJtdIcon) {
    updatedProps = addJtdIconToHeader(updatedProps, navigateType);
  }

  return updatedProps;
};

/**
 * Configuration of {@link useJtdInternal}.
 */
type UseJtdInternalConfig = {
  /** The widget options of the dashboard. */
  widgetOptions: WidgetsOptions;
  /** The dashboard filters to use. */
  dashboardFilters?: Filter[];
  /** The widget filters to use, by widget id. */
  widgetFilters?: Map<string, Filter[]>;
  /** Extra filters to apply with highest priority. */
  extraFilters?: Filter[];
  /** The open menu function to use. */
  openMenu: OpenMenuFn;
};

/**
 * Internal Jump To Dashboard (JTD) hook.
 * Implements the JTD functionality for each widget with JTD config.
 * Supports both legacy JtdConfig and new JumpToDashboardConfig formats.
 *
 * @param config - The configuration object.
 * @returns The connect to widget props function.
 */
export const useJtdInternal = (config: UseJtdInternalConfig) => {
  const {
    widgetOptions,
    dashboardFilters = [],
    widgetFilters = new Map<string, Filter[]>(),
    openMenu,
    extraFilters,
  } = config;
  const { openModal } = useModal();
  const translate = useTranslation().t;
  const { app } = useSisenseContext();
  const { themeSettings } = useThemeContext();

  const connectToWidgetProps = useCallback(
    (widgetProps: WidgetProps) => {
      if (!app?.settings.jumpToDashboardConfig?.enabled) {
        return widgetProps;
      }

      const jtdConfig = widgetOptions[widgetProps.id]?.jtdConfig;
      if (!jtdConfig) {
        return widgetProps;
      }

      // Normalize config to legacy JtdConfig format for internal use
      const normalizedJtdConfig = normalizeToJtdConfig(jtdConfig, widgetProps);

      // Get original widget filters
      const originalWidgetFilters = widgetFilters.get(widgetProps.id) || [];

      // Create action objects
      const actions: JtdActions = {
        openModal,
        openMenu,
        translate,
      };

      return applyJtdToWidget(widgetProps, {
        normalizedJtdConfig,
        dashboardFilters,
        originalWidgetFilters,
        extraFilters: extraFilters || normalizedJtdConfig.extraFilters,
        actions,
        hyperlinkColor: themeSettings?.typography?.hyperlinkColor,
      });
    },
    [
      extraFilters,
      widgetOptions,
      openMenu,
      openModal,
      dashboardFilters,
      widgetFilters,
      translate,
      themeSettings.typography.hyperlinkColor,
      app?.settings.jumpToDashboardConfig?.enabled,
    ],
  );

  return {
    connectToWidgetProps,
  };
};

// Re-export JTD functions for backward compatibility and testing
export * from './jtd';

// Re-export the standalone widget hook
export { useJtdWidget } from './use-jtd-widget';
