import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import type { Filter, FilterRelations } from '@sisense/sdk-data';
import cloneDeep from 'lodash-es/cloneDeep';

import type { FilterWidgetChangeEvent } from '@/domains/widgets/change-events.js';
import {
  isFilterWidgetProps,
  mergeFilters,
  registerDataPointClickHandler,
  registerDataPointContextMenuHandler,
  registerDataPointsSelectedHandler,
} from '@/domains/widgets/components/widget-by-id/utils.js';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';
import { withHeaderItems } from '@/domains/widgets/helpers/header-items-utils.js';
import { useWidgetDefinitionRegistry } from '@/domains/widgets/widget-definitions';
import { abilitiesOf, widgetKeyOf } from '@/domains/widgets/widget-identity';
import type { BeforeMenuOpenHandler, OpenMenuFn } from '@/infra/contexts/menu-provider/types.js';
import { isSameAttribute } from '@/shared/utils/filters.js';

import { createClearSelectionButtonItem } from './clear-selection-button.js';
import { prepareCommonFiltersConnectionProps } from './common-filters-connector.js';
import { connectFilterWidgetToProps } from './filter-widget-connector.js';
import type { CommonFiltersOptions } from './types.js';
import { useConvertFilterRelations } from './use-convert-filter-relations.js';
import { getWidgetDataOptionsWithDrilldown } from './utils.js';

type ConnectToWidgetPropsOptions = CommonFiltersOptions & {
  filterWidgetOptions?: { filterId: string };
  setFilterWidgetOptions?: (opts: { filterId: string }) => void;
};

/** Manages the common filters and filter relations state of a dashboard. */
export const useCommonFilters = ({
  initialFilters: initialCommonFiltersOrFilterRelations = [],
  openMenu,
  onBeforeMenuOpen,
  onFiltersChange,
}: {
  initialFilters?: Filter[] | FilterRelations;
  openMenu?: OpenMenuFn;
  onBeforeMenuOpen?: BeforeMenuOpenHandler;
  onFiltersChange?: (filters: Filter[] | FilterRelations) => void;
} = {}) => {
  const { t: translate } = useTranslation();
  const widgetRegistry = useWidgetDefinitionRegistry();

  const {
    filtersOrFilterRelations: commonFiltersOrFilterRelations,
    regularFilters: regularCommonFilters,
    addFilter: addCommonFilter,
    setFiltersOrFilterRelations: setCommonFiltersOrFilterRelations,
    setFilters: setCommonFilters,
    connectWidgetFilters,
  } = useConvertFilterRelations(initialCommonFiltersOrFilterRelations, onFiltersChange);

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
        const { filter, onChange: updateCommonFilter } = connectFilterWidgetToProps({
          filters: regularCommonFilters,
          setFilters: setCommonFilters,
          link: options.filterWidgetOptions,
          setLink: options.setFilterWidgetOptions ?? (() => {}),
        })(widgetProps);
        const originalOnChange = widgetProps.onChange;
        const dashboardParentFilters =
          options.ignoreFilters?.all === false
            ? regularCommonFilters.filter(
                (commonFilter) =>
                  !options.ignoreFilters?.ids?.includes(commonFilter.config.guid) &&
                  !isSameAttribute(commonFilter.attribute, widgetProps.attribute),
              )
            : [];
        return {
          ...widgetProps,
          filter,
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
              updateCommonFilter(event.payload.filter);
            }
            originalOnChange?.(event);
          },
          onBeforeMenuOpen,
        };
      }

      // Props, not a type check: only props with data options (chart, pivot, custom) can be
      // connected. Every widget type with query data has them; the check narrows the union and
      // leaves untyped props without data options untouched.
      if (!('dataOptions' in widgetProps)) {
        return widgetProps;
      }

      const widgetKey = widgetKeyOf(widgetProps);

      const initialWidgetProps = widgetProps;
      const connectedWidgetProps = cloneDeep(widgetProps);
      const dataOptions = getWidgetDataOptionsWithDrilldown(widgetProps);

      const commonFiltersConnectionProps = prepareCommonFiltersConnectionProps(
        regularCommonFilters,
        setCommonFilters,
        { key: widgetKey, abilities },
        dataOptions,
        options,
        translate,
        openMenu,
      );

      connectedWidgetProps.highlights = mergeFilters(
        commonFiltersConnectionProps.highlights,
        initialWidgetProps.highlights,
      );

      connectedWidgetProps.onBeforeMenuOpen = onBeforeMenuOpen;

      connectedWidgetProps.filters = connectWidgetFilters(
        commonFiltersConnectionProps.filters,
        initialWidgetProps.filters,
      );

      if (commonFiltersConnectionProps.onDataPointClick) {
        registerDataPointClickHandler(
          connectedWidgetProps,
          commonFiltersConnectionProps.onDataPointClick,
        );
      }
      if (commonFiltersConnectionProps.onDataPointsSelected) {
        registerDataPointsSelectedHandler(
          connectedWidgetProps,
          commonFiltersConnectionProps.onDataPointsSelected,
        );
      }
      if (commonFiltersConnectionProps.onDataPointContextMenu) {
        registerDataPointContextMenuHandler(
          connectedWidgetProps,
          commonFiltersConnectionProps.onDataPointContextMenu,
        );
      }
      const { clearSelection } = commonFiltersConnectionProps;
      return clearSelection
        ? withHeaderItems([createClearSelectionButtonItem(clearSelection)])(connectedWidgetProps)
        : connectedWidgetProps;
    },
    [
      widgetRegistry,
      regularCommonFilters,
      setCommonFilters,
      translate,
      openMenu,
      onBeforeMenuOpen,
      connectWidgetFilters,
    ],
  );

  return {
    filters: commonFiltersOrFilterRelations,
    setFilters: setCommonFiltersOrFilterRelations,
    addFilter: addCommonFilter,
    connectToWidgetProps,
  };
};
