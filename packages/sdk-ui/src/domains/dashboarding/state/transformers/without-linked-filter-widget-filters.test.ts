import { filterFactory } from '@sisense/sdk-data';

import * as DM from '@/__test-helpers__/sample-ecommerce';

import { createFilterWidgetState, singleColumnLayout } from '../__test-helpers__/state-fixtures.js';
import { initialStateFromProps } from '../initial-state.js';
import { withoutLinkedFilterWidgetFilters } from './without-linked-filter-widget-filters.js';

describe('withoutLinkedFilterWidgetFilters', () => {
  it('drops the filter linked to a removed FilterWidget', () => {
    const { state, otherFilter } = createFilterWidgetState();

    const next = withoutLinkedFilterWidgetFilters(['w-filter'])(state);

    expect(next.document.filters).toEqual([otherFilter]);
    // The widgets themselves are not touched.
    expect(next.document.widgets).toBe(state.document.widgets);
  });

  it('flattens filter relations to the remaining filters', () => {
    const { state, linkedFilter, otherFilter } = createFilterWidgetState();
    const withRelations = {
      ...state,
      document: { ...state.document, filters: filterFactory.logic.or(linkedFilter, otherFilter) },
    };

    const next = withoutLinkedFilterWidgetFilters(['w-filter'])(withRelations);

    expect(next.document.filters).toEqual([otherFilter]);
  });

  it('is a no-op (same reference) when no removed widget is a linked FilterWidget', () => {
    const { state } = createFilterWidgetState();

    expect(withoutLinkedFilterWidgetFilters([])(state)).toBe(state);
    expect(withoutLinkedFilterWidgetFilters(['w-chart'])(state)).toBe(state);
    expect(withoutLinkedFilterWidgetFilters(['missing'])(state)).toBe(state);
  });

  it('is a no-op (same reference) when the FilterWidget has no matching filter', () => {
    const { state, otherFilter } = createFilterWidgetState();
    const withoutLinked = {
      ...state,
      document: { ...state.document, filters: [otherFilter], widgetsOptions: {} },
    };

    expect(withoutLinkedFilterWidgetFilters(['w-filter'])(withoutLinked)).toBe(withoutLinked);
  });

  it('drops every dimension’s filter of a removed FilterWidget with several dimensions', () => {
    const genderFilter = filterFactory.members(DM.Commerce.Gender, ['Female']);
    const ageFilter = filterFactory.members(DM.Commerce.AgeRange, ['35-44']);
    const otherFilter = filterFactory.members(DM.Commerce.Condition, ['New']);
    const state = initialStateFromProps({
      widgets: [
        {
          id: 'w-filter',
          widgetType: 'filter',
          attribute: DM.Commerce.Gender,
          dimensions: [{ attribute: DM.Commerce.Gender }, { attribute: DM.Commerce.AgeRange }],
        },
      ],
      filters: [genderFilter, ageFilter, otherFilter],
      widgetsOptions: {
        'w-filter': {
          filterWidgetOptions: {
            filterId: genderFilter.config.guid,
            filterIds: [genderFilter.config.guid, ageFilter.config.guid],
          },
        },
      },
      layoutOptions: { widgetsPanel: singleColumnLayout(['w-filter']) },
    });

    const next = withoutLinkedFilterWidgetFilters(['w-filter'])(state);

    expect(next.document.filters).toEqual([otherFilter]);
  });
});
