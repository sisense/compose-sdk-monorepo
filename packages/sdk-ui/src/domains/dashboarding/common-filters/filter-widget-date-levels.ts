import { type Filter, isLevelAttribute } from '@sisense/sdk-data';

import {
  getFilterWidgetDimensions,
  isMultiDimensionFilterWidget,
} from '@/domains/widgets/components/filter-widget/filter-widget-dimensions.js';
import type { FilterWidgetDimension } from '@/domains/widgets/components/filter-widget/types';
import { isFilterWidgetProps } from '@/domains/widgets/components/widget-by-id/utils.js';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';

/**
 * Returns the date granularity levels from `allFilters` that are claimed by filters on the
 * same dimension that are not this widget's own linked filter.
 *
 * Used to hide already-claimed levels from a FilterWidget's granularity dropdown — including
 * when the claimed grain matches this widget's current attribute. A new List created on the
 * same Weeks level as Condition "This Week" used to keep Weeks available (`g !== ownGrain`)
 * and then overwrite the Condition expression on empty Apply.
 *
 * Another FilterWidget on the same dimension claims its level too, even with nothing selected:
 * an empty widget has no dashboard filter, yet its level is taken — the dimension picker already
 * counts it, so the level controls have to as well.
 *
 * The dropdown still surfaces the widget's current level when it is excluded (so the control
 * can name where it is parked); see `translatedGranularities` in FilterWidgetDropdown.
 *
 * FilterWidget only: the result feeds the FilterWidget level controls and nothing else. Regular
 * dashboard filters and other widgets are only read here, as the source of claimed levels, and
 * are never changed.
 * @param dimension - The filter widget dimension whose attribute and linked filter determine the exclusions.
 * @param allFilters - All active dashboard filters to check for date-level usage.
 * @param otherDimensions - Every other FilterWidget dimension on the dashboard; their levels are claimed too.
 * @returns Returns an array of granularity strings that should be hidden from the widget's dropdown.
 */
function getExcludedDateLevels(
  dimension: Pick<FilterWidgetDimension, 'attribute' | 'filter'>,
  allFilters: readonly Filter[],
  otherDimensions: ReadonlyArray<Pick<FilterWidgetDimension, 'attribute' | 'filter'>>,
): string[] {
  const expr = dimension.attribute?.expression;
  if (!expr) return [];

  const ownFilterGuid = dimension.filter?.config.guid;

  const claimedByFilters = allFilters
    .filter(
      (f) =>
        f.attribute.expression === expr &&
        isLevelAttribute(f.attribute) &&
        f.config.guid !== ownFilterGuid,
    )
    .flatMap((f) => (isLevelAttribute(f.attribute) ? [f.attribute.granularity] : []));

  // Only FilterWidget dimensions claim a level here; charts and other widget types are skipped.
  const claimedByWidgets = otherDimensions
    .filter((d) => d.attribute?.expression === expr)
    .flatMap((d) => {
      // The level the dimension actually sits at: its linked filter's, the way
      // FilterWidgetDropdown reads it, so a host that re-levelled the filter before the attribute
      // claims only the new level. The attribute is the fallback when no linked level filter
      // exists yet.
      const linked = d.filter;
      if (linked && isLevelAttribute(linked.attribute) && linked.attribute.expression === expr) {
        return [linked.attribute.granularity];
      }
      return isLevelAttribute(d.attribute) ? [d.attribute.granularity] : [];
    });

  return [...new Set([...claimedByFilters, ...claimedByWidgets])];
}

/**
 * Every FilterWidget dimension on the dashboard but one: the other widgets' and the same widget's
 * other dimensions — each claims its level.
 *
 * @param allWidgets - All dashboard widgets.
 * @param widgetId - The widget the dimension belongs to.
 * @param index - The dimension's place in it.
 * @returns The other dimensions.
 */
function otherFilterWidgetDimensions(
  allWidgets: readonly WidgetProps[],
  widgetId: string,
  index: number,
): FilterWidgetDimension[] {
  return allWidgets
    .filter(isFilterWidgetProps)
    .flatMap((w) =>
      getFilterWidgetDimensions(w).filter((_, i) => w.id !== widgetId || i !== index),
    );
}

/**
 * Hides already-claimed date granularities from a FilterWidget's dropdown by
 * injecting `excludedDateLevels` derived from the active dashboard filters and
 * the other FilterWidgets on the dashboard.
 * Non-FilterWidget props, and FilterWidgets with nothing to exclude, pass
 * through unchanged — the transformer only ever changes FilterWidget props, so it is safe to
 * map over every widget of the dashboard.
 * @param allFilters - All active dashboard filters to check for date-level usage.
 * @param allWidgets - All dashboard widgets; other FilterWidgets claim their level.
 * @returns Returns a widget transformer that injects `excludedDateLevels` into FilterWidgets.
 */
export const withExcludedDateLevels =
  (allFilters: readonly Filter[], allWidgets: readonly WidgetProps[] = []) =>
  (widget: WidgetProps): WidgetProps => {
    // FilterWidget only: every other widget type is returned as is.
    if (!isFilterWidgetProps(widget)) return widget;
    if (isMultiDimensionFilterWidget(widget)) {
      // Each dimension its own exclusions.
      let changed = false;
      const dimensions = widget.dimensions.map((dimension, index) => {
        const excludedDateLevels = getExcludedDateLevels(
          dimension,
          allFilters,
          otherFilterWidgetDimensions(allWidgets, widget.id, index),
        );
        if (excludedDateLevels.length === 0) return dimension;
        changed = true;
        return { ...dimension, excludedDateLevels };
      });
      return changed ? { ...widget, dimensions } : widget;
    }
    const excludedDateLevels = getExcludedDateLevels(
      widget,
      allFilters,
      otherFilterWidgetDimensions(allWidgets, widget.id, 0),
    );
    return excludedDateLevels.length > 0 ? { ...widget, excludedDateLevels } : widget;
  };
