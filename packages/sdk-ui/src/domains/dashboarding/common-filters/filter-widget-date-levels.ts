import { type Filter, isLevelAttribute } from '@sisense/sdk-data';

import type { FilterWidgetProps } from '@/domains/widgets/components/filter-widget/types';
import { isFilterWidgetProps } from '@/domains/widgets/components/widget-by-id/utils.js';
import type { WidgetProps, WithCommonWidgetProps } from '@/domains/widgets/components/widget/types';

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
 * @param widget - The filter widget whose dimension and linked filter determine the exclusions.
 * @param allFilters - All active dashboard filters to check for date-level usage.
 * @param allWidgets - All dashboard widgets; the other FilterWidgets' levels are claimed too.
 * @returns Returns an array of granularity strings that should be hidden from the widget's dropdown.
 */
function getExcludedDateLevels(
  widget: WithCommonWidgetProps<FilterWidgetProps, 'filter'>,
  allFilters: readonly Filter[],
  allWidgets: readonly WidgetProps[],
): string[] {
  const expr = widget.attribute?.expression;
  if (!expr) return [];

  const ownFilterGuid = widget.filter?.config.guid;

  const claimedByFilters = allFilters
    .filter(
      (f) =>
        f.attribute.expression === expr &&
        isLevelAttribute(f.attribute) &&
        f.config.guid !== ownFilterGuid,
    )
    .flatMap((f) => (isLevelAttribute(f.attribute) ? [f.attribute.granularity] : []));

  // Only other FilterWidgets claim a level here; charts and other widget types are skipped.
  const claimedByWidgets = allWidgets
    .filter(isFilterWidgetProps)
    .filter((w) => w.id !== widget.id && w.attribute?.expression === expr)
    .flatMap((w) => {
      // The level the widget actually sits at: its linked filter's, the way FilterWidgetDropdown
      // reads it, so a host that re-levelled the filter before the attribute claims only the new
      // level. The attribute is the fallback when no linked level filter exists yet.
      const linked = w.filter;
      if (linked && isLevelAttribute(linked.attribute) && linked.attribute.expression === expr) {
        return [linked.attribute.granularity];
      }
      return isLevelAttribute(w.attribute) ? [w.attribute.granularity] : [];
    });

  return [...new Set([...claimedByFilters, ...claimedByWidgets])];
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
    const excludedDateLevels = getExcludedDateLevels(widget, allFilters, allWidgets);
    return excludedDateLevels.length > 0 ? { ...widget, excludedDateLevels } : widget;
  };
