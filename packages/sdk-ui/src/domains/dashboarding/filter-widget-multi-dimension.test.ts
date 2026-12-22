import { createAttribute, filterFactory } from '@sisense/sdk-data';
import { describe, expect, it } from 'vitest';

import type { FilterWidgetProps } from '@/domains/widgets/components/filter-widget/types';
import { isFilterWidgetProps } from '@/domains/widgets/components/widget-by-id/utils.js';
import type { WidgetProps, WithCommonWidgetProps } from '@/domains/widgets/components/widget/types';

import {
  filterWidgetLinkAt,
  resolveFilterWidgetDimensionFilters,
  withFilterWidgetLinkAt,
} from './common-filters/filter-widget-connector.js';
import { withExcludedDateLevels } from './common-filters/filter-widget-date-levels.js';
import { withFilterWidgetTitleBar } from './filter-widget-title-bar.js';

/* Multi-dimension filters on a CSDK dashboard: one link and one filter per
   dimension, levels claimed per dimension, and the title bar in view mode. */

const country = createAttribute({ name: 'Country', expression: '[Country.Country]', type: 'text' });
const brand = createAttribute({ name: 'Brand', expression: '[Brand.Brand]', type: 'text' });
const years = createAttribute({
  name: 'Years',
  expression: '[Commerce.Date]',
  type: 'datelevel',
  granularity: 'Years',
});
const months = createAttribute({
  name: 'Months',
  expression: '[Commerce.Date]',
  type: 'datelevel',
  granularity: 'Months',
});

type FilterWidgetFixture = WithCommonWidgetProps<FilterWidgetProps, 'filter'>;

const filterWidget = (overrides: Partial<FilterWidgetProps> = {}): FilterWidgetFixture => ({
  id: 'fw',
  widgetType: 'filter',
  attribute: country,
  ...overrides,
});

/**
 * Narrows a transformer's result back to a filter widget, failing the test when it is not one.
 *
 * @param widget - The transformed widget.
 * @returns The same widget, typed as a filter widget.
 */
const asFilterWidget = (widget: WidgetProps): FilterWidgetFixture => {
  if (!isFilterWidgetProps(widget)) throw new Error('expected a filter widget');
  return widget;
};

describe('filter widget links per dimension', () => {
  it('reads the first dimension’s link from a widget saved with one', () => {
    expect(filterWidgetLinkAt({ filterId: 'a' }, 0)).toEqual({ filterId: 'a' });
    expect(filterWidgetLinkAt({ filterId: 'a' }, 1)).toBeUndefined();
  });

  it('sets one dimension’s link and keeps the others', () => {
    const links = withFilterWidgetLinkAt({ filterId: 'a' }, 2, 'c');
    expect(links).toEqual({ filterId: 'a', filterIds: ['a', null, 'c'] });
    expect(filterWidgetLinkAt(links, 2)).toEqual({ filterId: 'c' });
    expect(filterWidgetLinkAt(links, 1)).toBeUndefined();
  });

  it('resolves each dimension’s own filter', () => {
    const countryFilter = filterFactory.members(country, ['France'], { guid: 'c' });
    const brandFilter = filterFactory.members(brand, ['Acme'], { guid: 'b' });

    expect(
      resolveFilterWidgetDimensionFilters(
        [countryFilter, brandFilter],
        [{ attribute: country }, { attribute: brand }],
        undefined,
      ).map((f) => f?.config.guid),
    ).toEqual(['c', 'b']);
  });
});

describe('date levels claimed per dimension', () => {
  it('hides from a dimension the level another dimension of the same widget sits at', () => {
    const widget = filterWidget({
      attribute: years,
      dimensions: [{ attribute: years }, { attribute: months }],
    });

    const { dimensions } = asFilterWidget(withExcludedDateLevels([], [widget])(widget));
    expect(dimensions?.[0].excludedDateLevels).toEqual(['Months']);
    expect(dimensions?.[1].excludedDateLevels).toEqual(['Years']);
  });
});

describe('the filter widget title bar', () => {
  const headerHidden = (widget: WidgetProps) => asFilterWidget(widget).styleOptions?.header?.hidden;

  it('hides the header in view mode when Show title in view mode is off', () => {
    expect(
      headerHidden(withFilterWidgetTitleBar(false)(filterWidget({ showTitleInViewMode: false }))),
    ).toBe(true);
  });

  it('shows it in edit mode', () => {
    expect(
      headerHidden(withFilterWidgetTitleBar(true)(filterWidget({ showTitleInViewMode: false }))),
    ).toBeFalsy();
  });

  it('shows it in edit mode even when the widget’s style hid it', () => {
    const widget = filterWidget({
      showTitleInViewMode: false,
      styleOptions: { header: { hidden: true } },
    });

    expect(headerHidden(withFilterWidgetTitleBar(true)(widget))).toBe(false);
  });

  it('reads a widget saved before the setting as off: hidden in view mode, shown in edit mode', () => {
    expect(headerHidden(withFilterWidgetTitleBar(false)(filterWidget({})))).toBe(true);
    expect(headerHidden(withFilterWidgetTitleBar(true)(filterWidget({})))).toBeFalsy();
  });

  it('leaves a widget with the setting on as it is', () => {
    const widget = filterWidget({ showTitleInViewMode: true });
    expect(withFilterWidgetTitleBar(false)(widget)).toBe(widget);
  });
});
