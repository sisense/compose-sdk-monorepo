import { type BaseJaql, createAttribute, measureFactory } from '@sisense/sdk-data';
import { describe, expect, it } from 'vitest';

import type { FilterWidgetProps } from '@/domains/widgets/components/filter-widget/types';
import type {
  FilterWidgetDtoStyle,
  PanelItem,
  WidgetDto,
} from '@/domains/widgets/components/widget-by-id/types';
import { isFilterWidgetProps } from '@/domains/widgets/components/widget-by-id/utils.js';

import {
  fromFilterWidgetProps,
  fromWidgetDto,
  toWidgetDto,
  toWidgetProps,
} from './widget-model-translator.js';

/* Multi-dimension filters: every dimension item is read, each under the
   per-dimension read rule, and written back with its own settings. */

const COUNTRY: BaseJaql = {
  table: 'Country',
  column: 'Country',
  dim: '[Country.Country]',
  datatype: 'text',
  title: 'Country',
};
const BRAND: BaseJaql = {
  table: 'Brand',
  column: 'Brand',
  dim: '[Brand.Brand]',
  datatype: 'text',
  title: 'Brand',
};

const datasourceForDto = {
  title: 'Sample ECommerce',
  id: 'localhost_aSampleIAAaECommerce',
  address: 'LocalHost',
  live: false,
};

const makeDto = (items: PanelItem[], style: FilterWidgetDtoStyle = {}): WidgetDto => ({
  oid: 'fw-oid',
  title: '',
  desc: null,
  type: 'filter',
  subtype: 'filter',
  datasource: { title: 'Sample ECommerce', id: 'localhost_aSampleIAAaECommerce' },
  metadata: { panels: [{ name: 'dimension', items }] },
  style,
});

const propsOf = (dto: WidgetDto): FilterWidgetProps => {
  const props = toWidgetProps(fromWidgetDto(dto));
  if (!isFilterWidgetProps(props)) throw new Error('expected a filter widget');
  return props;
};

describe('filter widget translation — several dimensions', () => {
  it('reads a widget saved before several dimensions as a row of one, its title setting off', () => {
    const props = propsOf(makeDto([{ jaql: COUNTRY }], { filterType: 'condition' }));

    expect(props.dimensions).toEqual([
      expect.objectContaining({ filterType: 'condition', isMultiselect: true }),
    ]);
    expect(props.dimensions?.[0].attribute.expression).toBe('[Country.Country]');
    expect(props.showTitleInViewMode).toBe(false);
    // The top-level props are still the first dimension's, for hosts that read only those.
    expect(props.filterType).toBe('condition');
    expect(props.attribute.expression).toBe('[Country.Country]');
  });

  it('reads every dimension, each with its own settings, falling back to the style', () => {
    const props = propsOf(
      makeDto(
        [
          { jaql: COUNTRY, filterWidget: { filterType: 'chips' } },
          { jaql: BRAND, filterWidget: { allowMultiselect: false } },
        ],
        { filterType: 'condition', allowMultiselect: true, multiSelection: true },
      ),
    );

    expect(props.dimensions).toHaveLength(2);
    expect(props.dimensions?.[0]).toMatchObject({ filterType: 'chips', isMultiselect: true });
    expect(props.dimensions?.[1]).toMatchObject({ filterType: 'condition', isMultiselect: false });
    // The top level is the first dimension's.
    expect(props.filterType).toBe('chips');
    expect(props.attribute.expression).toBe('[Country.Country]');
  });

  it.each([
    ['allowMultiselect', { allowMultiselect: true }],
    ['multiSelection', { multiSelection: true }],
  ])('lets an item’s %s overrule the style’s other multi-select key', (_name, filterWidget) => {
    const props = propsOf(
      makeDto([{ jaql: COUNTRY }, { jaql: BRAND, filterWidget }], {
        allowMultiselect: false,
        multiSelection: false,
      }),
    );

    expect(props.dimensions?.[0].isMultiselect).toBe(false);
    expect(props.dimensions?.[1].isMultiselect).toBe(true);
  });

  it('draws a one-dimension widget saved with Show title in the labelled row', () => {
    const props = propsOf(makeDto([{ jaql: COUNTRY }], { showTitle: false }));

    expect(props.dimensions).toHaveLength(1);
    expect(props.showTitleInViewMode).toBe(false);
  });

  it('keeps a widget with no dimension yet out of the row, so it draws its empty state', () => {
    const props = propsOf(makeDto([], { showTitle: false }));

    expect(props.dimensions).toBeUndefined();
    expect(props.showTitleInViewMode).toBe(false);
  });

  it('writes every dimension back with its own settings, the style mirroring the first', () => {
    const dto = toWidgetDto(
      fromWidgetDto(
        makeDto(
          [
            { jaql: COUNTRY, filterWidget: { filterType: 'chips' } },
            { jaql: BRAND, filterWidget: { filterType: 'condition', allowMultiselect: false } },
          ],
          { filterType: 'chips', showTitle: true },
        ),
      ),
      datasourceForDto,
    );

    const panel = dto.metadata.panels.find((p) => p.name === 'dimension');
    expect(panel?.items).toHaveLength(2);
    expect(panel?.items).toMatchObject([
      { jaql: { dim: '[Country.Country]' }, filterWidget: { filterType: 'chips' } },
      {
        jaql: { dim: '[Brand.Brand]' },
        filterWidget: { filterType: 'condition', allowMultiselect: false },
      },
    ]);
    expect(dto.style).toMatchObject({ filterType: 'chips', showTitle: true });
  });

  it('mirrors the first dimension, not the ignored top-level props, into the style', () => {
    const country = createAttribute({
      name: 'Country',
      expression: '[Country.Country]',
      type: 'text-attribute',
    });
    const brand = createAttribute({
      name: 'Brand',
      expression: '[Brand.Brand]',
      type: 'text-attribute',
    });

    const dto = toWidgetDto(
      fromFilterWidgetProps({
        attribute: country,
        dimensions: [
          { attribute: country, filterType: 'chips', isMultiselect: false },
          { attribute: brand, filterType: 'condition' },
        ],
      }),
      datasourceForDto,
    );

    expect(dto.style).toMatchObject({
      filterType: 'chips',
      allowMultiselect: false,
      multiSelection: false,
    });
    expect(dto.metadata.panels.find((p) => p.name === 'dimension')?.items).toMatchObject([
      { filterWidget: { filterType: 'chips', allowMultiselect: false } },
      { filterWidget: { filterType: 'condition' } },
    ]);
  });

  it('keeps an explicit empty dimension instead of the top-level attribute', () => {
    const country = createAttribute({
      name: 'Country',
      expression: '[Country.Country]',
      type: 'text-attribute',
    });
    const noDimension = createAttribute({ name: '', expression: '', type: 'text' });

    const props = toWidgetProps(
      fromFilterWidgetProps({ attribute: country, dimensions: [{ attribute: noDimension }] }),
    );

    expect(isFilterWidgetProps(props)).toBe(true);
    expect((props as FilterWidgetProps).attribute.name).toBe('');
    expect((props as FilterWidgetProps).attribute.expression).toBeFalsy();
  });

  it('keeps a Rank dimension without a measure from reading the first one’s after a reload', () => {
    const country = createAttribute({
      name: 'Country',
      expression: '[Country.Country]',
      type: 'text-attribute',
    });
    const brand = createAttribute({
      name: 'Brand',
      expression: '[Brand.Brand]',
      type: 'text-attribute',
    });
    const revenue = measureFactory.sum(
      createAttribute({
        name: 'Revenue',
        expression: '[Commerce.Revenue]',
        type: 'numeric-attribute',
      }),
    );

    const dto = toWidgetDto(
      fromFilterWidgetProps({
        attribute: country,
        dimensions: [
          { attribute: country, filterType: 'rank', rankBy: revenue },
          { attribute: brand, filterType: 'rank' },
        ],
      }),
      datasourceForDto,
    );
    const items = dto.metadata.panels.find((p) => p.name === 'dimension')?.items;

    expect(items?.[0].filterWidget?.rankBy).toMatchObject({ agg: 'sum' });
    expect(items?.[1].filterWidget?.rankBy).toBeNull();

    const props = propsOf(dto);
    expect(props.dimensions?.[0].rankBy).toBeDefined();
    expect(props.dimensions?.[1].rankBy).toBeUndefined();
  });

  it('keeps a one-dimension row a row after a reload when Show title is not given', () => {
    const country = createAttribute({
      name: 'Country',
      expression: '[Country.Country]',
      type: 'text-attribute',
    });

    const dto = toWidgetDto(
      fromFilterWidgetProps({
        attribute: country,
        dimensions: [{ attribute: country, filterType: 'chips' }],
      }),
      datasourceForDto,
    );

    // Saved with the header it reads as — off — so a host that tells a legacy widget by an absent
    // `showTitle` reads it as the row it is.
    expect(dto.style).toMatchObject({ showTitle: false });
    const props = propsOf(dto);
    expect(props.dimensions).toHaveLength(1);
    expect(props.dimensions?.[0].filterType).toBe('chips');
    expect(props.showTitleInViewMode).toBe(false);
  });

  it('reads a one-dimension widget with item settings but no Show title as a row of one', () => {
    const props = propsOf(makeDto([{ jaql: COUNTRY, filterWidget: { filterType: 'chips' } }]));

    expect(props.dimensions).toEqual([expect.objectContaining({ filterType: 'chips' })]);
    expect(props.filterType).toBe('chips');
  });

  it('writes a widget saved before several dimensions back in that form, untouched', () => {
    const dto = toWidgetDto(fromWidgetDto(makeDto([{ jaql: COUNTRY }])), datasourceForDto);
    const panel = dto.metadata.panels.find((p) => p.name === 'dimension');

    expect(panel?.items[0]).not.toHaveProperty('filterWidget');
    expect(dto.style).not.toHaveProperty('showTitle');
  });
});
