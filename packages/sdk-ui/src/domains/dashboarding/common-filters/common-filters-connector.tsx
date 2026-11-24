import type { TFunction } from '@sisense/sdk-common';
import type { Attribute, MembersFilter } from '@sisense/sdk-data';
import { type Filter, isMembersFilter } from '@sisense/sdk-data';
import partition from 'lodash-es/partition';
import { merge } from 'ts-deepmerge';

import type { PivotTableDataOptions } from '@/domains/visualizations/core/chart-data-options/types';
import type { ChartWidgetProps } from '@/domains/widgets/components/chart-widget/types';
import { mergeFilters } from '@/domains/widgets/components/widget-by-id/utils';
import type { WidgetAbilities, WidgetInteraction } from '@/domains/widgets/widget-identity';
import { MenuIds } from '@/infra/contexts/menu-provider/menu-ids';
import type { OpenMenuFn } from '@/infra/contexts/menu-provider/types';
import { clearMembersFilter, isIncludeAllFilter, isSameAttribute } from '@/shared/utils/filters';
import type { ChartDataOptions, DataPoint } from '@/types';

import { withCascadingFiltersConversion } from './cascading-utils.js';
import {
  createCommonFiltersOverSelections,
  getSelectableWidgetAttributes,
  getSelectMenuItem,
  getWidgetSelections,
  getWidgetSelectionsTitleMenuItem,
  type WidgetSelection,
} from './selection-utils.js';
import type { CommonFiltersOptions, CompleteCommonFiltersOptions, PureFilter } from './types.js';
import { CommonFiltersApplyMode } from './types.js';
import { getAllowedFilters } from './utils.js';

type CommonFiltersConnectionProps = Pick<
  ChartWidgetProps,
  'highlights' | 'onDataPointClick' | 'onDataPointsSelected' | 'onDataPointContextMenu'
> & {
  filters: Filter[];
  /** Clears the widget's common-filter selection; absent when there is nothing to clear. */
  clearSelection?: () => void;
};

const defaultCommonFiltersOptions: CompleteCommonFiltersOptions = {
  applyMode: CommonFiltersApplyMode.HIGHLIGHT,
  shouldAffectFilters: true,
  ignoreFilters: {
    all: false,
    ids: [],
  },
  forceApplyBackgroundFilters: true,
};

/**
 * The widget a connection is prepared for: the selection configuration its type declares, which
 * decides what a clicked point selects, and its resolved abilities.
 */
export type CrossFilterWidget = {
  /** The resolved selection configuration of the widget type. */
  readonly selection: WidgetSelection;
  /** The resolved abilities of the widget type. */
  readonly abilities: Pick<WidgetAbilities, 'highlights' | 'interactions'>;
};

/** Data-point events that let a widget select: a widget declaring any of them is a source. */
const SELECTION_INTERACTIONS: readonly WidgetInteraction[] = [
  'dataPointClick',
  'dataPointsSelect',
  'dataPointContextMenu',
];

/**
 * Merges the caller's options over the defaults and applies the widget's abilities: a widget
 * without highlights is always filtered (dashboard selections slice its data), whatever the
 * caller's apply mode.
 *
 * @param abilities - The widget's resolved abilities.
 * @param options - The caller's options.
 * @returns The complete options.
 */
function normalizeCommonFiltersOptions(
  abilities: CrossFilterWidget['abilities'],
  options: CommonFiltersOptions,
): CompleteCommonFiltersOptions {
  // `ts-deepmerge` builds a new object and never mutates its arguments, so the defaults stay intact.
  const normalizedOptions = merge(
    defaultCommonFiltersOptions,
    options,
  ) as CompleteCommonFiltersOptions;
  return abilities.highlights
    ? normalizedOptions
    : { ...normalizedOptions, applyMode: CommonFiltersApplyMode.FILTER };
}

/**
 * Prepares common filters for connection to widget props.
 *
 * The widget's abilities decide its part: without `highlights` the selections filter it; it is a
 * selection source only when it declares a data-point event and has selectable attributes; and
 * each handler is created only for the event the widget declares.
 *
 * @param commonFilters - Pure filters (non-cascading).
 * @param updateCommonFilters - Function to set updated pure filters (non-cascading).
 * @param widget - The widget's selection configuration and resolved abilities.
 * @param dataOptions - The widget's data options, with drilldown applied.
 * @param options - The widget's common-filters options.
 * @param translate - The translation function for the selection menu.
 * @param openMenu - Opens the selection menu.
 * @returns The props connecting the widget to the common filters.
 */
export function prepareCommonFiltersConnectionProps(
  commonFilters: Filter[],
  updateCommonFilters: (filters: Filter[]) => void,
  widget: CrossFilterWidget,
  dataOptions: ChartDataOptions | PivotTableDataOptions,
  options: CommonFiltersOptions,
  translate: TFunction,
  openMenu?: OpenMenuFn,
): CommonFiltersConnectionProps {
  const props = {} as CommonFiltersConnectionProps;
  const { selection, abilities } = widget;
  const emits = (interaction: WidgetInteraction) => abilities.interactions.includes(interaction);
  const isSelectionSource = SELECTION_INTERACTIONS.some(emits);
  const normalizedOptions = normalizeCommonFiltersOptions(abilities, options);

  // convert cascading filters to pure filters and vice versa
  const { pureFilters, updateFilters, pureFiltersIgnoringRules } = withCascadingFiltersConversion(
    commonFilters,
    updateCommonFilters,
    normalizedOptions.ignoreFilters || {},
  );

  // filters that are not disabled
  const enabledFilters = pureFilters.filter((f) => !f.config.disabled);
  // filters that are not ignored
  const allowedFilters = getAllowedFilters(enabledFilters, pureFiltersIgnoringRules);

  // Include calculated dimensions: they can back a members filter, so a widget using a calculated
  // dimension participates in cross-filtering (selection, highlight, clear) like a regular field.
  const selectableAttributes = getSelectableWidgetAttributes(selection, dataOptions, true);
  const shouldWidgetAffectFilters =
    normalizedOptions.shouldAffectFilters && isSelectionSource && selectableAttributes.length;

  const [sliceFilters, highlightFilters] = splitToSliceAndHighlightFilters(
    allowedFilters,
    selectableAttributes,
    normalizedOptions.applyMode,
  );

  // applies all background filters as slice filters ignoring "disabled" state and "ignoreFilters" rules
  const sliceFiltersWithAppliedBackgrounds = normalizedOptions.forceApplyBackgroundFilters
    ? mergeFilters(getBackgroundFilters(pureFilters), sliceFilters)
    : sliceFilters;

  props.filters = sliceFiltersWithAppliedBackgrounds;
  props.highlights = highlightFilters;

  // registers "onDataPointsSelected" handler
  const onDataPointsSelected: CommonFiltersConnectionProps['onDataPointsSelected'] = (
    points: DataPoint[],
    nativeEvent: MouseEvent,
  ) => {
    const itemSections = [];

    if (shouldWidgetAffectFilters) {
      const widgetSelectionsTitleMenuItem = getWidgetSelectionsTitleMenuItem(
        selection,
        dataOptions,
        points,
      );

      if (widgetSelectionsTitleMenuItem) {
        itemSections.push(widgetSelectionsTitleMenuItem);
      }

      const selections = getWidgetSelections(selection, dataOptions, points);
      // A selection that selects nothing has no action to offer: no menu at all, rather than one
      // whose only item does nothing.
      if (!selections.length) {
        return;
      }

      const { filters: selectedFilters, isSelection } = createCommonFiltersOverSelections(
        selections,
        pureFilters,
        true,
      );
      const selectMenuTitle = isSelection
        ? translate('commonFilter.selectMenuItem')
        : translate('commonFilter.unselectMenuItem');
      const selectMenuItem = getSelectMenuItem(selectMenuTitle, () => {
        updateFilters(mergeFilters(pureFilters, selectedFilters));
      });
      itemSections.push(selectMenuItem);
    }

    if (itemSections.length) {
      openMenu?.({
        id: MenuIds.WIDGET_POINTS_CROSSFILTERING,
        position: {
          left: nativeEvent.clientX,
          top: nativeEvent.clientY,
        },
        itemSections,
      });
    }
  };

  if (emits('dataPointsSelect')) {
    props.onDataPointsSelected = onDataPointsSelected;
  }

  // registers "onDataPointContextMenu" handler
  const onDataPointContextMenu: CommonFiltersConnectionProps['onDataPointContextMenu'] = (
    point: DataPoint,
    nativeEvent: PointerEvent,
  ) => {
    const itemSections = [];

    if (shouldWidgetAffectFilters) {
      const widgetSelectionsTitleMenuItem = getWidgetSelectionsTitleMenuItem(
        selection,
        dataOptions,
        [point],
      );

      if (widgetSelectionsTitleMenuItem) {
        itemSections.push(widgetSelectionsTitleMenuItem);
      }

      const selections = getWidgetSelections(selection, dataOptions, [point]);
      if (!selections.length) {
        return;
      }

      const { filters: selectedFilters, isSelection } = createCommonFiltersOverSelections(
        selections,
        pureFilters,
        true,
      );
      const selectMenuTitle = isSelection
        ? translate('commonFilter.selectMenuItem')
        : translate('commonFilter.unselectMenuItem');
      const selectMenuItem = getSelectMenuItem(selectMenuTitle, () => {
        updateFilters(mergeFilters(pureFilters, selectedFilters));
      });
      itemSections.push(selectMenuItem);
    }

    if (itemSections.length) {
      openMenu?.({
        id: MenuIds.WIDGET_POINTS_CROSSFILTERING,
        position: {
          left: nativeEvent.clientX,
          top: nativeEvent.clientY,
        },
        itemSections,
      });
    }
  };

  // The handler is registered even when the widget is not a source: its presence alone changes
  // some renderers (the KPI card shows a pointer cursor and suppresses the browser menu).
  if (emits('dataPointContextMenu')) {
    props.onDataPointContextMenu = onDataPointContextMenu;
  }

  if (shouldWidgetAffectFilters) {
    // registers "onDataPointClick" handler
    if (emits('dataPointClick')) {
      props.onDataPointClick = (point: DataPoint) => {
        const selections = getWidgetSelections(selection, dataOptions, [point]);
        // A click that selects nothing changes no filter value, and an update would still replace
        // the filters array: the dashboard's `onChange` fires and everything bound to the filters
        // re-renders for a click that changed nothing.
        if (!selections.length) {
          return;
        }

        const { filters: selectedFilters } = createCommonFiltersOverSelections(
          selections,
          pureFilters,
        );
        updateFilters(mergeFilters(pureFilters, selectedFilters));
      };
    }

    // switches on the built-in "clear selection" header item
    const selectedFilters = enabledFilters.filter((f) =>
      selectableAttributes?.some(
        (a) =>
          isMembersFilter(f) &&
          isSameAttribute(f.attribute, a) &&
          !isIncludeAllFilter(f) &&
          !f.config.locked,
      ),
    );
    const hasSelection = !!selectedFilters.length;
    const clearSelection = () => {
      const deselectedFilters = selectedFilters.map(clearMembersFilter);
      updateFilters(mergeFilters(pureFilters, deselectedFilters));
    };

    if (hasSelection) {
      props.clearSelection = clearSelection;
    }
  }

  return props;
}

function getBackgroundFilters(filters: PureFilter[]): PureFilter[] {
  return filters
    .map((filter) => (filter as MembersFilter).config?.backgroundFilter)
    .filter((filter) => !!filter);
}

function splitToSliceAndHighlightFilters(
  filters: PureFilter[],
  selectableAttributes: Attribute[],
  applyMode: `${CommonFiltersApplyMode}`,
): [PureFilter[], PureFilter[]] {
  if (applyMode === CommonFiltersApplyMode.HIGHLIGHT) {
    const [sliceFilters, highlightFilters] = partition(filters, (filter) =>
      selectableAttributes.every((attribute) => !isSameAttribute(attribute, filter.attribute)),
    );
    // "Include all" filters shouldn't be applied as highlights.
    // This can cause weird interference with slice filters on a JAQL server side
    const nonIncludeAllHighlightFilters = highlightFilters.filter(
      (filter) => !isIncludeAllFilter(filter),
    );
    return [sliceFilters, nonIncludeAllHighlightFilters];
  }
  return [filters, []];
}
