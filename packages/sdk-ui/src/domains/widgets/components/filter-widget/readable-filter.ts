import type { Filter } from '@sisense/sdk-data';
import {
  isIncludeAllMembersFilter,
  isMembersFilter,
  isRankingFilter,
  isRelativeDateFilter,
} from '@sisense/sdk-data';

import { isEditableNumberRangeFilter } from './components/number-range.js';
import { isInclusiveDateRangeFilter } from './components/range-date.js';
import type { FilterWidgetFilterType } from './types';

/**
 * Whether a filter widget of `filterType` can show `candidate`: the filters it may be handed on
 * the read path, and the ones the dashboard leaves its type alone for.
 *
 * List / Calendar only adopt members (or include-all). Condition only adopts a non-members
 * expression (or include-all). Without the split, a new List on Weeks adopted "This Week"
 * from Condition, then empty Apply / clear reset that guid to include-all and both widgets
 * showed Set filter against one panel tile.
 *
 * Range is narrower than Condition's catch-all "any non-members": it only ever renders an
 * inclusive `DateRangeFilter` (see `isInclusiveDateRangeFilter`), so a candidate that is
 * merely non-members but not that exact shape — a text/numeric Condition expression, or a
 * date Condition's exclusive Before/After anchor (`fromNotEqual`/`toNotEqual`) — is not
 * something Range can display and must not be adopted. An exclusive anchor is a real
 * `DateRangeFilter` too, and its `.from`/`.to` getters read the same regardless of operator;
 * adopting it and republishing through Range's inclusive `filterFactory.dateRange` would
 * silently change what the filter excludes.
 *
 * On a numeric attribute Range adopts only an inclusive `NumericFilter` — `between`,
 * `≥` or `≤` — never `<` / `>` / `=` or an AND / OR chain, which only numeric Condition shows.
 *
 * Time Frame ('period') publishes a `RelativeDateFilter` and nothing else, so it only
 * adopts that exact shape — without this branch the default falls through to
 * `isMembersFilter`, so a persisted Time Frame selection reloads as a stranger tile
 * (unlinked, no selection in the widget) even though widget attribute and filter attribute
 * match on expression + granularity.
 *
 * Rank publishes a `RankingFilter` and nothing else, so it adopts only that exact shape (or
 * include-all). Condition's "any non-members" excludes a `RankingFilter` for the same reason in
 * reverse: Condition cannot show a ranking, and adopting one would let its next Apply or clear
 * overwrite a ranking some other hand created.
 *
 * @param candidate - A filter on the widget's attribute.
 * @param filterType - The widget's filter type; none is a List.
 * @returns Whether the widget can show the filter.
 */
export function isReadableAdoption(
  candidate: Filter,
  filterType: FilterWidgetFilterType | undefined,
): boolean {
  if (isIncludeAllMembersFilter(candidate)) return true;
  if (filterType === 'range') {
    return isInclusiveDateRangeFilter(candidate) || isEditableNumberRangeFilter(candidate);
  }
  if (filterType === 'period') return isRelativeDateFilter(candidate);
  if (filterType === 'rank') return isRankingFilter(candidate);
  if (filterType === 'condition') return !isMembersFilter(candidate) && !isRankingFilter(candidate);
  return isMembersFilter(candidate);
}
