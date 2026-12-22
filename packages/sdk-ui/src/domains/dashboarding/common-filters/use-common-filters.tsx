import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import type { Filter, FilterRelations } from '@sisense/sdk-data';

import type { FilterWidgetChangeEvent } from '@/domains/widgets/change-events.js';
import { getFilterWidgetDimensions } from '@/domains/widgets/components/filter-widget/filter-widget-dimensions.js';
import { isFilterWidgetProps } from '@/domains/widgets/components/widget-by-id/utils.js';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';
import { useWidgetDefinitionRegistry } from '@/domains/widgets/widget-definitions';
import { abilitiesOf } from '@/domains/widgets/widget-identity';
import type { BeforeMenuOpenHandler, OpenMenuFn } from '@/infra/contexts/menu-provider/types.js';
import { cloneFilterAndToggleDisabled, isSameAttribute } from '@/shared/utils/filters.js';

import { connectWidgetToCommonFilters } from './connect-widget-to-common-filters.js';
import {
  connectFilterWidgetToProps,
  type FilterWidgetClaim,
  filterWidgetLinkAt,
  type FilterWidgetLinks,
  isClaimedElsewhereBy,
  withFilterWidgetLinkAt,
} from './filter-widget-connector.js';
import type { CommonFiltersOptions } from './types.js';
import { useConvertFilterRelations } from './use-convert-filter-relations.js';

type ConnectToWidgetPropsOptions = CommonFiltersOptions & {
  filterWidgetOptions?: FilterWidgetLinks;
  setFilterWidgetOptions?: (opts: FilterWidgetLinks) => void;
  /**
   * The id of a filter widget and the filters the dimensions of its dashboard's filter widgets hold
   * (`claimFilterWidgetFilters`, over the filters the filter widgets show). Given, a dimension
   * follows a filter on its attribute that its type cannot show and no other dimension holds —
   * taking the type that shows it; omitted, a dimension only shows filters its type can.
   */
  filterWidgetClaims?: { widgetId: string; claims: readonly FilterWidgetClaim[] };
  /**
   * Whether filter widgets show the on/off switch on their filters — the filters panel's own
   * `toggleFilter.visible`, so a role that may not switch a filter off in the panel cannot from a
   * widget either. Omitted, a widget keeps what its props say.
   */
  toggleVisible?: boolean;
};

const NO_FILTERS: Filter[] = [];

/** Options of {@link useCommonFilters}. */
type UseCommonFiltersOptions = {
  /** The current dashboard filters or filter relations. */
  filters?: Filter[] | FilterRelations;
  /** Receives the next filters on every change; omit for read-only use. */
  setFilters?: (filters: Filter[] | FilterRelations) => void;
  /**
   * The filters the FilterWidgets show and write, when they are not the dashboard's — the changes
   * a dashboard holds back until the user applies them. Widgets with data keep `filters`.
   */
  filterWidgets?: {
    filters: Filter[] | FilterRelations;
    setFilters: (filters: Filter[] | FilterRelations) => void;
  };
  /**
   * Receives the filters a selection in a widget with data gives, when they are not applied as
   * `setFilters` does — a dashboard that holds some changes back.
   */
  setFiltersFromSelection?: (filters: Filter[] | FilterRelations) => void;
  openMenu?: OpenMenuFn;
  onBeforeMenuOpen?: BeforeMenuOpenHandler;
};

/**
 * Connects widgets to dashboard (common) filters: highlights and slice filters, cross-filtering
 * handlers, the clear-selection header item and FilterWidget write-back. Controlled: the filters
 * come from the caller and every change is reported through `setFilters`.
 *
 * @param options - The filters, their setter, the filters FilterWidgets show and write, and the
 * menu callbacks. See {@link UseCommonFiltersOptions}.
 * @returns The filters, their setters and `connectToWidgetProps`.
 */
export const useCommonFilters = (options: UseCommonFiltersOptions = {}) => {
  const {
    filters: commonFiltersOrFilterRelationsInput = NO_FILTERS,
    setFilters: onFiltersChange,
    filterWidgets,
    setFiltersFromSelection,
    openMenu,
    onBeforeMenuOpen,
  } = options;
  const { t: translate } = useTranslation();
  const widgetRegistry = useWidgetDefinitionRegistry();

  const {
    filtersOrFilterRelations: commonFiltersOrFilterRelations,
    regularFilters: regularCommonFilters,
    addFilter: addCommonFilter,
    setFiltersOrFilterRelations: setCommonFiltersOrFilterRelations,
    relations: commonFilterRelations,
  } = useConvertFilterRelations(commonFiltersOrFilterRelationsInput, onFiltersChange);
  // What a selection in a widget with data writes, relative to the filters the dashboard applies.
  const { setFilters: setSelectionFilters } = useConvertFilterRelations(
    commonFiltersOrFilterRelationsInput,
    setFiltersFromSelection ?? onFiltersChange,
  );
  const { regularFilters: filterWidgetFilters, setFilters: setFilterWidgetFilters } =
    useConvertFilterRelations(
      filterWidgets?.filters ?? commonFiltersOrFilterRelationsInput,
      filterWidgets?.setFilters ?? onFiltersChange,
    );

  const connectToWidgetProps = useCallback(
    (widgetProps: WidgetProps, options: ConnectToWidgetPropsOptions = {}): WidgetProps => {
      const abilities = abilitiesOf(widgetProps, widgetRegistry);
      // Widgets without data (text, narrative, the tabber, static plugins) take no filters,
      // highlights or selection handlers.
      if (abilities.data === 'none') {
        return widgetProps;
      }

      // FilterWidget: IS a filter source — inject its current filter state and
      // wrap the unified `onChange` so `filter/changed` events write back to
      // common filters. Every event is ALSO forwarded to the widget's original
      // onChange (the change-detection / rename / user chain), keeping the
      // single-channel widget contract intact. Does NOT receive highlights.
      // Dashboard filters join `parentFilters` only when the widget opted in
      // (ignoreFilters.all === false); the widget's own attribute is excluded —
      // self-filtering would collapse the dropdown to the current selection.
      // A plugin declaring `data: 'members'` has no filter-widget protocol: it takes the query path.
      if (abilities.data === 'members' && isFilterWidgetProps(widgetProps)) {
        /* Each dimension is connected on its own, with its own link — the first dimension's is
           also the widget's `filterId`, so a link saved before several dimensions still reads. */
        const dimensions = getFilterWidgetDimensions(widgetProps);
        const { filterWidgetClaims } = options;
        const connections = dimensions.map((dimension, index) =>
          connectFilterWidgetToProps({
            filters: filterWidgetFilters,
            setFilters: setFilterWidgetFilters,
            isClaimedElsewhere: filterWidgetClaims
              ? isClaimedElsewhereBy(filterWidgetClaims.claims, filterWidgetClaims.widgetId, index)
              : undefined,
            link: filterWidgetLinkAt(options.filterWidgetOptions, index),
            setLink: (link) =>
              options.setFilterWidgetOptions?.(
                withFilterWidgetLinkAt(options.filterWidgetOptions, index, link.filterId),
              ),
          })({ attribute: dimension.attribute, filterType: dimension.filterType }),
        );
        const originalOnChange = widgetProps.onChange;
        const dashboardParentFilters =
          options.ignoreFilters?.all === false
            ? filterWidgetFilters.filter(
                (commonFilter) =>
                  !options.ignoreFilters?.ids?.includes(commonFilter.config.guid) &&
                  !dimensions.some((dimension) =>
                    isSameAttribute(commonFilter.attribute, dimension.attribute),
                  ),
              )
            : [];
        // A dimension whose filter something else changed shows it with the type that can; what
        // the widget stores is left alone.
        const followed = connections.map((connection) =>
          connection.followedType
            ? {
                filterType: connection.followedType.filterType,
                ...(connection.followedType.rankBy
                  ? { rankBy: connection.followedType.rankBy }
                  : {}),
              }
            : {},
        );
        return {
          ...widgetProps,
          filter: connections[0]?.filter ?? null,
          dimensions: dimensions.map((dimension, index) => ({
            ...dimension,
            ...followed[index],
            filter: connections[index].filter,
          })),
          // Dashboard canvas: compact "Set up filter" unless the host already chose.
          // The editor mounts FilterWidget directly, so it keeps the illustration.
          emptyState:
            widgetProps.emptyState ??
            (widgetProps.attribute?.expression ? undefined : 'setupButton'),
          // Opening the widget editor is host-owned (Fusion / CSDK
          // `withFilterWidgetSetup`). This mapper has no editor to open, so it
          // must not invent onSetup — a missing callback leaves the button
          // disabled (view-only and public Dashboard). A host-provided handler
          // is kept via the spread above; restated here so it cannot be dropped.
          onSetup: widgetProps.onSetup,
          ...(options.toggleVisible !== undefined ? { toggleVisible: options.toggleVisible } : {}),
          ...(dashboardParentFilters.length
            ? {
                parentFilters: [...(widgetProps.parentFilters ?? []), ...dashboardParentFilters],
              }
            : {}),
          onChange: (event: FilterWidgetChangeEvent) => {
            /* A locked filter is read-only for the widget: neither a new selection nor a new
               level of its dimension is written or passed on. */
            if (
              (event.type === 'filter/changed' || event.type === 'dateLevel/changed') &&
              connections[event.payload.index ?? 0]?.filter?.config.locked
            ) {
              return;
            }
            if (event.type === 'filter/changed') {
              connections[event.payload.index ?? 0]?.onChange(event.payload.filter);
            }
            /* The switch: the dimension's filter turned off or on, with its clause untouched, as
               the filters panel's switch writes it — through the same setter as every widget
               write, so a change held back for Apply and persistence behave as the panel's. Not
               through the connection's `onChange`, which writes a selection. A locked filter, or
               one already in the reported state, is left alone. */
            if (event.type === 'filterDisabled/changed') {
              const shown = connections[event.payload.index ?? 0]?.filter;
              if (
                shown &&
                !shown.config.locked &&
                Boolean(shown.config.disabled) !== event.payload.disabled
              ) {
                setFilterWidgetFilters(
                  filterWidgetFilters.map((filter) =>
                    filter.config.guid === shown.config.guid
                      ? cloneFilterAndToggleDisabled(filter)
                      : filter,
                  ),
                );
              }
            }
            originalOnChange?.(event);
          },
          onBeforeMenuOpen,
        };
      }

      return connectWidgetToCommonFilters(widgetProps, {
        filters: regularCommonFilters,
        relations: commonFilterRelations,
        setFilters: setSelectionFilters,
        options,
        translate,
        openMenu,
        onBeforeMenuOpen,
        widgetRegistry,
      });
    },
    [
      widgetRegistry,
      regularCommonFilters,
      setSelectionFilters,
      filterWidgetFilters,
      setFilterWidgetFilters,
      translate,
      openMenu,
      onBeforeMenuOpen,
      commonFilterRelations,
    ],
  );

  return {
    filters: commonFiltersOrFilterRelations,
    setFilters: setCommonFiltersOrFilterRelations,
    addFilter: addCommonFilter,
    connectToWidgetProps,
  };
};
