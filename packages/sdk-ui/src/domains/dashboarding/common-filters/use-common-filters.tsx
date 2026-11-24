import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import type { Filter, FilterRelations } from '@sisense/sdk-data';

import type { FilterWidgetChangeEvent } from '@/domains/widgets/change-events.js';
import {
  getFilterWidgetDimensions,
  isMultiDimensionFilterWidget,
} from '@/domains/widgets/components/filter-widget/filter-widget-dimensions.js';
import { isFilterWidgetProps } from '@/domains/widgets/components/widget-by-id/utils.js';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';
import { useWidgetDefinitionRegistry } from '@/domains/widgets/widget-definitions';
import { abilitiesOf } from '@/domains/widgets/widget-identity';
import type { BeforeMenuOpenHandler, OpenMenuFn } from '@/infra/contexts/menu-provider/types.js';
import { isSameAttribute } from '@/shared/utils/filters.js';

import { connectWidgetToCommonFilters } from './connect-widget-to-common-filters.js';
import {
  connectFilterWidgetToProps,
  filterWidgetLinkAt,
  type FilterWidgetLinks,
  withFilterWidgetLinkAt,
} from './filter-widget-connector.js';
import type { CommonFiltersOptions } from './types.js';
import { useConvertFilterRelations } from './use-convert-filter-relations.js';

type ConnectToWidgetPropsOptions = CommonFiltersOptions & {
  filterWidgetOptions?: FilterWidgetLinks;
  setFilterWidgetOptions?: (opts: FilterWidgetLinks) => void;
};

const NO_FILTERS: Filter[] = [];

/**
 * Connects widgets to dashboard (common) filters: highlights and slice filters, cross-filtering
 * handlers, the clear-selection header item and FilterWidget write-back. Controlled: the filters
 * come from the caller and every change is reported through `setFilters`.
 */
export const useCommonFilters = ({
  filters: commonFiltersOrFilterRelationsInput = NO_FILTERS,
  setFilters: onFiltersChange,
  openMenu,
  onBeforeMenuOpen,
}: {
  /** The current dashboard filters or filter relations. */
  filters?: Filter[] | FilterRelations;
  /** Receives the next filters on every change; omit for read-only use. */
  setFilters?: (filters: Filter[] | FilterRelations) => void;
  openMenu?: OpenMenuFn;
  onBeforeMenuOpen?: BeforeMenuOpenHandler;
} = {}) => {
  const { t: translate } = useTranslation();
  const widgetRegistry = useWidgetDefinitionRegistry();

  const {
    filtersOrFilterRelations: commonFiltersOrFilterRelations,
    regularFilters: regularCommonFilters,
    addFilter: addCommonFilter,
    setFiltersOrFilterRelations: setCommonFiltersOrFilterRelations,
    setFilters: setCommonFilters,
    relations: commonFilterRelations,
  } = useConvertFilterRelations(commonFiltersOrFilterRelationsInput, onFiltersChange);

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
        /* Each dimension is connected on its own, with its own link; a widget with
           one dimension keeps the single link it always had. */
        const isMultiDimension = isMultiDimensionFilterWidget(widgetProps);
        const dimensions = getFilterWidgetDimensions(widgetProps);
        const connections = dimensions.map((dimension, index) =>
          connectFilterWidgetToProps({
            filters: regularCommonFilters,
            setFilters: setCommonFilters,
            link: filterWidgetLinkAt(options.filterWidgetOptions, index),
            setLink: (link) =>
              options.setFilterWidgetOptions?.(
                isMultiDimension
                  ? withFilterWidgetLinkAt(options.filterWidgetOptions, index, link.filterId)
                  : link,
              ),
          })({ attribute: dimension.attribute, filterType: dimension.filterType }),
        );
        const originalOnChange = widgetProps.onChange;
        const dashboardParentFilters =
          options.ignoreFilters?.all === false
            ? regularCommonFilters.filter(
                (commonFilter) =>
                  !options.ignoreFilters?.ids?.includes(commonFilter.config.guid) &&
                  !dimensions.some((dimension) =>
                    isSameAttribute(commonFilter.attribute, dimension.attribute),
                  ),
              )
            : [];
        return {
          ...widgetProps,
          filter: connections[0]?.filter ?? null,
          ...(isMultiDimension
            ? {
                dimensions: dimensions.map((dimension, index) => ({
                  ...dimension,
                  filter: connections[index].filter,
                })),
              }
            : {}),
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
          ...(dashboardParentFilters.length
            ? {
                parentFilters: [...(widgetProps.parentFilters ?? []), ...dashboardParentFilters],
              }
            : {}),
          onChange: (event: FilterWidgetChangeEvent) => {
            if (event.type === 'filter/changed') {
              connections[event.payload.index ?? 0]?.onChange(event.payload.filter);
            }
            originalOnChange?.(event);
          },
          onBeforeMenuOpen,
        };
      }

      return connectWidgetToCommonFilters(widgetProps, {
        filters: regularCommonFilters,
        relations: commonFilterRelations,
        setFilters: setCommonFilters,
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
      setCommonFilters,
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
