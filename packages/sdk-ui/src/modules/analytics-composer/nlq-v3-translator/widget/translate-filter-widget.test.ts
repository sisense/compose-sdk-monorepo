import { createAttribute, filterFactory, measureFactory } from '@sisense/sdk-data';

import type { WidgetDto } from '@/domains/widgets/components/widget-by-id/types.js';
import type { WidgetProps } from '@/domains/widgets/components/widget/types.js';
import {
  fromWidgetDto,
  toCommonWidgetProps,
} from '@/domains/widgets/widget-model/widget-model-translator/widget-model-translator.js';

import {
  MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
  MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
} from '../../__mocks__/mock-data-sources.js';
import { getSuccessData } from '../shared/utils/translation-helpers.js';
import type { WidgetJSON } from '../types.js';
import { translateWidgetFromJSON } from './translate-widget-from-json.js';
import { translateWidgetToJSON } from './translate-widget-to-json.js';

type FilterWidgetJSON = Extract<WidgetJSON, { widgetType: 'filter' }>;
type FilterWidgetProps = Extract<WidgetProps, { widgetType: 'filter' }>;

const context = {
  dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
  tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
};

const fromJSON = (json: FilterWidgetJSON) => translateWidgetFromJSON({ data: json, context });

/** JSON → props → JSON. */
const roundTrip = (json: FilterWidgetJSON) => {
  const props = getSuccessData(fromJSON(json));
  return getSuccessData(translateWidgetToJSON(props));
};

/** A filter widget as Fusion saves it: one members picker on `[Commerce.Gender]`. */
const savedFilterWidgetDto = (overrides: Partial<WidgetDto> = {}): WidgetDto => ({
  oid: 'fw-gender',
  title: 'CHOOSE A GENDER',
  desc: null,
  type: 'filter',
  subtype: 'filter',
  datasource: {
    title: 'Sample ECommerce',
    id: 'localhost_aSampleIAAaECommerce',
    address: 'LocalHost',
    database: 'aSampleIAAaECommerce',
  },
  metadata: {
    panels: [
      {
        name: 'dimension',
        items: [
          {
            jaql: {
              table: 'Commerce',
              column: 'Gender',
              dim: '[Commerce.Gender]',
              datatype: 'text',
              title: 'CHOOSE A GENDER',
            },
          },
        ],
      },
    ],
  },
  style: { filterType: 'list', allowMultiselect: false },
  ...overrides,
});

describe('translateWidgetToJSON — filter widget', () => {
  it('translates a filter widget loaded from a saved dashboard', () => {
    const props = {
      ...toCommonWidgetProps(fromWidgetDto(savedFilterWidgetDto())),
      id: 'fw-gender',
    } as FilterWidgetProps;

    const result = translateWidgetToJSON(props);

    expect(result.success).toBe(true);
    // A saved widget is read as the list of its one dimension, its header setting off.
    expect(getSuccessData(result)).toMatchObject({
      widgetType: 'filter',
      id: 'fw-gender',
      title: 'CHOOSE A GENDER',
      dimensions: [
        { attribute: 'DM.Commerce.Gender', filterType: 'members', isMultiselect: false },
      ],
      showTitleInViewMode: false,
      dataSource: 'Sample ECommerce',
    });
  });

  it('writes the settings only, never the selection or the callbacks', () => {
    const attribute = createAttribute({
      name: 'Gender',
      type: 'text-attribute',
      expression: '[Commerce.Gender]',
    });
    const props: FilterWidgetProps = {
      widgetType: 'filter',
      id: 'fw-1',
      attribute,
      filter: filterFactory.members(attribute, ['Female']),
      onChange: () => {},
    };

    expect(getSuccessData(translateWidgetToJSON(props))).toEqual({
      widgetType: 'filter',
      id: 'fw-1',
      attribute: 'DM.Commerce.Gender',
    });
  });

  it('writes the dimension filters as filters, and not the parent filters', () => {
    const condition = createAttribute({
      name: 'Condition',
      type: 'text-attribute',
      expression: '[Commerce.Condition]',
    });
    const dimensionFilter = filterFactory.members(condition, ['New']);
    const props: FilterWidgetProps = {
      widgetType: 'filter',
      id: 'fw-1',
      attribute: createAttribute({
        name: 'Gender',
        type: 'text-attribute',
        expression: '[Commerce.Gender]',
      }),
      dimensionFilters: [dimensionFilter],
      parentFilters: [dimensionFilter, filterFactory.members(condition, ['Used'])],
    };

    const json = getSuccessData(translateWidgetToJSON(props)) as FilterWidgetJSON;

    expect(json.filters).toEqual([
      { function: 'filterFactory.members', args: ['DM.Commerce.Condition', ['New']] },
    ]);
  });

  it('refuses an attribute it cannot name, with the path to it', () => {
    const props: FilterWidgetProps = {
      widgetType: 'filter',
      id: 'fw-1',
      attribute: createAttribute({ name: '', expression: '', type: 'text-attribute' }),
    };

    const result = translateWidgetToJSON(props);

    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.errors[0].path).toBe('attribute.dimensions[0]');
  });
});

describe('translateWidgetFromJSON — filter widget', () => {
  it('reads the attribute and defaults the data source to the context', () => {
    const props = getSuccessData(
      fromJSON({ widgetType: 'filter', id: 'fw-1', attribute: 'DM.Commerce.Gender' }),
    ) as FilterWidgetProps;

    expect(props.widgetType).toBe('filter');
    expect(props.attribute.expression).toBe('[Commerce.Gender]');
    expect(props.dataSource).toMatchObject({ title: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE.title });
  });

  it('gives the filters as both dimension and parent filters', () => {
    const props = getSuccessData(
      fromJSON({
        widgetType: 'filter',
        id: 'fw-1',
        attribute: 'DM.Commerce.Gender',
        filters: [{ function: 'filterFactory.members', args: ['DM.Commerce.Condition', ['New']] }],
      }),
    ) as FilterWidgetProps;

    expect(props.dimensionFilters).toHaveLength(1);
    expect(props.parentFilters).toEqual(props.dimensionFilters);
    expect(props.parentFilters).not.toBe(props.dimensionFilters);
  });

  it('refuses a filter widget without an attribute', () => {
    const result = fromJSON({ widgetType: 'filter', id: 'fw-1' } as unknown as FilterWidgetJSON);

    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.errors[0].path).toBe('attribute');
  });

  it('refuses an unknown attribute and names the dimension it sits in', () => {
    const result = fromJSON({
      widgetType: 'filter',
      id: 'fw-1',
      attribute: 'DM.Commerce.Gender',
      dimensions: [{ attribute: 'DM.Commerce.Gender' }, { attribute: 'DM.Commerce.Nope' }],
    });

    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.errors[0].path).toMatch(/^dimensions\[1\]\.attribute/);
  });
});

describe('filter widget round trip', () => {
  it.each<[string, FilterWidgetJSON]>([
    [
      'members, single select, with its own filters',
      {
        widgetType: 'filter',
        id: 'fw-members',
        title: 'Gender',
        attribute: 'DM.Commerce.Gender',
        filterType: 'members',
        isMultiselect: false,
        dataSource: 'Sample ECommerce',
        filters: [{ function: 'filterFactory.members', args: ['DM.Commerce.Condition', ['New']] }],
        styleOptions: { border: true, control: { size: 'm' } },
        config: { header: { menu: { enabled: false } } },
      },
    ],
    [
      'Time Frame drawn as chips',
      {
        widgetType: 'filter',
        id: 'fw-period',
        dataSource: 'Sample ECommerce',
        attribute: 'DM.Commerce.Date.Months',
        filterType: 'period',
        timeFrames: ['last:7:Day', 'this:1:Month'],
        showAsChips: true,
      },
    ],
    [
      'rank by a measure',
      {
        widgetType: 'filter',
        id: 'fw-rank',
        dataSource: 'Sample ECommerce',
        attribute: 'DM.Brand.Brand',
        filterType: 'rank',
        rankBy: { function: 'measureFactory.sum', args: ['DM.Commerce.Revenue', 'Total Revenue'] },
      },
    ],
    [
      'several dimensions with labels',
      {
        widgetType: 'filter',
        id: 'fw-multi',
        dataSource: 'Sample ECommerce',
        title: 'Filters',
        showTitleInViewMode: true,
        dimensions: [
          { attribute: 'DM.Commerce.Gender', label: 'Gender', filterType: 'chips' },
          { attribute: 'DM.Commerce.Age Range', filterType: 'members', isMultiselect: true },
          { attribute: 'DM.Commerce.Date.Years', filterType: 'calendar' },
        ],
      },
    ],
  ])('%s', (_name, json) => {
    expect(roundTrip(json)).toEqual(json);
  });

  it('carries rankBy as a measure through the props', () => {
    const props = getSuccessData(
      fromJSON({
        widgetType: 'filter',
        id: 'fw-rank',
        attribute: 'DM.Brand.Brand',
        filterType: 'rank',
        rankBy: { function: 'measureFactory.sum', args: ['DM.Commerce.Revenue', 'Total Revenue'] },
      }),
    ) as FilterWidgetProps;

    const expected = measureFactory.sum(
      createAttribute({
        name: 'Revenue',
        type: 'numeric-attribute',
        expression: '[Commerce.Revenue]',
      }),
      'Total Revenue',
    );
    expect(props.rankBy?.name).toBe(expected.name);
  });
});

describe('filter widget JSON shape', () => {
  it.each<[string, object, string]>([
    [
      'dimensions that are not a list',
      { dimensions: { attribute: 'DM.Commerce.Gender' } },
      'dimensions',
    ],
    ['a dimension that is not an object', { dimensions: [null] }, 'dimensions[0]'],
    [
      'an unknown filter type',
      { attribute: 'DM.Commerce.Gender', filterType: 'list' },
      'filterType',
    ],
    [
      'frames that are not a list',
      { attribute: 'DM.Commerce.Date.Months', timeFrames: 'thisYear' },
      'timeFrames',
    ],
    ['a misspelled key', { attribute: 'DM.Commerce.Gender', isMultiSelect: true }, 'isMultiSelect'],
    [
      'a flag that is not a boolean',
      { attribute: 'DM.Commerce.Gender', showAsChips: 'yes' },
      'showAsChips',
    ],
    ['filters that are not a list', { attribute: 'DM.Commerce.Gender', filters: {} }, 'filters'],
  ])('returns an error for %s', (_name, fields, path) => {
    const result = fromJSON({
      widgetType: 'filter',
      id: 'fw-1',
      ...fields,
    });

    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.errors.map((error) => error.path)).toContain(path);
  });

  it('reads a widget given by dimensions alone, taking the top level from the first', () => {
    const props = getSuccessData(
      fromJSON({
        widgetType: 'filter',
        id: 'fw-row',
        dimensions: [
          { attribute: 'DM.Commerce.Gender', filterType: 'chips' },
          { attribute: 'DM.Commerce.Age Range' },
        ],
      }),
    ) as FilterWidgetProps;

    expect(props.attribute.expression).toBe('[Commerce.Gender]');
    expect(props.filterType).toBe('chips');
    expect(props.dimensions).toHaveLength(2);
  });

  it('does not read the top-level settings of a widget with dimensions', () => {
    const result = fromJSON({
      widgetType: 'filter',
      id: 'fw-row',
      attribute: 'DM.Commerce.Nope',
      dimensions: [{ attribute: 'DM.Commerce.Gender' }],
    });

    expect(result.success).toBe(true);
  });
});

describe('filter widget error branches', () => {
  it('refuses filters combined into relations', () => {
    const result = fromJSON({
      widgetType: 'filter',
      id: 'fw-1',
      attribute: 'DM.Commerce.Gender',
      filters: [
        {
          function: 'filterFactory.logic.or',
          args: [
            { function: 'filterFactory.members', args: ['DM.Commerce.Condition', ['New']] },
            { function: 'filterFactory.members', args: ['DM.Commerce.Condition', ['Used']] },
          ],
        },
      ],
    });

    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.errors[0].path).toBe('filters');
  });

  it('points a bad filter at its own index, prefixed once', () => {
    const result = fromJSON({
      widgetType: 'filter',
      id: 'fw-1',
      attribute: 'DM.Commerce.Gender',
      filters: [{ function: 'filterFactory.nope', args: [] }],
    });

    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.errors[0].path).toMatch(/^filters\[0\]/);
  });

  it('names a rankBy or a dimension it cannot write', () => {
    const revenue = measureFactory.sum(
      createAttribute({
        name: 'Revenue',
        type: 'numeric-attribute',
        expression: '[Commerce.Revenue]',
      }),
    );
    revenue.composeCode = undefined;
    const unnamed = createAttribute({ name: '', expression: '', type: 'text-attribute' });

    const rankResult = translateWidgetToJSON({
      widgetType: 'filter',
      id: 'fw-rank',
      attribute: createAttribute({
        name: 'Brand',
        type: 'text-attribute',
        expression: '[Brand.Brand]',
      }),
      rankBy: revenue,
    });
    const dimensionResult = translateWidgetToJSON({
      widgetType: 'filter',
      id: 'fw-row',
      attribute: unnamed,
      dimensions: [{ attribute: unnamed }],
    });

    expect(rankResult.success).toBe(false);
    expect(dimensionResult.success).toBe(false);
    if (rankResult.success || dimensionResult.success) return;
    expect(rankResult.errors[0].path).toMatch(/^rankBy/);
    expect(dimensionResult.errors[0].path).toMatch(/^dimensions\[0\]\.attribute/);
  });
});
