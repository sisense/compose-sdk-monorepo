import { filterFactory, measureFactory } from '@sisense/sdk-data';
import { describe, expect, it } from 'vitest';

import * as DM from '@/__test-helpers__/sample-ecommerce';
import type { WidgetModel } from '@/domains/widgets/widget-model';
import { fromWidgetProps } from '@/domains/widgets/widget-model/widget-model-translator/widget-model-translator.js';

import { withFilterWidgetUpdate } from './with-filter-widget-update.js';

const kept = filterFactory.members(DM.Commerce.AgeRange, ['35-44']);

const filterWidgetModel = (): WidgetModel => ({
  ...fromWidgetProps({
    id: 'fw',
    widgetType: 'filter',
    title: 'Customer',
    dataSource: DM.DataSource,
    attribute: DM.Commerce.Gender,
    filterType: 'members',
    dimensionFilters: [kept],
  }),
  oid: 'fw',
});

describe('withFilterWidgetUpdate', () => {
  it('returns the widget as it is for no update', () => {
    const widget = filterWidgetModel();

    expect(withFilterWidgetUpdate(undefined)(widget)).toBe(widget);
  });

  it('returns a widget that is not a filter widget as it is', () => {
    const widget = {
      ...filterWidgetModel(),
      widgetType: 'chart',
      chartType: 'column',
    } as WidgetModel;

    expect(withFilterWidgetUpdate({ filterType: 'condition' })(widget)).toBe(widget);
  });

  it('changes the type of the widget', () => {
    const result = withFilterWidgetUpdate({ filterType: 'condition' })(filterWidgetModel());

    expect(result.filterWidgetData).toMatchObject({
      attribute: DM.Commerce.Gender,
      filterType: 'condition',
    });
  });

  it('changes the attribute of the widget', () => {
    const result = withFilterWidgetUpdate({ attribute: DM.Commerce.Condition })(
      filterWidgetModel(),
    );

    expect(result.filterWidgetData?.attribute).toBe(DM.Commerce.Condition);
  });

  it('keeps the measure a Rank widget ranks by', () => {
    const revenue = measureFactory.sum(DM.Commerce.Revenue);

    const result = withFilterWidgetUpdate({ filterType: 'rank', rankBy: revenue })(
      filterWidgetModel(),
    );

    expect(result.filterWidgetData).toMatchObject({ filterType: 'rank', rankBy: revenue });
  });

  it('sets the dimensions, the first one as the widget own settings', () => {
    const result = withFilterWidgetUpdate({
      dimensions: [
        { attribute: DM.Commerce.Gender, filterType: 'members' },
        { attribute: DM.Commerce.Condition, filterType: 'condition' },
      ],
    })(filterWidgetModel());

    expect(result.filterWidgetData?.dimensions).toEqual([
      expect.objectContaining({ attribute: DM.Commerce.Gender, filterType: 'members' }),
      expect.objectContaining({ attribute: DM.Commerce.Condition, filterType: 'condition' }),
    ]);
    expect(result.filterWidgetData).toMatchObject({
      attribute: DM.Commerce.Gender,
      filterType: 'members',
    });
  });

  it('keeps the dimension filters when the update has none', () => {
    const result = withFilterWidgetUpdate({ filterType: 'condition' })(filterWidgetModel());

    expect(result.filters).toEqual([kept]);
  });

  it('replaces the dimension filters with the ones of the update', () => {
    const added = filterFactory.members(DM.Commerce.Condition, ['New']);

    const result = withFilterWidgetUpdate({ dimensionFilters: [kept, added] })(filterWidgetModel());

    expect(result.filters).toEqual([kept, added]);
  });

  it('keeps the rest of the widget', () => {
    const widget = filterWidgetModel();

    const result = withFilterWidgetUpdate({ filterType: 'condition' })(widget);

    expect(result).toMatchObject({
      oid: 'fw',
      title: 'Customer',
      widgetType: 'filter',
      dataSource: widget.dataSource,
      styleOptions: widget.styleOptions,
    });
  });

  it('does not change the widget it is given', () => {
    const widget = filterWidgetModel();
    const before = widget.filterWidgetData;

    withFilterWidgetUpdate({ filterType: 'condition' })(widget);

    expect(widget.filterWidgetData).toBe(before);
    expect(widget.filterWidgetData?.filterType).toBe('members');
  });
});
