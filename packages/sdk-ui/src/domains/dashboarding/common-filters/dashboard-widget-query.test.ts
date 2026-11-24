import { type Filter, filterFactory, isFilterRelations, measureFactory } from '@sisense/sdk-data';
import { describe, expect, it } from 'vitest';

import * as DM from '@/__test-helpers__/sample-ecommerce';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';
import {
  createTestWidgetRegistry,
  customWidgetProps,
  DEFAULT_PLUGIN,
  STATIC_PLUGIN,
} from '@/infra/plugins/__test-helpers__/widget-abilities-registry';

import { getDashboardWidgetQueryParams, withDashboardFilters } from './dashboard-widget-query.js';

const revenue = measureFactory.sum(DM.Commerce.Revenue);

const chart = (id: string, filters: Filter[] = []): WidgetProps => ({
  id,
  widgetType: 'chart',
  chartType: 'column',
  dataSource: DM.DataSource,
  dataOptions: {
    category: [DM.Commerce.AgeRange],
    value: [revenue],
  },
  filters,
});

const pivot: WidgetProps = {
  id: 'p1',
  widgetType: 'pivot',
  dataSource: DM.DataSource,
  dataOptions: {
    rows: [DM.Category.Category],
    columns: [DM.Commerce.Gender],
    values: [revenue],
  },
};

const genderFilter = filterFactory.members(DM.Commerce.Gender, ['Female']);
const ageRangeFilter = filterFactory.members(DM.Commerce.AgeRange, ['19-24']);
const conditionFilter = filterFactory.members(DM.Commerce.Condition, ['New']);

const filterNames = (filters: unknown) =>
  (filters as Filter[]).map((filter) => filter.attribute.name).sort();

describe('getDashboardWidgetQueryParams', () => {
  it("queries the dashboard's default data source when the widget has none", () => {
    const unsourced: WidgetProps = {
      id: 'c1',
      widgetType: 'chart',
      chartType: 'column',
      dataOptions: { category: [DM.Commerce.AgeRange], value: [revenue] },
    };
    const { query } = getDashboardWidgetQueryParams(
      { widgets: [unsourced], defaultDataSource: DM.DataSource },
      'c1',
    );

    expect(query?.dataSource).toEqual(DM.DataSource);
  });

  it('splits the dashboard filters against the undrilled query', () => {
    // Drilled from age range to gender: the query still groups by age range, so a dashboard gender
    // filter is a slice filter, not a highlight on a dimension the query does not have.
    const drilled: WidgetProps = {
      id: 'c1',
      widgetType: 'chart',
      chartType: 'column',
      dataSource: DM.DataSource,
      dataOptions: { category: [DM.Commerce.AgeRange], value: [revenue] },
      drilldownOptions: {
        drilldownPaths: [DM.Commerce.Gender],
        drilldownSelections: [
          { points: [{ categoryValue: '19-24' }], nextDimension: DM.Commerce.Gender },
        ],
      },
    };
    const { query } = getDashboardWidgetQueryParams(
      { widgets: [drilled], filters: [genderFilter] },
      'c1',
    );

    expect(query?.dimensions).toEqual([DM.Commerce.AgeRange]);
    expect(filterNames(query?.filters)).toEqual(['Gender']);
  });

  it("returns a chart's dimensions and measures", () => {
    const { query } = getDashboardWidgetQueryParams({ widgets: [chart('c1')] }, 'c1');

    expect(query?.dimensions).toEqual([DM.Commerce.AgeRange]);
    expect(query?.measures?.map((measure) => measure.name)).toEqual([revenue.name]);
    expect(query?.dataSource).toEqual(DM.DataSource);
  });

  it("merges the dashboard filters with the widget's own", () => {
    const { query } = getDashboardWidgetQueryParams(
      { widgets: [chart('c1', [conditionFilter])], filters: [genderFilter] },
      'c1',
    );

    expect(filterNames(query?.filters)).toEqual(['Condition', 'Gender']);
  });

  it('leaves out the dashboard filters the widget ignores', () => {
    const { query } = getDashboardWidgetQueryParams(
      {
        widgets: [chart('c1', [conditionFilter])],
        filters: [genderFilter],
        widgetsOptions: { c1: { filtersOptions: { ignoreFilters: { all: true } } } },
      },
      'c1',
    );

    expect(filterNames(query?.filters)).toEqual(['Condition']);
  });

  it('leaves out a disabled dashboard filter', () => {
    const disabled = filterFactory.members(DM.Commerce.Gender, ['Female'], {
      disabled: true,
    });
    const { query } = getDashboardWidgetQueryParams(
      { widgets: [chart('c1')], filters: [disabled] },
      'c1',
    );

    expect(query?.filters).toEqual([]);
  });

  it("leaves out a filter on the widget's own category, which only highlights", () => {
    const { query } = getDashboardWidgetQueryParams(
      { widgets: [chart('c1')], filters: [ageRangeFilter, genderFilter] },
      'c1',
    );

    expect(filterNames(query?.filters)).toEqual(['Gender']);
    expect(query?.highlights).toEqual([]);
  });

  it('applies that filter when the widget filters instead of highlighting', () => {
    const { query } = getDashboardWidgetQueryParams(
      {
        widgets: [chart('c1')],
        filters: [ageRangeFilter],
        widgetsOptions: { c1: { filtersOptions: { applyMode: 'filter' } } },
      },
      'c1',
    );

    expect(filterNames(query?.filters)).toEqual([DM.Commerce.AgeRange.name]);
  });

  it('keeps the relations among the dashboard filters', () => {
    const brandFilter = filterFactory.members(DM.Brand.Brand, ['Apple']);
    const { query } = getDashboardWidgetQueryParams(
      { widgets: [chart('c1')], filters: filterFactory.logic.or(genderFilter, brandFilter) },
      'c1',
    );

    expect(isFilterRelations(query?.filters)).toBe(true);
  });

  it('returns a pivot query for a pivot table', () => {
    const { pivotQuery, query } = getDashboardWidgetQueryParams(
      { widgets: [pivot], filters: [conditionFilter] },
      'p1',
    );

    expect(query).toBeUndefined();
    expect(pivotQuery?.rows).toEqual([
      expect.objectContaining({ attribute: DM.Category.Category }),
    ]);
    expect(pivotQuery?.columns).toEqual([
      expect.objectContaining({ attribute: DM.Commerce.Gender }),
    ]);
    expect(filterNames(pivotQuery?.filters)).toEqual(['Condition']);
  });

  it('throws for a widget that is not on the dashboard', () => {
    expect(() => getDashboardWidgetQueryParams({ widgets: [chart('c1')] }, 'missing')).toThrow(
      /missing/,
    );
  });

  it('throws for a widget with no query', () => {
    const text: WidgetProps = {
      id: 't1',
      widgetType: 'text',
      styleOptions: { html: '<p>Hi</p>', vAlign: 'valign-top', bgColor: '#fff' },
    };
    expect(() => getDashboardWidgetQueryParams({ widgets: [text] }, 't1')).toThrow(/t1/);
  });
});

describe('withDashboardFilters', () => {
  const gender = filterFactory.members(DM.Commerce.Gender, ['Female']);
  const pluginDataOptions = { category: [{ column: DM.Commerce.AgeRange }], value: [] };

  it('connects a registered plugin widget as the rendered dashboard does', () => {
    const plugin = customWidgetProps(DEFAULT_PLUGIN, { dataOptions: pluginDataOptions });

    const connected = withDashboardFilters(plugin, [gender], null, {}, createTestWidgetRegistry());

    expect('filters' in connected && connected.filters).toEqual([gender]);
  });

  it('leaves a widget without data as it is', () => {
    const plugin = customWidgetProps(STATIC_PLUGIN, { dataOptions: pluginDataOptions });

    expect(withDashboardFilters(plugin, [gender], null, {}, createTestWidgetRegistry())).toBe(
      plugin,
    );
  });
});
