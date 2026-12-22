import type {
  SpecificWidgetOptions,
  UseDashboardModelResult,
  WidgetsPanelLayout,
} from '@/domains/dashboarding/dashboard-model';
import { UseDashboardModelActionType } from '@/domains/dashboarding/dashboard-model/use-dashboard-model/dashboard-model-reducer/types.js';
import type { useDashboardModelInternal } from '@/domains/dashboarding/dashboard-model/use-dashboard-model/use-dashboard-model.js';
import type { TabberConfig } from '@/domains/dashboarding/hooks/use-tabber';
import type { WidgetDto } from '@/domains/widgets/components/widget-by-id/types';
import type { WidgetModel } from '@/domains/widgets/widget-model';
import { widgetModelTranslator } from '@/domains/widgets/widget-model';

import type { DashboardPersistenceManager } from './types.js';

/**
 * Creates a {@link DashboardPersistenceManager} that forwards add/update operations through
 * the same `dispatchChanges` function returned by {@link useDashboardModelInternal} /.
 *
 * @param dispatchDashboardModelChanges - Dashboard model dispatch (e.g. `dispatchChanges` from `useDashboardModelInternal`).
 * @returns Persistence manager for the composition layer.
 * @sisenseInternal
 */
export function createDashboardPersistenceManager(
  dispatchDashboardModelChanges: UseDashboardModelResult['dispatchChanges'],
): DashboardPersistenceManager {
  return {
    addWidget: async (
      widgetProps,
      widgetsPanelLayout,
      widgetOptions?: SpecificWidgetOptions,
      tabberConfig?: TabberConfig,
    ) => {
      const widgetModel = widgetModelTranslator.fromWidgetProps(widgetProps);
      const processedAction = await dispatchDashboardModelChanges({
        type: UseDashboardModelActionType.ADD_WIDGET,
        payload: { widget: widgetModel, widgetsPanelLayout, widgetOptions, tabberConfig },
      });
      const payload = processedAction.payload as {
        widget: WidgetModel;
        widgetsPanelLayout: WidgetsPanelLayout;
        widgetOptions?: SpecificWidgetOptions;
        tabberConfig?: TabberConfig;
        widgetDto?: WidgetDto;
      };
      const widget = widgetModelTranslator.toWidgetProps(payload.widget);
      return {
        widget,
        widgetsPanelLayout: payload.widgetsPanelLayout,
        widgetOptions: payload.widgetOptions,
        tabberConfig: payload.tabberConfig,
        ...(payload.widgetDto && { widgetDto: payload.widgetDto }),
      };
    },
    updateWidget: async (widgetOid, update) => {
      const processedAction = await dispatchDashboardModelChanges({
        type: UseDashboardModelActionType.UPDATE_WIDGET,
        payload: { widgetOid, update },
      });
      const { widgetDto } = processedAction.payload as { widgetDto?: WidgetDto };
      return widgetDto ? { widgetDto } : undefined;
    },
  };
}
