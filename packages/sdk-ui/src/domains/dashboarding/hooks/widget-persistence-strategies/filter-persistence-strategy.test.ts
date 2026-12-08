import * as DM from '@/__test-helpers__/sample-ecommerce';

import { filterPersistenceStrategy } from './filter-persistence-strategy';

describe('filterPersistenceStrategy', () => {
  const { persistable, apply } = filterPersistenceStrategy;

  it('keeps the dimensions and settings the dashboard changes on its own', () => {
    expect(persistable({ filterType: 'members', rankBy: undefined })).toEqual({
      filterWidget: { filterType: 'members' },
    });
    const dimensions = [{ attribute: DM.Commerce.Gender, filterType: 'members' as const }];
    expect(persistable({ dimensions, dimensionFilters: [] })).toEqual({
      filterWidget: { dimensions, dimensionFilters: [] },
    });
  });

  it('saves nothing for a delta without filter widget settings', () => {
    expect(persistable({ title: 'Renamed' })).toBeUndefined();
  });

  it('leaves a date level the user picked to the host, for one dimension or several', () => {
    expect(persistable({ attribute: DM.Commerce.Date.Months })).toBeUndefined();
    expect(
      persistable({
        attribute: DM.Commerce.Date.Months,
        dimensions: [{ attribute: DM.Commerce.Date.Months }],
      }),
    ).toBeUndefined();
  });

  it('applies a saved update onto the widget', () => {
    const widget = {
      id: 'fw',
      widgetType: 'filter' as const,
      attribute: DM.Commerce.Gender,
      filterType: 'condition' as const,
    };

    expect(apply(widget, { filterWidget: { filterType: 'members' } })).toEqual({
      ...widget,
      filterType: 'members',
    });
    expect(apply(widget, {})).toBe(widget);
  });
});
