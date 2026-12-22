import { filterFactory, measureFactory } from '@sisense/sdk-data';

import * as DM from '@/__test-helpers__/sample-ecommerce';

import type { WidgetBrowserItemProps } from '../types';
import { getWidgetQueryDefinitionInput } from './get-widget-query-definition-input';

describe('getWidgetQueryDefinitionInput', () => {
  it('maps chart data options to dimensions, measures and filters', () => {
    const filters = [] as const;
    const item: WidgetBrowserItemProps = {
      id: 'a',
      widgetType: 'chart',
      chartType: 'column',
      dataOptions: {
        category: [DM.Category.Category],
        value: [measureFactory.sum(DM.Commerce.Revenue)],
        breakBy: [],
      },
      filters: [...filters],
    };

    const query = getWidgetQueryDefinitionInput(item);

    expect(query?.dimensions).toHaveLength(1);
    expect(query?.measures).toHaveLength(1);
    expect(query?.filters).toEqual([]);
  });

  it('carries only the filters of the widget itself', () => {
    const ownFilter = filterFactory.members(DM.Category.Category, ['Bikes']);
    const item: WidgetBrowserItemProps = {
      id: 'a',
      widgetType: 'chart',
      chartType: 'column',
      dataOptions: {
        category: [DM.Category.Category],
        value: [measureFactory.sum(DM.Commerce.Revenue)],
        breakBy: [],
      },
      filters: [ownFilter],
      dashboardOid: 'dash-1',
      dashboardTitle: 'Sales',
    };

    expect(getWidgetQueryDefinitionInput(item)?.filters).toEqual([ownFilter]);
  });

  it('maps pivot rows and columns to dimensions and values to measures', () => {
    const item: WidgetBrowserItemProps = {
      id: 'p',
      widgetType: 'pivot',
      dataOptions: {
        rows: [DM.Category.Category],
        columns: [DM.Commerce.Gender],
        values: [measureFactory.sum(DM.Commerce.Revenue)],
      },
    };

    const query = getWidgetQueryDefinitionInput(item);

    expect(query?.dimensions).toHaveLength(2);
    expect(query?.measures).toHaveLength(1);
  });

  it('returns undefined for widgets without a query', () => {
    const item = {
      id: 't',
      widgetType: 'text',
      params: { html: '' },
    } as unknown as WidgetBrowserItemProps;
    expect(getWidgetQueryDefinitionInput(item)).toBeUndefined();
  });

  it('returns undefined instead of throwing for invalid data options', () => {
    const item = {
      id: 'bad',
      widgetType: 'chart',
      chartType: 'column',
      dataOptions: { nonsense: true },
    } as unknown as WidgetBrowserItemProps;
    expect(getWidgetQueryDefinitionInput(item)).toBeUndefined();
  });
});
