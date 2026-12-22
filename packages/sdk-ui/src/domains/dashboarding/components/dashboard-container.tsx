import { useMemo, useRef } from 'react';

import styled from '@emotion/styled';
import type { DataSource } from '@sisense/sdk-data';

import { ContentPanel } from '@/domains/dashboarding/components/content-panel';
import { DASHBOARD_HEADER_HEIGHT } from '@/domains/dashboarding/components/dashboard-header/constants';
import { DashboardHeader } from '@/domains/dashboarding/components/dashboard-header/dashboard-header';
import { DashboardHeaderTargets } from '@/domains/dashboarding/components/dashboard-header/dashboard-header-targets';
import { createDashboardTitleItem } from '@/domains/dashboarding/components/dashboard-header/dashboard-header-title';
import { EditableLayout } from '@/domains/dashboarding/components/editable-layout/editable-layout';
import { HorizontalCollapse } from '@/domains/dashboarding/components/horizontal-collapse';
import { WidgetsBlockedProvider } from '@/domains/dashboarding/components/pending-changes-cover';
import { UpdateBall } from '@/domains/dashboarding/components/update-ball';
import { useDashboardWidgetLinks } from '@/domains/dashboarding/hooks/use-dashboard-widget-links.js';
import type { DashboardContainerProps } from '@/domains/dashboarding/types';
import {
  getDefaultWidgetsPanelLayout,
  getDividerStyle,
  isDashboardHeaderVisible,
} from '@/domains/dashboarding/utils';
import { FiltersPanel } from '@/domains/filters';
import { withNarrativeWidgetLinks } from '@/domains/narrative/core/with-narrative-widget-links.js';
import { createHeaderSpacerItem } from '@/domains/shared/header';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';
import { ThemeProvider, useThemeContext } from '@/infra/contexts/theme-provider';
import type { Themable } from '@/infra/contexts/theme-provider/types';
import { getDataSourceTitle } from '@/shared/utils/data-sources-utils';

const DashboardWrapper = styled.div<Themable>`
  /* Fill the container (and shrink within a flex parent) instead of hugging content, so a long
     header title ellipsizes rather than widening the dashboard. */
  width: 100%;
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  background-color: ${({ theme }) => theme.dashboard.backgroundColor};
  color: ${({ theme }) => theme.typography.primaryTextColor};
  display: flex;
  max-height: 100%;
  border: ${({ theme }) =>
    getDividerStyle(theme.dashboard.borderColor, theme.dashboard.borderWidth)};
`;

const ContentColumn = styled.div<Themable & { showRightBorder: boolean }>`
  background-color: ${({ theme }) => theme.dashboard.backgroundColor};
  flex-grow: 1;
  flex-shrink: 1;
  /* Allow the column to shrink below its content's intrinsic width so the header can clip. */
  min-width: 0;

  display: flex;
  flex-direction: column;
  max-height: 100%;
  /* Anchors the overlay and the update ball. */
  position: relative;
`;

const ContentPanelWrapper = styled.div<{
  responsive?: boolean;
}>`
  max-height: 100%;
  overflow: auto;
  container-type: ${({ responsive }) => (responsive ? 'inline-size' : 'unset')};
  container-name: content-panel-container;
`;

/**
 * Lays out a dashboard: its header, its widgets panel (static or editable) and its filters panel.
 *
 * @param props - {@link DashboardContainerProps}.
 * @returns The dashboard layout.
 */
export const DashboardContainer = (props: DashboardContainerProps) => {
  const {
    editMode,
    onLayoutChange,
    headerItems,
    headerConfig,
    title,
    layoutOptions,
    config,
    widgets,
    filters,
    onFiltersChange,
    defaultDataSource,
    filterPanelCollapsed,
    onFilterPanelCollapsedChange,
    filterWidgetLinkedIds,
    filterTilePropsMap,
    updateOnEveryChange,
    onApplyPendingFilters,
  } = props;
  const { themeSettings } = useThemeContext();

  const isLayoutResponsive = config?.widgetsPanel?.responsive ?? false;
  const isHeaderVisible = isDashboardHeaderVisible(config);
  const isFiltersPanelVisible = config?.filtersPanel?.visible !== false;
  const hideFiltersPanelCollapseArrow =
    isHeaderVisible &&
    isFiltersPanelVisible &&
    (config?.filtersPanel?.showFilterIconInToolbar ?? false);

  const layout = useMemo(() => {
    return layoutOptions?.widgetsPanel ?? getDefaultWidgetsPanelLayout(widgets);
  }, [layoutOptions, widgets]);

  const panelRef = useRef<HTMLDivElement>(null);
  const widgetLinks = useDashboardWidgetLinks(widgets, layout, panelRef);
  const linkedWidgets = useMemo(
    () => withNarrativeWidgetLinks(widgetLinks)(widgets),
    [widgetLinks, widgets],
  );

  // Build the unified header items list: the title leads, followed by the flexible center spacer,
  // then the action items. The title and spacer are built-in items like any other, so custom items
  // can be placed before the title (`first` / `before: Title`), around the spacer, or `auto`
  // (after the spacer).
  const items = useMemo(
    () => [
      createDashboardTitleItem(title),
      createHeaderSpacerItem(DashboardHeaderTargets.Spacer),
      ...(headerItems ?? []),
    ],
    [title, headerItems],
  );

  return (
    <DashboardWrapper theme={themeSettings}>
      <ContentColumn theme={themeSettings} showRightBorder={!isFiltersPanelVisible}>
        {isHeaderVisible && <DashboardHeader items={items} config={headerConfig} />}
        <ContentPanelWrapper
          ref={panelRef}
          responsive={isLayoutResponsive}
          data-testid="csdk-widgets-panel"
        >
          {/* While filter changes wait, every widget but a filter widget covers itself. */}
          <WidgetsBlockedProvider value={onApplyPendingFilters !== undefined}>
            {editMode ? (
              <EditableLayout
                layout={layout}
                widgets={linkedWidgets}
                onLayoutChange={onLayoutChange}
                config={{
                  showDragHandleIcon: config?.widgetsPanel?.editMode?.showDragHandleIcon,
                  deleteWidgetEnabled: config?.widgetsPanel?.editMode?.deleteWidget?.enabled,
                }}
              />
            ) : (
              <ContentPanel
                layout={layout}
                responsive={isLayoutResponsive}
                widgets={linkedWidgets}
              />
            )}
          </WidgetsBlockedProvider>
        </ContentPanelWrapper>
        {onApplyPendingFilters && (
          <UpdateBall
            top={`calc(${isHeaderVisible ? DASHBOARD_HEADER_HEIGHT : 0}px + min(48px, 12%))`}
            onClick={onApplyPendingFilters}
          />
        )}
      </ContentColumn>

      {isFiltersPanelVisible && (
        <HorizontalCollapse
          collapsed={filterPanelCollapsed}
          onCollapsedChange={onFilterPanelCollapsedChange}
          hideCollapseArrow={hideFiltersPanelCollapseArrow}
          arrowTestId="csdk-filters-panel-collapse-toggle"
          contentTestId="csdk-filters-panel-collapse-content"
        >
          <div className="csdk-w-[240px] csdk-h-[100%] csdk-flex">
            <ThemeProvider
              theme={{
                filter: {
                  panel: {
                    borderWidth: 0,
                  },
                },
              }}
            >
              <FiltersPanel
                filters={filters}
                onFiltersChange={onFiltersChange}
                defaultDataSource={defaultDataSource}
                config={config?.filtersPanel}
                dataSources={getUniqueDataSources(widgets, defaultDataSource)}
                filterWidgetLinkedIds={filterWidgetLinkedIds}
                filterTilePropsMap={filterTilePropsMap}
                updateOnEveryChange={updateOnEveryChange}
              />
            </ThemeProvider>
          </div>
        </HorizontalCollapse>
      )}
    </DashboardWrapper>
  );
};

const getUniqueDataSources = (widgets: WidgetProps[], defaultDataSource?: DataSource) => {
  const dataSourcesMap = new Map<string, DataSource>();
  // it's expected that title is unique
  // and in some of Fusion widgets dataSource.id are different for the actually same dataSources,
  // so we need to use datasource title as a key
  if (defaultDataSource) {
    dataSourcesMap.set(getDataSourceTitle(defaultDataSource), defaultDataSource);
  }
  widgets.forEach((widget) => {
    if ('dataSource' in widget && widget.dataSource) {
      const dataSourceTitle = getDataSourceTitle(widget.dataSource);
      if (!dataSourcesMap.has(dataSourceTitle)) {
        dataSourcesMap.set(dataSourceTitle, widget.dataSource);
      }
    }
  });

  return Array.from(dataSourcesMap.values());
};
