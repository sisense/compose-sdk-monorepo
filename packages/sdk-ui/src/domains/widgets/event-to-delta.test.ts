import { createAttribute } from '@sisense/sdk-data';

import * as DM from '@/__test-helpers__/sample-ecommerce';

import type {
  ChartWidgetDrilldownSelectionsChangedEvent,
  FilterWidgetDateLevelChangedEvent,
  FilterWidgetFilterChangedEvent,
  PivotTableWidgetDrilldownSelectionsChangedEvent,
  WidgetTitleChangedEvent,
} from './change-events';
import type { WidgetProps } from './components/widget/types';
import { widgetChangeEventToDelta } from './event-to-delta';

const ageRange = createAttribute({
  name: 'Age Range',
  type: 'text-attribute',
  expression: '[Commerce.Age Range]',
});

const chartWidgetProps: WidgetProps = {
  id: 'chart-1',
  widgetType: 'chart',
  chartType: 'column',
  dataOptions: {
    category: [DM.Commerce.Gender],
    value: [],
  },
  drilldownOptions: {
    drilldownPaths: [DM.Commerce.AgeRange],
    drilldownSelections: [],
  },
};

const pivotWidgetProps: WidgetProps = {
  id: 'pivot-1',
  widgetType: 'pivot',
  dataOptions: {
    rows: [DM.Commerce.Gender],
    values: [],
  },
  drilldownOptions: {
    drilldownTarget: { dataOptionName: 'rows', dataOptionIndex: 0 },
    drilldownSelections: [],
  },
};

describe('widgetChangeEventToDelta', () => {
  it('should reduce ChartWidget drilldownSelections/changed event to delta', () => {
    const event: ChartWidgetDrilldownSelectionsChangedEvent = {
      type: 'drilldownSelections/changed',
      payload: [
        {
          points: [{ categoryValue: 'Male' }],
          nextDimension: ageRange,
        },
      ],
    };

    const delta = widgetChangeEventToDelta(event, chartWidgetProps);

    expect(delta).toEqual({
      drilldownOptions: {
        drilldownPaths: [DM.Commerce.AgeRange],
        drilldownSelections: [
          {
            points: [{ categoryValue: 'Male' }],
            nextDimension: ageRange,
          },
        ],
      },
    });
  });

  it('should reduce PivotTableWidget drilldownSelections/changed event to delta', () => {
    const target = { dataOptionName: 'rows' as const, dataOptionIndex: 0 };
    const event: PivotTableWidgetDrilldownSelectionsChangedEvent = {
      type: 'drilldownSelections/changed',
      payload: {
        target,
        selections: [
          {
            points: [{ categoryValue: 'Male' }],
            nextDimension: ageRange,
          },
        ],
      },
    };

    const delta = widgetChangeEventToDelta(event, pivotWidgetProps);

    expect(delta).toEqual({
      drilldownOptions: {
        drilldownTarget: { dataOptionName: 'rows', dataOptionIndex: 0 },
        drilldownSelections: [
          {
            points: [{ categoryValue: 'Male' }],
            nextDimension: ageRange,
          },
        ],
      },
    });
  });

  it('should return empty object when chart event (array payload) is passed for pivot widget', () => {
    const chartEvent: ChartWidgetDrilldownSelectionsChangedEvent = {
      type: 'drilldownSelections/changed',
      payload: [
        {
          points: [{ categoryValue: 'Male' }],
          nextDimension: ageRange,
        },
      ],
    };

    const delta = widgetChangeEventToDelta(chartEvent, pivotWidgetProps);

    expect(delta).toEqual({});
  });

  it('should return empty object when pivot event (object payload) is passed for chart widget', () => {
    const pivotEvent: PivotTableWidgetDrilldownSelectionsChangedEvent = {
      type: 'drilldownSelections/changed',
      payload: {
        target: { dataOptionName: 'rows', dataOptionIndex: 0 },
        selections: [
          {
            points: [{ categoryValue: 'Male' }],
            nextDimension: ageRange,
          },
        ],
      },
    };

    const delta = widgetChangeEventToDelta(pivotEvent, chartWidgetProps);

    expect(delta).toEqual({});
  });

  it('should reduce title/changed event to delta for chart widget', () => {
    const event: WidgetTitleChangedEvent = {
      type: 'title/changed',
      payload: { title: 'New Chart Title' },
    };

    const delta = widgetChangeEventToDelta(event, chartWidgetProps);

    expect(delta).toEqual({ title: 'New Chart Title' });
  });

  it('should reduce title/changed event to delta for pivot widget', () => {
    const event: WidgetTitleChangedEvent = {
      type: 'title/changed',
      payload: { title: 'New Pivot Title' },
    };

    const delta = widgetChangeEventToDelta(event, pivotWidgetProps);

    expect(delta).toEqual({ title: 'New Pivot Title' });
  });

  it('should return empty object for TextWidget (no drilldown support)', () => {
    const textWidgetProps: WidgetProps = {
      id: 'text-1',
      widgetType: 'text',
      styleOptions: {
        html: '<p>Test</p>',
        vAlign: 'valign-middle',
        bgColor: '#fff',
      },
    };

    const event: ChartWidgetDrilldownSelectionsChangedEvent = {
      type: 'drilldownSelections/changed',
      payload: [],
    };

    const delta = widgetChangeEventToDelta(event, textWidgetProps);

    expect(delta).toEqual({});
  });

  // Cast rationale: a minimal filter-widget fixture — only the fields the reducer
  // reads (widgetType/attribute) are set, so a double cast stands in for the full
  // FilterWidgetProps shape in this unit test.
  const filterWidgetProps = {
    id: 'filter-1',
    widgetType: 'filter',
    attribute: DM.Commerce.Gender,
  } as unknown as WidgetProps;

  it('should return an empty delta for a filterDisabled/changed event (the flag is the filter’s)', () => {
    const delta = widgetChangeEventToDelta(
      { type: 'filterDisabled/changed', payload: { disabled: true, index: 0 } },
      filterWidgetProps,
    );

    expect(delta).toEqual({});
  });

  it('should return an empty delta for a filter/changed event (state lives in common filters)', () => {
    const event: FilterWidgetFilterChangedEvent = {
      type: 'filter/changed',
      payload: { filter: null },
    };

    const delta = widgetChangeEventToDelta(event, filterWidgetProps);

    expect(delta).toEqual({});
  });

  it('should swap the attribute for a dateLevel/changed event on a filter widget', () => {
    const newAttribute = DM.Commerce.Date.Months;
    const event: FilterWidgetDateLevelChangedEvent = {
      type: 'dateLevel/changed',
      payload: { attribute: newAttribute },
    };

    const delta = widgetChangeEventToDelta(event, filterWidgetProps);

    // A widget without `dimensions` gets the list of its one dimension, re-levelled.
    expect(delta).toEqual({
      attribute: newAttribute,
      dimensions: [expect.objectContaining({ attribute: newAttribute })],
    });
  });

  describe('dateLevel/changed on a widget with several dimensions', () => {
    const country = createAttribute({
      name: 'Country',
      type: 'text-attribute',
      expression: '[Country.Country]',
    });
    const twoDimensionWidget = {
      id: 'filter-2',
      widgetType: 'filter',
      attribute: country,
      dimensions: [{ attribute: country }, { attribute: DM.Commerce.Date.Years }],
    } as unknown as WidgetProps;

    it('re-levels the dimension the event names and leaves the first one as it was', () => {
      const event: FilterWidgetDateLevelChangedEvent = {
        type: 'dateLevel/changed',
        payload: { attribute: DM.Commerce.Date.Months, index: 1 },
      };

      const delta = widgetChangeEventToDelta(event, twoDimensionWidget) as {
        attribute: unknown;
        dimensions: Array<{ attribute: unknown }>;
      };

      expect(delta.dimensions[1].attribute).toBe(DM.Commerce.Date.Months);
      expect(delta.dimensions[0].attribute).toBe(country);
      expect(delta.attribute).toBe(country);
    });

    it('mirrors a re-levelled first dimension onto the widget attribute', () => {
      const dateFirst = {
        ...twoDimensionWidget,
        attribute: DM.Commerce.Date.Years,
        dimensions: [{ attribute: DM.Commerce.Date.Years }, { attribute: country }],
      } as unknown as WidgetProps;
      const event: FilterWidgetDateLevelChangedEvent = {
        type: 'dateLevel/changed',
        payload: { attribute: DM.Commerce.Date.Months, index: 0 },
      };

      const delta = widgetChangeEventToDelta(event, dateFirst) as {
        attribute: unknown;
        dimensions: Array<{ attribute: unknown }>;
      };

      expect(delta.dimensions[0].attribute).toBe(DM.Commerce.Date.Months);
      expect(delta.attribute).toBe(DM.Commerce.Date.Months);
    });
  });

  it('should ignore a dateLevel/changed event for a non-filter widget', () => {
    const event: FilterWidgetDateLevelChangedEvent = {
      type: 'dateLevel/changed',
      payload: { attribute: DM.Commerce.Date.Months },
    };

    const delta = widgetChangeEventToDelta(event, chartWidgetProps);

    expect(delta).toEqual({});
  });
});
