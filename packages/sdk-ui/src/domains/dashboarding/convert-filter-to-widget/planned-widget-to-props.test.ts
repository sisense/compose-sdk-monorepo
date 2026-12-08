import { describe, expect, it } from 'vitest';

import { isFilterWidgetProps } from '@/domains/widgets/components/widget-by-id/utils';
import {
  fromWidgetProps,
  toWidgetDto,
} from '@/domains/widgets/widget-model/widget-model-translator';

import {
  datasource,
  dateJaql,
  numericJaql,
  regular,
  textJaql,
} from './__test-helpers__/filter-fixtures';
import { planFilterConversion } from './plan-filter-conversion';
import { plannedWidgetToProps } from './planned-widget-to-props';
import type { PlannedWidget } from './types';

const datasourceForDto = {
  title: datasource.title,
  id: 'localhost_aSampleIAAaECommerce',
  address: 'LocalHost',
  live: false,
};

const plannedWidget = (...args: Parameters<typeof regular>): PlannedWidget => {
  const plan = planFilterConversion(regular(...args), {});
  if (!plan) throw new Error('The filter converts');
  return plan.widget;
};

const props = (widget: PlannedWidget, id = 'new-widget') => {
  const result = plannedWidgetToProps(widget, id);
  if (!isFilterWidgetProps(result)) throw new Error('The widget is a filter widget');
  return result;
};

describe('plannedWidgetToProps — List', () => {
  const widget = plannedWidget(
    textJaql({ members: ['Cell Phones'], multiSelection: true }, { title: 'Product group' }),
  );

  it('is a filter widget with the given id', () => {
    expect(props(widget, 'abc')).toMatchObject({ id: 'abc', widgetType: 'filter' });
  });

  it('has no title of its own, as a new filter widget made any other way', () => {
    expect(props(widget).title).toBeUndefined();
  });

  it('is a multi-dimension widget of one dimension, labelled by the filter title', () => {
    const result = props(widget);

    expect(result.dimensions).toHaveLength(1);
    expect(result.dimensions?.[0]).toMatchObject({
      filterType: 'members',
      isMultiselect: true,
      attribute: { expression: '[Category.Category]', name: 'Product group' },
    });
  });

  it('hides the title bar in view mode', () => {
    expect(props(widget).showTitleInViewMode).toBe(false);
  });

  it('is saved as the dimension item with its own settings and a title bar that is off', () => {
    const dto = toWidgetDto(fromWidgetProps(props(widget)), datasourceForDto);

    expect(dto.title).toBe('');
    expect(dto.style).toMatchObject({ showTitle: false, filterType: 'members' });
    expect(dto.metadata.panels[0].items[0].filterWidget).toMatchObject({
      filterType: 'members',
      multiSelection: true,
    });
  });

  it('is built on the filter dimension', () => {
    expect(props(widget).attribute).toMatchObject({ expression: '[Category.Category]' });
  });

  it('uses the filter data source', () => {
    expect(props(widget).dataSource).toMatchObject({ title: datasource.title });
  });

  it('is a multi-select List', () => {
    expect(props(widget)).toMatchObject({ filterType: 'members', isMultiselect: true });
  });

  it('is single-select when the filter is', () => {
    const single = plannedWidget(textJaql({ members: ['Cell Phones'], multiSelection: false }));

    expect(props(single).isMultiselect).toBe(false);
  });

  it('has no dimension filter of its own', () => {
    expect(props(widget).dimensionFilters ?? []).toEqual([]);
  });
});

describe('plannedWidgetToProps — other types', () => {
  it('maps a condition to a Condition widget', () => {
    expect(props(plannedWidget(textJaql({ contains: 'Phone' }))).filterType).toBe('condition');
  });

  it('maps a numeric range to a Range widget', () => {
    expect(props(plannedWidget(numericJaql({ from: 10, to: 100 }))).filterType).toBe('range');
  });

  it('keeps the date level on the attribute', () => {
    const widget = plannedWidget(dateJaql({ from: '2020-01-01', to: '2020-12-31' }));

    expect(props(widget).attribute).toMatchObject({ granularity: 'Years' });
  });

  it('gives a Rank widget its ranking measure', () => {
    const by = {
      agg: 'sum',
      dim: '[Commerce.Revenue]',
      table: 'Commerce',
      column: 'Revenue',
      datatype: 'numeric',
    };
    const result = props(plannedWidget(textJaql({ top: 5, by, rankingMessage: 'Top 5' })));

    expect(result.filterType).toBe('rank');
    expect(result.rankBy).toMatchObject({ aggregation: 'sum' });
  });
});

describe('plannedWidgetToProps — Dimension Filter', () => {
  it("turns the filter's background clause into the widget's own dimension filter", () => {
    const widget = plannedWidget(
      textJaql({ all: true, multiSelection: true, filter: { members: ['Cell Phones'] } }),
    );
    const result = props(widget);

    const [dimensionFilter] = result.dimensionFilters ?? [];

    expect(result.dimensionFilters).toHaveLength(1);
    expect(dimensionFilter.attribute).toMatchObject({ expression: '[Category.Category]' });
    expect(result.parentFilters).toEqual(result.dimensionFilters);
  });
});
