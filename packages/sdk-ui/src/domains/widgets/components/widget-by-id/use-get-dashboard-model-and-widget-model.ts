import type { DashboardModel } from '@/domains/dashboarding/dashboard-model';
import { useGetDashboardModelInternal } from '@/domains/dashboarding/dashboard-model';
import type { WidgetModel } from '@/domains/widgets/widget-model';
import { useGetWidgetModelInternal } from '@/domains/widgets/widget-model';

type UseGetDashboardModelAndWidgetModelParams = {
  widgetOid: string;
  dashboardOid: string;
  shouldLoadFullDashboard?: boolean;
};

/**
 * Custom hook for fetching a dashboard model and a widget model. With `shouldLoadFullDashboard`,
 * it loads the whole dashboard (with its widgets and filters) and picks the widget from it;
 * otherwise it loads the widget alone and the dashboard model stays `null`.
 *
 * @param params - The OID of the widget (`widgetOid`) and of the dashboard it belongs to
 *   (`dashboardOid`), and whether to load the full dashboard (`shouldLoadFullDashboard`, off by
 *   default).
 * @returns The dashboard model and the widget model, each `null` while loading or when not
 *   found; the dashboard model is also `null` when the full dashboard is not loaded.
 */
export function useGetDashboardModelAndWidgetModel(
  params: UseGetDashboardModelAndWidgetModelParams,
): {
  dashboardModel: DashboardModel | null;
  widgetModel: WidgetModel | null;
} {
  const { widgetOid, dashboardOid, shouldLoadFullDashboard = false } = params;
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
