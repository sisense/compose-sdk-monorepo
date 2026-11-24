import type { WidgetMetadata } from '@/domains/widgets/widget-metadata/types.js';

import {
  MOCK_CUSTOM_WIDGET_METADATA,
  MOCK_CUSTOM_WIDGET_TYPE,
  MOCK_CUSTOM_WIDGET_VIEW,
} from '../../__mocks__/mock-custom-widget-metadata.js';
import {
  MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
  MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
} from '../../__mocks__/mock-data-sources.js';
import { asCustomWidgetProps } from '../__test-helpers__/custom-widget.js';
import { getErrors, getSuccessData } from '../shared/utils/translation-helpers.js';
import type { WidgetJSON } from '../types.js';
import { translateWidgetFromJSON } from './translate-widget-from-json.js';

const context = {
  dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
  tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
};

describe('translateWidgetFromJSON — missing or invalid widgetType', () => {
  it('returns error when widgetType is missing', () => {
    const result = translateWidgetFromJSON({
      data: {
        id: 'w-1',
        chartType: 'column',
        dataOptions: { category: [], value: [], breakBy: [] },
      } as unknown as WidgetJSON,
      context,
    });
    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.errors[0].path).toBe('widgetType');
    expect(getErrors(result)[0]).toMatch(/widgetType is required/i);
  });

  it('returns error for unknown widgetType', () => {
    const result = translateWidgetFromJSON({
      data: {
        widgetType: 'unknown',
        id: 'w-x',
      } as unknown as WidgetJSON,
      context,
    });
    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.errors[0].path).toBe('widgetType');
    expect(getErrors(result)[0]).toMatch(/Invalid widgetType/);
  });
});

describe('translateWidgetFromJSON — missing id', () => {
  it('returns error when chart widget has no id', () => {
    const result = translateWidgetFromJSON({
      data: {
        widgetType: 'chart',
        chartType: 'column',
        dataOptions: { category: [], value: [], breakBy: [] },
      } as unknown as WidgetJSON,
      context,
    });
    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.errors[0].path).toBe('id');
    expect(getErrors(result)[0]).toMatch(/id is required/i);
  });
});

describe('translateWidgetFromJSON — chart', () => {
  const chartWidgetJSON: Extract<WidgetJSON, { widgetType: 'chart' }> = {
    widgetType: 'chart',
    id: 'w-1',
    title: 'Revenue by Month',
    description: 'Monthly chart',
    chartType: 'column',
    dataOptions: {
      category: ['DM.Commerce.Date.Years'],
      value: [{ function: 'measureFactory.sum', args: ['DM.Commerce.Revenue', 'Total Revenue'] }],
      breakBy: [],
    },
  };

  it('returns widgetType chart and preserves title/description', () => {
    const result = translateWidgetFromJSON({ data: chartWidgetJSON, context });
    expect(result.success).toBe(true);
    const data = getSuccessData(result);
    expect(data.widgetType).toBe('chart');
    expect((data as { title?: string }).title).toBe('Revenue by Month');
    expect((data as { description?: string }).description).toBe('Monthly chart');
  });

  it('maps dataSet to dataSource and omits dataSet', () => {
    const result = translateWidgetFromJSON({ data: chartWidgetJSON, context });
    const data = getSuccessData(result);
    expect(data).toMatchObject({
      widgetType: 'chart',
      dataSource: expect.objectContaining({ title: 'Sample ECommerce', type: 'elasticube' }),
    });
    expect(data).not.toHaveProperty('dataSet');
  });

  it('uses dataSource from JSON when set', () => {
    const result = translateWidgetFromJSON({
      data: { ...chartWidgetJSON, dataSource: 'Other Cube' },
      context,
    });
    const data = getSuccessData(result);
    expect((data as { dataSource?: string }).dataSource).toBe('Other Cube');
  });

  it('maps config and highlightSelectionDisabled from JSON', () => {
    const result = translateWidgetFromJSON({
      data: {
        ...chartWidgetJSON,
        config: { actions: { downloadCsv: { enabled: true } } },
        highlightSelectionDisabled: true,
      },
      context,
    });
    const data = getSuccessData(result);
    expect((data as { config?: unknown }).config).toEqual({
      actions: { downloadCsv: { enabled: true } },
    });
    expect((data as { highlightSelectionDisabled?: boolean }).highlightSelectionDisabled).toBe(
      true,
    );
  });

  it('translates chart dataOptions correctly', () => {
    const result = translateWidgetFromJSON({ data: chartWidgetJSON, context });
    const data = getSuccessData(result);
    expect((data as { chartType?: string }).chartType).toBe('column');
    const dataOptions = (data as { dataOptions?: { category?: unknown[] } }).dataOptions;
    expect(dataOptions?.category).toHaveLength(1);
  });

  it('translates chart filters', () => {
    const withFilter: Extract<WidgetJSON, { widgetType: 'chart' }> = {
      ...chartWidgetJSON,
      filters: [
        {
          function: 'filterFactory.members',
          args: ['DM.Commerce.Date.Years', ['2013-01-01T00:00:00']],
        },
      ],
    };
    const result = translateWidgetFromJSON({ data: withFilter, context });
    expect(result.success).toBe(true);
    const data = getSuccessData(result);
    expect((data as { filters?: unknown[] }).filters).toHaveLength(1);
  });

  it('returns error for invalid chartType', () => {
    const invalid: Extract<WidgetJSON, { widgetType: 'chart' }> = {
      ...chartWidgetJSON,
      chartType: 'not-a-chart-type',
    };
    const result = translateWidgetFromJSON({ data: invalid, context });
    expect(result.success).toBe(false);
    expect(getErrors(result).length).toBeGreaterThan(0);
  });
});

describe('translateWidgetFromJSON — pivot', () => {
  const pivotTableWidgetJSON: Extract<WidgetJSON, { widgetType: 'pivot' }> = {
    widgetType: 'pivot',
    id: 'w-2',
    title: 'Revenue by Category',
    dataOptions: {
      rows: ['DM.Category.Category'],
      columns: ['DM.Commerce.Gender'],
      values: [{ function: 'measureFactory.sum', args: ['DM.Commerce.Revenue', 'Total Revenue'] }],
    },
  };

  it('returns widgetType pivot and preserves title', () => {
    const result = translateWidgetFromJSON({ data: pivotTableWidgetJSON, context });
    expect(result.success).toBe(true);
    const data = getSuccessData(result);
    expect(data.widgetType).toBe('pivot');
    expect((data as { title?: string }).title).toBe('Revenue by Category');
  });

  it('maps dataSet to dataSource and omits dataSet', () => {
    const result = translateWidgetFromJSON({ data: pivotTableWidgetJSON, context });
    const data = getSuccessData(result);
    expect(data).toMatchObject({
      widgetType: 'pivot',
      dataSource: expect.objectContaining({ title: 'Sample ECommerce', type: 'elasticube' }),
    });
    expect(data).not.toHaveProperty('dataSet');
  });

  it('translates pivot dataOptions correctly', () => {
    const result = translateWidgetFromJSON({ data: pivotTableWidgetJSON, context });
    const data = getSuccessData(result);
    const dataOptions = (data as { dataOptions?: { rows?: unknown[]; values?: unknown[] } })
      .dataOptions;
    expect(dataOptions?.rows).toHaveLength(1);
    expect(dataOptions?.values).toHaveLength(1);
  });
});

describe('translateWidgetFromJSON — text', () => {
  const textWidgetJSON: Extract<WidgetJSON, { widgetType: 'text' }> = {
    widgetType: 'text',
    id: 'w-3',
    styleOptions: {
      vAlign: 'valign-top',
      bgColor: '#ffffff',
      html: '<p>Hello world</p>',
    },
  };

  it('passes styleOptions through without data translation', () => {
    const result = translateWidgetFromJSON({ data: textWidgetJSON, context });
    expect(result.success).toBe(true);
    const data = getSuccessData(result);
    expect(data.widgetType).toBe('text');
    expect((data as { styleOptions?: { html?: string } }).styleOptions?.html).toBe(
      '<p>Hello world</p>',
    );
  });
});

describe('translateWidgetFromJSON — narrative', () => {
  it('passes title, styleOptions, config and dashboardId through without data translation', () => {
    const narrativeWidgetJSON: Extract<WidgetJSON, { widgetType: 'narrative' }> = {
      widgetType: 'narrative',
      id: 'w-n',
      title: 'Dashboard Narrative',
      styleOptions: { isAutoHeight: true },
      config: { header: { menu: { enabled: false } } },
      dashboardId: 'dash-1',
    };
    const result = translateWidgetFromJSON({ data: narrativeWidgetJSON, context });
    expect(result.success).toBe(true);
    expect(getSuccessData(result)).toEqual(narrativeWidgetJSON);
  });

  it('accepts a narrative with only widgetType and id', () => {
    const result = translateWidgetFromJSON({
      data: { widgetType: 'narrative', id: 'w-n' },
      context,
    });
    expect(result.success).toBe(true);
    expect(getSuccessData(result)).toEqual({ widgetType: 'narrative', id: 'w-n' });
  });
});

describe('translateWidgetFromJSON — custom', () => {
  it('passes dataOptions through and translates filters', () => {
    const result = translateWidgetFromJSON({
      data: {
        widgetType: 'custom',
        id: 'w-4',
        customWidgetType: 'my-plugin',
        title: 'Custom Widget',
        dataOptions: { myAxis: [{ name: 'Revenue' }] },
        filters: [
          {
            function: 'filterFactory.members',
            args: ['DM.Commerce.Date.Years', ['2013-01-01T00:00:00']],
          },
        ],
      },
      context,
    });
    expect(result.success).toBe(true);
    const data = getSuccessData(result);
    expect(data.widgetType).toBe('custom');
    expect((data as { customWidgetType?: string }).customWidgetType).toBe('my-plugin');
    expect((data as { filters?: unknown[] }).filters).toHaveLength(1);
  });
});

describe('translateWidgetFromJSON — the options reach the sub-translator', () => {
  const chartWidgetJSON: Extract<WidgetJSON, { widgetType: 'chart' }> = {
    widgetType: 'chart',
    id: 'w-chart',
    chartType: 'column',
    dataOptions: {
      category: ['DM.Commerce.Date.Years'],
      value: [{ function: 'measureFactory.sum', args: ['DM.Commerce.Revenue', 'Total Revenue'] }],
      breakBy: [],
    },
  };

  it("validates a chart widget's payload against the view the options carry", () => {
    // A view that declares no widget type knows no chart type and no data options key, so a chart
    // widget translated against it fails — which it can only do if the options reached the chart
    // sub-translator through the envelope.
    const result = translateWidgetFromJSON(
      { data: chartWidgetJSON, context },
      {
        widgetMetadata: [],
      },
    );
    expect(result.success).toBe(false);
    if (result.success) return;
    expect(getErrors(result)[0]).toMatch(/Unknown dataOptions key/);
  });

  it('falls back to the built-in types when no options are given', () => {
    expect(translateWidgetFromJSON({ data: chartWidgetJSON, context }).success).toBe(true);
  });
});

describe('translateWidgetFromJSON — custom widget with declared slots', () => {
  const viewOptions = { widgetMetadata: MOCK_CUSTOM_WIDGET_VIEW };

  const customWidgetJSON = (
    dataOptions: Record<string, unknown>,
  ): Extract<WidgetJSON, { widgetType: 'custom' }> => ({
    widgetType: 'custom',
    id: 'w-plugin',
    customWidgetType: MOCK_CUSTOM_WIDGET_TYPE,
    dataOptions,
  });

  const validDataOptions = {
    category: ['DM.Commerce.Date.Years'],
    value: [{ function: 'measureFactory.sum', args: ['DM.Commerce.Revenue', 'Total Revenue'] }],
  };

  const dataOptionsOf = (result: ReturnType<typeof translateWidgetFromJSON>) =>
    asCustomWidgetProps(getSuccessData(result)).dataOptions ?? {};

  it('translates every declared key in declared order, with [] for an absent slot', () => {
    const dataOptions = dataOptionsOf(
      translateWidgetFromJSON({ data: customWidgetJSON(validDataOptions), context }, viewOptions),
    );
    expect(Object.keys(dataOptions)).toEqual(['category', 'breakBy', 'value']);
    expect(dataOptions.breakBy).toEqual([]);
    // The slot's items are what the shared axis translator builds for a chart's: a bare element
    // where the JSON styles nothing.
    expect(dataOptions.category).toMatchObject([
      { name: 'Date', granularity: 'Years', expression: '[Commerce.Date]' },
    ]);
    expect(dataOptions.value).toMatchObject([{ name: 'Total Revenue' }]);
  });

  it('errors on a missing required slot, on its own path', () => {
    const result = translateWidgetFromJSON(
      {
        data: customWidgetJSON({ value: validDataOptions.value }),
        context,
      },
      viewOptions,
    );
    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.errors[0].path).toBe('dataOptions.category');
    expect(getErrors(result)[0]).toMatch(/requires 'category'/);
  });

  it("errors when no slot of a cross-slot rule is filled, as a chart's does", () => {
    // `category` is present, so it is not missing; it is empty, so it fills no slot, and neither
    // does `break by`, which the same rule names.
    const result = translateWidgetFromJSON(
      {
        data: customWidgetJSON({ category: [], value: validDataOptions.value }),
        context,
      },
      viewOptions,
    );
    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.errors[0].path).toBe('dataOptions');
    expect(getErrors(result)[0]).toMatch(
      /Custom widget type 'my-widget' requires at least one of: category, breakBy\./,
    );
  });

  it('accepts the empty list of a required slot that holds a list, as a chart does', () => {
    // The chart translator accepts it too: a required LIST key sent the empty list is present, and
    // callers build such data options today. `breakBy` fills the one cross-slot rule here.
    const dataOptions = dataOptionsOf(
      translateWidgetFromJSON(
        {
          data: customWidgetJSON({
            category: [],
            breakBy: ['DM.Commerce.Date.Years'],
            value: validDataOptions.value,
          }),
          context,
        },
        viewOptions,
      ),
    );
    expect(dataOptions.category).toEqual([]);
  });

  it('errors on a bare item sent to a slot that holds a list', () => {
    const result = translateWidgetFromJSON(
      {
        data: customWidgetJSON({ ...validDataOptions, category: 'DM.Commerce.Date.Years' }),
        context,
      },
      viewOptions,
    );
    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.errors[0].path).toBe('dataOptions.category');
    expect(getErrors(result)[0]).toMatch(
      /Slot 'category' of custom widget type 'my-widget' holds a list of items, but a single item was sent\./,
    );
  });

  describe('a slot that holds one item', () => {
    /** The fixture's widget type with one required slot that holds a single item. */
    const singleSlotType: WidgetMetadata = {
      ...MOCK_CUSTOM_WIDGET_METADATA,
      dataPanel: {
        config: {
          inputs: [{ name: 'category', type: 'dimension', cardinality: 'single', minItems: 1 }],
        },
      },
    };
    const singleOptions = { widgetMetadata: [singleSlotType] };

    it('errors when an empty list clears it while it is required', () => {
      // The missing check reads presence alone, as the chart's does, so this is the one error for
      // a required slot that holds one item and was sent the empty list.
      const result = translateWidgetFromJSON(
        {
          data: customWidgetJSON({ category: [] }),
          context,
        },
        singleOptions,
      );
      expect(result.success).toBe(false);
      if (result.success) return;
      expect(result.errors[0].path).toBe('dataOptions.category');
      expect(getErrors(result)[0]).toMatch(
        /Slot 'category' of custom widget type 'my-widget' is required, but an empty list clears it\./,
      );
    });

    it('errors on a list of several items', () => {
      const result = translateWidgetFromJSON(
        {
          data: customWidgetJSON({
            category: ['DM.Commerce.Date.Years', 'DM.Commerce.Date.Years'],
          }),
          context,
        },
        singleOptions,
      );
      expect(result.success).toBe(false);
      if (result.success) return;
      expect(getErrors(result)[0]).toMatch(
        /Slot 'category' of custom widget type 'my-widget' holds one item, but a list of 2 items was sent\./,
      );
    });

    it('reads a bare item as the one-item list the props hold', () => {
      const dataOptions = dataOptionsOf(
        translateWidgetFromJSON(
          {
            data: customWidgetJSON({ category: 'DM.Commerce.Date.Years' }),
            context,
          },
          singleOptions,
        ),
      );
      expect(dataOptions.category).toMatchObject([{ name: 'Date', granularity: 'Years' }]);
    });
  });

  it('reads a calculated dimension of a slot that accepts both types as a dimension', () => {
    // A calculated dimension is serialized as an `attributeFactory` call, which is a function call
    // like a measure's; the factory prefix is what parts the two.
    const eitherType: WidgetMetadata = {
      ...MOCK_CUSTOM_WIDGET_METADATA,
      dataPanel: {
        config: { inputs: [{ name: 'any', type: 'measure', acceptsBoth: { mixed: true } }] },
      },
    };
    const dataOptions = dataOptionsOf(
      translateWidgetFromJSON(
        {
          data: customWidgetJSON({
            any: [
              {
                function: 'attributeFactory.customFormula',
                args: [
                  'brand cat',
                  'Concat([C1], " ", [C2])',
                  { '[C1]': 'DM.Brand.Brand', '[C2]': 'DM.Category.Category' },
                ],
              },
            ],
          }),
          context,
        },
        { widgetMetadata: [eitherType] },
      ),
    );
    expect(dataOptions.any).toMatchObject([{ name: 'brand cat' }]);
  });

  it('leaves out a cross-slot rule that names no key the type holds', () => {
    // A rule over slots the type does not declare states nothing, so it is dropped rather than
    // kept as a rule nothing could satisfy.
    const strayRuleType: WidgetMetadata = {
      ...MOCK_CUSTOM_WIDGET_METADATA,
      dataPanel: {
        config: {
          inputs: [{ name: 'category', type: 'dimension' }],
          constraints: [{ anyOf: ['nope'] }],
        },
      },
    };
    const result = translateWidgetFromJSON(
      { data: customWidgetJSON({ category: [] }), context },
      { widgetMetadata: [strayRuleType] },
    );
    expect(result.success).toBe(true);
  });

  it('errors on a dataOptions that is not an object, instead of throwing', () => {
    // The model may send anything under the key; the slot reader must report it as an error, as
    // the chart reader reports its own non-record dataOptions.
    const result = translateWidgetFromJSON(
      {
        data: { ...customWidgetJSON({}), dataOptions: 'abc' as unknown as Record<string, unknown> },
        context,
      },
      viewOptions,
    );
    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.errors[0].path).toBe('dataOptions');
    expect(getErrors(result)[0]).toMatch(
      /The dataOptions of custom widget type 'my-widget' must be an object\./,
    );
  });

  it('reports an invalid item at its own index in the slot', () => {
    // Every item is translated on its own, so each item error has to be moved back from index 0
    // to the item's place in the slot.
    const result = translateWidgetFromJSON(
      {
        data: customWidgetJSON({
          ...validDataOptions,
          category: ['DM.Commerce.Date.Years', 'DM.Nope.Missing'],
        }),
        context,
      },
      viewOptions,
    );
    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.errors[0].path).toBe('dataOptions.category[1]');
  });

  describe("a slot of cardinality 'optional-tuple'", () => {
    /** The fixture's widget type with one optional slot that holds at most one item. */
    const tupleType: WidgetMetadata = {
      ...MOCK_CUSTOM_WIDGET_METADATA,
      dataPanel: {
        config: {
          inputs: [{ name: 'category', type: 'dimension', cardinality: 'optional-tuple' }],
        },
      },
    };
    const tupleOptions = { widgetMetadata: [tupleType] };

    it('reads a bare item as the one-item list the props hold', () => {
      const dataOptions = dataOptionsOf(
        translateWidgetFromJSON(
          { data: customWidgetJSON({ category: 'DM.Commerce.Date.Years' }), context },
          tupleOptions,
        ),
      );
      expect(dataOptions.category).toMatchObject([{ name: 'Date', granularity: 'Years' }]);
    });

    it('errors on a list of several items, as a slot that holds one does', () => {
      const result = translateWidgetFromJSON(
        {
          data: customWidgetJSON({
            category: ['DM.Commerce.Date.Years', 'DM.Commerce.Date.Years'],
          }),
          context,
        },
        tupleOptions,
      );
      expect(result.success).toBe(false);
      if (result.success) return;
      expect(getErrors(result)[0]).toMatch(
        /Slot 'category' of custom widget type 'my-widget' holds one item, but a list of 2 items was sent\./,
      );
    });
  });

  describe('a declared setting', () => {
    /** The fixture's widget type with a `mode` setting declared beside its slots. */
    const settingType: WidgetMetadata = {
      ...MOCK_CUSTOM_WIDGET_METADATA,
      dataPanel: {
        config: {
          ...MOCK_CUSTOM_WIDGET_METADATA.dataPanel?.config,
          settings: { type: 'object', properties: { mode: { type: 'string' } } },
        },
      },
    };
    const settingOptions = { widgetMetadata: [settingType] };

    it('passes a declared setting through, in its declared place after the slots', () => {
      // A setting is plain data, not items: it is neither translated nor validated here, and it
      // is a DECLARED key, so the undeclared-key copy would not carry it if this push went.
      const dataOptions = dataOptionsOf(
        translateWidgetFromJSON(
          { data: customWidgetJSON({ ...validDataOptions, mode: 'stacked' }), context },
          settingOptions,
        ),
      );
      expect(Object.keys(dataOptions)).toEqual(['category', 'breakBy', 'value', 'mode']);
      expect(dataOptions.mode).toBe('stacked');
    });

    it('writes no key for a declared setting the JSON omits', () => {
      const dataOptions = dataOptionsOf(
        translateWidgetFromJSON(
          { data: customWidgetJSON(validDataOptions), context },
          settingOptions,
        ),
      );
      expect(Object.keys(dataOptions)).toEqual(['category', 'breakBy', 'value']);
      expect('mode' in dataOptions).toBe(false);
    });
  });

  it('copies a key the type does not declare through, after the declared keys', () => {
    // `GenericDataOptions` is an open record and a plugin may read keys its data panel never
    // declares, so an undeclared key is data, not an error.
    const dataOptions = dataOptionsOf(
      translateWidgetFromJSON(
        {
          data: customWidgetJSON({ ...validDataOptions, foo: ['kept'] }),
          context,
        },
        viewOptions,
      ),
    );
    expect(Object.keys(dataOptions)).toEqual(['category', 'breakBy', 'value', 'foo']);
    expect(dataOptions.foo).toEqual(['kept']);
  });

  it('keeps an undeclared key named __proto__ as an own property', () => {
    // `JSON.parse` makes it an own property; plain assignment would send it to the inherited
    // setter instead, and the next serialization would leave the key out.
    const parsed = JSON.parse(
      '{"category":["DM.Commerce.Date.Years"],"__proto__":{"kept":true}}',
    ) as Record<string, unknown>;
    const dataOptions = dataOptionsOf(
      translateWidgetFromJSON({ data: customWidgetJSON(parsed), context }, viewOptions),
    );
    expect(Object.prototype.hasOwnProperty.call(dataOptions, '__proto__')).toBe(true);
    expect(Object.keys(dataOptions)).toEqual(['category', 'breakBy', 'value', '__proto__']);
  });

  it('copies the dataOptions through unchanged without a view', () => {
    const dataOptions = dataOptionsOf(
      translateWidgetFromJSON({ data: customWidgetJSON(validDataOptions), context }),
    );
    expect(dataOptions).toEqual(validDataOptions);
  });

  it('copies the dataOptions through unchanged with a view that lacks the key', () => {
    const dataOptions = dataOptionsOf(
      translateWidgetFromJSON(
        {
          data: { ...customWidgetJSON(validDataOptions), customWidgetType: 'other-widget' },
          context,
        },
        viewOptions,
      ),
    );
    expect(dataOptions).toEqual(validDataOptions);
  });
});
