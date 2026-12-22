import { createAttribute } from '@sisense/sdk-data';
import { describe, expect, it } from 'vitest';

import {
  getFilterWidgetDimensions,
  getFilterWidgetRowItemKind,
  withFilterWidgetDimension,
} from './filter-widget-dimensions.js';
import type { FilterWidgetProps } from './types.js';

const country = createAttribute({ name: 'Country', expression: '[Country.Country]', type: 'text' });
const brand = createAttribute({ name: 'Brand', expression: '[Brand.Brand]', type: 'text' });
const date = createAttribute({
  name: 'Years',
  expression: '[Commerce.Date]',
  type: 'datelevel',
  granularity: 'Years',
});

describe('filter widget dimensions', () => {
  it('reads a widget without dimensions as its one dimension', () => {
    const props: FilterWidgetProps = {
      attribute: country,
      filterType: 'condition',
      isMultiselect: false,
    };

    expect(getFilterWidgetDimensions(props)).toEqual([
      expect.objectContaining({
        attribute: country,
        filterType: 'condition',
        isMultiselect: false,
      }),
    ]);
  });

  it('reads the dimensions of a widget that has them', () => {
    const dimensions = [{ attribute: country }, { attribute: brand }];
    const props = { attribute: country, dimensions };

    expect(getFilterWidgetDimensions(props)).toBe(dimensions);
  });

  it('changes one dimension, mirroring the first onto the attribute', () => {
    const props: FilterWidgetProps = {
      attribute: country,
      dimensions: [{ attribute: country }, { attribute: brand }],
    };

    const second = withFilterWidgetDimension(props, 1, { filterType: 'chips' });
    expect(second.dimensions?.[1].filterType).toBe('chips');
    expect(second.attribute).toBe(country);

    const first = withFilterWidgetDimension(props, 0, { attribute: date });
    expect(first.dimensions?.[0].attribute).toBe(date);
    expect(first.attribute).toBe(date);

    expect(withFilterWidgetDimension(props, 5, { filterType: 'chips' })).toBe(props);
  });

  it('reads an empty dimensions list as a widget without dimensions', () => {
    const props: FilterWidgetProps = { attribute: country, filterType: 'chips', dimensions: [] };

    expect(getFilterWidgetDimensions(props)).toEqual([
      expect.objectContaining({ attribute: country, filterType: 'chips' }),
    ]);
  });

  it('writes a change to a widget without dimensions as a list of its one dimension', () => {
    const props: FilterWidgetProps = { attribute: country, filterType: 'members', title: 'Where' };

    const next = withFilterWidgetDimension(props, 0, { attribute: brand });

    expect(next.dimensions).toEqual([
      expect.objectContaining({ attribute: brand, filterType: 'members' }),
    ]);
    expect(next.attribute).toBe(brand);
    expect(next.title).toBe('Where');
    expect(withFilterWidgetDimension(props, 1, { attribute: brand })).toBe(props);
  });

  it.each([
    ['a List', { attribute: country, filterType: 'members' as const }, 'field'],
    ['a Range', { attribute: date, filterType: 'range' as const }, 'range'],
    ['value chips', { attribute: country, filterType: 'chips' as const }, 'chips'],
    [
      'Time Frame chips',
      { attribute: date, filterType: 'period' as const, showAsChips: true },
      'chips',
    ],
    ['the Time Frame dropdown', { attribute: date, filterType: 'period' as const }, 'field'],
  ])('takes room in the row as %s does', (_name, dimension, kind) => {
    expect(getFilterWidgetRowItemKind(dimension)).toBe(kind);
  });
});
