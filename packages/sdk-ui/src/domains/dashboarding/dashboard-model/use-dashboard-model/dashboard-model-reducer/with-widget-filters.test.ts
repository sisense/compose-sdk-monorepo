import { filterFactory } from '@sisense/sdk-data';

import * as DM from '@/__test-helpers__/sample-ecommerce';
import type { WidgetModel } from '@/domains/widgets/widget-model';

import { createWidgetModel } from '../../__test-helpers__/create-dashboard-model.js';
import { withWidgetFilters } from './with-widget-filters.js';

describe('withWidgetFilters', () => {
  const filters = [filterFactory.members(DM.Commerce.Condition, ['New'])];

  it("sets the widget's own filters", () => {
    const widget = createWidgetModel('w1');

    expect(withWidgetFilters(filters)(widget)).toEqual({ ...widget, filters });
  });

  it('returns the widget as it is without an update', () => {
    const widget = createWidgetModel('w1');

    expect(withWidgetFilters(undefined)(widget)).toBe(widget);
  });

  it('returns a filter widget as it is', () => {
    const widget = { ...createWidgetModel('fw'), widgetType: 'filter' } as WidgetModel;

    expect(withWidgetFilters(filters)(widget)).toBe(widget);
  });
});
