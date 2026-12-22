import { filterFactory } from '@sisense/sdk-data';
import type { Filter } from '@sisense/sdk-data';
import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import * as DM from '@/__test-helpers__/sample-ecommerce';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';
import {
  FILTER_WIDGET_LOCK_MENU_ITEM_ID,
  withHeaderMenuItem,
} from '@/domains/widgets/helpers/header-menu-utils';
import { WidgetHeaderMenuTargets } from '@/domains/widgets/shared/widget-header/widget-header-menu-targets';
import type { MenuItem } from '@/shared/types/menu-item';
import { getFiltersArray } from '@/shared/utils/filter-relations';

import { useFilterWidgetLockMenuItem } from './use-filter-widget-lock-menu-item.js';

const gender = filterFactory.members(DM.Commerce.Gender, ['Female'], { guid: 'f-gender' });
const age = filterFactory.members(DM.Commerce.AgeRange, ['19-24'], { guid: 'f-age' });

const filterWidget = (...filters: Filter[]): WidgetProps => ({
  id: 'fw',
  widgetType: 'filter',
  attribute: DM.Commerce.Gender,
  dimensions: filters.map((filter) => ({ attribute: filter.attribute, filter })),
});
const chart: WidgetProps = {
  id: 'chart',
  widgetType: 'chart',
  chartType: 'column',
  dataOptions: { category: [DM.Commerce.Gender], value: [] },
};

const render = (widgets: WidgetProps[], filters: Filter[], enabled = true) => {
  const setFilters = vi.fn();
  const { result } = renderHook(() =>
    useFilterWidgetLockMenuItem({ widgets, filters, setFilters, enabled }),
  );
  return { widgets: result.current.widgets, setFilters };
};
const lockItemOf = (widget: WidgetProps) =>
  widget.config?.header?.menu?.items?.find(
    (item) => item.id === FILTER_WIDGET_LOCK_MENU_ITEM_ID,
  ) as Extract<MenuItem, { onClick?: unknown }> | undefined;

describe('useFilterWidgetLockMenuItem', () => {
  it('offers Lock filter on a widget with an unlocked filter, and locks all its filters at once', () => {
    const lockedAge = filterFactory.members(DM.Commerce.AgeRange, ['19-24'], {
      guid: 'f-age',
      locked: true,
    });
    const { widgets, setFilters } = render([filterWidget(gender, lockedAge)], [gender, lockedAge]);
    const item = lockItemOf(widgets[0]);

    expect(item?.caption).toBe('filterWidget.lock.lock');
    item?.onClick?.();

    expect(setFilters).toHaveBeenCalledOnce();
    const written = getFiltersArray(setFilters.mock.calls[0][0]);
    expect(written.map((filter) => filter.config.locked)).toEqual([true, true]);
  });

  it('offers Unlock filter once every filter is locked, and unlocks them all', () => {
    const lockedGender = filterFactory.members(DM.Commerce.Gender, ['Female'], {
      guid: 'f-gender',
      locked: true,
    });
    const { widgets, setFilters } = render([filterWidget(lockedGender)], [lockedGender, age]);
    const item = lockItemOf(widgets[0]);

    expect(item?.caption).toBe('filterWidget.lock.unlock');
    item?.onClick?.();

    const written = getFiltersArray(setFilters.mock.calls[0][0]);
    expect(written.find((f) => f.config.guid === 'f-gender')?.config.locked).toBe(false);
    // A filter the widget does not show is left as it was.
    expect(written.find((f) => f.config.guid === 'f-age')).toBe(age);
  });

  it('adds nothing to other widgets, to a filter widget showing no filter, or when not enabled', () => {
    const empty: WidgetProps = {
      id: 'fw-empty',
      widgetType: 'filter',
      attribute: DM.Commerce.Gender,
    };

    const { widgets } = render([chart, empty], [gender]);
    expect(widgets.map(lockItemOf)).toEqual([undefined, undefined]);

    const disabled = render([filterWidget(gender)], [gender], false);
    expect(lockItemOf(disabled.widgets[0])).toBeUndefined();
  });

  it('sits among the built-in items, so Delete added after it follows it, before custom items', () => {
    const custom: MenuItem = { type: 'action', id: 'my-item', caption: 'Mine', onClick: vi.fn() };
    const withCustom: WidgetProps = {
      ...filterWidget(gender),
      config: { header: { menu: { items: [custom] } } },
    };
    const { widgets } = render([withCustom], [gender]);

    const withDelete = withHeaderMenuItem({
      type: 'action',
      id: WidgetHeaderMenuTargets.DeleteWidget,
      caption: 'Delete',
      onClick: vi.fn(),
    })(widgets[0]);

    expect(withDelete.config?.header?.menu?.items?.map(({ id }) => id)).toEqual([
      FILTER_WIDGET_LOCK_MENU_ITEM_ID,
      WidgetHeaderMenuTargets.DeleteWidget,
      'my-item',
    ]);
  });
});
