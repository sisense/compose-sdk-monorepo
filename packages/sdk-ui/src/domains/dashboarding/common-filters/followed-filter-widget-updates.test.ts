import { filterFactory, measureFactory } from '@sisense/sdk-data';
import { describe, expect, it } from 'vitest';

import * as DM from '@/__test-helpers__/sample-ecommerce';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';

import { followedFilterWidgetUpdates } from './followed-filter-widget-updates.js';

const revenue = measureFactory.sum(DM.Commerce.Revenue);
const cost = measureFactory.sum(DM.Commerce.Cost);

describe('followedFilterWidgetUpdates', () => {
  /* A widget without `dimensions` is changed as the list of its one dimension, as every consumer
     reads it; the top-level props stay as they were. */
  it('makes a Condition widget a List for the members a selection wrote', () => {
    const selection = filterFactory.members(DM.Commerce.Gender, ['Female']);
    const widget: WidgetProps = {
      id: 'fw',
      widgetType: 'filter',
      attribute: DM.Commerce.Gender,
      filterType: 'condition',
    };

    expect(followedFilterWidgetUpdates([widget], {}, [selection])).toEqual([
      {
        widgetId: 'fw',
        delta: {
          dimensions: [
            expect.objectContaining({ attribute: DM.Commerce.Gender, filterType: 'members' }),
          ],
        },
      },
    ]);
  });

  it('keeps the ranking measure of a Rank widget that becomes a List', () => {
    const selection = filterFactory.members(DM.Commerce.Gender, ['Female']);
    const widget: WidgetProps = {
      id: 'fw',
      widgetType: 'filter',
      attribute: DM.Commerce.Gender,
      filterType: 'rank',
      rankBy: revenue,
    };

    expect(followedFilterWidgetUpdates([widget], {}, [selection])).toEqual([
      {
        widgetId: 'fw',
        delta: {
          dimensions: [expect.objectContaining({ filterType: 'members', rankBy: revenue })],
        },
      },
    ]);
  });

  it('makes a List a Rank with the measure the ranking filter ranks by', () => {
    const ranking = filterFactory.topRanking(DM.Commerce.Gender, cost, 3);
    const widget: WidgetProps = {
      id: 'fw',
      widgetType: 'filter',
      attribute: DM.Commerce.Gender,
      filterType: 'members',
    };

    expect(followedFilterWidgetUpdates([widget], {}, [ranking])).toEqual([
      {
        widgetId: 'fw',
        delta: { dimensions: [expect.objectContaining({ filterType: 'rank', rankBy: cost })] },
      },
    ]);
  });

  it('changes only the dimension whose filter changed in a widget with several', () => {
    const selection = filterFactory.members(DM.Commerce.Gender, ['Female']);
    const ages = filterFactory.dateRelativeTo(DM.Commerce.Date.Years, 0, 1);
    const widget: WidgetProps = {
      id: 'fw',
      widgetType: 'filter',
      attribute: DM.Commerce.Gender,
      dimensions: [
        { attribute: DM.Commerce.Gender, filterType: 'condition' },
        { attribute: DM.Commerce.Date.Years, filterType: 'condition' },
      ],
    };

    expect(followedFilterWidgetUpdates([widget], {}, [selection, ages])).toEqual([
      {
        widgetId: 'fw',
        delta: {
          dimensions: [
            { attribute: DM.Commerce.Gender, filterType: 'members' },
            { attribute: DM.Commerce.Date.Years, filterType: 'condition' },
          ],
        },
      },
    ]);
  });

  it('changes nothing for an include-all filter, a type that shows the filter, or another widget', () => {
    const cleared = filterFactory.members(DM.Commerce.Gender, []);
    const ageSelection = filterFactory.members(DM.Commerce.AgeRange, ['35-44']);
    const widgets: WidgetProps[] = [
      {
        id: 'condition',
        widgetType: 'filter',
        attribute: DM.Commerce.Gender,
        filterType: 'condition',
      },
      { id: 'list', widgetType: 'filter', attribute: DM.Commerce.AgeRange, filterType: 'members' },
      { id: 'text', widgetType: 'text', styleOptions: { html: '' } } as WidgetProps,
    ];

    expect(followedFilterWidgetUpdates(widgets, {}, [cleared, ageSelection])).toEqual([]);
  });

  it('leaves a filter another widget holds to that widget', () => {
    const selection = filterFactory.members(DM.Commerce.Gender, ['Female']);
    const widgets: WidgetProps[] = [
      { id: 'list', widgetType: 'filter', attribute: DM.Commerce.Gender, filterType: 'members' },
      { id: 'rank', widgetType: 'filter', attribute: DM.Commerce.Gender, filterType: 'rank' },
    ];

    expect(followedFilterWidgetUpdates(widgets, {}, [selection])).toEqual([]);
  });
});
