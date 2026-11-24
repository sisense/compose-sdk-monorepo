import { useCallback, useMemo, useReducer } from 'react';

import type { Filter, FilterRelations } from '@sisense/sdk-data';

import {
  type FilterWidgetLinks,
  resolveFilterWidgetDimensionFilters,
} from '@/domains/dashboarding/common-filters/filter-widget-connector.js';
import { withExcludedDateLevels } from '@/domains/dashboarding/common-filters/filter-widget-date-levels.js';
import { useCommonFilters } from '@/domains/dashboarding/common-filters/use-common-filters.js';
import {
  useConvertFilterToWidget,
  type UseConvertFilterToWidgetParams,
  type UseConvertFilterToWidgetResult,
} from '@/domains/dashboarding/convert-filter-to-widget/use-convert-filter-to-widget.js';
import type { DashboardUserAuth, WidgetsPanelLayout } from '@/domains/dashboarding/dashboard-model';
import { withFilterWidgetTitleBar } from '@/domains/dashboarding/filter-widget-title-bar.js';
import {
  type AddDuplicatedWidget,
  useDuplicateWidgetMenuItem,
} from '@/domains/dashboarding/hooks/duplicate-widget/use-duplicate-widget-menu-item.js';
import { useWidgetRenaming } from '@/domains/dashboarding/hooks/rename-widget/use-widget-renaming.js';
import { useJtdInternal } from '@/domains/dashboarding/hooks/use-jtd.js';
import { useTabber } from '@/domains/dashboarding/hooks/use-tabber.js';
import { useWidgetCsvDownload } from '@/domains/dashboarding/hooks/use-widget-csv-download.js';
import { useWidgetExcelDownload } from '@/domains/dashboarding/hooks/use-widget-excel-download.js';
import { useWidgetUpdatesWiring } from '@/domains/dashboarding/hooks/use-widget-updates-wiring.js';
import type { WidgetPropsUpdate } from '@/domains/dashboarding/persistence/update-types';
import type { UserOriginAction } from '@/domains/dashboarding/state/actions/index.js';
import {
  type DashboardController,
  getDashboardControllerInternals,
} from '@/domains/dashboarding/state/controller.js';
import type { DashboardStoreState } from '@/domains/dashboarding/state/types.js';
import { useDashboardRuntime } from '@/domains/dashboarding/state/use-dashboard-runtime.js';
import { useDashboardStoreSelector } from '@/domains/dashboarding/state/use-dashboard-store-selector.js';
import {
  withResolvedWidgetDataSource,
  withWidgetAppendedToPanelLayout,
} from '@/domains/dashboarding/utils.js';
import { withNarrativeSiblings } from '@/domains/narrative/core/with-narrative-siblings.js';
import type { WidgetChangeEvent } from '@/domains/widgets/change-events';
import { getFilterWidgetDimensions } from '@/domains/widgets/components/filter-widget/filter-widget-dimensions.js';
import { isFilterWidgetProps } from '@/domains/widgets/components/widget-by-id/utils.js';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';
import { widgetChangeEventToDelta } from '@/domains/widgets/event-to-delta';
import { useWidgetDefinitionRegistry } from '@/domains/widgets/widget-definitions';
import { useCombinedMenu } from '@/infra/contexts/menu-provider/hooks/use-combined-menu.js';
import { MenuIds, MenuSectionIds } from '@/infra/contexts/menu-provider/menu-ids';
import type { MenuOptions } from '@/infra/contexts/menu-provider/types.js';
import { useSisenseContext } from '@/infra/contexts/sisense-context/sisense-context.js';
import { withTracking } from '@/infra/decorators/hook-decorators';
import { useModuleApiRegistry } from '@/infra/modules';
import { useWithChangeDetection } from '@/shared/hooks/use-with-change-detection.js';
import { combineHandlers } from '@/shared/utils/combine-handlers.js';
import { getFiltersArray } from '@/shared/utils/filter-relations.js';

import { DashboardModule } from './dashboard-module/dashboard-module.js';
import type { DashboardPersistenceManager } from './persistence/types.js';
import type { DashboardChangeEvent, DashboardConfig, DashboardProps } from './types.js';

function widgetExistsInLayout(layout: WidgetsPanelLayout, widgetId: string): boolean {
  return (
    layout.columns?.some((col) =>
      col.rows?.some((row) => row.cells?.some((cell) => cell.widgetId === widgetId)),
    ) ?? false
  );
}

/** @public */
export type ComposableDashboardProps = Pick<
  DashboardProps,
  'filters' | 'widgets' | 'widgetsOptions' | 'layoutOptions' | 'config'
>;

const isCommonFiltersMenu = (options: MenuOptions): boolean => {
  return options.id === MenuIds.WIDGET_POINTS_CROSSFILTERING;
};

function isDrilldownMenu(options: MenuOptions): boolean {
  return options.id === MenuIds.WIDGET_POINTS_DRILLDOWN;
}

function combineWidgetMenus(menusOptions: MenuOptions[]): MenuOptions {
  if (menusOptions.length === 1) {
    return menusOptions[0];
  }

  const commonFiltersMenuOptions = menusOptions.find((menuOptions) =>
    isCommonFiltersMenu(menuOptions),
  );
  const drilldownMenuOptions = menusOptions.find((menuOptions) => isDrilldownMenu(menuOptions));
  const jumpToDashboardMenuOptions = menusOptions.find((menuOptions) =>
    isJumpToDashboardMenu(menuOptions),
  );
  const pointsSelectionSection =
    commonFiltersMenuOptions?.itemSections[0] ?? drilldownMenuOptions?.itemSections[0];
  const combinedMenuOptions: MenuOptions = {
    position: menusOptions[0].position,
    onClose: combineHandlers(menusOptions.map(({ onClose }) => onClose)),
    itemSections: pointsSelectionSection ? [pointsSelectionSection] : [],
  };

  if (commonFiltersMenuOptions) {
    const commonFiltersMenuItemsWithoutSelectionSection =
      commonFiltersMenuOptions.itemSections.filter(
        ({ id }) => id !== MenuSectionIds.CROSSFILTERING_CHART_POINTS_SELECTION,
      );
    combinedMenuOptions.itemSections.push(...commonFiltersMenuItemsWithoutSelectionSection);
  }

  if (drilldownMenuOptions) {
    const drilldownMenuItemsWithoutSelectionSection = drilldownMenuOptions.itemSections.filter(
      ({ id }) => id !== MenuSectionIds.DRILLDOWN_CHART_POINTS_SELECTION,
    );
    combinedMenuOptions.itemSections.push(...drilldownMenuItemsWithoutSelectionSection);
  }

  if (jumpToDashboardMenuOptions) {
    combinedMenuOptions.itemSections.push(...jumpToDashboardMenuOptions.itemSections);
  }

  return combinedMenuOptions;
}

function isJumpToDashboardMenu(options: MenuOptions): boolean {
  return options.id === 'jump-to-dashboard-menu';
}

/** @public */
export type UseComposedDashboardOptions = {
  /**
   * @internal
   */
  onFiltersChange?: (filters: Filter[] | FilterRelations) => void;
  /**
   * Called with every widget change event emitted through a widget's unified
   * `onChange` channel (for example `dateLevel/changed`), after local state is updated.
   * Lets the Dashboard component forward selected events to the host bridge.
   *
   * @internal
   */
  onWidgetChangeEvent?: (widgetId: string, event: WidgetChangeEvent) => void;
  /**
   * Persistence manager for the dashboard.
   *
   * @sisenseInternal
   */
  persistence?: DashboardPersistenceManager;
  /**
   * Runtime edit mode state. When provided (for example by Dashboard), used for duplicate-widget visibility
   * instead of only config.widgetsPanel.editMode.isEditing.
   *
   * @internal
   * @deprecated Temporal workaround. Edit mode (with history management) should be managed by the `useComposedDashboard` hook instead of the Dashboard component.
   */
  isEditing?: boolean;
  /**
   * Receives every dashboard change event (`filters/updated`, `widgetsPanel/layout/updated`,
   * `widgets/added`, …) caused by user interaction or a controller call.
   *
   * @internal
   */
  onChange?: (event: DashboardChangeEvent) => void;
  /**
   * Receives the dashboard's controller when it is ready, and `null` when it is disposed (on
   * unmount or when the dashboard identity changes).
   *
   * @sisenseInternal
   */
  onControllerReady?: (controller: DashboardController | null) => void;
  /**
   * The current user's rights on the dashboard, exposed through the controller's state.
   *
   * @internal
   */
  userAuth?: DashboardUserAuth;
  /**
   * Reuse this controller (and its store) instead of creating one; `Dashboard` creates it first.
   * Props sync, `onChange`, `onFiltersChange` and `onControllerReady` are then the owner's.
   *
   * @internal
   */
  controller?: DashboardController;
  /**
   * View-level pre-tabber layout shown instead of the document layout (the batch edit buffer of
   * `Dashboard`). Phase 1 only; the edit session replaces it.
   *
   * @internal
   */
  layoutOverride?: WidgetsPanelLayout;
};

/**
 * Result of the {@link useComposedDashboard} hook.
 *
 * @public
 */
export type ComposedDashboardResult<D extends ComposableDashboardProps | DashboardProps> = {
  /** The composable dashboard object containing the current state of the dashboard. */
  dashboard: D;

  /** API to set filters on the dashboard. */
  setFilters: (filters: Filter[] | FilterRelations) => void;

  /** API to set the layout of the widgets on the dashboard. */
  setWidgetsLayout: (newLayout: WidgetsPanelLayout) => void;

  /**
   * Guids of filters linked to a live FilterWidget in the current layout; the
   * FiltersPanel renders their tiles read-only.
   *
   * @internal
   */
  filterWidgetLinkedIds: readonly string[];

  /**
   * Stable handle on the dashboard state: read, subscribe and change it as a user would.
   *
   * @sisenseInternal
   */
  controller: DashboardController;

  /**
   * The action that converts a filter into a widget from the filter tiles: the tile entries that carry it, and the
   * dialog that confirms a conversion that changes the filter.
   *
   * @internal
   */
  convertFilterToWidget: UseConvertFilterToWidgetResult;
};

const selectDocument = (state: DashboardStoreState) => state.document;

const logDispatchError = (error: unknown) => {
  console.error('[useComposedDashboard] Dashboard change failed:', error);
};

/**
 * {@link useComposedDashboard} without tracking to be used inside other hooks or components in Compose SDK.
 *
 * @param initialDashboard - The dashboard props; synced into the dashboard store.
 * @param options - Callbacks, persistence and runtime edit mode. See {@link UseComposedDashboardOptions}.
 * @returns The composed dashboard and the APIs to change it.
 * @internal
 */
export function useComposedDashboardInternal<D extends ComposableDashboardProps | DashboardProps>(
  initialDashboard: D,
  options: UseComposedDashboardOptions = {},
): ComposedDashboardResult<D> {
  const {
    onFiltersChange,
    onWidgetChangeEvent,
    persistence,
    isEditing: isEditingRuntime,
    onChange,
    onControllerReady,
    userAuth,
    controller: externalController,
    layoutOverride,
  } = options;
  // The dashboard state lives in a per-instance store; props are synced into it ("props win").
  const { store, controller } = useDashboardRuntime(initialDashboard, {
    persistence,
    onChange,
    onFiltersChange,
    onControllerReady,
    userAuth,
    controller: externalController,
  });
  const document = useDashboardStoreSelector(store, selectDocument);
  const { dispatch: dispatchInternal } = getDashboardControllerInternals(controller);
  // The composition layer's own writes are trusted: they skip validation.
  const dispatch = useCallback(
    (action: UserOriginAction) => {
      dispatchInternal(action).catch(logDispatchError);
    },
    [dispatchInternal],
  );
  const { app } = useSisenseContext();
  const widgetRegistry = useWidgetDefinitionRegistry();

  const widgets = useMemo(() => [...document.widgets], [document.widgets]);
  const widgetsLayout = layoutOverride ?? document.layout;
  const widgetsOptions = document.widgetsOptions;
  // The document owns only `tabbers`; the rest of the config comes from the props. A dashboard that
  // never had a config does not get an empty one.
  const propsConfig = initialDashboard.config;
  const config = useMemo<DashboardConfig | undefined>(
    () =>
      propsConfig?.tabbers !== undefined || Object.keys(document.tabbers).length > 0
        ? { ...propsConfig, tabbers: document.tabbers }
        : propsConfig,
    [propsConfig, document.tabbers],
  );

  // Combined menu logic
  const { openMenu } = useCombinedMenu({
    combineMenus: combineWidgetMenus,
  });
  const onBeforeInnerWidgetMenuOpen = useCallback(
    (menuOptions: MenuOptions) => {
      if (isDrilldownMenu(menuOptions)) {
        openMenu(menuOptions);
        return null;
      }
      return menuOptions;
    },
    [openMenu],
  );
  // Common filters logic, controlled by the document
  const setDocumentFilters = useCallback(
    (filters: Filter[] | FilterRelations) =>
      dispatch({ type: 'filters/set', payload: { filters } }),
    [dispatch],
  );
  const { filters: commonFilters, connectToWidgetProps } = useCommonFilters({
    filters: document.filters,
    setFilters: setDocumentFilters,
    openMenu,
    onBeforeMenuOpen: onBeforeInnerWidgetMenuOpen,
  });

  const widgetFiltersMap = useMemo(() => {
    return widgets.reduce((acc, widget) => {
      acc.set(widget.id, (widget as { filters?: Filter[] }).filters || []);
      return acc;
    }, new Map<string, Filter[]>());
  }, [widgets]);

  const { connectToWidgetProps: connectToWidgetPropsJtd } = useJtdInternal({
    widgetOptions: widgetsOptions,
    dashboardFilters: Array.isArray(commonFilters) ? commonFilters : [],
    widgetFilters: widgetFiltersMap,
    openMenu,
  });

  // Change detection logic
  const widgetsWithChangeDetection = useWithChangeDetection<WidgetProps, WidgetChangeEvent>({
    target: widgets,
    onChange: useCallback(
      (event: WidgetChangeEvent, index?: number) => {
        const currentWidgets = store.getState().document.widgets;
        const isValidIndex =
          index != null && Number.isInteger(index) && index >= 0 && index < currentWidgets.length;
        if (!isValidIndex) {
          return;
        }
        const currentWidget = currentWidgets[index];
        dispatch({
          type: 'widget/update',
          payload: {
            widgetId: currentWidget.id,
            delta: widgetChangeEventToDelta(event, currentWidget),
          },
        });
        // Let the Dashboard component forward selected events to the host
        // bridge (e.g. dateLevel/changed -> Fusion widget metadata sync).
        onWidgetChangeEvent?.(currentWidget.id, event);
      },
      [store, dispatch, onWidgetChangeEvent],
    ),
  }) as WidgetProps[];

  // Widget duplication: only when editMode is enabled, (runtime) isEditing is true, batch mode is disabled, and duplicateWidget is enabled.
  // If batch mode is enabled, the duplicate widget feature is disabled because it would not be possible to undo/redo the duplication.
  const isEditing = isEditingRuntime ?? initialDashboard.config?.widgetsPanel?.editMode?.isEditing;
  const shouldEnableWidgetDuplication = Boolean(
    initialDashboard.config?.widgetsPanel?.editMode?.enabled &&
      isEditing &&
      !initialDashboard.config?.widgetsPanel?.editMode.applyChangesAsBatch?.enabled &&
      initialDashboard.config?.widgetsPanel?.editMode?.duplicateWidget?.enabled,
  );
  const addDuplicatedWidget = useCallback<AddDuplicatedWidget>(
    async (widget, { widgetsPanelLayout, widgetOptions, tabberConfig }) => {
      const { action } = await dispatchInternal({
        type: 'widgets/add',
        payload: {
          widget,
          layout: widgetsPanelLayout,
          ...(widgetOptions && { widgetOptions }),
          ...(tabberConfig && { tabberConfig }),
        },
      });
      return { widgetId: action.type === 'widgets/add' ? action.payload.widget.id : widget.id };
    },
    [dispatchInternal],
  );
  const { widgets: widgetsWithDuplicate } = useDuplicateWidgetMenuItem({
    widgets: widgetsWithChangeDetection,
    widgetsLayout,
    enabled: shouldEnableWidgetDuplication,
    widgetsOptions,
    tabbersConfig: document.tabbers,
    addWidget: addDuplicatedWidget,
  });

  // Widget renaming: only when editMode is enabled, (runtime) isEditing is true, batch mode is disabled, and renameWidget is enabled.
  // The title is applied by change detection and persisted by the store.
  const shouldEnableWidgetRenaming = Boolean(
    initialDashboard.config?.widgetsPanel?.editMode?.enabled &&
      isEditing &&
      !initialDashboard.config?.widgetsPanel?.editMode.applyChangesAsBatch?.enabled &&
      initialDashboard.config?.widgetsPanel?.editMode?.renameWidget?.enabled,
  );
  const { widgets: widgetsWithRename } = useWidgetRenaming({
    widgets: widgetsWithDuplicate,
    enabled: shouldEnableWidgetRenaming,
  });

  const shouldEnableWidgetDownloadCsv =
    !!initialDashboard.config?.widgetsPanel?.actions?.downloadCsv?.enabled;
  const { widgets: widgetsWithDownloadCsv } = useWidgetCsvDownload({
    widgets: widgetsWithRename,
    enabled: shouldEnableWidgetDownloadCsv,
  });

  const shouldEnableWidgetDownloadExcel =
    !!initialDashboard.config?.widgetsPanel?.actions?.downloadExcel?.enabled;
  const { widgets: widgetsWithDownloadExcel } = useWidgetExcelDownload({
    widgets: widgetsWithDownloadCsv,
    enabled: shouldEnableWidgetDownloadExcel,
  });

  // A filter widget's header is hidden in view mode unless Show title in view mode is on.
  const widgetsWithTitleBar = useMemo(
    () => widgetsWithDownloadExcel.map(withFilterWidgetTitleBar(Boolean(isEditing))),
    [widgetsWithDownloadExcel, isEditing],
  );

  // Connect common filters to widgets
  const widgetsWithCommonFilters = useMemo(() => {
    // Pass 1: connect all widgets (resolves linked filters into FilterWidget props)
    const connected = widgetsWithTitleBar.map((widget) =>
      connectToWidgetProps(widget, {
        ...widgetsOptions[widget.id]?.filtersOptions,
        filterWidgetOptions: widgetsOptions[widget.id]?.filterWidgetOptions,
        setFilterWidgetOptions: (opts: FilterWidgetLinks) =>
          dispatch({
            type: 'widgetOptions/set',
            payload: { widgetId: widget.id, patch: { filterWidgetOptions: opts } },
          }),
      }),
    );

    // Pass 2: hide date granularities already claimed by other dashboard filters or other
    // FilterWidgets (an empty FilterWidget has no filter, but its level is still taken)
    return connected.map(withExcludedDateLevels(getFiltersArray(commonFilters), connected));
  }, [widgetsWithTitleBar, widgetsOptions, connectToWidgetProps, dispatch, commonFilters]);

  const widgetsWithFilterAndJtd = useMemo(() => {
    return widgetsWithCommonFilters.map((widget: WidgetProps) => connectToWidgetPropsJtd(widget));
  }, [widgetsWithCommonFilters, connectToWidgetPropsJtd]);

  const emitWidgetUpdate = useCallback(
    (widgetId: string, update: WidgetPropsUpdate) =>
      dispatch({ type: 'widget/viewState/merge', payload: { widgetId, update } }),
    [dispatch],
  );
  const { widgets: widgetsWithFilterAndJtdAndScrollSaver } = useWidgetUpdatesWiring(
    widgetsWithFilterAndJtd,
    emitWidgetUpdate,
  );

  const { layoutManager: tabberLayoutManager, widgets: finalWidgets } = useTabber({
    widgets: widgetsWithFilterAndJtdAndScrollSaver,
    config: document.tabbers,
  });

  // The rendered layout is derived from the pre-tabber layout.
  const manageTabberLayout = tabberLayoutManager.manageLayout;
  const finalWidgetsLayout = useMemo(
    () => manageTabberLayout(widgetsLayout),
    [manageTabberLayout, widgetsLayout],
  );

  // Narrative widgets describe the other widgets: the connected props, restricted to what the
  // final layout shows, so hidden tabs stay out and the queries carry the current filters.
  const widgetsWithNarrativeSiblings = useMemo(
    () => withNarrativeSiblings(finalWidgetsLayout)(finalWidgets),
    [finalWidgets, finalWidgetsLayout],
  );

  const finalLayoutOptions = useMemo(() => {
    return { ...initialDashboard.layoutOptions, widgetsPanel: finalWidgetsLayout };
  }, [finalWidgetsLayout, initialDashboard.layoutOptions]);

  // Guids of filters claimed by FilterWidgets in the layout; the panel renders them read-only.
  const filterWidgetLinkedIds = useMemo<string[]>(() => {
    const allFilters = getFiltersArray(commonFilters);
    return finalWidgets
      .filter(isFilterWidgetProps)
      .filter((w) => widgetExistsInLayout(finalWidgetsLayout, w.id))
      .flatMap((w) => {
        // Same resolution rule as the FilterWidget connector: attribute identity is
        // authoritative, the guid link only a re-validated hint — covers externally
        // created filters and stale links after an attribute edit.
        // Every dimension's filter.
        return resolveFilterWidgetDimensionFilters(
          allFilters,
          getFilterWidgetDimensions(w),
          widgetsOptions[w.id]?.filterWidgetOptions,
        ).flatMap((filter) => (filter ? [filter.config.guid] : []));
      });
  }, [finalWidgets, finalWidgetsLayout, widgetsOptions, commonFilters]);

  // Hook-API facades (Angular, Vue) settle a call on the hook's next render. A call that changes
  // nothing or is rejected commits no state, so it asks for a render itself.
  const [, requestRender] = useReducer((tick: number) => tick + 1, 0);
  const runAndSettle = useCallback(
    (change: () => Promise<void>) => {
      const documentBefore = store.getState().document;
      change()
        .then(() => {
          if (store.getState().document === documentBefore) requestRender();
        })
        .catch((error) => {
          logDispatchError(error);
          requestRender();
        });
    },
    [store],
  );
  const setFilters = useCallback(
    (filters: Filter[] | FilterRelations) => runAndSettle(() => controller.setFilters(filters)),
    [controller, runAndSettle],
  );
  const setWidgetsLayout = useCallback(
    (layout: WidgetsPanelLayout) => runAndSettle(() => controller.setWidgetsLayout(layout)),
    [controller, runAndSettle],
  );

  const dashboardDefaultDataSource = (initialDashboard as Partial<DashboardProps>)
    .defaultDataSource;

  // Convert filter to widget: turned on by the host and, like duplicate, only while the dashboard is being
  // edited and not in batch mode: its writes are saved at once, so Apply and Cancel could not undo them.
  // Its writes are the composition layer's own (internal dispatches; the widget is added the way a
  // duplicate is), and the new widget gets the default data source as a widget added through the
  // controller does.
  const setConvertedFilters = useCallback<UseConvertFilterToWidgetParams['setFilters']>(
    (filters) => dispatch({ type: 'filters/set', payload: { filters } }),
    [dispatch],
  );
  const addConvertedWidget = useCallback<UseConvertFilterToWidgetParams['addWidget']>(
    (widget, { widgetOptions, widgetsPanelLayout } = {}) => {
      const resolved = withResolvedWidgetDataSource({
        fallbackDataSources: [dashboardDefaultDataSource, app?.defaultDataSource],
        registry: widgetRegistry,
      })(widget);
      addDuplicatedWidget(resolved, {
        widgetsPanelLayout:
          widgetsPanelLayout ?? withWidgetAppendedToPanelLayout(resolved.id)(widgetsLayout),
        widgetOptions,
      }).catch(logDispatchError);
    },
    [addDuplicatedWidget, dashboardDefaultDataSource, app, widgetRegistry, widgetsLayout],
  );
  const editModeConfig = initialDashboard.config?.widgetsPanel?.editMode;
  const convertFilterToWidget = useConvertFilterToWidget({
    enabled: Boolean(
      initialDashboard.config?.filtersPanel?.actions?.convertToWidget?.enabled &&
        editModeConfig?.enabled &&
        isEditing &&
        !editModeConfig.applyChangesAsBatch?.enabled,
    ),
    filters: commonFilters,
    linkedFilterIds: filterWidgetLinkedIds,
    widgetsLayout,
    defaultDataSource: dashboardDefaultDataSource ?? app?.defaultDataSource,
    setFilters: setConvertedFilters,
    addWidget: addConvertedWidget,
  });

  // Apply customizations contributed by other modules.
  const customizations = useModuleApiRegistry(DashboardModule, 'customizations');
  const composedDashboard: DashboardProps = {
    ...initialDashboard,
    filters: commonFilters,
    widgets: widgetsWithNarrativeSiblings,
    layoutOptions: finalLayoutOptions,
    widgetsOptions,
    ...(config ? { config } : {}),
  };
  const customizedDashboard = customizations.reduce<DashboardProps>((current, customize) => {
    try {
      return customize(current, controller);
    } catch (error) {
      console.error('[useComposedDashboard] Dashboard customization failed:', error);
      return current;
    }
  }, composedDashboard);

  return {
    dashboard: customizedDashboard as D,
    setFilters,
    setWidgetsLayout,
    filterWidgetLinkedIds,
    controller,
    convertFilterToWidget,
  };
}

/**
 * React hook that takes in separate dashboard elements and
 * composes them into a coordinated dashboard with change detection, cross filtering, and drill down.
 *
 * @example
 * ```ts
 * import { type DashboardProps, FilterTile, useComposedDashboard, Widget } from '@sisense/sdk-ui';
 *
 * const CodeExample = () => {
 *   const dashboardProps: DashboardProps = { ... };
 *
 *   const {
 *     dashboard: { title, widgets, filters = [] }
 *   } = useComposedDashboard(dashboardProps);
 *
 *   return (
 *     <div>
 *       <span>{title}</span>
 *       <div>
 *         {widgets.map((widget) => (
 *           <Widget key={widget.id} {...widget} />
 *         ))}
 *       </div>
 *
 *       {Array.isArray(filters) ? filters.map((filter) => (
 *         <FilterTile
 *           key={filter.name}
 *           filter={filter}
 *           onChange={(filter) => console.log('Updated filter', filter)}
 *         />
 *       )) : null}
 *     </div>
 *   );
 * }
 *   export default CodeExample;
 * ```
 * @template {D extends ComposableDashboardProps | DashboardProps} D - The type parameter for a dashboard properties, restricted to ComposableDashboardProps or DashboardProps.
 * @param {D} initialDashboard - Set of properties for the Dashboard component.
 * @param {UseComposedDashboardOptions} [options] - Options for the composable.
 * @return {ComposedDashboardResult} An object containing the composed dashboard and APIs to interact with it.
 * @group Dashboards
 * @public
 */
export const useComposedDashboard = <D extends ComposableDashboardProps | DashboardProps>(
  initialDashboard: D,
  options: UseComposedDashboardOptions = {},
): ComposedDashboardResult<D> => {
  return withTracking('useComposedDashboard')(useComposedDashboardInternal)(
    initialDashboard,
    options,
  );
};
