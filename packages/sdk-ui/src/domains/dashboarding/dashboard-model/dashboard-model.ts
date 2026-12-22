import type { DataSource, Filter, FilterRelations } from '@sisense/sdk-data';

import type { DashboardLayoutOptions } from '@/domains/dashboarding';
import type { DashboardStyleOptions } from '@/domains/dashboarding/dashboard-model';
import type { TabbersConfig } from '@/domains/dashboarding/hooks/use-tabber';
import type { WidgetModel } from '@/domains/widgets/widget-model';
import type { DashboardSettings } from '@/infra/api/types/dashboard-dto';
import type { DashboardUserAuth } from '@/infra/app/settings/types/role-manifest';

import { type WidgetsOptions } from './types';

/**
 * Configuration data for a dashboard model.
 */
export interface DashboardModelConfig {
  /**
   * Configuration for tabber widgets in the dashboard.
   */
  tabbers?: TabbersConfig;
}

/**
 * Model of Sisense Fusion dashboard defined in the abstractions of Compose SDK.
 *
 * This is the return type of {@link @sisense/sdk-ui!useGetDashboardModel | `useGetDashboardModel`}
 * — see that hook's documentation for a usage example.
 *
 * @group Fusion Assets
 * @fusionEmbed
 * @public
 */
export interface DashboardModel {
  /**
   * Unique identifier of the dashboard.
   */
  oid: string;

  /**
   * Dashboard title.
   */
  title: string;

  /**
   * Dashboard data source details.
   */
  dataSource: DataSource;

  /**
   * Dashboard widget models.
   */
  widgets: WidgetModel[];

  /**
   * Dashboard layout options.
   *
   * @internal
   */
  layoutOptions: DashboardLayoutOptions;

  /**
   * Dashboard style options.
   *
   * @sisenseInternal
   */
  styleOptions: DashboardStyleOptions;

  /**
   * Dashboard filters.
   *
   * @sisenseInternal
   */
  filters: Filter[] | FilterRelations;

  /**
   * Dashboard options for each of the widgets.
   *
   * @internal
   */
  widgetsOptions: WidgetsOptions;

  /**
   * Dashboard configuration.
   *
   * @internal
   */
  config: DashboardModelConfig;

  /**
   * Dashboard settings.
   *
   * @internal
   */
  settings?: DashboardSettings;

  /**
   * Dashboard user authorization.
   *
   * @sisenseInternal
   */
  userAuth?: DashboardUserAuth;
}
