import type { WidgetBrowserItemProps } from '../types';
import { extractWidgetBrowserFilterValues } from './extract-widget-browser-filter-values';
import {
  clearWidgetBrowserFilterCriteria,
  filterWidgetBrowserItems,
  getInitialWidgetBrowserFilterCriteria,
  hasClearableWidgetBrowserFilters,
  NO_FILTER_CRITERIA,
  type WidgetBrowserFilterCriteria,
} from './widget-browser-filter-criteria';

const widget = (
  id: string,
  extras: Partial<WidgetBrowserItemProps> & { chartType?: string } = {},
): WidgetBrowserItemProps =>
  // Only what the filters read is set: a test widget needs no data to be matched.
  ({ id, widgetType: 'chart', chartType: 'column', ...extras } as WidgetBrowserItemProps);

const SALES = widget('sales', {
  dashboardOid: 'd1',
  dashboardTitle: 'Revenue',
  author: 'Ada',
  chartType: 'line',
});
const COSTS = widget('costs', { dashboardOid: 'd2', dashboardTitle: 'Costs', author: 'Grace' });
const NOTES = widget('notes', { widgetType: 'text', dashboardTitle: 'Board' });
const ITEMS = [SALES, COSTS, NOTES];

const ids = (items: readonly WidgetBrowserItemProps[]) => items.map((item) => item.id);
const criteria = (picked: Partial<WidgetBrowserFilterCriteria>): WidgetBrowserFilterCriteria => ({
  ...NO_FILTER_CRITERIA,
  ...picked,
});

describe('filterWidgetBrowserItems', () => {
  it('lets every widget through while nothing is picked', () => {
    expect(filterWidgetBrowserItems(ITEMS, NO_FILTER_CRITERIA)).toBe(ITEMS);
  });

  it('keeps a widget that has any one of the values picked in a filter', () => {
    expect(ids(filterWidgetBrowserItems(ITEMS, criteria({ owner: ['Ada', 'Grace'] })))).toEqual([
      'sales',
      'costs',
    ]);
  });

  it('keeps only a widget that passes every filter', () => {
    const picked = criteria({ owner: ['Ada', 'Grace'], dashboard: ['d2'] });

    expect(ids(filterWidgetBrowserItems(ITEMS, picked))).toEqual(['costs']);
  });

  it('drops a widget that has no value for a filter with values picked', () => {
    expect(ids(filterWidgetBrowserItems(ITEMS, criteria({ owner: ['Ada'] })))).toEqual(['sales']);
  });

  it('knows a dashboard by its oid, and one without an oid by its title', () => {
    expect(ids(filterWidgetBrowserItems(ITEMS, criteria({ dashboard: ['d1', 'Board'] })))).toEqual([
      'sales',
      'notes',
    ]);
  });

  it('matches chart types on charts only', () => {
    expect(ids(filterWidgetBrowserItems(ITEMS, criteria({ chartType: ['line'] })))).toEqual([
      'sales',
    ]);
    expect(ids(filterWidgetBrowserItems(ITEMS, criteria({ widgetType: ['text'] })))).toEqual([
      'notes',
    ]);
  });
});

describe('extractWidgetBrowserFilterValues', () => {
  const labels = {
    widgetType: (type: string) => `type:${type}`,
    chartType: (type: string) => `chart:${type}`,
  };

  it('offers each value once, sorted by label, dashboards by their titles', () => {
    const values = extractWidgetBrowserFilterValues([...ITEMS, SALES], labels);

    expect(values.dashboard).toEqual([
      { value: 'Board', label: 'Board' },
      { value: 'd2', label: 'Costs' },
      { value: 'd1', label: 'Revenue' },
    ]);
    expect(values.owner).toEqual([
      { value: 'Ada', label: 'Ada' },
      { value: 'Grace', label: 'Grace' },
    ]);
    expect(values.widgetType).toEqual([
      { value: 'chart', label: 'type:chart' },
      { value: 'text', label: 'type:text' },
    ]);
    expect(values.chartType).toEqual([
      { value: 'column', label: 'chart:column' },
      { value: 'line', label: 'chart:line' },
    ]);
  });

  it('offers no value a widget does not have', () => {
    expect(extractWidgetBrowserFilterValues([NOTES], labels).owner).toEqual([]);
    expect(extractWidgetBrowserFilterValues([NOTES], labels).chartType).toEqual([]);
  });
});

describe('filter set-up', () => {
  it("starts each filter on the host's starting values", () => {
    expect(
      getInitialWidgetBrowserFilterCriteria({
        owner: { defaultValue: ['Ada'] },
        widgetType: { defaultValue: ['chart'], disabled: true },
      }),
    ).toEqual(criteria({ owner: ['Ada'], widgetType: ['chart'] }));
    expect(getInitialWidgetBrowserFilterCriteria(undefined)).toEqual(NO_FILTER_CRITERIA);
  });

  it('drops starting chart types the starting widget types rule out, unless the host fixed them', () => {
    expect(
      getInitialWidgetBrowserFilterCriteria({
        widgetType: { defaultValue: ['text'] },
        chartType: { defaultValue: ['line'] },
      }),
    ).toEqual(criteria({ widgetType: ['text'] }));
    expect(
      getInitialWidgetBrowserFilterCriteria({
        widgetType: { defaultValue: ['text'] },
        chartType: { defaultValue: ['line'], disabled: true },
      }),
    ).toEqual(criteria({ widgetType: ['text'], chartType: ['line'] }));
  });

  it('clears only the filters the user can change', () => {
    const picked = criteria({ owner: ['Ada'], dashboard: ['d1'], dataSource: ['Sales'] });
    const filterOptions = { dashboard: { disabled: true }, dataSource: { hidden: true } };

    expect(clearWidgetBrowserFilterCriteria(picked, filterOptions)).toEqual(
      criteria({ dashboard: ['d1'], dataSource: ['Sales'] }),
    );
  });

  it('counts only a pick the user could clear as a filter that is on', () => {
    const filterOptions = { dashboard: { disabled: true } };

    expect(hasClearableWidgetBrowserFilters(criteria({ dashboard: ['d1'] }), filterOptions)).toBe(
      false,
    );
    expect(hasClearableWidgetBrowserFilters(criteria({ owner: ['Ada'] }), filterOptions)).toBe(
      true,
    );
    expect(hasClearableWidgetBrowserFilters(NO_FILTER_CRITERIA, undefined)).toBe(false);
  });
});
