import { createAttribute, filterFactory } from '@sisense/sdk-data';
import type { Filter, FilterRelations, MembersFilter } from '@sisense/sdk-data';
import { describe, expect, it } from 'vitest';

import * as DM from '@/__test-helpers__/sample-ecommerce';
import type { FilterWidgetProps } from '@/domains/widgets/components/filter-widget/types';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';
import { getFiltersArray } from '@/shared/utils/filter-relations';

import {
  getFilterWidgetLockState,
  withFiltersLocked,
  withoutHeaderItemsWhenLocked,
} from './filter-widget-lock.js';

const gender = filterFactory.members(DM.Commerce.Gender, ['Female'], { guid: 'f-gender' });
const age = filterFactory.members(DM.Commerce.AgeRange, ['19-24'], {
  guid: 'f-age',
  disabled: true,
});
const country = filterFactory.members(DM.Country.Country, ['France'], { guid: 'f-country' });

const widgetShowing = (...filters: (Filter | null)[]): FilterWidgetProps => ({
  attribute: DM.Commerce.Gender,
  dimensions: filters.map((filter) => ({
    attribute: filter?.attribute ?? DM.Commerce.Gender,
    filter,
  })),
});
const locked = (filter: Filter) =>
  getFiltersArray(withFiltersLocked([filter], [filter.config.guid], true))[0];

describe('getFilterWidgetLockState', () => {
  it('lists the filters the widget shows, unlocked', () => {
    expect(getFilterWidgetLockState(widgetShowing(gender, age))).toEqual({
      guids: ['f-gender', 'f-age'],
      isLocked: false,
    });
  });

  it('calls a widget locked only when every filter it shows is locked', () => {
    expect(getFilterWidgetLockState(widgetShowing(locked(gender), age))?.isLocked).toBe(false);
    expect(getFilterWidgetLockState(widgetShowing(locked(gender), locked(age)))?.isLocked).toBe(
      true,
    );
  });

  it('leaves out a dimension that shows no filter', () => {
    expect(getFilterWidgetLockState(widgetShowing(locked(gender), null))).toEqual({
      guids: ['f-gender'],
      isLocked: true,
    });
  });

  it('has nothing to lock with no dimension, or no filter shown', () => {
    const noDimension: FilterWidgetProps = {
      attribute: createAttribute({ name: '', expression: '', type: 'text' }),
    };
    expect(getFilterWidgetLockState(noDimension)).toBeNull();
    expect(getFilterWidgetLockState(widgetShowing(null))).toBeNull();
  });
});

describe('withFiltersLocked', () => {
  it('locks the given filters, keeping their clause and on/off state, and leaves the rest', () => {
    const next = getFiltersArray(
      withFiltersLocked([gender, age, country], ['f-gender', 'f-age'], true),
    );

    expect(next.map((filter) => filter.config.locked)).toEqual([true, true, false]);
    expect((next[0] as MembersFilter).members).toEqual(['Female']);
    expect(next[1].config.disabled).toBe(true);
    expect(next[1].jaql()).toEqual(age.jaql());
    expect(next[2]).toBe(country);
  });

  it('makes a partly locked set uniform, without touching the filter already in that state', () => {
    const lockedGender = locked(gender);
    const next = getFiltersArray(
      withFiltersLocked([lockedGender, age], ['f-gender', 'f-age'], true),
    );

    expect(next[0]).toBe(lockedGender);
    expect(next[1].config.locked).toBe(true);
  });

  it('unlocks', () => {
    const next = getFiltersArray(withFiltersLocked([locked(gender)], ['f-gender'], false));

    expect(next[0].config.locked).toBe(false);
  });

  it('keeps the relations among the dashboard filters', () => {
    const relations: FilterRelations = filterFactory.logic.or(gender, country);

    const next = withFiltersLocked(relations, ['f-gender'], true);

    expect(Array.isArray(next)).toBe(false);
    // The relation itself is kept: still an OR of the same two filters.
    expect((next as FilterRelations).operator).toBe('OR');
    expect(getFiltersArray(next).find((f) => f.config.guid === 'f-gender')?.config.locked).toBe(
      true,
    );
    expect(
      getFiltersArray(next)
        .map((f) => f.config.guid)
        .sort(),
    ).toEqual(['f-country', 'f-gender']);
  });
});

describe('withoutHeaderItemsWhenLocked', () => {
  const hostItems = [
    { id: 'host-edit', component: () => null },
    { id: 'host-other', component: () => null },
  ];
  const widgetWith = (...filters: Filter[]): WidgetProps => ({
    id: 'fw',
    widgetType: 'filter',
    attribute: DM.Commerce.Gender,
    dimensions: filters.map((filter) => ({ attribute: filter.attribute, filter })),
    config: { header: { items: hostItems } },
  });
  const itemIdsOf = (widget: WidgetProps) =>
    (widget.config?.header?.items ?? []).map(({ id }) => id);

  it('drops the named items from a locked filter widget and keeps the rest', () => {
    const widget = withoutHeaderItemsWhenLocked(['host-edit'])(widgetWith(locked(gender)));

    expect(itemIdsOf(widget)).toEqual(['host-other']);
  });

  it('leaves a partly locked widget, an unlocked one and any other widget as they are', () => {
    const hide = withoutHeaderItemsWhenLocked(['host-edit']);
    const partly = widgetWith(locked(gender), age);
    const unlocked = widgetWith(gender);
    const chart: WidgetProps = {
      id: 'chart',
      widgetType: 'chart',
      chartType: 'column',
      dataOptions: { category: [DM.Commerce.Gender], value: [] },
      config: { header: { items: hostItems } },
    };

    expect(hide(partly)).toBe(partly);
    expect(hide(unlocked)).toBe(unlocked);
    expect(hide(chart)).toBe(chart);
  });

  it('changes nothing with no item named', () => {
    const widget = widgetWith(locked(gender));

    expect(withoutHeaderItemsWhenLocked([])(widget)).toBe(widget);
  });
});
