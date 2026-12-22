import type { DataSource } from '@sisense/sdk-data';
import { convertDataSource } from '@sisense/sdk-data';

import type { DashboardProps } from '@/domains/dashboarding/index.js';
import { withNarrativeDashboardId } from '@/domains/narrative/core/with-narrative-dashboard-id.js';
import { UNSUPPORTED_DIMENSIONAL_ELEMENT_ERROR } from '@/domains/widgets/components/widget-by-id/translate-widget-data-options.js';
import type { WidgetDto } from '@/domains/widgets/components/widget-by-id/types.js';
import type { WidgetModel } from '@/domains/widgets/widget-model';
import { widgetModelTranslator } from '@/domains/widgets/widget-model';
import type { DashboardDto } from '@/infra/api/types/dashboard-dto.js';
import type { AppSettings } from '@/infra/app/settings/settings.js';
import { TranslatableError } from '@/infra/translation/translatable-error.js';
import type { CompleteThemeSettingsInternal } from '@/types.js';

import { asPermissionDerivedConfig } from './as-permission-derived-config.js';
import type { DashboardModel } from './dashboard-model.js';
import {
  extractDashboardFilters,
  translateLayout,
  translateTabbersOptions,
  translateWidgetsOptions,
} from './translate-dashboard-utils.js';

/**
 * Translates {@link DashboardModel} to {@link DashboardProps}.
 *
 * Narrative widgets are handed the dashboard's `oid` as their `dashboardId`.
 *
 * @param dashboardModel - The dashboard model to translate.
 * @returns Props for the `Dashboard` component.
 * @example
 * ```tsx
 * <Dashboard {...dashboardModelTranslator.toDashboardProps(dashboardModel)} />
 * ```
 */
export function toDashboardProps(dashboardModel: DashboardModel): DashboardProps {
  const {
    oid,
    title,
    dataSource,
    widgets: widgetModels,
    layoutOptions,
    filters,
    widgetsOptions,
    config,
    styleOptions,
    userAuth,
    settings,
  } = dashboardModel;
  const permissionDerivedConfig = asPermissionDerivedConfig(userAuth);
  return {
    id: oid,
    title,
    defaultDataSource: dataSource,
    widgets: withNarrativeDashboardId(oid)(widgetModels.map(widgetModelTranslator.toWidgetProps)),
    layoutOptions,
    config: {
      // Defaults implied by the dashboard's permissions. They sit below the developer's props, which
      // the `Dashboard` component merges on top, so props keep the highest precedence.
      ...permissionDerivedConfig,
      // The dashboard's own "Update on Every Change" setting; a dashboard that never set it updates on every change.
      ...(settings?.autoUpdateOnFiltersChange === undefined
        ? {}
        : {
            filtersPanel: {
              ...permissionDerivedConfig.filtersPanel,
              updateOnEveryChange: settings.autoUpdateOnFiltersChange,
            },
          }),
      tabbers: config.tabbers,
    },
    filters,
    widgetsOptions,
    styleOptions,
  };
}

/**
 * Translates one widget of a dashboard. A pivot with an item in the wrong panel (a measure in
 * `rows` or `columns`, a non-measure in `values`) is left out with a console warning, so it fails
 * only its own cell and not the whole dashboard. Any other error still fails the dashboard.
 *
 * @param widgetDto - The widget DTO to translate.
 * @param themeSettings - Optional theme settings.
 * @param appSettings - Optional application settings.
 * @returns The widget model, or no widget when the pivot cannot be translated.
 */
function fromWidgetDtoOrSkip(
  widgetDto: WidgetDto,
  themeSettings?: CompleteThemeSettingsInternal,
  appSettings?: AppSettings,
): WidgetModel[] {
  try {
    return [widgetModelTranslator.fromWidgetDto(widgetDto, themeSettings, appSettings)];
  } catch (error) {
    if (
      !(error instanceof TranslatableError) ||
      error.key !== UNSUPPORTED_DIMENSIONAL_ELEMENT_ERROR
    ) {
      throw error;
    }
    console.warn(`Widget "${widgetDto.oid}" is left out of the dashboard: ${error.message}`);
    return [];
  }
}

/**
 * Creates a new dashboard model from a dashboard DTO.
 *
 * @param dashboardDto - The dashboard DTO to be converted to a dashboard model.
 * @param themeSettings - Optional theme settings.
 * @param appSettings - Optional application settings.
 * @returns The dashboard model.
 * @internal
 * @sisenseInternal
 */
export function fromDashboardDto(
  dashboardDto: DashboardDto,
  themeSettings?: CompleteThemeSettingsInternal,
  appSettings?: AppSettings,
): DashboardModel {
  const {
    oid,
    title,
    datasource: jaqlDataSource,
    widgets: widgetDtoList,
    layout: layoutDto,
    filters: filterDtoList,
    filterRelations: filterRelationsDtoOptions,
    style,
    settings,
    userAuth,
  } = dashboardDto;

  const dataSource: DataSource = convertDataSource(jaqlDataSource);

  const styleOptions = {
    ...(style?.palette ? { palette: { variantColors: style?.palette.colors } } : null),
  };

  const mergedThemeSettings = themeSettings
    ? {
        ...themeSettings,
        ...(styleOptions.palette ? { palette: styleOptions.palette } : null),
      }
    : themeSettings;
  const widgets =
    widgetDtoList?.flatMap((widgetDto) =>
      fromWidgetDtoOrSkip(widgetDto, mergedThemeSettings, appSettings),
    ) || [];
  const widgetsPanelLayout = layoutDto ? translateLayout(layoutDto) : { columns: [] };
  const filters = extractDashboardFilters(filterDtoList || [], filterRelationsDtoOptions);
  const widgetsOptions = translateWidgetsOptions(widgetDtoList);
  const tabbersConfig = translateTabbersOptions(widgetDtoList);

  const dashboardModel: DashboardModel = {
    oid,
    title,
    dataSource,
    styleOptions,
    widgets,
    layoutOptions: { widgetsPanel: widgetsPanelLayout },
    filters,
    widgetsOptions,
    config: {
      tabbers: tabbersConfig,
    },
    settings,
    userAuth,
  };

  return dashboardModel;
}
