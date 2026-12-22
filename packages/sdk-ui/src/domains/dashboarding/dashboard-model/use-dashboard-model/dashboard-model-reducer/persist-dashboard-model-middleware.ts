import type { DataSource } from '@sisense/sdk-data';
import { convertJaqlDataSourceForDto } from '@sisense/sdk-data';

import type { DashboardModel } from '@/domains/dashboarding/dashboard-model';
import { withDashboardWidgetContext } from '@/domains/dashboarding/dashboard-model/translate-dashboard-utils';
import type { WidgetsPanelLayout } from '@/domains/dashboarding/dashboard-model/types';
import {
  withDeclaredSlotPanels,
  withDeclaredSlots,
} from '@/domains/dashboarding/dashboard-model/with-declared-slots';
import { withPanelsSnapshotOf } from '@/domains/dashboarding/dashboard-model/with-saved-panels';
import { withReplacedWidgetId } from '@/domains/dashboarding/hooks/duplicate-widget';
import { deepMerge } from '@/domains/dashboarding/persistence/deep-merge.js';
import type { WidgetPropsUpdate } from '@/domains/dashboarding/persistence/update-types.js';
import { applyPartialDtoStyle } from '@/domains/widgets/components/widget-by-id/translate-widget-style-options/apply-partial-dto-style.js';
import type { UnsupportedStyleOptions } from '@/domains/widgets/components/widget-by-id/translate-widget-style-options/extract-unsupported-style-options.js';
import {
  toTableWidgetStyle,
  withWidgetDesign,
} from '@/domains/widgets/components/widget-by-id/translate-widget-style-options/to-widget-dto-style.js';
import type {
  TableWidgetStyle,
  WidgetDto,
  WidgetStyle,
} from '@/domains/widgets/components/widget-by-id/types';
import {
  abilitiesOfAnyKey,
  customWidgetKey,
  type WidgetKey,
  type WidgetMetadataLookup,
  widgetMetadataOfAnyKey,
} from '@/domains/widgets/widget-identity';
import { type WidgetModel, widgetModelTranslator } from '@/domains/widgets/widget-model';
import type { RestApi } from '@/infra/api/rest-api';
import type { AppSettings } from '@/infra/app/settings/settings';
import type {
  CompleteThemeSettingsInternal,
  GenericDataOptions,
  TableStyleOptions,
  WidgetStyleOptions,
} from '@/types';

import { layoutToLayoutDto } from '../../translate-dashboard-dto-utils.js';
import type { UseDashboardModelInternalAction, WidgetPatch } from './types.js';
import { UseDashboardModelActionType, UseDashboardModelActionTypeInternal } from './types.js';
import { parseAddWidgetPayload, translateFiltersAndRelationsToDto } from './utils.js';
import { withFilterWidgetUpdate } from './with-filter-widget-update.js';
import { withWidgetFilters } from './with-widget-filters.js';

/**
 * Whether a widget is alone in the first row of the first column — where the server puts a new
 * filter widget.
 *
 * @param layout - The layout.
 * @param widgetOid - The widget.
 * @returns Whether the layout has it there.
 */
const isAloneInFirstRow = (layout: WidgetsPanelLayout, widgetOid: string): boolean => {
  const cells = layout.columns[0]?.rows[0]?.cells ?? [];
  return cells.length === 1 && cells[0].widgetId === widgetOid;
};

/** Current DTO-derived state needed to build a replace-on-PATCH widget patch. */
type FusionPatchContext = {
  currentDtoOptions: WidgetDto['options'] | undefined;
  currentPartialDtoStyle: WidgetDto['style'] | undefined;
  currentStyleOptions: WidgetStyleOptions | undefined;
  currentCustomOptions: Record<string, unknown> | undefined;
  isCustomWidget: boolean;
  isTableWidget: boolean;
  themeSettings: CompleteThemeSettingsInternal;
  appSettings: AppSettings;
};

/**
 * Returns the Fusion `tableState.colResize.tableSize` for persisted column widths.
 * Fusion renders each column as `(columnPx / sum(columns)) × tableSize`, so
 * `tableSize` must equal the sum of column pixel widths for absolute px rendering.
 *
 * @param columnWidths - Column pixel widths in display order.
 * @returns Total table width in pixels.
 */
export function toColResizeTableSize(columnWidths: readonly number[]): number {
  return columnWidths.reduce((sum, width) => sum + width, 0);
}

/**
 * Drops `tableState.colResize` from a stale table style before it's merged over the
 * rebuilt style in {@link applyPartialDtoStyle}, which merges arrays by index and would
 * otherwise overwrite the fresh `colResize.columns` (and leave stale entries behind after
 * a resize to fewer columns). `rebuiltStyle` always carries a freshly computed `colResize`.
 *
 * @param style - The current table style.
 * @returns The style without `tableState.colResize`.
 */
function withoutColResize(style: TableWidgetStyle | undefined): TableWidgetStyle | undefined {
  if (!style?.tableState) return style;
  const { colResize, ...tableStateWithoutColResize } = style.tableState;
  return { ...style, tableState: tableStateWithoutColResize };
}

/**
 * Translates a {@link WidgetPropsUpdate} into a narrow {@link WidgetPatch} body
 * (Fusion DTO-shaped). One entry per supported update field. The signature
 * receives the current `partialDtoOptions.options` snapshot so we can spread
 * existing option fields under the new value — Fusion replaces the entire
 * `options` object on PATCH rather than merging.
 *
 * Adding a new field here MUST be paired with a roundtrip test (see
 * __dev-docs__/unified-widget-updates-persistence.md §6.2).
 *
 * @param update - The widget props update.
 * @param context - The current DTO-derived state of the widget.
 * @returns The PATCH body, or `undefined` when the update has no DTO mapping.
 */
function widgetPropsUpdateToFusionPatch(
  update: WidgetPropsUpdate,
  context: FusionPatchContext,
): WidgetPatch | undefined {
  const {
    currentDtoOptions,
    currentPartialDtoStyle,
    currentStyleOptions,
    currentCustomOptions,
    isCustomWidget,
    isTableWidget,
    themeSettings,
    appSettings,
  } = context;
  let patch: WidgetPatch | undefined;

  if (update.title !== undefined) {
    patch = { ...patch, title: update.title };
  }

  const scrollerLocation = update.styleOptions?.navigator?.scrollerLocation;
  const columnWidths = update.styleOptions?.columns?.widths;
  if (scrollerLocation) {
    patch = {
      ...patch,
      options: { ...currentDtoOptions, previousScrollerLocation: scrollerLocation },
    };
  } else if (columnWidths && isTableWidget) {
    const mergedStyleOptions = deepMerge(
      currentStyleOptions ?? {},
      update.styleOptions,
    ) as TableStyleOptions;
    // `currentPartialDtoStyle` is `WidgetDto['style']` generically, but this branch only
    // runs when `isTableWidget` is true, so it's a `TableWidgetStyle` at runtime. Narrowed
    // once here and reused below to avoid repeating the cast.
    const partialTableStyle = currentPartialDtoStyle as TableWidgetStyle | undefined;
    const columns = columnWidths.map((width) => `${width}px`);
    const tableSize = toColResizeTableSize(columnWidths);
    const rebuiltStyle: TableWidgetStyle = {
      ...toTableWidgetStyle(mergedStyleOptions),
      tableState: {
        ...partialTableStyle?.tableState,
        colResize: {
          ...partialTableStyle?.tableState?.colResize,
          columns,
          tableSize,
        },
      },
    };
    // `UnsupportedStyleOptions` is a loose `Record<string, unknown>` bag for DTO fields the
    // CSDK model doesn't translate. `partialTableStyle` matches that shape structurally, but
    // `TableWidgetStyle` has no index signature, so the cast is required.
    patch = {
      ...patch,
      style: applyPartialDtoStyle(
        rebuiltStyle,
        withoutColResize(partialTableStyle) as UnsupportedStyleOptions | undefined,
      ),
    };
  } else if (update.styleOptions && isCustomWidget) {
    // Custom-widget styleOptions round-trip through the opaque DTO `style`.
    // Reconstruct the full style exactly as `toWidgetDto` does (deep-merging the
    // changed keys onto the current style and re-nesting widgetDesign) so it
    // survives the server's replace-on-PATCH.
    const mergedStyleOptions = deepMerge(currentStyleOptions ?? {}, update.styleOptions);
    // mergedStyleOptions is the full custom-widget style bag after merging. The
    // opaque DTO `style` field is known to satisfy both WidgetStyle and
    // WidgetStyleOptions after this merge (same shape as toWidgetDto produces),
    // so the cast is safe and required to satisfy withWidgetDesign's signature.
    patch = {
      ...patch,
      style: withWidgetDesign(
        mergedStyleOptions as WidgetStyle,
        mergedStyleOptions,
        themeSettings,
        appSettings,
      ),
    };
  }

  // Custom-widget options are deep-merged into the existing DTO bag — the server
  // replaces the whole `customOptions` object on PATCH, so we send the full bag.
  if (update.customOptions) {
    patch = {
      ...patch,
      customOptions: deepMerge(currentCustomOptions ?? {}, update.customOptions),
    };
  }

  return patch;
}

/**
 * Removes an orphaned widget from the dashboard (e.g. after add succeeded but patch failed).
 * Logs and swallows delete failures so the original error can be rethrown.
 *
 * @param restApi - The REST API.
 * @param dashboardOid - The dashboard OID.
 * @param widgetOid - The OID of the widget to remove.
 * @param sharedMode - Whether the dashboard is in shared mode.
 */
async function removeOrphanedWidget(
  restApi: RestApi,
  dashboardOid: string,
  widgetOid: string,
  sharedMode: boolean,
): Promise<void> {
  try {
    await restApi.deleteWidgetFromDashboard(dashboardOid, widgetOid, sharedMode);
  } catch (deleteError) {
    console.error(
      '[persistDashboardModelMiddleware] Failed to remove orphaned widget after patchDashboard failure:',
      deleteError,
    );
  }
}

/**
 * Parameters of {@link persistDashboardModelMiddleware}.
 */
export type PersistDashboardModelMiddlewareParams = {
  /** Dashboard OID, or undefined if not initialized. */
  dashboardOid: string | undefined;
  /** Internal dashboard model action to persist. */
  action: UseDashboardModelInternalAction;
  /** Sisense REST API instance. */
  restApi: RestApi;
  /** Whether the dashboard is in shared mode. */
  sharedMode: boolean;
  /**
   * Application settings forwarded to {@link widgetModelTranslator.toWidgetDto} (controls widget
   * design feature flag).
   */
  appSettings: AppSettings;
  /**
   * Theme settings forwarded to {@link widgetModelTranslator.toWidgetDto} (used as defaults for
   * widget design).
   */
  themeSettings: CompleteThemeSettingsInternal;
  /**
   * Dashboard-level data source. Used as a fallback data source for widgets
   * whose model does not carry one (e.g. text widgets), so the produced DTO
   * still satisfies the server's datasource schema.
   */
  dashboardDataSource?: DataSource;
  /**
   * Registry that resolves plugin abilities for the data-source fallback.
   */
  widgetRegistry: WidgetMetadataLookup;
  /**
   * Pre-reducer dashboard model snapshot. Used by UPDATE_WIDGET to read
   * `widgetsOptions[oid].partialDtoOptions.options` so the Fusion PATCH carries
   * the full options object (Fusion replaces, not merges).
   */
  model?: DashboardModel;
};

/**
 * Resolves the registry key of a widget model: the chart type for charts,
 * `custom:<customWidgetType>` for custom widgets, and the widget type otherwise.
 *
 * @param widget - The widget model.
 * @returns The registry key, or `undefined` for a chart model without a chart type.
 */
const widgetKeyOfModel = (widget: WidgetModel): WidgetKey | undefined => {
  switch (widget.widgetType) {
    case 'chart':
      return widget.chartType;
    case 'custom':
      return customWidgetKey(widget.customWidgetType);
    default:
      return widget.widgetType;
  }
};

/**
 * Resolves the declared abilities of a widget model. A model whose widget or chart type has no
 * manifest, or is an unregistered plugin, gets `UNKNOWN_WIDGET_ABILITIES` (see `abilitiesOfAnyKey`).
 *
 * @param widget - The widget model.
 * @param registry - Registry that resolves plugin abilities.
 * @returns The resolved abilities.
 */
const abilitiesOfModel = (widget: WidgetModel, registry: WidgetMetadataLookup) =>
  abilitiesOfAnyKey(widgetKeyOfModel(widget), registry);

/**
 * Middleware that persists the dashboard model changes to the Sisense server.
 *
 * @param params - See {@link PersistDashboardModelMiddlewareParams}.
 * @returns Promise resolving to the action (possibly transformed, e.g. for ADD_WIDGET).
 */
export async function persistDashboardModelMiddleware(
  params: PersistDashboardModelMiddlewareParams,
): Promise<UseDashboardModelInternalAction> {
  const {
    dashboardOid,
    action,
    restApi,
    sharedMode,
    appSettings,
    themeSettings,
    dashboardDataSource,
    widgetRegistry,
    model,
  } = params;
  if (!dashboardOid) throw new Error('Dashboard model is not initialized');

  switch (action.type) {
    case UseDashboardModelActionType.FILTERS_UPDATE:
      restApi
        .patchDashboard(dashboardOid, translateFiltersAndRelationsToDto(action.payload), sharedMode)
        .catch((error) => {
          console.error('Failed to update filters on dashboard:', error);
        });
      break;
    case UseDashboardModelActionType.ADD_WIDGET: {
      const {
        widget: inputWidget,
        widgetsPanelLayout: customLayout,
        widgetOptions,
        tabberConfig,
      } = parseAddWidgetPayload(action.payload);

      // Widgets without data (text, narrative, the tabber, static plugins) don't carry a data
      // source in their widget model, and a filter widget's is optional (it queries the
      // dashboard's default one when unset). Fall back to the dashboard-level data source so the
      // produced DTO still satisfies the server's datasource schema.
      const { data } = abilitiesOfModel(inputWidget, widgetRegistry);
      const hasNoOwnDataSource = data === 'none' || (data === 'members' && !inputWidget.dataSource);
      const dataSourceForDto =
        hasNoOwnDataSource && dashboardDataSource
          ? convertJaqlDataSourceForDto(dashboardDataSource)
          : undefined;

      // A custom widget created in the SDK carries only the data options keys its caller passed,
      // while one loaded from a dashboard holds one key per saved panel — every panel a host
      // wrote, under `camelCase(panel.name)` and as a list. Write a created one as if it had been
      // loaded: every declared slot, in declared order, under the declared name, as a list, empty
      // when the caller gave it no items. A widget that already carries a saved panels
      // snapshot (a duplicate) keeps the source's panels, and a type that declares no slots (an
      // unregistered plugin, one without a data panel, or one whose data panel declares an empty
      // slot list) is written as before.
      const typeWithDeclaredSlots =
        inputWidget.widgetType === 'custom' && !widgetOptions?.partialDtoOptions?.panels
          ? widgetMetadataOfAnyKey(widgetKeyOfModel(inputWidget), widgetRegistry)
          : undefined;
      const slots = typeWithDeclaredSlots?.dataPanel?.config?.inputs;
      // There is nothing to complete when the list is empty: the mapping of such a type still owns
      // the keys its `settings` schema declares, and running it would hoist those keys ahead of
      // the caller's, and so reorder the posted panels.
      const declaredInputs = slots?.length ? slots : undefined;
      const widgetToWrite: WidgetModel =
        typeWithDeclaredSlots && declaredInputs
          ? {
              ...inputWidget,
              // A custom widget model's data options are `GenericDataOptions`, as the translator
              // reads them (`toCustomWidgetPanels`).
              dataOptions: withDeclaredSlots(typeWithDeclaredSlots)(
                inputWidget.dataOptions as GenericDataOptions,
              ),
            }
          : inputWidget;
      const translatedWidgetDto = widgetModelTranslator.toWidgetDto(
        widgetToWrite,
        dataSourceForDto,
        themeSettings,
        appSettings,
      );
      // The declared slots travel as the saved panels snapshot of this write, so the overlay
      // writes each rebuilt panel under its declared name.
      const widgetOptionsForWrite = declaredInputs
        ? withDeclaredSlotPanels(declaredInputs, translatedWidgetDto.type)(widgetOptions)
        : widgetOptions;

      // Re-project all dashboard-level widget context (common filters, JTD, and the
      // tabber show/hide mapping) onto the freshly-translated DTO, so config that lives
      // outside the widget model survives the model → DTO write path on add/duplicate.
      const widgetDto = withDashboardWidgetContext({
        options: widgetOptionsForWrite,
        tabber: tabberConfig,
      })(translatedWidgetDto);

      const createdWidgetDto = await restApi.addWidgetToDashboard(
        dashboardOid,
        widgetDto,
        sharedMode,
      );

      if (!createdWidgetDto) throw new Error('Failed to add widget to dashboard');
      const serverWidget = widgetModelTranslator.fromWidgetDto(createdWidgetDto);
      // The DTO as written: what was sent, under whatever the server returned (its full DTO,
      // or at least the new oid), so a host need not rebuild it without the saved panels.
      const writtenWidgetDto: WidgetDto = { ...widgetDto, ...createdWidgetDto };
      // The new widget's snapshot is the DTO as written, so rebuilding it overlays its own panels.
      const writtenWidgetOptions = withPanelsSnapshotOf(writtenWidgetDto)(widgetOptions);

      if (customLayout) {
        const fixedLayout = withReplacedWidgetId(inputWidget.oid, serverWidget.oid)(customLayout);
        // The server places a new filter widget alone in a new first row itself, also for a user who
        // may not write the layout: when the layout it is added with puts it there too — a
        // selection, Add to dashboard — there is nothing left to save.
        const isWhereServerPlacesIt =
          inputWidget.widgetType === 'filter' && isAloneInFirstRow(fixedLayout, serverWidget.oid);
        if (!isWhereServerPlacesIt) {
          await restApi
            .patchDashboard(dashboardOid, { layout: layoutToLayoutDto(fixedLayout) }, sharedMode)
            .catch(async (patchError: unknown) => {
              await removeOrphanedWidget(restApi, dashboardOid, serverWidget.oid, sharedMode);
              throw patchError;
            });
        }
        return {
          type: UseDashboardModelActionType.ADD_WIDGET,
          payload: {
            widget: serverWidget,
            widgetsPanelLayout: fixedLayout,
            widgetOptions: writtenWidgetOptions,
            tabberConfig,
            widgetDto: writtenWidgetDto,
          },
        };
      }

      return {
        type: UseDashboardModelActionType.ADD_WIDGET,
        payload: {
          widget: serverWidget,
          widgetOptions: writtenWidgetOptions,
          tabberConfig,
          widgetDto: writtenWidgetDto,
        },
      };
    }
    case UseDashboardModelActionType.UPDATE_WIDGET: {
      const { widgetOid, update } = action.payload;
      const currentWidget = model?.widgets?.find((widget) => widget.oid === widgetOid);
      // A filter widget's dimensions and settings are saved as its whole dimension panel and style,
      // and another widget's own filters as its panels (the saved ones overlaid), through the legacy
      // widget API: it writes to the current user's own copy of the dashboard, as the dashboard
      // filters do, where the v1 widget PATCH is the owner's only.
      const isFilterWidgetUpdate = !!update.filterWidget && currentWidget?.widgetType === 'filter';
      const isWidgetFiltersUpdate =
        !!update.filters && !!currentWidget && currentWidget.widgetType !== 'filter';
      if (currentWidget && (isFilterWidgetUpdate || isWidgetFiltersUpdate)) {
        const updatedWidget = isFilterWidgetUpdate
          ? withFilterWidgetUpdate(update.filterWidget)(currentWidget)
          : withWidgetFilters(update.filters)(currentWidget);
        // A widget without a data source of its own is written with the dashboard's, as on add.
        const fallbackDataSource =
          !updatedWidget.dataSource && dashboardDataSource
            ? convertJaqlDataSourceForDto(dashboardDataSource)
            : undefined;
        const updatedDto = withDashboardWidgetContext({
          options: model?.widgetsOptions?.[widgetOid],
        })(
          widgetModelTranslator.toWidgetDto(
            updatedWidget,
            fallbackDataSource,
            themeSettings,
            appSettings,
          ),
        );
        // Awaited, so the next write of this widget starts once this one is saved; a failure is
        // logged and the update still applies locally, as a dashboard filter save does.
        await restApi
          .updateWidgetInDashboardLegacy(
            dashboardOid,
            widgetOid,
            isFilterWidgetUpdate
              ? { metadata: updatedDto.metadata, style: updatedDto.style }
              : { metadata: updatedDto.metadata },
            sharedMode,
          )
          .catch((error: unknown) => {
            console.error(
              isFilterWidgetUpdate
                ? 'Failed to update filter widget in dashboard:'
                : 'Failed to update widget filters in dashboard:',
              error instanceof Error ? error.message : error,
            );
          });
        // The host mirrors the widget as written, which the reducer's model cannot rebuild alone.
        const updated = { ...action, payload: { ...action.payload, widgetDto: updatedDto } };
        if (update.title === undefined) return updated;
      }
      const patch = widgetPropsUpdateToFusionPatch(update, {
        currentDtoOptions: model?.widgetsOptions?.[widgetOid]?.partialDtoOptions?.options,
        currentPartialDtoStyle: model?.widgetsOptions?.[widgetOid]?.partialDtoOptions?.style,
        currentStyleOptions: currentWidget?.styleOptions,
        currentCustomOptions: currentWidget?.customOptions,
        isCustomWidget: currentWidget?.widgetType === 'custom',
        isTableWidget:
          currentWidget?.widgetType === 'chart' && currentWidget?.chartType === 'table',
        themeSettings,
        appSettings,
      });
      if (!patch) {
        console.error(
          '[persistDashboardModelMiddleware] UPDATE_WIDGET has no DTO mapping:',
          update,
        );
        break;
      }
      restApi.patchWidgetInDashboard(dashboardOid, widgetOid, patch, sharedMode).catch((error) => {
        console.error('Failed to update widget in dashboard:', error);
      });
      break;
    }
    case UseDashboardModelActionType.WIDGETS_PANEL_LAYOUT_UPDATE:
      restApi
        .patchDashboard(
          dashboardOid,
          {
            layout: layoutToLayoutDto(action.payload),
          },
          sharedMode,
        )
        .catch((error) => {
          console.error('Failed to update layout on dashboard:', error);
        });
      break;
    case UseDashboardModelActionType.UPDATE_ON_EVERY_CHANGE_UPDATE:
      // The server replaces the settings object, so the dashboard's other settings go along.
      restApi
        .patchDashboard(
          dashboardOid,
          { settings: { ...model?.settings, autoUpdateOnFiltersChange: action.payload } },
          sharedMode,
        )
        .catch((error) => {
          console.error('Failed to update the "Update on Every Change" setting:', error);
        });
      break;
    case UseDashboardModelActionType.WIDGETS_DELETE:
      Promise.all(
        action.payload.map((widgetOid) =>
          restApi.deleteWidgetFromDashboard(dashboardOid, widgetOid, sharedMode),
        ),
      ).catch((error) => {
        console.error('Failed to delete widgets from dashboard:', error);
      });
      break;
    case UseDashboardModelActionTypeInternal.UPDATE_WIDGETS_PANEL_LAYOUT_AND_WIDGETS_DELETE:
      restApi
        .patchDashboard(
          dashboardOid,
          {
            layout: layoutToLayoutDto(action.payload.widgetsPanel),
          },
          sharedMode,
        )
        .catch((error) => {
          console.error('Failed to update layout on dashboard:', error);
        });
      Promise.all(
        action.payload.widgets.map((widgetOid) =>
          restApi.deleteWidgetFromDashboard(dashboardOid, widgetOid, sharedMode),
        ),
      ).catch((error) => {
        console.error('Failed to delete widgets after layout update:', error);
      });
      break;
  }

  return action;
}
