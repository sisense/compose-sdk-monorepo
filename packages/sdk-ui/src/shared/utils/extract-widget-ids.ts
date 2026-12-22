import type { DashboardDto } from '@/infra/api/types/dashboard-dto';

/**
 * Collects the ids of the widgets placed in a dashboard layout.
 *
 * @param dashboard - Dashboard DTO.
 * @returns The widget ids, in layout order.
 */
export const getWidgetIdsFromDashboard = (dashboard: DashboardDto): string[] => {
  const widgetIds: string[] = [];

  const extractWidgetIds = (obj: unknown) => {
    if (Array.isArray(obj)) {
      obj.forEach(extractWidgetIds);
    } else if (typeof obj === 'object' && obj !== null) {
      // layout cells carry `widgetid: string` (see `LayoutDto`)
      const { widgetid } = obj as { widgetid?: string };
      if (widgetid) {
        widgetIds.push(widgetid);
      }
      Object.values(obj).forEach(extractWidgetIds);
    }
  };

  extractWidgetIds(dashboard.layout);
  return widgetIds;
};
