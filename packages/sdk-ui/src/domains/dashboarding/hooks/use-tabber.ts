import { useCallback, useMemo } from 'react';

import type { WidgetId, WidgetsPanelColumnLayout } from '@/domains/dashboarding/dashboard-model';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';
import { officialPluginByCsdkType, TABBER_FUSION_TYPE } from '@/domains/widgets/widget-identity';
import type { TabberButtonsWidgetProps } from '@/props';
import { useSyncedState } from '@/shared/hooks/use-synced-state';

/** Derives the rendered widgets panel layout from the authored one. */
export type WidgetPanelLayoutManager = {
  /** Returns the rendered layout for an authored layout. */
  manageLayout: (layout: WidgetsPanelColumnLayout) => WidgetsPanelColumnLayout;
  /** The manager's name. */
  name: string;
};

/** Hook that applies tabber widgets to dashboard widgets and layout. */
export type UseTabber = ({
  widgets,
  config,
}: {
  widgets: WidgetProps[];
  config?: TabbersConfig | undefined;
}) => {
  layoutManager: WidgetPanelLayoutManager;
  widgets: WidgetProps[];
};

/**
 * Configuration for a single tab in a tabber widget.
 *
 * @public
 */
export type TabberTabConfig = {
  /**
   * Widget IDs from the dashboard to display in the tab.
   */
  displayWidgetIds: string[];
};

/**
 * Configuration for a tabber widget.
 *
 * @public
 */
export type TabberConfig = {
  /**
   * Tabs configuration for the tabber widget.
   */
  tabs: TabberTabConfig[];
};

/**
 * Configuration for tabbers in a dashboard.
 * It includes separate configuration for each tabber.
 *
 * @public
 */
export type TabbersConfig = Record<WidgetId, TabberConfig>;

/**
 * Checks whether a widget is the SDK-shipped tabber: a custom widget whose type is registered in
 * `OFFICIAL_PLUGIN_WIDGETS` as the Fusion tabber.
 *
 * @param widget - The widget props.
 * @returns True for a tabber widget.
 */
export const isTabberButtonsWidget = (widget: WidgetProps): widget is TabberButtonsWidgetProps =>
  widget.widgetType === 'custom' &&
  officialPluginByCsdkType.get(widget.customWidgetType)?.fusionType === TABBER_FUSION_TYPE;

/**
 * Checks if a widget ID exists in the layout.
 * @param layout - The layout to search in.
 * @param widgetId - The widget ID to check for.
 * @returns True if the widget exists in the layout, false otherwise.
 */
function widgetExistsInLayout(layout: WidgetsPanelColumnLayout, widgetId: string): boolean {
  return layout.columns.some((column) =>
    column.rows.some((row) => row.cells.some((cell) => cell.widgetId === widgetId)),
  );
}

/**
 * Filters tabber config to only include tabbers that exist in the layout.
 * This ensures that deleted tabber widgets don't affect widget visibility.
 * @param tabbersConfig - The full tabber configuration.
 * @param layout - The current layout.
 * @returns Filtered tabber config containing only tabbers present in the layout.
 */
function filterTabbersConfigByLayout(
  tabbersConfig: TabbersConfig,
  layout: WidgetsPanelColumnLayout,
): TabbersConfig {
  const filteredConfig: TabbersConfig = {};
  for (const tabberId of Object.keys(tabbersConfig)) {
    if (widgetExistsInLayout(layout, tabberId)) {
      filteredConfig[tabberId] = tabbersConfig[tabberId];
    }
  }
  return filteredConfig;
}

/**
 * For each tabber widget config, the tab is visible in case it is either visible or not controlled by the tabber config at all.
 *
 * @param widgetId - The id of the widget to check.
 * @param tabbersOptions - The tabber configs, by tabber widget id.
 * @param tabberState - The selected tab index, by tabber widget id.
 * @returns True unless a tabber that controls the widget has a selected tab that does not show it.
 */
function isVisible(
  widgetId: string,
  tabbersOptions: TabbersConfig,
  tabberState: Record<string, number>,
): boolean {
  for (const tabberOid of Object.keys(tabbersOptions)) {
    const tabberConfig = tabbersOptions[tabberOid];
    const activeIndex = tabberState[tabberOid] ?? 0;
    const activeTab = tabberConfig.tabs[activeIndex];
    const currentConfigAffectsWidget = tabberConfig.tabs.some((tab: TabberTabConfig) =>
      tab.displayWidgetIds.includes(widgetId),
    );
    if (!currentConfigAffectsWidget) {
      continue;
    }

    if (!activeTab?.displayWidgetIds?.includes(widgetId)) {
      return false;
    }
  }
  return true;
}

/**
 * Gets the selected tabs from the list of widget props.
 * Returns a record of widget IDs and the index of the selected tab for each tabber widget.
 * @param widgets - The list of widget props.
 * @returns A record of widget IDs and the index of the selected tab for each tabber widget.
 */
const getSelectedTabsFromWidgets = (widgets: WidgetProps[]): Record<string, number> => {
  return widgets.reduce((acc: Record<string, number>, widget) => {
    if (isTabberButtonsWidget(widget) && widget.customOptions) {
      acc[widget.id] = widget.customOptions.activeTab ?? 0;
    }
    return acc;
  }, {});
};

/**
 * Hook that manages the selected tabs state for tabber widgets.
 * Synchronizes internal state with widget props and provides a setter for tab changes.
 * @param widgets - The list of widget props.
 * @returns A tuple of [selectedTabs, setSelectedTabs] where selectedTabs is a record of widget IDs to tab indices.
 */
const useSelectedTabs = (
  widgets: WidgetProps[],
): [Record<string, number>, React.Dispatch<React.SetStateAction<Record<string, number>>>] => {
  // Extract activeTab values from widget props
  const widgetTabs = useMemo(() => getSelectedTabsFromWidgets(widgets), [widgets]);

  // Sync internal state with widget props using the built-in hook
  return useSyncedState(widgetTabs);
};

/**
 * Hook that modifies widget properties so it became a tabber widget.
 * Incapsulates logic for updating layout via navigating tabs.
 * @param params - The dashboard widgets and the tabber configs, by tabber widget id.
 * @returns The widgets wired to their tabbers and a layout manager that hides the widgets of
 *   unselected tabs.
 */
export const useTabber: UseTabber = (params) => {
  const { widgets, config: tabbersConfigs = {} } = params;
  const [selectedTabs, setSelectedTabs] = useSelectedTabs(widgets);

  const widgetsWithTabberSubscription = useMemo(
    () =>
      widgets.map((widget): WidgetProps => {
        if (isTabberButtonsWidget(widget) && widget.customOptions) {
          return {
            ...widget,
            customOptions: {
              ...widget.customOptions,
              activeTab: selectedTabs[widget.id] ?? widget.customOptions.activeTab ?? 0,
              onTabSelected: (tab: number) => {
                setSelectedTabs((prev) => {
                  return { ...prev, [widget.id]: tab };
                });
              },
            },
          };
        }
        return widget;
      }),
    [widgets, selectedTabs, setSelectedTabs],
  );

  const layoutModifier = useCallback(
    (layout: WidgetsPanelColumnLayout): WidgetsPanelColumnLayout => {
      // If no tabbersOptions exist, don't touch the layout at all
      if (Object.keys(tabbersConfigs).length === 0) {
        return layout;
      }

      // Filter out tabber configs for tabbers that no longer exist in the layout
      // This handles the case when a tabber widget is deleted
      const activeTabbersConfig = filterTabbersConfigByLayout(tabbersConfigs, layout);

      return {
        ...layout,
        columns: layout.columns.map((column) => {
          return {
            ...column,
            rows: column.rows.map((row) => {
              return {
                ...row,
                cells: row.cells.map((cell) => {
                  const shouldBeVisible = isVisible(
                    cell.widgetId,
                    activeTabbersConfig,
                    selectedTabs,
                  );
                  return {
                    ...cell,
                    hidden: !shouldBeVisible,
                  };
                }),
              };
            }),
          };
        }),
      };
    },
    [tabbersConfigs, selectedTabs],
  );

  return {
    layoutManager: { manageLayout: layoutModifier, name: 'tabber-buttons' },
    widgets: widgetsWithTabberSubscription,
  };
};
