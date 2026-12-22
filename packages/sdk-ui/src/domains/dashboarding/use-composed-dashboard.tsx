import { useCallback, useEffect, useMemo, useReducer, useRef } from 'react';

import type { Filter, FilterRelations } from '@sisense/sdk-data';
import isEqual from 'lodash-es/isEqual';
import { v4 as uuid } from 'uuid';

import {
  claimFilterWidgetFilters,
  type FilterWidgetLinks,
  type FilterWidgetPeer,
  isClaimedElsewhereBy,
  resolveFilterWidgetDimensionFilters,
} from '@/domains/dashboarding/common-filters/filter-widget-connector.js';
import { withExcludedDateLevels } from '@/domains/dashboarding/common-filters/filter-widget-date-levels.js';
import { followedFilterWidgetUpdates } from '@/domains/dashboarding/common-filters/followed-filter-widget-updates.js';
import { planSelectionFilterWidgets } from '@/domains/dashboarding/common-filters/selection-filter-widgets.js';
import { useCommonFilters } from '@/domains/dashboarding/common-filters/use-common-filters.js';
import {
  getLockedFilters,
  withHeaderFilterLocks,
} from '@/domains/dashboarding/common-filters/with-header-filter-locks.js';
import { DEFAULT_DASHBOARD_CONFIG } from '@/domains/dashboarding/constants';
import {
  FILTER_WIDGET_CELL_SIZE,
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
import { withoutHeaderItemsWhenLocked } from '@/domains/dashboarding/hooks/filter-widget-lock/filter-widget-lock.js';
import { useFilterWidgetLockMenuItem } from '@/domains/dashboarding/hooks/filter-widget-lock/use-filter-widget-lock-menu-item.js';
import { useWidgetRenaming } from '@/domains/dashboarding/hooks/rename-widget/use-widget-renaming.js';
import {
  useDeferredFilters,
  type UseDeferredFiltersResult,
} from '@/domains/dashboarding/hooks/use-deferred-filters.js';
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
  withWidgetPrependedToPanelLayout,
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
import { useSelectionAddsFilterWidgets } from './selection-adds-filter-widgets.js';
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
   * A new callback on a live dashboard receives the same controller, once; the callback it replaces
   * receives nothing more, not even the later `null`. Pass a stable callback (from `useCallback`):
   * an inline function is a new callback on each render and receives the controller after each one.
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
  /**
   * Receives whether filter changes are waiting to be applied, whenever that changes — possible
   * while `config.filtersPanel.updateOnEveryChange` is off.
   *
   * @internal
   */
  onPendingFiltersChange?: (hasPendingChanges: boolean) => void;
  /**
   * Hold filter changes back while `config.filtersPanel.updateOnEveryChange` is off. Only a caller
   * that shows the way to apply them — `Dashboard`, with its update ball — can ask for it; for any
   * other, a change applies at once whatever the dashboard's setting says.
   *
   * @internal
   */
  deferFilterChanges?: boolean;
  /**
   * Receives the value the user switched "update on every change" to.
   *
   * @internal
   */
  onUpdateOnEveryChangeChange?: (updateOnEveryChange: boolean) => void;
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

  /**
   * The filters as the user sees them, and the controls over the changes the dashboard holds back
   * until the user applies them (`config.filtersPanel.updateOnEveryChange` off). While nothing is
   * held back, `filters` are the dashboard's own and `setFilters` applies at once.
   *
   * @internal
   */
  deferredFilters: UseDeferredFiltersResult;
};

const selectDocument = (state: DashboardStoreState) => state.document;

/** The action that changes one widget's props. */
const WIDGET_UPDATE = 'widget/update';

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
    onPendingFiltersChange,
    onUpdateOnEveryChangeChange,
    deferFilterChanges = false,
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
  const selectionAddsFilterWidgets = useSelectionAddsFilterWidgets();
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
  // A filter widget dimension whose filter something else changed — a selection in a chart, a
  // restored default — takes the type that shows it in the same change, so the type is the widget's
  // own from then on and stays when the filter is cleared.
  // The filters a selection wrote, from the selection until they are applied, and what to do then.
  const writtenBySelectionRef = useRef<Map<string, unknown>>(new Map());
  const onSelectionAppliedRef = useRef<
    ((written: ReadonlyMap<string, unknown>, applied: readonly Filter[]) => void) | null
  >(null);
  const setDocumentFilters = useCallback(
    (filters: Filter[] | FilterRelations) => {
      const {
        widgets: documentWidgets,
        widgetsOptions: documentWidgetsOptions,
        layout: documentLayout,
      } = store.getState().document;
      // The widgets the dashboard shows, as the render resolves them: one left out of the layout
      // claims nothing.
      const shownLayout = layoutOverride ?? documentLayout;
      // The filters as applied and what a selection wrote, both taken before the dispatch below: a
      // host notified inside it may write the filters back in its own form, even through this
      // function, and the selection is checked against these, not against the host's form.
      const appliedFilters = getFiltersArray(filters);
      const written = writtenBySelectionRef.current;
      writtenBySelectionRef.current = new Map();
      const updates = followedFilterWidgetUpdates(
        documentWidgets.filter((widget) => widgetExistsInLayout(shownLayout, widget.id)),
        documentWidgetsOptions,
        appliedFilters,
      );
      const setFilters = { type: 'filters/set', payload: { filters } } as const;
      dispatch(
        updates.length
          ? {
              type: 'batch',
              payload: {
                actions: [
                  setFilters,
                  ...updates.map((payload) => ({ type: WIDGET_UPDATE, payload } as const)),
                ],
              },
            }
          : setFilters,
      );
      // What a selection wrote is applied now: let it add its filter widgets.
      onSelectionAppliedRef.current?.(written, appliedFilters);
    },
    [store, dispatch, layoutOverride],
  );
  // Changes the panel and the filter widgets make are held back from the widgets while the dashboard
  // does not update on every change; the widgets keep the filters last applied.
  const deferredFilters = useDeferredFilters({
    appliedFilters: document.filters,
    applyFilters: setDocumentFilters,
    updateOnEveryChange: deferFilterChanges
      ? config?.filtersPanel?.updateOnEveryChange ?? true
      : true,
    onPendingChange: onPendingFiltersChange,
    onUpdateOnEveryChangeChange,
  });
  // A selection's filters are the ones it adds or changes, as it writes them; they get filter
  // widgets once applied. A selection made while changes wait is ignored, so nothing is recorded.
  const { viewFilters, setFiltersFromSelection, hasPendingChanges } = deferredFilters;
  const setFiltersFromSelectionTracked = useCallback(
    (next: Filter[] | FilterRelations) => {
      if (!hasPendingChanges) {
        const before = new Map(
          getFiltersArray(viewFilters).map((filter) => [filter.config.guid, filter.jaql()]),
        );
        getFiltersArray(next).forEach((filter) => {
          const jaql = filter.jaql();
          if (!isEqual(before.get(filter.config.guid), jaql)) {
            writtenBySelectionRef.current.set(filter.config.guid, jaql);
          }
        });
      }
      setFiltersFromSelection(next);
    },
    [viewFilters, setFiltersFromSelection, hasPendingChanges],
  );
  const { filters: commonFilters, connectToWidgetProps } = useCommonFilters({
    filters: document.filters,
    setFilters: setDocumentFilters,
    filterWidgets: {
      filters: deferredFilters.viewFilters,
      setFilters: deferredFilters.setFilters,
    },
    setFiltersFromSelection: setFiltersFromSelectionTracked,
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
          type: WIDGET_UPDATE,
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
  const editModeConfig = initialDashboard.config?.widgetsPanel?.editMode;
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

  // The dashboard's filter widgets with their stored types: a dimension follows only a filter
  // none of the others holds.
  const filterWidgetPeers = useMemo<FilterWidgetPeer[]>(
    () =>
      widgetsWithTitleBar
        .filter(isFilterWidgetProps)
        .filter((w) => widgetExistsInLayout(widgetsLayout, w.id))
        .map((w) => ({
          widgetId: w.id,
          dimensions: getFilterWidgetDimensions(w),
          links: widgetsOptions[w.id]?.filterWidgetOptions,
        })),
    [widgetsWithTitleBar, widgetsLayout, widgetsOptions],
  );
  // The filters those dimensions hold before any follows — what the filter widgets show.
  const filterWidgetClaims = useMemo(
    () => claimFilterWidgetFilters(getFiltersArray(deferredFilters.viewFilters), filterWidgetPeers),
    [deferredFilters.viewFilters, filterWidgetPeers],
  );

  /* The filters panel's own switch setting — revoked by a role without `on_off` — so the filter
     widgets show their switch exactly when the panel shows its own. */
  const toggleFilterVisible =
    config?.filtersPanel?.actions?.toggleFilter?.visible ??
    DEFAULT_DASHBOARD_CONFIG.filtersPanel.actions.toggleFilter.visible;

  // Connect common filters to widgets
  const widgetsWithCommonFilters = useMemo(() => {
    // Pass 1: connect all widgets (resolves linked filters into FilterWidget props)
    const connected = widgetsWithTitleBar.map((widget) =>
      connectToWidgetProps(widget, {
        ...widgetsOptions[widget.id]?.filtersOptions,
        filterWidgetClaims: { widgetId: widget.id, claims: filterWidgetClaims },
        toggleVisible: toggleFilterVisible,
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
    return connected.map(
      withExcludedDateLevels(getFiltersArray(deferredFilters.viewFilters), connected),
    );
  }, [
    widgetsWithTitleBar,
    widgetsOptions,
    filterWidgetClaims,
    toggleFilterVisible,
    connectToWidgetProps,
    dispatch,
    deferredFilters.viewFilters,
  ]);

  // Lock filter / Unlock filter in each filter widget's menu: while the dashboard is edited, where
  // the panel may lock filters and the host lets filter widgets be locked. It writes the filters as
  // the panel's lock does, so a change held back for Apply and persistence behave the same.
  const shouldEnableFilterWidgetLock = Boolean(
    editModeConfig?.enabled &&
      isEditing &&
      (config?.filtersPanel?.actions?.lockFilter?.enabled ??
        DEFAULT_DASHBOARD_CONFIG.filtersPanel.actions.lockFilter.enabled) &&
      (editModeConfig.lockFilterWidget?.enabled ??
        DEFAULT_DASHBOARD_CONFIG.widgetsPanel.editMode.lockFilterWidget.enabled),
  );
  const { widgets: widgetsWithFilterWidgetLock } = useFilterWidgetLockMenuItem({
    widgets: widgetsWithCommonFilters,
    filters: deferredFilters.viewFilters,
    setFilters: deferredFilters.setFilters,
    enabled: shouldEnableFilterWidgetLock,
  });

  // A locked filter widget does not show the host controls the host names, such as its Edit
  // control: read here from the filters it draws, a held-back change included.
  const hiddenWhenLocked =
    editModeConfig?.lockFilterWidget?.hiddenHeaderItemIds ??
    DEFAULT_DASHBOARD_CONFIG.widgetsPanel.editMode.lockFilterWidget.hiddenHeaderItemIds;
  const widgetsWithLockedHeaderItems = useMemo(
    () => widgetsWithFilterWidgetLock.map(withoutHeaderItemsWhenLocked(hiddenWhenLocked)),
    [widgetsWithFilterWidgetLock, hiddenWhenLocked],
  );

  // Outside edit mode, a viewer cannot override a locked dashboard filter from a pivot's headers.
  const lockedDashboardFilters = useMemo(
    () => getLockedFilters(getFiltersArray(document.filters)),
    [document.filters],
  );
  const widgetsWithHeaderFilterLocks = useMemo(
    () =>
      widgetsWithLockedHeaderItems.map(
        withHeaderFilterLocks(lockedDashboardFilters, Boolean(isEditing)),
      ),
    [widgetsWithLockedHeaderItems, lockedDashboardFilters, isEditing],
  );

  const widgetsWithFilterAndJtd = useMemo(() => {
    return widgetsWithHeaderFilterLocks.map((widget: WidgetProps) =>
      connectToWidgetPropsJtd(widget),
    );
  }, [widgetsWithHeaderFilterLocks, connectToWidgetPropsJtd]);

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
    const allFilters = getFiltersArray(deferredFilters.viewFilters);
    // Same resolution rule as the FilterWidget connector: attribute identity is authoritative,
    // the guid link only a re-validated hint, and a filter a dimension follows is its own —
    // covers externally created filters and stale links after an attribute edit.
    // Every dimension's filter.
    return filterWidgetPeers
      .filter((peer) => widgetExistsInLayout(finalWidgetsLayout, peer.widgetId))
      .flatMap((peer) =>
        resolveFilterWidgetDimensionFilters(allFilters, peer.dimensions, peer.links, (index) =>
          isClaimedElsewhereBy(filterWidgetClaims, peer.widgetId, index),
        ).flatMap((filter) => (filter ? [filter.config.guid] : [])),
      );
  }, [filterWidgetPeers, filterWidgetClaims, finalWidgetsLayout, deferredFilters.viewFilters]);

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
  // A selection adds filter widgets for the filters it wrote, for any user and outside edit mode,
  // but not while changes are applied as a batch: the add would save the unapplied layout and
  // clear its history. One selection at a time, so two quick ones cannot create two widgets.
  // Only while the instance allows it (off without an app) and no provider above turned it off.
  const addsFilterWidgets = Boolean(
    app?.settings.filterWidgetCreateOnSelectionEnabled === true &&
      selectionAddsFilterWidgets &&
      !(isEditing && editModeConfig?.applyChangesAsBatch?.enabled),
  );
  const selectionQueueRef = useRef<Promise<void>>(Promise.resolve());
  // What queued work reads when its turn comes, not when it was queued: whether additions are still
  // allowed (batch editing may have started meanwhile) and the layout the dashboard shows.
  const addsFilterWidgetsRef = useRef(addsFilterWidgets);
  const layoutOverrideRef = useRef(layoutOverride);
  useEffect(() => {
    addsFilterWidgetsRef.current = addsFilterWidgets;
    layoutOverrideRef.current = layoutOverride;
    // Plans from the dashboard as it is once the previous selection's widgets are saved.
    const addFilterWidgets = async (written: ReadonlySet<string>) => {
      if (!addsFilterWidgetsRef.current) return;
      const { document: current } = store.getState();
      // A filter removed while an earlier selection's widgets were saved adds nothing; one a host
      // wrote back in its own form still does (the planner skips one cleared to include-all).
      const present = new Set(getFiltersArray(current.filters).map((filter) => filter.config.guid));
      const writtenGuids = new Set([...written].filter((guid) => present.has(guid)));
      if (!writtenGuids.size) return;
      const changes = planSelectionFilterWidgets({
        widgets: current.widgets,
        widgetsOptions: current.widgetsOptions,
        // The layout the dashboard shows: a filter widget a pending draft removed shows nothing.
        layout: layoutOverrideRef.current ?? current.layout,
        filters: getFiltersArray(current.filters),
        writtenGuids,
        defaultDataSource: dashboardDefaultDataSource ?? app?.defaultDataSource,
        createId: uuid,
      });
      for (const change of changes) {
        // Checked before every write: one that waited for the previous may find additions off.
        if (!addsFilterWidgetsRef.current) return;
        if (change.kind === 'update') {
          await dispatchInternal({
            type: WIDGET_UPDATE,
            payload: { widgetId: change.widgetId, delta: change.delta },
          });
        } else {
          const widget = withResolvedWidgetDataSource({
            fallbackDataSources: [dashboardDefaultDataSource, app?.defaultDataSource],
            registry: widgetRegistry,
          })(change.widget);
          // Into the saved layout, never a pending draft's: the add saves the layout it is given.
          await addDuplicatedWidget(widget, {
            widgetsPanelLayout: withWidgetPrependedToPanelLayout(
              widget.id,
              FILTER_WIDGET_CELL_SIZE,
            )(store.getState().document.layout),
            widgetOptions: change.widgetOptions,
          });
        }
      }
    };
    onSelectionAppliedRef.current = (written, appliedFilters) => {
      if (!written.size || !addsFilterWidgets) return;
      // Only what the selection wrote is applied now: a held selection the dashboard dropped, or a
      // filter changed since by another route, adds nothing. Checked against the filters as they
      // were applied, so a host that writes them back in its own form — even from inside the
      // dispatch — does not drop the selection.
      const applied = new Map(appliedFilters.map((filter) => [filter.config.guid, filter.jaql()]));
      const writtenGuids = new Set(
        [...written]
          .filter(([guid, jaql]) => isEqual(applied.get(guid), jaql))
          .map(([guid]) => guid),
      );
      if (!writtenGuids.size) return;
      selectionQueueRef.current = selectionQueueRef.current
        .then(() => addFilterWidgets(writtenGuids))
        .catch(logDispatchError);
    };
  }, [
    addsFilterWidgets,
    layoutOverride,
    store,
    dispatchInternal,
    addDuplicatedWidget,
    dashboardDefaultDataSource,
    app,
    widgetRegistry,
  ]);
  const convertFilterToWidget = useConvertFilterToWidget({
    enabled: Boolean(
      initialDashboard.config?.filtersPanel?.actions?.convertToWidget?.enabled &&
        editModeConfig?.enabled &&
        isEditing &&
        !editModeConfig.applyChangesAsBatch?.enabled &&
        // It writes the applied filters, which unapplied changes would be lost under.
        !deferredFilters.hasPendingChanges,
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
    deferredFilters,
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
 * @typeParam D - Dashboard props type, restricted to ComposableDashboardProps or DashboardProps.
 * @param initialDashboard - Set of properties for the Dashboard component.
 * @param options - Options for the composable.
 * @returns An object containing the composed dashboard and APIs to interact with it.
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
