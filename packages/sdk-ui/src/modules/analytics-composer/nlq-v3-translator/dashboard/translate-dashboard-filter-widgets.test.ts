import { createAttribute, type Filter, filterFactory, getFiltersArray } from '@sisense/sdk-data';

import { DATA_SOURCE_DASHBOARD_REGISTRY } from '@/__mocks__/nlq-v3-translator/data-source-dashboard-registry.js';
import { DATA_SOURCE_WIDGET_REGISTRY } from '@/__mocks__/nlq-v3-translator/data-source-widget-registry.js';
import { resolveFilterWidgetFilter } from '@/domains/dashboarding/common-filters/filter-widget-connector.js';
import type { DashboardProps } from '@/domains/dashboarding/types.js';

import { getSuccessData } from '../shared/utils/translation-helpers.js';
import type { DashboardJSON } from '../types.js';
import { translateWidgetFromJSON } from '../widget/translate-widget-from-json.js';
import { translateWidgetToJSON } from '../widget/translate-widget-to-json.js';
import { translateDashboardFromJSON } from './translate-dashboard-from-json.js';
import {
  translateDashboardToJSON,
  translateDashboardToPartialJSON,
} from './translate-dashboard-to-json.js';

const ECOMMERCE_DASHBOARDS = DATA_SOURCE_DASHBOARD_REGISTRY['Sample ECommerce'];

describe('demo dashboards from saved Fusion features', () => {
  it.each(['Filter Widgets', 'Multi-Dimension Filter Widget', 'Saved Dashboard Features'])(
    '%s translates to props and back to the same JSON',
    (name) => {
      const input = ECOMMERCE_DASHBOARDS[name];

      const props = getSuccessData(translateDashboardFromJSON(input));
      const json = getSuccessData(translateDashboardToJSON(props));

      expect(json).toEqual(input.data);
    },
  );

  it('gives the filter widgets their props, and the selection stays in the dashboard filters', () => {
    const props = getSuccessData(
      translateDashboardFromJSON(ECOMMERCE_DASHBOARDS['Filter Widgets']),
    );

    const filterWidgets = props.widgets.filter((widget) => widget.widgetType === 'filter');
    expect(filterWidgets.map((widget) => widget.id)).toEqual([
      'fw-gender',
      'fw-age-range',
      'fw-years',
      'fw-brand-rank',
      'fw-time-frame',
      'fw-condition',
    ]);
    expect(filterWidgets.every((widget) => !('filter' in widget))).toBe(true);
    expect(Array.isArray(props.filters) && props.filters).toHaveLength(2);
  });
});

describe('the filter widget example', () => {
  it('translates to props and back to the same JSON', () => {
    const input = DATA_SOURCE_WIDGET_REGISTRY['Sample ECommerce']['Filter Widget (Rank)'];

    const props = getSuccessData(translateWidgetFromJSON(input));

    expect(getSuccessData(translateWidgetToJSON(props))).toEqual(input.data);
  });
});

describe('filter widget links', () => {
  const context = ECOMMERCE_DASHBOARDS['Filter Widgets'].context;
  const condition = createAttribute({
    name: 'Condition',
    type: 'text-attribute',
    expression: '[Commerce.Condition]',
  });

  /**
   * A Condition filter widget linked to a members filter on its attribute: a filter the widget
   * could not adopt by attribute (`isReadableAdoption`), so only the link finds it.
   */
  const linkedDashboard = (): DashboardProps => ({
    widgets: [
      {
        widgetType: 'filter',
        id: 'fw-condition',
        attribute: condition,
        filterType: 'condition',
      },
    ],
    filters: [
      filterFactory.members(
        createAttribute({
          name: 'Gender',
          type: 'text-attribute',
          expression: '[Commerce.Gender]',
        }),
        ['Female'],
        { guid: 'gender-guid' },
      ),
      filterFactory.members(condition, ['Used'], { guid: 'condition-guid' }),
    ],
    widgetsOptions: {
      'fw-condition': { filterWidgetOptions: { filterId: 'condition-guid' } },
    },
  });

  it('writes the link as the index of the linked filter in the JSON', () => {
    const json = getSuccessData(translateDashboardToJSON(linkedDashboard()));

    expect(json.widgetsOptions?.['fw-condition'].filterWidgetOptions).toEqual({
      filterIndexes: [1],
    });
  });

  it('reads the link back to a filter matching by attribute would not find', () => {
    const json = getSuccessData(translateDashboardToJSON(linkedDashboard()));
    const props = getSuccessData(translateDashboardFromJSON({ data: json, context }));

    const filters = props.filters as Filter[];
    const link = props.widgetsOptions?.['fw-condition'].filterWidgetOptions;
    const resolve = (withLink: typeof link) =>
      resolveFilterWidgetFilter(filters, condition, withLink, { filterType: 'condition' }).filter;

    expect(link?.filterId).toBe(filters[1].config.guid);
    expect(resolve(link)?.jaql().jaql.filter).toMatchObject({ members: ['Used'] });
    expect(resolve(undefined)).toBeNull();
  });

  it('indexes the kept filters when a filter before the linked one is left out', () => {
    const props = linkedDashboard();
    const broken = filterFactory.members(
      createAttribute({ name: 'Age', type: 'text-attribute', expression: '[Commerce.Age]' }),
      ['65+'],
      { guid: 'broken-guid' },
    );
    broken.composeCode = undefined;
    props.filters = [broken, ...(props.filters as Filter[])];

    const partial = translateDashboardToPartialJSON(props);

    expect(partial.untranslatedFilters).toHaveLength(1);
    expect(partial.data.widgetsOptions?.['fw-condition'].filterWidgetOptions).toEqual({
      filterIndexes: [1],
    });
  });

  it("writes and reads each dimension's link, keeping an unlinked one as null", () => {
    const props = linkedDashboard();
    props.widgetsOptions = {
      'fw-condition': {
        filterWidgetOptions: {
          filterId: 'gender-guid',
          filterIds: ['gender-guid', null, 'condition-guid'],
        },
      },
    };

    const json = getSuccessData(translateDashboardToJSON(props));
    const back = getSuccessData(translateDashboardFromJSON({ data: json, context }));

    expect(json.widgetsOptions?.['fw-condition'].filterWidgetOptions).toEqual({
      filterIndexes: [0, null, 1],
    });
    const filters = back.filters as Filter[];
    expect(back.widgetsOptions?.['fw-condition'].filterWidgetOptions).toEqual({
      filterId: filters[0].config.guid,
      filterIds: [filters[0].config.guid, null, filters[1].config.guid],
    });
  });

  it('reads a link to an entry the merge dropped as no link', () => {
    const json: DashboardJSON = {
      widgets: [{ widgetType: 'filter', id: 'fw-condition', attribute: 'DM.Commerce.Condition' }],
      filters: [
        { function: 'filterFactory.members', args: ['DM.Commerce.Condition', ['New']] },
        { function: 'filterFactory.members', args: ['DM.Commerce.Condition', ['Used']] },
      ],
      widgetsOptions: {
        'fw-condition': { filterWidgetOptions: { filterIndexes: [0] } },
        'fw-other': { filterWidgetOptions: { filterIndexes: [1] } },
      },
    };

    const props = getSuccessData(translateDashboardFromJSON({ data: json, context }));

    const filters = props.filters as Filter[];
    expect(filters).toHaveLength(1);
    expect(props.widgetsOptions?.['fw-condition'].filterWidgetOptions).toBeUndefined();
    expect(props.widgetsOptions?.['fw-other'].filterWidgetOptions?.filterId).toBe(
      filters[0].config.guid,
    );
  });

  it('reads a link to a filter that sits beside combined relations', () => {
    const json: DashboardJSON = {
      widgets: [{ widgetType: 'filter', id: 'fw-condition', attribute: 'DM.Commerce.Condition' }],
      filters: [
        {
          function: 'filterFactory.logic.or',
          args: [
            { function: 'filterFactory.members', args: ['DM.Commerce.Gender', ['Male']] },
            { function: 'filterFactory.members', args: ['DM.Commerce.Age Range', ['25-34']] },
          ],
        },
        { function: 'filterFactory.members', args: ['DM.Commerce.Condition', ['Used']] },
      ],
      widgetsOptions: { 'fw-condition': { filterWidgetOptions: { filterIndexes: [1] } } },
    };

    const props = getSuccessData(translateDashboardFromJSON({ data: json, context }));

    const link = props.widgetsOptions?.['fw-condition'].filterWidgetOptions;
    const { filter } = resolveFilterWidgetFilter(getFiltersArray(props.filters), condition, link, {
      filterType: 'members',
    });
    expect(link?.filterId).toBeTruthy();
    expect(filter?.config.guid).toBe(link?.filterId);
  });

  it.each<[string, unknown, string]>([
    ['widget options that are not an object', null, 'widgetsOptions'],
    [
      'a widget entry that is not an object',
      { 'fw-condition': null },
      'widgetsOptions.fw-condition',
    ],
  ])('returns an error for %s', (_name, widgetsOptions, path) => {
    const json = {
      widgets: [{ widgetType: 'filter', id: 'fw-condition', attribute: 'DM.Commerce.Condition' }],
      widgetsOptions,
    } as unknown as DashboardJSON;

    const result = translateDashboardFromJSON({ data: json, context });

    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.errors.map((error) => error.path)).toContain(path);
  });

  it('leaves the link out when it names a filter the JSON does not hold', () => {
    const props = linkedDashboard();
    props.widgetsOptions = { 'fw-condition': { filterWidgetOptions: { filterId: 'gone' } } };

    const json = getSuccessData(translateDashboardToJSON(props));

    expect(json.widgetsOptions?.['fw-condition']).toBeUndefined();
  });
});

describe('a restricted filter widget', () => {
  const context = ECOMMERCE_DASHBOARDS['Filter Widgets'].context;
  const gender = createAttribute({
    name: 'Gender',
    type: 'text-attribute',
    expression: '[Commerce.Gender]',
  });
  const restriction = filterFactory.members(gender, ['Male', 'Female']);

  it('round-trips an exclude selection that carries the restriction as its background filter', () => {
    const props: DashboardProps = {
      defaultDataSource: 'Sample ECommerce',
      widgets: [
        {
          widgetType: 'filter',
          id: 'fw-gender',
          attribute: gender,
          dimensionFilters: [restriction],
          parentFilters: [restriction],
        },
      ],
      filters: [
        filterFactory.members(gender, ['Unspecified'], {
          excludeMembers: true,
          backgroundFilter: restriction,
        }),
      ],
    };

    const json = getSuccessData(translateDashboardToJSON(props));
    const back = getSuccessData(translateDashboardFromJSON({ data: json, context }));

    const [filter] = back.filters as Filter[];
    expect(() => filter.jaql()).not.toThrow();
    // The widget gains the context's data source on read; the filters must come back the same.
    expect(getSuccessData(translateDashboardToJSON(back)).filters).toEqual(json.filters);
  });

  it('writes the parent filters as its restriction when it has no dimension filters', () => {
    const json = getSuccessData(
      translateWidgetToJSON({
        widgetType: 'filter',
        id: 'fw-gender',
        attribute: gender,
        parentFilters: [filterFactory.members(gender, ['Male'])],
      }),
    );

    expect(json).toMatchObject({
      filters: [{ function: 'filterFactory.members', args: ['DM.Commerce.Gender', ['Male']] }],
    });
  });
});

describe('filter widget link shape', () => {
  const context = ECOMMERCE_DASHBOARDS['Filter Widgets'].context;

  it.each<[string, unknown, string]>([
    ['links that are not a list', { filterIndexes: 1 }, 'filterIndexes'],
    ['an index past the last filter', { filterIndexes: [3] }, 'filterIndexes[0]'],
    ['a fraction', { filterIndexes: [0.5] }, 'filterIndexes[0]'],
    ['a string', { filterIndexes: ['0'] }, 'filterIndexes[0]'],
    ['a negative index', { filterIndexes: [null, -1] }, 'filterIndexes[1]'],
  ])('returns an error for %s', (_name, filterWidgetOptions, path) => {
    const json = {
      widgets: [{ widgetType: 'filter', id: 'fw-condition', attribute: 'DM.Commerce.Condition' }],
      filters: [
        { function: 'filterFactory.members', args: ['DM.Commerce.Condition', ['New']] },
        { function: 'filterFactory.members', args: ['DM.Commerce.Gender', ['Male']] },
      ],
      widgetsOptions: { 'fw-condition': { filterWidgetOptions } },
    } as unknown as DashboardJSON;

    const result = translateDashboardFromJSON({ data: json, context });

    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.errors.map((error) => error.path)).toContain(
      `widgetsOptions.fw-condition.filterWidgetOptions.${path}`,
    );
  });
});
