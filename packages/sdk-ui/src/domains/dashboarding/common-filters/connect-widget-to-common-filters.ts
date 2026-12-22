import type { TFunction } from '@sisense/sdk-common';
import type { Filter } from '@sisense/sdk-data';
import { isFilterRelations } from '@sisense/sdk-data';
import cloneDeep from 'lodash-es/cloneDeep';

import {
  mergeFilters,
  registerDataPointClickHandler,
  registerDataPointContextMenuHandler,
  registerDataPointsSelectedHandler,
} from '@/domains/widgets/components/widget-by-id/utils.js';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';
import { withHeaderItems } from '@/domains/widgets/helpers/header-items-utils.js';
import { abilitiesOf, widgetKeyOf } from '@/domains/widgets/widget-identity';
import type { WidgetMetadataLookup } from '@/domains/widgets/widget-identity/widget-metadata-lookup.js';
import type { BeforeMenuOpenHandler, OpenMenuFn } from '@/infra/contexts/menu-provider/types.js';
import type { FilterRelationsRules } from '@/shared/utils/filter-relations';

import { createClearSelectionButtonItem } from './clear-selection-button.js';
import { prepareCommonFiltersConnectionProps } from './common-filters-connector.js';
import { widgetSelectionOfKey } from './selection-utils.js';
import type { CommonFiltersOptions } from './types.js';
import { connectWidgetFilters } from './use-convert-filter-relations.js';
import { getWidgetDataOptionsWithDrilldown } from './utils.js';

/** What {@link connectWidgetToCommonFilters} needs besides the widget. */
export type ConnectWidgetToCommonFiltersParams = {
  /** The dashboard's regular filters, without relations. */
  filters: Filter[];
  /** Relations among `filters`, if any. */
  relations: FilterRelationsRules | null;
  /** Receives the next dashboard filters when the widget changes them (cross-filtering). */
  setFilters: (filters: Filter[]) => void;
  /** The widget's own options for the dashboard filters. */
  options: CommonFiltersOptions;
  translate: TFunction;
  openMenu?: OpenMenuFn;
  onBeforeMenuOpen?: BeforeMenuOpenHandler;
  /** The registry holding plugin and custom widget definitions; built-ins resolve without it. */
  widgetRegistry?: WidgetMetadataLookup;
};

/**
 * Connects a widget that has data options to the dashboard filters, the way the rendered
 * dashboard does: the filters it does not ignore become slice filters merged with its own, those
 * on an attribute it selects by become highlights, the relations among the dashboard filters
 * carry over, and its cross-filtering handlers and clear-selection item are wired to `setFilters`.
 * A pivot that allows header filters and sets no `widgetFilters` gets its own `filters` as them,
 * here rather than in the dashboard, so a host of `useCommonFilters` gets them too; one whose own
 * filters are a relations tree gets header filtering turned off.
 * `useCommonFilters` renders with it; `withDashboardFilters` reads its filters. Props without data
 * options are returned as they are.
 *
 * @param widgetProps - The widget.
 * @param params - The dashboard filters and the widget's options. See {@link ConnectWidgetToCommonFiltersParams}.
 * @returns The connected widget.
 */
export function connectWidgetToCommonFilters(
  widgetProps: WidgetProps,
  params: ConnectWidgetToCommonFiltersParams,
): WidgetProps {
  const {
    filters,
    relations,
    setFilters,
    options,
    translate,
    openMenu,
    onBeforeMenuOpen,
    widgetRegistry,
  } = params;
  // Props, not a type check: only props with data options (chart, pivot, custom) can be
  // connected. Every widget type with query data has them; the check narrows the union and
  // leaves untyped props without data options untouched.
  if (!('dataOptions' in widgetProps)) {
    return widgetProps;
  }

  const abilities = abilitiesOf(widgetProps, widgetRegistry);
  const widgetKey = widgetKeyOf(widgetProps);

  const initialWidgetProps = widgetProps;
  const connectedWidgetProps = cloneDeep(widgetProps);
  const dataOptions = getWidgetDataOptionsWithDrilldown(widgetProps);

  const commonFiltersConnectionProps = prepareCommonFiltersConnectionProps(
    filters,
    setFilters,
    { selection: widgetSelectionOfKey(widgetKey, widgetRegistry), abilities },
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
    filters,
    relations,
    commonFiltersConnectionProps.filters,
    initialWidgetProps.filters,
  );

  // A pivot filtered from its headers edits its own filters, not the merged ones the query applies.
  if (
    connectedWidgetProps.widgetType === 'pivot' &&
    connectedWidgetProps.allowHeaderFilters &&
    connectedWidgetProps.widgetFilters === undefined
  ) {
    if (isFilterRelations(initialWidgetProps.filters)) {
      // a header filter reports a flat list, which would replace the tree and drop its filters
      connectedWidgetProps.allowHeaderFilters = false;
    } else if (Array.isArray(initialWidgetProps.filters)) {
      // the host's own filter objects, not the copies above: a header filter replaces one by its id
      connectedWidgetProps.widgetFilters = initialWidgetProps.filters;
    }
  }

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
}
