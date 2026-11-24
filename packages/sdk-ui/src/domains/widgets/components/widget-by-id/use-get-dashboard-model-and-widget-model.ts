import type { DashboardModel } from '@/domains/dashboarding/dashboard-model';
import { useGetDashboardModelInternal } from '@/domains/dashboarding/dashboard-model';
import type { WidgetModel } from '@/domains/widgets/widget-model';
import { useGetWidgetModelInternal } from '@/domains/widgets/widget-model';

/**
 * Custom hook for fetching a dashboard model and a widget model.
 *
 * @returns
 */
export function useGetDashboardModelAndWidgetModel({
  widgetOid,
  dashboardOid,
  shouldLoadFullDashboard = false,
}: {
  widgetOid: string;
  dashboardOid: string;
  shouldLoadFullDashboard?: boolean;
}): {
  dashboardModel: DashboardModel | null;
  widgetModel: WidgetModel | null;
} {
  const { dashboard: dashboardModel } = useGetDashboardModelInternal({
    enabled: shouldLoadFullDashboard,
    dashboardOid,
    includeWidgets: true,
    includeFilters: true,
  });

  const { widget: singleWidgetModel } = useGetWidgetModelInternal({
    enabled: !shouldLoadFullDashboard,
    widgetOid,
    dashboardOid,
  });
  let widgetModel: WidgetModel | null = null;

  if (shouldLoadFullDashboard && dashboardModel) {
    const widgetFromDashboardModel = dashboardModel.widgets.find((w) => w.oid === widgetOid);
    widgetModel = widgetFromDashboardModel ?? null;
  } else {
    widgetModel = singleWidgetModel ?? null;
  }
  return {
    widgetModel,
    dashboardModel: dashboardModel ?? null,
  };
}
