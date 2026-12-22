import { type Attribute, createAttribute, type Filter, filterFactory } from '@sisense/sdk-data';
import { describe, expect, it } from 'vitest';

import * as DM from '@/__test-helpers__/sample-ecommerce';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';

import { withExcludedDateLevels } from './filter-widget-date-levels.js';

const textAttr = createAttribute({
  name: 'Country',
  expression: '[Country.Country]',
  type: 'text',
});

// The runtime guard only checks `widgetType === 'filter'`, so a minimal shape is enough.
const filterWidget = (attribute: Attribute, filter?: Filter): WidgetProps => ({
  id: 'filter-widget',
  widgetType: 'filter',
  attribute,
  filter,
});

describe('withExcludedDateLevels', () => {
  // A widget without `dimensions` gets the list, as every consumer reads it: one shape.
  it('passes non-filter widgets through unchanged', () => {
    const widget = { widgetType: 'chart' } as unknown as WidgetProps;
    expect(withExcludedDateLevels([])(widget)).toBe(widget);
  });

  it('leaves a FilterWidget untouched when there are no active filters', () => {
    const widget = filterWidget(DM.Commerce.Date.Years);
    expect(withExcludedDateLevels([])(widget)).toBe(widget);
  });

  it('excludes granularities claimed by other date-level filters on the same dimension', () => {
    const yearsFilter = filterFactory.members(DM.Commerce.Date.Years, []);
    const monthsFilter = filterFactory.members(DM.Commerce.Date.Months, []);
    // No linked `widget.filter` — both active levels are someone else's, including Years
    // even though it matches the widget attribute (a new List must not sit on Condition's grain).
    const widget = filterWidget(DM.Commerce.Date.Years);

    const result = withExcludedDateLevels([yearsFilter, monthsFilter])(widget);

    expect(result).not.toBe(widget);
    expect(result).toMatchObject({ dimensions: [{ excludedDateLevels: ['Years', 'Months'] }] });
  });

  // An empty Calendar has no dashboard filter, yet it owns Days.
  it('excludes the level of another FilterWidget that has no linked filter', () => {
    const calendar: WidgetProps = { ...filterWidget(DM.Commerce.Date.Days), id: 'calendar' };
    const widget = filterWidget(DM.Commerce.Date.Years);

    const result = withExcludedDateLevels([], [calendar, widget])(widget);

    expect(result).toMatchObject({ dimensions: [{ excludedDateLevels: ['Days'] }] });
  });

  it('claims the linked filter level, not a stale attribute level, of another FilterWidget', () => {
    const monthsFilter = filterFactory.members(DM.Commerce.Date.Months, []);
    // The host moved the linked filter to Months but has not updated the attribute yet.
    const relevelled: WidgetProps = {
      ...filterWidget(DM.Commerce.Date.Days, monthsFilter),
      id: 'relevelled',
    };
    const widget = filterWidget(DM.Commerce.Date.Years);

    const result = withExcludedDateLevels([monthsFilter], [relevelled, widget])(widget);

    expect(result).toMatchObject({ dimensions: [{ excludedDateLevels: ['Months'] }] });
  });

  it('ignores FilterWidgets on another dimension and the widget itself', () => {
    const otherDim: WidgetProps = { ...filterWidget(textAttr), id: 'country' };
    const widget = filterWidget(DM.Commerce.Date.Years);

    expect(withExcludedDateLevels([], [otherDim, widget])(widget)).toBe(widget);
  });

  it('does not exclude the granularity of the widget’s own linked filter', () => {
    const yearsFilter = filterFactory.members(DM.Commerce.Date.Years, []);
    const monthsFilter = filterFactory.members(DM.Commerce.Date.Months, []);
    const widget = filterWidget(DM.Commerce.Date.Years, yearsFilter);

    const result = withExcludedDateLevels([yearsFilter, monthsFilter])(widget);

    expect(result).toMatchObject({ dimensions: [{ excludedDateLevels: ['Months'] }] });
  });

  it('leaves the widget untouched when the only level filter is its own', () => {
    const yearsFilter = filterFactory.members(DM.Commerce.Date.Years, []);
    const widget = filterWidget(DM.Commerce.Date.Years, yearsFilter);

    expect(withExcludedDateLevels([yearsFilter])(widget)).toBe(widget);
  });

  it('ignores level filters belonging to a different dimension', () => {
    const monthsFilter = filterFactory.members(DM.Commerce.Date.Months, []);
    const widget = filterWidget(textAttr);

    expect(withExcludedDateLevels([monthsFilter])(widget)).toBe(widget);
  });
});
