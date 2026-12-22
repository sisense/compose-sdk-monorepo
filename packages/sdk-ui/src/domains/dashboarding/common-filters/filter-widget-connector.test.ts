import { createAttribute, filterFactory, isMembersFilter, measureFactory } from '@sisense/sdk-data';
import type { Filter } from '@sisense/sdk-data';
import { describe, expect, it, vi } from 'vitest';

import * as DM from '@/__test-helpers__/sample-ecommerce';
import type { FilterWidgetFilterType } from '@/domains/widgets/components/filter-widget/types';

import {
  claimFilterWidgetFilters,
  connectFilterWidgetToProps,
  followFilterWidgetFilters,
  isClaimedElsewhereBy,
  resolveFilterWidgetFilter,
} from './filter-widget-connector.js';

const attr = createAttribute({ name: 'Country', expression: '[Country.Country]', type: 'text' });
const brandAttr = createAttribute({ name: 'Brand', expression: '[Brand.Brand]', type: 'text' });
const memberFilter = filterFactory.members(attr, ['France', 'Italy']);

describe('connectFilterWidgetToProps — read path', () => {
  it('returns null filter when no link and no matching filter', () => {
    const setFilters = vi.fn();
    const setLink = vi.fn();
    const result = connectFilterWidgetToProps({
      filters: [],
      setFilters,
      link: undefined,
      setLink,
    })({ attribute: attr });
    expect(result.filter).toBeNull();
  });

  it('returns filter by guid when link is set', () => {
    const setFilters = vi.fn();
    const setLink = vi.fn();
    const result = connectFilterWidgetToProps({
      filters: [memberFilter],
      setFilters,
      link: { filterId: memberFilter.config.guid },
      setLink,
    })({ attribute: attr });
    expect(result.filter).toBe(memberFilter);
  });

  it('falls back to attribute match when no link is set', () => {
    const setFilters = vi.fn();
    const setLink = vi.fn();
    const result = connectFilterWidgetToProps({
      filters: [memberFilter],
      setFilters,
      link: undefined,
      setLink,
    })({ attribute: attr });
    expect(result.filter).toBe(memberFilter);
  });

  it('does NOT mutate the filter or call setters during read', () => {
    const setFilters = vi.fn();
    const setLink = vi.fn();
    const originalGuid = memberFilter.config.guid;
    connectFilterWidgetToProps({
      filters: [memberFilter],
      setFilters,
      link: undefined,
      setLink,
    })({ attribute: attr });
    expect(memberFilter.config.guid).toBe(originalGuid);
    expect(setFilters).not.toHaveBeenCalled();
    expect(setLink).not.toHaveBeenCalled();
  });
});

describe('connectFilterWidgetToProps — stale link re-validation', () => {
  it('ignores a link whose filter no longer matches the widget attribute', () => {
    const brandFilter = filterFactory.members(brandAttr, ['Nike']);
    const result = connectFilterWidgetToProps({
      filters: [brandFilter],
      setFilters: vi.fn(),
      link: { filterId: brandFilter.config.guid },
      setLink: vi.fn(),
    })({ attribute: attr });
    expect(result.filter).toBeNull();
  });

  it('resolves by attribute match when the link is stale', () => {
    const brandFilter = filterFactory.members(brandAttr, ['Nike']);
    const countryFilter = filterFactory.members(attr, ['France']);
    const result = connectFilterWidgetToProps({
      filters: [brandFilter, countryFilter],
      setFilters: vi.fn(),
      link: { filterId: brandFilter.config.guid },
      setLink: vi.fn(),
    })({ attribute: attr });
    expect(result.filter).toBe(countryFilter);
  });

  it('re-links by attribute on selection when the link is stale', () => {
    const brandFilter = filterFactory.members(brandAttr, ['Nike']);
    const countryFilter = filterFactory.members(attr, []);
    const setFilters = vi.fn();
    const setLink = vi.fn();
    const selected = filterFactory.members(attr, ['France']);
    const originalGuid = selected.config.guid;
    const { onChange } = connectFilterWidgetToProps({
      filters: [brandFilter, countryFilter],
      setFilters,
      link: { filterId: brandFilter.config.guid },
      setLink,
    })({ attribute: attr });

    onChange(selected);

    expect(selected.config.guid).toBe(originalGuid);
    // The stale link must be repaired to the attribute-matching filter,
    // and the wrongly-linked brand filter must stay untouched.
    expect(setLink).toHaveBeenCalledWith({ filterId: countryFilter.config.guid });
    const updatedFilters = setFilters.mock.calls[0][0] as Filter[];
    expect(updatedFilters).toContain(brandFilter);
    const installed = updatedFilters.find((f) => f.config.guid === countryFilter.config.guid);
    if (!installed || !isMembersFilter(installed)) {
      throw new Error('Expected installed members filter');
    }
    expect(installed.members).toEqual(isMembersFilter(selected) ? selected.members : []);
  });
});

describe('connectFilterWidgetToProps — write path (onChange)', () => {
  it('establishes link and adds filter on first selection (no existing filter)', () => {
    const setFilters = vi.fn();
    const setLink = vi.fn();
    const newFilter = filterFactory.members(attr, ['France']);
    const { onChange } = connectFilterWidgetToProps({
      filters: [],
      setFilters,
      link: undefined,
      setLink,
    })({ attribute: attr });

    onChange(newFilter);

    expect(setLink).toHaveBeenCalledWith({ filterId: newFilter.config.guid });
    expect(setFilters).toHaveBeenCalledWith([newFilter]);
  });

  it('replaces filter under stable guid on subsequent selections (link already set)', () => {
    const linkedGuid = memberFilter.config.guid;
    const setFilters = vi.fn();
    const setLink = vi.fn();
    const updatedFilter = filterFactory.members(attr, ['Germany']);
    const originalGuid = updatedFilter.config.guid;

    const { onChange } = connectFilterWidgetToProps({
      filters: [memberFilter],
      setFilters,
      link: { filterId: linkedGuid },
      setLink,
    })({ attribute: attr });

    onChange(updatedFilter);

    expect(updatedFilter.config.guid).toBe(originalGuid);
    expect(setLink).not.toHaveBeenCalled();
    expect(setFilters).toHaveBeenCalledOnce();
    const updatedFilters = setFilters.mock.calls[0][0] as Filter[];
    expect(updatedFilters[0].config.guid).toBe(linkedGuid);
  });

  it('resets linked filter to include-all on onChange(null)', () => {
    const linkedGuid = memberFilter.config.guid;
    const setFilters = vi.fn();
    const setLink = vi.fn();
    const { onChange } = connectFilterWidgetToProps({
      filters: [memberFilter],
      setFilters,
      link: { filterId: linkedGuid },
      setLink,
    })({ attribute: attr });

    onChange(null);

    expect(setFilters).toHaveBeenCalledOnce();
    const updatedFilters = setFilters.mock.calls[0][0] as Filter[];
    expect(updatedFilters).toHaveLength(1);
    expect(updatedFilters[0].config.guid).toBe(linkedGuid);
    expect(isMembersFilter(updatedFilters[0])).toBe(true);
    if (!isMembersFilter(updatedFilters[0])) return;
    expect(updatedFilters[0].members).toEqual([]);
  });

  it('preserves disabled when resetting a MembersFilter to include-all on onChange(null)', () => {
    const disabledMemberFilter = filterFactory.members(attr, ['France', 'Italy'], {
      disabled: true,
    });
    const linkedGuid = disabledMemberFilter.config.guid;
    const setFilters = vi.fn();
    const setLink = vi.fn();
    const { onChange } = connectFilterWidgetToProps({
      filters: [disabledMemberFilter],
      setFilters,
      link: { filterId: linkedGuid },
      setLink,
    })({ attribute: attr });

    onChange(null);

    const updatedFilters = setFilters.mock.calls[0][0] as Filter[];
    expect(updatedFilters[0].config.guid).toBe(linkedGuid);
    expect(updatedFilters[0].config.disabled).toBe(true);
    expect(isMembersFilter(updatedFilters[0])).toBe(true);
    if (!isMembersFilter(updatedFilters[0])) return;
    expect(updatedFilters[0].members).toEqual([]);
  });

  it('resets a text condition filter to include-all MembersFilter on onChange(null)', () => {
    const textFilter = filterFactory.contains(brandAttr, 'b');
    const linkedGuid = textFilter.config.guid;
    const setFilters = vi.fn();
    const setLink = vi.fn();
    const { onChange } = connectFilterWidgetToProps({
      filters: [textFilter],
      setFilters,
      link: { filterId: linkedGuid },
      setLink,
    })({ attribute: brandAttr });

    onChange(null);

    const updatedFilters = setFilters.mock.calls[0][0] as Filter[];
    expect(updatedFilters[0].config.guid).toBe(linkedGuid);
    expect(isMembersFilter(updatedFilters[0])).toBe(true);
    if (!isMembersFilter(updatedFilters[0])) return;
    expect(updatedFilters[0].members).toEqual([]);
  });

  it('adopts guid of existing same-attribute filter on first selection', () => {
    const panelFilter = filterFactory.members(attr, []);
    const panelGuid = panelFilter.config.guid;
    const setFilters = vi.fn();
    const setLink = vi.fn();
    const selectedFilter = filterFactory.members(attr, ['France']);

    const { onChange } = connectFilterWidgetToProps({
      filters: [panelFilter],
      setFilters,
      link: undefined,
      setLink,
    })({ attribute: attr });

    onChange(selectedFilter);

    expect(setLink).toHaveBeenCalledWith({ filterId: panelGuid });
    const updatedFilters = setFilters.mock.calls[0][0] as Filter[];
    expect(updatedFilters[0].config.guid).toBe(panelGuid);
  });

  it('does nothing on onChange(null) when no link is set', () => {
    const setFilters = vi.fn();
    const setLink = vi.fn();
    const { onChange } = connectFilterWidgetToProps({
      filters: [],
      setFilters,
      link: undefined,
      setLink,
    })({ attribute: attr });

    onChange(null);

    expect(setFilters).not.toHaveBeenCalled();
  });

  it('does not clear a Condition filter that List only adopted by attribute match', () => {
    const conditionFilter = filterFactory.dateRelativeTo(DM.Commerce.Date.Weeks, 0, 1);
    const setFilters = vi.fn();
    const setLink = vi.fn();

    // List at Weeks with no link — must not treat Condition's "This Week" as its own to clear.
    const { filter, onChange } = connectFilterWidgetToProps({
      filters: [conditionFilter],
      setFilters,
      link: undefined,
      setLink,
    })({ attribute: DM.Commerce.Date.Weeks, filterType: 'members' });

    expect(filter).toBeNull();
    onChange(null);

    expect(setFilters).not.toHaveBeenCalled();
    expect(setLink).not.toHaveBeenCalled();
  });

  // The link is runtime state only: after a reload the widget finds its own filter by
  // attribute match, and Clear must still reset it.
  it('resets the Range filter it shows on onChange(null) when no link is set (after reload)', () => {
    const rangeFilter = filterFactory.dateRange(DM.Commerce.Date.Days, undefined, '2010-12-31');
    const setFilters = vi.fn();
    const setLink = vi.fn();
    const { filter, onChange } = connectFilterWidgetToProps({
      filters: [rangeFilter],
      setFilters,
      link: undefined,
      setLink,
    })({ attribute: DM.Commerce.Date.Days, filterType: 'range' });

    expect(filter).toBe(rangeFilter);
    onChange(null);

    expect(setLink).toHaveBeenCalledWith({ filterId: rangeFilter.config.guid });
    const updatedFilters = setFilters.mock.calls[0][0] as Filter[];
    expect(updatedFilters).toHaveLength(1);
    expect(updatedFilters[0].config.guid).toBe(rangeFilter.config.guid);
    expect(isMembersFilter(updatedFilters[0])).toBe(true);
    if (!isMembersFilter(updatedFilters[0])) return;
    expect(updatedFilters[0].members).toEqual([]);
  });

  it('resets the members filter it shows on onChange(null) when no link is set (after reload)', () => {
    const setFilters = vi.fn();
    const setLink = vi.fn();
    const { onChange } = connectFilterWidgetToProps({
      filters: [memberFilter],
      setFilters,
      link: undefined,
      setLink,
    })({ attribute: attr, filterType: 'members' });

    onChange(null);

    expect(setLink).toHaveBeenCalledWith({ filterId: memberFilter.config.guid });
    const updatedFilters = setFilters.mock.calls[0][0] as Filter[];
    expect(updatedFilters[0].config.guid).toBe(memberFilter.config.guid);
    expect(isMembersFilter(updatedFilters[0])).toBe(true);
    if (!isMembersFilter(updatedFilters[0])) return;
    expect(updatedFilters[0].members).toEqual([]);
  });

  it('re-adds filter under stable guid if linked filter was removed externally', () => {
    const linkedGuid = memberFilter.config.guid;
    const setFilters = vi.fn();
    const setLink = vi.fn();
    const newFilter = filterFactory.members(attr, ['Germany']);

    // filters array is empty but link still points to the old guid
    const { onChange } = connectFilterWidgetToProps({
      filters: [],
      setFilters,
      link: { filterId: linkedGuid },
      setLink,
    })({ attribute: attr });

    onChange(newFilter);

    const updatedFilters = setFilters.mock.calls[0][0] as Filter[];
    expect(updatedFilters[0].config.guid).toBe(linkedGuid);
  });
});

/**
 * A widget that moves to another granularity is still the same widget filtering the same
 * dimension, so it owns the same ONE filter. The attribute-identity match cannot see that
 * — a Quarters selection matches no Years filter — so a widget whose attribute had already
 * followed the level published a second filter and left its own previous one behind, giving
 * the panel two linked tiles for one widget.
 */
describe('connectFilterWidgetToProps — the widget owns one filter per dimension', () => {
  const yearsFilter = () => filterFactory.members(DM.Commerce.Date.Years, ['2009-01-01T00:00:00']);
  const quartersSelection = () =>
    filterFactory.members(DM.Commerce.Date.Quarters, ['2009-10-01T00:00:00']);

  it('replaces the filter it owned at the old level instead of adding a second one', () => {
    const owned = yearsFilter();
    const selected = quartersSelection();
    const originalGuid = selected.config.guid;
    const setFilters = vi.fn();
    const setLink = vi.fn();

    // The widget attribute has already followed the level (the host mirrored it), so the
    // link is stale by granularity while still pointing at this widget's own filter.
    const { onChange } = connectFilterWidgetToProps({
      filters: [owned],
      setFilters,
      link: { filterId: owned.config.guid },
      setLink,
    })({ attribute: DM.Commerce.Date.Quarters });

    onChange(selected);

    expect(selected.config.guid).toBe(originalGuid);
    const updatedFilters = setFilters.mock.calls[0][0] as Filter[];
    expect(updatedFilters).toHaveLength(1);
    expect(isMembersFilter(updatedFilters[0])).toBe(true);
    if (!isMembersFilter(updatedFilters[0])) return;
    expect(updatedFilters[0].members).toEqual(isMembersFilter(selected) ? selected.members : []);
    // Under the same guid, so filterRelations references still point at it.
    expect(updatedFilters[0].config.guid).toBe(owned.config.guid);
  });

  /**
   * The widget must be handed its own filter even when the host's copy of the widget still
   * names another level — when the host's widget metadata lags behind the committed level.
   * Handing back nothing left the widget reading its level off the stale attribute and
   * re-publishing its members there, which walked the commit back a level: `2010` at Years
   * came out as `Q1 2010`.
   */
  it('hands the widget the filter it committed, at the level it committed', () => {
    const committed = quartersSelection();
    const { filter, ownFilterAtOtherLevel } = resolveFilterWidgetFilter(
      [committed],
      // The host still names Years — its widget metadata lags behind the commit.
      DM.Commerce.Date.Years,
      { filterId: committed.config.guid },
    );

    expect(filter).toBe(committed);
    expect(ownFilterAtOtherLevel).toBe(committed);
  });

  it('still hands back nothing when the link points at another dimension', () => {
    const foreign = filterFactory.members(brandAttr, ['Nike']);
    const { filter, ownFilterAtOtherLevel } = resolveFilterWidgetFilter(
      [foreign],
      DM.Commerce.Date.Years,
      { filterId: foreign.config.guid },
    );

    expect(filter).toBeNull();
    expect(ownFilterAtOtherLevel).toBeNull();
  });

  it('leaves another dimension alone, even when the link points at it', () => {
    const foreign = filterFactory.members(brandAttr, ['Nike']);
    const selected = quartersSelection();
    const setFilters = vi.fn();

    const { onChange } = connectFilterWidgetToProps({
      filters: [foreign],
      setFilters,
      link: { filterId: foreign.config.guid },
      setLink: vi.fn(),
    })({ attribute: DM.Commerce.Date.Quarters });

    onChange(selected);

    const updatedFilters = setFilters.mock.calls[0][0] as Filter[];
    expect(updatedFilters).toContain(foreign);
    expect(updatedFilters).toHaveLength(2);
  });

  /* Precedence: its own filter first. A filter that happens to sit at the level the widget moved
     TO belongs to whoever made it — claiming that one instead left the widget's own behind as a
     second linked tile. */
  it('replaces its own filter, not a stranger that sits at the level it moved to', () => {
    const own = yearsFilter();
    const stranger = filterFactory.members(DM.Commerce.Date.Quarters, ['2011-01-01T00:00:00']);
    const selected = quartersSelection();
    const originalGuid = selected.config.guid;
    const setFilters = vi.fn();
    const setLink = vi.fn();

    const { onChange } = connectFilterWidgetToProps({
      filters: [own, stranger],
      setFilters,
      // Stale by granularity: the widget's attribute has followed the level, its filter has not.
      link: { filterId: own.config.guid },
      setLink,
    })({ attribute: DM.Commerce.Date.Quarters });

    onChange(selected);

    expect(selected.config.guid).toBe(originalGuid);
    const updatedFilters = setFilters.mock.calls[0][0] as Filter[];
    expect(updatedFilters).toHaveLength(2);
    const installed = updatedFilters.find((f) => f.config.guid === own.config.guid);
    if (!installed || !isMembersFilter(installed)) {
      throw new Error('Expected installed members filter');
    }
    expect(installed.members).toEqual(isMembersFilter(selected) ? selected.members : []);
    expect(updatedFilters).toContain(stranger);
    expect(setLink).toHaveBeenCalledWith({ filterId: own.config.guid });
  });

  // ... and reads it back the same way. Resolving the stranger would show the widget a foreign
  // selection at the level it moved to while the write path replaced its own filter.
  it('reads its own filter back, not the stranger at the level it moved to', () => {
    const own = yearsFilter();
    const stranger = filterFactory.members(DM.Commerce.Date.Quarters, ['2011-01-01T00:00:00']);

    const { filter } = resolveFilterWidgetFilter([own, stranger], DM.Commerce.Date.Quarters, {
      filterId: own.config.guid,
    });

    expect(filter).toBe(own);
  });

  /* Another widget's filter on the same dimension is not this widget's to take: the two sit
     on different levels on purpose, which is what excludedDateLevels keeps apart. */
  it('does not claim a same-dimension filter it was never linked to', () => {
    const otherWidgetsFilter = yearsFilter();
    const selected = quartersSelection();
    const setFilters = vi.fn();

    const { onChange } = connectFilterWidgetToProps({
      filters: [otherWidgetsFilter],
      setFilters,
      link: undefined,
      setLink: vi.fn(),
    })({ attribute: DM.Commerce.Date.Quarters });

    onChange(selected);

    const updatedFilters = setFilters.mock.calls[0][0] as Filter[];
    expect(updatedFilters).toEqual([otherWidgetsFilter, selected]);
  });

  /* List and Condition on the same date level must not share a guid: adopting a
     RelativeDateFilter under a MembersFilter publish replaced the Condition JAQL and
     left the Condition widget empty while the panel tile drifted. */
  it('does not adopt a Condition relative filter when List publishes members', () => {
    const conditionFilter = filterFactory.dateRelativeTo(DM.Commerce.Date.Years, 1, 3);
    const listSelection = filterFactory.members(DM.Commerce.Date.Years, ['2009-01-01T00:00:00']);
    const setFilters = vi.fn();
    const setLink = vi.fn();

    const { onChange } = connectFilterWidgetToProps({
      filters: [conditionFilter],
      setFilters,
      link: undefined,
      setLink,
    })({ attribute: DM.Commerce.Date.Years, filterType: 'members' });

    onChange(listSelection);

    expect(setLink).toHaveBeenCalledWith({ filterId: listSelection.config.guid });
    const updatedFilters = setFilters.mock.calls[0][0] as Filter[];
    expect(updatedFilters).toEqual([conditionFilter, listSelection]);
  });

  it('lets Condition read-adopt a relative filter at its level', () => {
    const conditionFilter = filterFactory.dateRelativeTo(DM.Commerce.Date.Weeks, 0, 1);
    const { filter } = resolveFilterWidgetFilter(
      [conditionFilter],
      DM.Commerce.Date.Weeks,
      undefined,
      { filterType: 'condition' },
    );
    expect(filter).toBe(conditionFilter);
  });

  it('does not let List read-adopt a Condition relative filter at its level', () => {
    const conditionFilter = filterFactory.dateRelativeTo(DM.Commerce.Date.Weeks, 0, 1);
    const { filter } = resolveFilterWidgetFilter(
      [conditionFilter],
      DM.Commerce.Date.Weeks,
      undefined,
      { filterType: 'members' },
    );
    expect(filter).toBeNull();
  });

  /* Range's own gatekeeper branch. Without it, `isReadableAdoption` fell through to
     the default `isMembersFilter(candidate)` case for `filterType: 'range'`, so a genuine
     DateRangeFilter — non-members, same as Condition's relative filter — was never
     considered readable and Range came back Set filter over its own committed selection. */
  it('lets Range read-adopt a DateRangeFilter at its level', () => {
    const rangeFilter = filterFactory.dateRange(DM.Commerce.Date.Weeks, '2026-01-14', undefined);
    const { filter } = resolveFilterWidgetFilter([rangeFilter], DM.Commerce.Date.Weeks, undefined, {
      filterType: 'range',
    });
    expect(filter).toBe(rangeFilter);
  });

  /* On a numeric attribute Range adopts an inclusive numeric filter — between,
     ≥ or ≤ — and nothing only numeric Condition can show. */
  it('lets a numeric Range read-adopt between, ≥ and ≤', () => {
    const revenue = createAttribute({
      name: 'Revenue',
      expression: '[Commerce.Revenue]',
      type: 'numeric-attribute',
    });
    [
      filterFactory.between(revenue, 10, 50),
      filterFactory.greaterThanOrEqual(revenue, 10),
      filterFactory.lessThanOrEqual(revenue, 50),
    ].forEach((candidate) => {
      const { filter } = resolveFilterWidgetFilter([candidate], revenue, undefined, {
        filterType: 'range',
      });
      expect(filter).toBe(candidate);
    });
  });

  it('does not let a numeric Range read-adopt >, <, =, ≠, or an AND / OR chain', () => {
    const revenue = createAttribute({
      name: 'Revenue',
      expression: '[Commerce.Revenue]',
      type: 'numeric-attribute',
    });
    const atLeastTen = filterFactory.greaterThanOrEqual(revenue, 10);
    const atMostFifty = filterFactory.lessThanOrEqual(revenue, 50);
    [
      filterFactory.greaterThan(revenue, 10),
      filterFactory.lessThan(revenue, 50),
      filterFactory.equals(revenue, 10),
      filterFactory.doesntEqual(revenue, 10),
      filterFactory.intersection([atLeastTen, atMostFifty]),
      filterFactory.union([atLeastTen, atMostFifty]),
    ].forEach((candidate) => {
      const { filter } = resolveFilterWidgetFilter([candidate], revenue, undefined, {
        filterType: 'range',
      });
      expect(filter).toBeNull();
    });
  });

  it('does not let List read-adopt a Range filter at its level', () => {
    const rangeFilter = filterFactory.dateRange(DM.Commerce.Date.Weeks, '2026-01-14', undefined);
    const { filter } = resolveFilterWidgetFilter([rangeFilter], DM.Commerce.Date.Weeks, undefined, {
      filterType: 'members',
    });
    expect(filter).toBeNull();
  });

  /* Range is narrower than Condition's own catch-all "any non-members" — a relative
     Condition filter is not a shape Range can display, so it must stay unreadable to Range
     even though both are non-members. */
  it('does not let Range read-adopt a Condition relative filter at its level', () => {
    const conditionFilter = filterFactory.dateRelativeTo(DM.Commerce.Date.Weeks, 0, 1);
    const { filter } = resolveFilterWidgetFilter(
      [conditionFilter],
      DM.Commerce.Date.Weeks,
      undefined,
      { filterType: 'range' },
    );
    expect(filter).toBeNull();
  });

  /* `dateBefore`/`dateAfter` also build a real DateRangeFilter (exclusive fromNotEqual/
     toNotEqual), so `isDateRangeFilter` alone can't tell it apart from Range's own inclusive
     shape. `.from`/`.to` return the raw stored value regardless of operator — adopting this
     and republishing it through Range's inclusive `filterFactory.dateRange` would silently
     change what date the filter excludes. */
  it('does not let Range read-adopt an exclusive Before anchor at its level', () => {
    const beforeFilter = filterFactory.dateBefore(DM.Commerce.Date.Weeks, '2026-04-10');
    const { filter } = resolveFilterWidgetFilter(
      [beforeFilter],
      DM.Commerce.Date.Weeks,
      undefined,
      { filterType: 'range' },
    );
    expect(filter).toBeNull();
  });

  // dateBefore sets only the exclusive operatorB (toNotEqual); dateAfter sets only the
  // exclusive operatorA (fromNotEqual) — isInclusiveDateRangeFilter checks both
  // independently, so covering Before alone leaves the operatorA branch unexercised.
  it('does not let Range read-adopt an exclusive After anchor at its level', () => {
    const afterFilter = filterFactory.dateAfter(DM.Commerce.Date.Weeks, '2026-01-14');
    const { filter } = resolveFilterWidgetFilter([afterFilter], DM.Commerce.Date.Weeks, undefined, {
      filterType: 'range',
    });
    expect(filter).toBeNull();
  });

  it('lets Condition read-adopt the same exclusive Before anchor at its level', () => {
    const beforeFilter = filterFactory.dateBefore(DM.Commerce.Date.Weeks, '2026-04-10');
    const { filter } = resolveFilterWidgetFilter(
      [beforeFilter],
      DM.Commerce.Date.Weeks,
      undefined,
      { filterType: 'condition' },
    );
    expect(filter).toBe(beforeFilter);
  });

  it('lets Condition read-adopt the same exclusive After anchor at its level', () => {
    const afterFilter = filterFactory.dateAfter(DM.Commerce.Date.Weeks, '2026-01-14');
    const { filter } = resolveFilterWidgetFilter([afterFilter], DM.Commerce.Date.Weeks, undefined, {
      filterType: 'condition',
    });
    expect(filter).toBe(afterFilter);
  });

  /* Time Frame ('period') publishes only a RelativeDateFilter. Without the dedicated
     `isReadableAdoption` branch the default falls through to `isMembersFilter`, so a Time
     Frame selection reloaded from the dashboard was never adopted — the FilterWidget
     came back on `Set filter` and the tile rendered as an unlinked stranger even though
     attribute expression and granularity matched. */
  it('lets Time Frame read-adopt a RelativeDateFilter at its level', () => {
    const timeFrameFilter = filterFactory.dateRelativeTo(DM.Commerce.Date.Days, 1, 1);
    const { filter } = resolveFilterWidgetFilter(
      [timeFrameFilter],
      DM.Commerce.Date.Days,
      undefined,
      {
        filterType: 'period',
      },
    );
    expect(filter).toBe(timeFrameFilter);
  });

  it('does not let Time Frame read-adopt a members filter at its level', () => {
    const membersFilter = filterFactory.members(DM.Commerce.Date.Days, ['2026-09-29T00:00:00']);
    const { filter } = resolveFilterWidgetFilter(
      [membersFilter],
      DM.Commerce.Date.Days,
      undefined,
      {
        filterType: 'period',
      },
    );
    expect(filter).toBeNull();
  });

  it('does not let Time Frame read-adopt a DateRangeFilter at its level', () => {
    const rangeFilter = filterFactory.dateRange(DM.Commerce.Date.Days, '2026-01-14', undefined);
    const { filter } = resolveFilterWidgetFilter([rangeFilter], DM.Commerce.Date.Days, undefined, {
      filterType: 'period',
    });
    expect(filter).toBeNull();
  });

  /* Same guardrail as the List/Condition test above, mirrored for Range: since
     `isReadableAdoption` now excludes a Condition filter from Range's read-path candidates
     too, the write path never reaches `canAdoptFilter` for it either — Range's first Apply
     lands as its own filter, not a guid steal, so both keep their own tile. */
  it('does not adopt a Condition relative filter when Range publishes a DateRangeFilter', () => {
    const conditionFilter = filterFactory.dateRelativeTo(DM.Commerce.Date.Weeks, 0, 1);
    const rangeSelection = filterFactory.dateRange(DM.Commerce.Date.Weeks, '2026-01-14', undefined);
    const setFilters = vi.fn();
    const setLink = vi.fn();

    const { onChange } = connectFilterWidgetToProps({
      filters: [conditionFilter],
      setFilters,
      link: undefined,
      setLink,
    })({ attribute: DM.Commerce.Date.Weeks, filterType: 'range' });

    onChange(rangeSelection);

    expect(setLink).toHaveBeenCalledWith({ filterId: rangeSelection.config.guid });
    const updatedFilters = setFilters.mock.calls[0][0] as Filter[];
    expect(updatedFilters).toEqual([conditionFilter, rangeSelection]);
  });
});

describe('filter-widget-rank.unit:connector-adoption', () => {
  const measure = measureFactory.customFormula('Weighted Revenue', 'SUM([rev])', {
    rev: DM.Commerce.Revenue,
  });
  const ranking = filterFactory.topRanking(attr, measure, 5);
  const includeAll = filterFactory.members(attr, []);
  const resolveFor = (candidate: Filter, filterType: FilterWidgetFilterType) =>
    resolveFilterWidgetFilter([candidate], attr, undefined, { filterType }).filter;

  it('lets Rank read-adopt a same-attribute ranking filter', () => {
    expect(resolveFor(ranking, 'rank')).toBe(ranking);
  });

  it('lets Rank read-adopt include-all', () => {
    expect(resolveFor(includeAll, 'rank')).toBe(includeAll);
  });

  it.each([
    ['members', filterFactory.members(attr, ['France'])],
    ['text condition', filterFactory.contains(attr, 'fra')],
    ['numeric condition', filterFactory.greaterThan(attr, 5)],
    ['relative date', filterFactory.dateRelativeTo(DM.Commerce.Date.Days, 1, 1)],
    ['date range', filterFactory.dateRange(DM.Commerce.Date.Days, '2026-01-14', undefined)],
  ])('does not let Rank read-adopt a %s filter', (_name, candidate) => {
    expect(
      resolveFilterWidgetFilter([candidate], candidate.attribute, undefined, { filterType: 'rank' })
        .filter,
    ).toBeNull();
  });

  it('no longer lets Condition read-adopt a ranking filter', () => {
    expect(resolveFor(ranking, 'condition')).toBeNull();
  });

  it('still lets Condition read-adopt a non-members, non-ranking expression', () => {
    const text = filterFactory.contains(attr, 'fra');
    expect(resolveFor(text, 'condition')).toBe(text);
  });

  it.each(['members', 'calendar', 'range', 'period'] as const)(
    'does not let %s read-adopt a ranking filter',
    (filterType) => {
      expect(resolveFor(ranking, filterType)).toBeNull();
    },
  );

  it('claims the guid of the ranking filter it adopts on its first Apply', () => {
    const next = filterFactory.bottomRanking(attr, measure, 3);
    const setFilters = vi.fn();
    const setLink = vi.fn();

    const { onChange } = connectFilterWidgetToProps({
      filters: [ranking],
      setFilters,
      link: undefined,
      setLink,
    })({ attribute: attr, filterType: 'rank' });
    onChange(next);

    expect(setLink).toHaveBeenCalledWith({ filterId: ranking.config.guid });
    const updated = setFilters.mock.calls[0][0] as Filter[];
    expect(updated).toHaveLength(1);
    expect(updated[0].config.guid).toBe(ranking.config.guid);
  });

  it('lands as its own filter beside a Condition filter on the same attribute', () => {
    const condition = filterFactory.contains(attr, 'fra');
    const next = filterFactory.topRanking(attr, measure, 3);
    const setFilters = vi.fn();
    const setLink = vi.fn();

    const { onChange } = connectFilterWidgetToProps({
      filters: [condition],
      setFilters,
      link: undefined,
      setLink,
    })({ attribute: attr, filterType: 'rank' });
    onChange(next);

    expect(setLink).toHaveBeenCalledWith({ filterId: next.config.guid });
    expect(setFilters.mock.calls[0][0]).toEqual([condition, next]);
  });

  it('resets its own ranking filter to include-all under the same guid on clear', () => {
    const setFilters = vi.fn();
    const setLink = vi.fn();

    const { onChange } = connectFilterWidgetToProps({
      filters: [ranking],
      setFilters,
      link: { filterId: ranking.config.guid },
      setLink,
    })({ attribute: attr, filterType: 'rank' });
    onChange(null);

    const updated = setFilters.mock.calls[0][0] as Filter[];
    expect(updated).toHaveLength(1);
    expect(isMembersFilter(updated[0])).toBe(true);
    expect(updated[0].config.guid).toBe(ranking.config.guid);
  });

  it('leaves a foreign filter untouched when Rank is cleared with nothing of its own', () => {
    const condition = filterFactory.contains(attr, 'fra');
    const setFilters = vi.fn();

    const { onChange } = connectFilterWidgetToProps({
      filters: [condition],
      setFilters,
      link: undefined,
      setLink: vi.fn(),
    })({ attribute: attr, filterType: 'rank' });
    onChange(null);

    expect(setFilters).not.toHaveBeenCalled();
  });
});

describe('connectFilterWidgetToProps — Chips adoption (AC-15)', () => {
  const connect = (filters: Filter[]) =>
    connectFilterWidgetToProps({ filters, setFilters: vi.fn(), link: undefined, setLink: vi.fn() })(
      { attribute: attr, filterType: 'chips' },
    );

  it('adopts a one-value members filter', () => {
    const one = filterFactory.members(attr, ['France']);
    expect(connect([one]).filter).toBe(one);
  });

  it('adopts a members filter with several values, as the List does', () => {
    expect(connect([memberFilter]).filter).toBe(memberFilter);
  });

  it('adopts an exclude members filter, as the List does', () => {
    const exclude = filterFactory.members(attr, ['France'], { excludeMembers: true });
    expect(connect([exclude]).filter).toBe(exclude);
  });

  it('does not adopt a Condition expression', () => {
    expect(connect([filterFactory.contains(attr, 'Fr')]).filter).toBeNull();
  });

  it('claims the adopted filter guid on a pick', () => {
    const setFilters = vi.fn();
    const setLink = vi.fn();
    const { onChange } = connectFilterWidgetToProps({
      filters: [memberFilter],
      setFilters,
      link: undefined,
      setLink,
    })({ attribute: attr, filterType: 'chips' });
    onChange(filterFactory.members(attr, ['Italy']));
    expect(setLink).toHaveBeenCalledWith({ filterId: memberFilter.config.guid });
    const updated = setFilters.mock.calls[0][0] as Filter[];
    expect(updated).toHaveLength(1);
    expect(updated[0].config.guid).toBe(memberFilter.config.guid);
  });
});

describe('connectFilterWidgetToProps — following the filter something else changed', () => {
  const nobodyElse = () => false;
  const revenue = measureFactory.sum(DM.Commerce.Revenue);
  const ranking = () => filterFactory.topRanking(attr, revenue, 5);

  it('follows a members filter its Condition type cannot show, when no other dimension holds it', () => {
    const selection = filterFactory.members(attr, ['France']);

    const { filter, followedType } = resolveFilterWidgetFilter([selection], attr, undefined, {
      filterType: 'condition',
      isClaimedElsewhere: nobodyElse,
    });

    expect(filter).toBe(selection);
    expect(followedType).toEqual({ filterType: 'members' });
  });

  it('leaves a filter another dimension holds to that dimension', () => {
    const selection = filterFactory.members(attr, ['France']);

    const { filter, followedType } = resolveFilterWidgetFilter([selection], attr, undefined, {
      filterType: 'condition',
      isClaimedElsewhere: (guid) => guid === selection.config.guid,
    });

    expect(filter).toBeNull();
    expect(followedType).toBeNull();
  });

  it('does not follow without knowing what the other dimensions hold', () => {
    const selection = filterFactory.members(attr, ['France']);

    const { filter } = resolveFilterWidgetFilter([selection], attr, undefined, {
      filterType: 'condition',
    });

    expect(filter).toBeNull();
  });

  // A selection writes under the guid of the filter already on its attribute, so a dimension's own
  // linked filter is the one that changes.
  it('takes the List type for its own linked ranking filter turned into members', () => {
    const own = ranking();
    const selection = filterFactory.members(attr, ['France'], { guid: own.config.guid });

    const { filter, followedType } = resolveFilterWidgetFilter(
      [selection],
      attr,
      { filterId: own.config.guid },
      { filterType: 'rank' },
    );

    expect(filter).toBe(selection);
    expect(followedType).toEqual({ filterType: 'members' });
  });

  it('takes the Rank type with the ranking measure for a ranking filter a List cannot show', () => {
    const rankingFilter = ranking();

    const { followedType } = resolveFilterWidgetFilter([rankingFilter], attr, undefined, {
      filterType: 'members',
      isClaimedElsewhere: nobodyElse,
    });

    expect(followedType?.filterType).toBe('rank');
    expect(followedType?.rankBy).toBe(revenue);
  });

  it.each(['members', 'calendar', 'chips'] as FilterWidgetFilterType[])(
    'keeps the %s type for members it shows as they are',
    (filterType) => {
      const selection = filterFactory.members(attr, ['France', 'Italy']);

      const { filter, followedType } = resolveFilterWidgetFilter([selection], attr, undefined, {
        filterType,
        isClaimedElsewhere: nobodyElse,
      });

      expect(filter).toBe(selection);
      expect(followedType).toBeNull();
    },
  );

  it('keeps its type for an include-all filter', () => {
    const own = ranking();
    const cleared = filterFactory.members(attr, [], { guid: own.config.guid });

    const { followedType } = resolveFilterWidgetFilter(
      [cleared],
      attr,
      { filterId: own.config.guid },
      { filterType: 'rank' },
    );

    expect(followedType).toBeNull();
  });

  it('replaces the filter it follows on its next change, so the attribute keeps one filter', () => {
    const selection = filterFactory.members(attr, ['France']);
    const next = filterFactory.members(attr, ['Italy']);
    const setFilters = vi.fn();
    const setLink = vi.fn();

    const { onChange } = connectFilterWidgetToProps({
      filters: [selection],
      setFilters,
      link: undefined,
      setLink,
      isClaimedElsewhere: nobodyElse,
    })({ attribute: attr, filterType: 'condition' });

    onChange(next);

    const updatedFilters = setFilters.mock.calls[0][0] as Filter[];
    expect(updatedFilters).toHaveLength(1);
    expect(updatedFilters[0].config.guid).toBe(selection.config.guid);
    expect(setLink).toHaveBeenCalledWith({ filterId: selection.config.guid });
  });
});

describe('claimFilterWidgetFilters', () => {
  const countries = filterFactory.members(attr, ['France']);
  const brands = filterFactory.members(brandAttr, ['Nike']);
  const peers = [
    {
      widgetId: 'list',
      dimensions: [{ attribute: attr, filterType: 'members' as const }],
      links: undefined,
    },
    {
      widgetId: 'multi',
      dimensions: [
        { attribute: brandAttr, filterType: 'members' as const },
        { attribute: attr, filterType: 'condition' as const },
      ],
      links: undefined,
    },
  ];

  it('lists the filter every dimension holds without following', () => {
    expect(claimFilterWidgetFilters([countries, brands], peers)).toEqual([
      { widgetId: 'list', index: 0, guid: countries.config.guid },
      { widgetId: 'multi', index: 0, guid: brands.config.guid },
    ]);
  });

  it('tells a dimension which filters the others hold', () => {
    const claims = claimFilterWidgetFilters([countries, brands], peers);

    expect(isClaimedElsewhereBy(claims, 'multi', 1)(countries.config.guid)).toBe(true);
    expect(isClaimedElsewhereBy(claims, 'list', 0)(countries.config.guid)).toBe(false);
    expect(isClaimedElsewhereBy(claims, 'multi', 1)(brands.config.guid)).toBe(true);
    expect(isClaimedElsewhereBy(claims, 'multi', 0)(brands.config.guid)).toBe(false);
  });

  describe('a filter two dimensions could follow', () => {
    // Neither a Condition nor a Rank shows a members filter, so both could follow it.
    const followers = [
      {
        widgetId: 'condition',
        dimensions: [{ attribute: attr, filterType: 'condition' as const }],
        links: undefined,
      },
      {
        widgetId: 'rank',
        dimensions: [{ attribute: attr, filterType: 'rank' as const }],
        links: undefined,
      },
    ];

    it('is followed by the first dimension in the dashboard order only', () => {
      expect(followFilterWidgetFilters([countries], followers)).toEqual([
        { widgetId: 'condition', index: 0, followedType: { filterType: 'members' } },
      ]);
    });

    it('is held by that dimension, so removing the other widget keeps it', () => {
      const claims = claimFilterWidgetFilters([countries], followers);

      expect(claims).toEqual([{ widgetId: 'condition', index: 0, guid: countries.config.guid }]);
      expect(isClaimedElsewhereBy(claims, 'rank', 0)(countries.config.guid)).toBe(true);
    });
  });
});

describe('connectFilterWidgetToProps — a locked filter is never written', () => {
  const lockedFilter = filterFactory.members(attr, ['France', 'Italy'], {
    guid: 'f-locked',
    locked: true,
  });
  const connect = (link: { filterId: string } | undefined) => {
    const setFilters = vi.fn();
    const setLink = vi.fn();
    const { onChange } = connectFilterWidgetToProps({
      filters: [lockedFilter],
      setFilters,
      link,
      setLink,
    })({ attribute: attr, filterType: 'members' });
    return { onChange, setFilters, setLink };
  };

  it.each([
    ['linked', { filterId: 'f-locked' }],
    ['adopted by attribute (after a reload)', undefined],
  ])('when it is %s', (_name, link) => {
    const { onChange, setFilters, setLink } = connect(link);

    onChange(filterFactory.members(attr, ['Germany']));
    onChange(null);

    expect(setFilters).not.toHaveBeenCalled();
    expect(setLink).not.toHaveBeenCalled();
  });

  it('when it is the widget’s own filter at the level it moved from', () => {
    const years = filterFactory.members(DM.Commerce.Date.Years, ['2012-01-01T00:00:00'], {
      guid: 'f-years',
      locked: true,
    });
    const setFilters = vi.fn();
    const { onChange } = connectFilterWidgetToProps({
      filters: [years],
      setFilters,
      link: { filterId: 'f-years' },
      setLink: vi.fn(),
    })({ attribute: DM.Commerce.Date.Months, filterType: 'members' });

    onChange(filterFactory.members(DM.Commerce.Date.Months, ['2012-01-01T00:00:00']));

    expect(setFilters).not.toHaveBeenCalled();
  });
});
