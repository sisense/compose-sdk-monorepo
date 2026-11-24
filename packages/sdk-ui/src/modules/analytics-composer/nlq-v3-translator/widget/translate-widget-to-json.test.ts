import { createAttribute, measureFactory } from '@sisense/sdk-data';

import type { WidgetProps } from '@/domains/widgets/components/widget/types.js';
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
import type { CustomWidgetProps } from '../__test-helpers__/custom-widget.js';
import { asCustomWidgetJSON, asCustomWidgetProps } from '../__test-helpers__/custom-widget.js';
import { getErrors, getSuccessData } from '../shared/utils/translation-helpers.js';
import type { WidgetJSON } from '../types.js';
import { translateWidgetFromJSON } from './translate-widget-from-json.js';
import { translateWidgetToJSON } from './translate-widget-to-json.js';

const context = {
  dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
  tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
};

describe('translateWidgetToJSON — chart round-trip', () => {
  const chartWidgetJSON: Extract<WidgetJSON, { widgetType: 'chart' }> = {
    widgetType: 'chart',
    id: 'w-1',
    title: 'Revenue Widget',
    description: 'Test widget',
    chartType: 'column',
    dataOptions: {
      category: ['DM.Commerce.Date.Years'],
      value: [{ function: 'measureFactory.sum', args: ['DM.Commerce.Revenue', 'Total Revenue'] }],
      breakBy: [],
    },
  };

  it('round-trips chart widget JSON', () => {
    const fromResult = translateWidgetFromJSON({ data: chartWidgetJSON, context });
    expect(fromResult.success).toBe(true);
    const csdk = getSuccessData(fromResult);

    const toResult = translateWidgetToJSON(csdk);
    expect(toResult.success).toBe(true);
    const json = getSuccessData(toResult) as Extract<WidgetJSON, { widgetType: 'chart' }>;

    expect(json.widgetType).toBe('chart');
    expect(json.id).toBe('w-1');
    expect(json.title).toBe('Revenue Widget');
    expect(json.chartType).toBe('column');
    expect(json.dataOptions.category).toHaveLength(1);
  });

  it('serializes dataSource as title string only', () => {
    const fromResult = translateWidgetFromJSON({ data: chartWidgetJSON, context });
    // Narrowed to the chart variant so `config` is typed as `ChartWidgetConfig`, which is the only
    // widget config carrying the download actions asserted below.
    const csdk = getSuccessData(fromResult) as Extract<WidgetProps, { widgetType: 'chart' }>;
    const withDataSource = {
      ...csdk,
      dataSource: {
        title: 'Sample ECommerce',
        type: 'elasticube' as const,
        id: 'ds-id',
        address: 'localhost',
      },
      config: { actions: { downloadCsv: { enabled: true } } },
      highlightSelectionDisabled: true,
    };

    const json = getSuccessData(translateWidgetToJSON(withDataSource)) as Extract<
      WidgetJSON,
      { widgetType: 'chart' }
    >;

    expect(json.dataSource).toBe('Sample ECommerce');
    expect(json.config).toEqual({ actions: { downloadCsv: { enabled: true } } });
    expect(json.highlightSelectionDisabled).toBe(true);
  });
});

describe('translateWidgetToJSON — pivot round-trip', () => {
  const pivotTableWidgetJSON: Extract<WidgetJSON, { widgetType: 'pivot' }> = {
    widgetType: 'pivot',
    id: 'w-2',
    title: 'Pivot Widget',
    dataOptions: {
      rows: ['DM.Category.Category'],
      columns: ['DM.Commerce.Gender'],
      values: [{ function: 'measureFactory.sum', args: ['DM.Commerce.Revenue', 'Total Revenue'] }],
    },
  };

  it('round-trips pivot widget JSON', () => {
    const fromResult = translateWidgetFromJSON({ data: pivotTableWidgetJSON, context });
    expect(fromResult.success).toBe(true);
    const csdk = getSuccessData(fromResult);

    const toResult = translateWidgetToJSON(csdk);
    expect(toResult.success).toBe(true);
    const json = getSuccessData(toResult) as Extract<WidgetJSON, { widgetType: 'pivot' }>;

    expect(json.widgetType).toBe('pivot');
    expect(json.id).toBe('w-2');
    expect(json.title).toBe('Pivot Widget');
    expect(json.dataOptions.rows).toHaveLength(1);
  });
});

describe('translateWidgetToJSON — text pass-through', () => {
  it('returns text widget JSON with styleOptions', () => {
    const styleOptions = {
      vAlign: 'valign-top',
      bgColor: '#fff',
      html: '<p>hello</p>',
    } as const;
    const result = translateWidgetToJSON({
      widgetType: 'text',
      id: 'w-3',
      styleOptions,
    });
    expect(result.success).toBe(true);
    const json = getSuccessData(result);
    expect(json.widgetType).toBe('text');
    expect(json.id).toBe('w-3');
    expect(json.styleOptions).toEqual(styleOptions);
  });
});

describe('translateWidgetToJSON — narrative pass-through', () => {
  it('keeps title, styleOptions, config and dashboardId', () => {
    const styleOptions = { isAutoHeight: true };
    const config = { header: { menu: { enabled: false } } };
    const result = translateWidgetToJSON({
      widgetType: 'narrative',
      id: 'w-n',
      title: 'Dashboard Narrative',
      styleOptions,
      config,
      dashboardId: 'dash-1',
    });
    expect(result.success).toBe(true);
    expect(getSuccessData(result)).toEqual({
      widgetType: 'narrative',
      id: 'w-n',
      title: 'Dashboard Narrative',
      styleOptions,
      config,
      dashboardId: 'dash-1',
    });
  });

  it('drops host-only props such as callbacks and render flags', () => {
    const result = translateWidgetToJSON({
      widgetType: 'narrative',
      id: 'w-n',
      containerless: true,
      generateOnMount: true,
      onReady: () => {},
      widgets: [],
    });
    expect(result.success).toBe(true);
    expect(getSuccessData(result)).toEqual({ widgetType: 'narrative', id: 'w-n' });
  });

  it('keeps dashboardId when it drops widgets, so the narrative can still be requested', () => {
    const result = translateWidgetToJSON({
      widgetType: 'narrative',
      id: 'w-n',
      dashboardId: 'dash-1',
      widgets: [
        {
          widgetType: 'text',
          id: 'w-t',
          styleOptions: { html: '', vAlign: 'valign-top', bgColor: '#fff' },
        },
      ],
    });
    expect(result.success).toBe(true);
    expect(getSuccessData(result)).toEqual({
      widgetType: 'narrative',
      id: 'w-n',
      dashboardId: 'dash-1',
    });
  });
});

describe('translateWidgetToJSON — unknown widgetType', () => {
  it('returns error for unknown widgetType', () => {
    const result = translateWidgetToJSON({ widgetType: 'unknown', id: 'w-x' } as never);
    expect(result.success).toBe(false);
    expect(getErrors(result)[0]).toMatch(/Unknown widgetType/);
  });
});

describe('translateWidgetToJSON — KPI chart round-trip', () => {
  it('round-trips a KPI widget with valueMode and comparison', () => {
    const kpiWidgetJSON: Extract<WidgetJSON, { widgetType: 'chart' }> = {
      widgetType: 'chart',
      id: 'kpi-1',
      chartType: 'kpi',
      dataOptions: {
        value: { function: 'measureFactory.sum', args: ['DM.Commerce.Revenue', 'Total Revenue'] },
        category: 'DM.Commerce.Date.Months',
        valueMode: 'total',
        comparison: {
          type: 'delta',
          value: { function: 'measureFactory.sum', args: ['DM.Commerce.Cost', 'Total Cost'] },
        },
      },
    };

    const csdk = getSuccessData(translateWidgetFromJSON({ data: kpiWidgetJSON, context }));
    const json = getSuccessData(translateWidgetToJSON(csdk));

    // dataSource is filled in from the translation context
    expect(json).toEqual({ ...kpiWidgetJSON, dataSource: 'Sample ECommerce' });
  });
});

describe('translateWidgetToJSON — custom widget', () => {
  it('serializes CSDK elements in dataOptions to plain JSON', () => {
    const country = createAttribute({
      name: 'Country',
      type: 'text-attribute',
      expression: '[Country.Country]',
    });
    const revenue = measureFactory.sum(
      createAttribute({
        name: 'Revenue',
        type: 'numeric-attribute',
        expression: '[Commerce.Revenue]',
      }),
      'Total Revenue',
    );

    const json = getSuccessData(
      translateWidgetToJSON({
        widgetType: 'custom',
        customWidgetType: 'BloX',
        id: 'w-blox',
        dataOptions: {
          items: [{ column: country, sortType: 'sortAsc' }],
          values: [{ column: revenue }],
        },
      }),
    );

    expect(json).toEqual({
      widgetType: 'custom',
      customWidgetType: 'BloX',
      id: 'w-blox',
      dataOptions: {
        items: [{ column: country.serialize(), sortType: 'sortAsc' }],
        values: [{ column: JSON.parse(JSON.stringify(revenue.serialize())) }],
      },
    });
    expect(JSON.parse(JSON.stringify(json))).toEqual(json);
  });
});

describe('translateWidgetToJSON — custom widget with declared slots', () => {
  const options = { widgetMetadata: MOCK_CUSTOM_WIDGET_VIEW };
  const years = createAttribute({
    name: 'Years',
    type: 'datelevel',
    expression: '[Commerce.Date]',
    granularity: 'Years',
  });
  const revenue = measureFactory.sum(
    createAttribute({
      name: 'Revenue',
      type: 'numeric-attribute',
      expression: '[Commerce.Revenue]',
    }),
    'Total Revenue',
  );
  const customProps: CustomWidgetProps = {
    widgetType: 'custom',
    id: 'w-plugin',
    customWidgetType: MOCK_CUSTOM_WIDGET_TYPE,
    dataSource: 'Sample ECommerce',
    dataOptions: { category: [{ column: years }], breakBy: [], value: [{ column: revenue }] },
  };

  const savedProps: CustomWidgetProps = {
    ...customProps,
    dataOptions: { ...customProps.dataOptions, legacy: [{ column: years }] },
  };

  /** The fixture's widget type with one slot that accepts items of either type. */
  const eitherType: WidgetMetadata = {
    ...MOCK_CUSTOM_WIDGET_METADATA,
    dataPanel: {
      config: { inputs: [{ name: 'any', type: 'dimension', acceptsBoth: { mixed: true } }] },
    },
  };
  const eitherTypeOptions = { widgetMetadata: [eitherType] };

  /**
   * The fixture's props with other data options. Cast because `GenericDataOptions` describes lists
   * of items alone, while these tests send what a plugin may hold under a key: a fixed number, a
   * value JSON omits, a record that cannot be serialized.
   */
  const propsWith = (dataOptions: Record<string, unknown>): CustomWidgetProps => ({
    ...customProps,
    dataOptions: dataOptions as CustomWidgetProps['dataOptions'],
  });

  it('writes item JSON per declared key and copies an undeclared saved key through', () => {
    // A key of the plugin's own, or one its widget type declares no more: it is data the plugin
    // may read, kept after the declared keys, as the dashboard's persistence path keeps it.
    const json = asCustomWidgetJSON(getSuccessData(translateWidgetToJSON(savedProps, options)));
    const dataOptions = json.dataOptions ?? {};
    expect(Object.keys(dataOptions)).toEqual(['category', 'breakBy', 'value', 'legacy']);
    expect(dataOptions.category).toEqual(['DM.Commerce.Date.Years']);
    expect(dataOptions.breakBy).toEqual([]);
    expect(dataOptions.value).toMatchObject([
      { function: 'measureFactory.sum', args: ['DM.Commerce.Revenue', 'Total Revenue'] },
    ]);
    expect(dataOptions.legacy).toEqual([{ column: years.serialize() }]);
  });

  it('round-trips the fixture, undeclared key included, back to equivalent props', () => {
    const json = asCustomWidgetJSON(getSuccessData(translateWidgetToJSON(savedProps, options)));
    const props = asCustomWidgetProps(
      getSuccessData(translateWidgetFromJSON({ data: json, context }, options)),
    );
    const dataOptions = props.dataOptions ?? {};
    expect(Object.keys(dataOptions)).toEqual(['category', 'breakBy', 'value', 'legacy']);
    expect(dataOptions.category).toMatchObject([{ name: 'Date', granularity: 'Years' }]);
    expect(dataOptions.breakBy).toEqual([]);
    expect(dataOptions.value).toMatchObject([{ name: 'Total Revenue' }]);
    expect(dataOptions.legacy).toEqual([{ column: years.serialize() }]);
  });

  it('decides a slot that accepts items of either type by the content of its value', () => {
    // The slot's own type is `dimension`, its value holds a measure, and `acceptsBoth` leaves the
    // answer to the content — in both directions, or the pair would not round-trip.
    const json = asCustomWidgetJSON(
      getSuccessData(
        translateWidgetToJSON(propsWith({ any: [{ column: revenue }] }), eitherTypeOptions),
      ),
    );
    expect((json.dataOptions ?? {}).any).toMatchObject([
      { function: 'measureFactory.sum', args: ['DM.Commerce.Revenue', 'Total Revenue'] },
    ]);

    const back = asCustomWidgetProps(
      getSuccessData(translateWidgetFromJSON({ data: json, context }, eitherTypeOptions)),
    );
    expect((back.dataOptions ?? {}).any).toMatchObject([{ name: 'Total Revenue' }]);
  });

  const SUM_JSON = {
    function: 'measureFactory.sum',
    args: ['DM.Commerce.Revenue', 'Total Revenue'],
  };

  it.each([
    {
      order: 'dimension first',
      items: [{ column: years }, { column: revenue }],
      json: ['DM.Commerce.Date.Years', SUM_JSON],
      names: ['Date', 'Total Revenue'],
    },
    {
      order: 'measure first',
      items: [{ column: revenue }, { column: years }],
      json: [SUM_JSON, 'DM.Commerce.Date.Years'],
      names: ['Total Revenue', 'Date'],
    },
  ])(
    'round-trips a mixed list of a slot that accepts both types, $order, keeping each item in place',
    ({ items, json: expectedJson, names }) => {
      // Each item is classified by its own content, in both directions: the whole list would
      // otherwise reach the translator of the first item's type, which cannot build the others.
      const json = asCustomWidgetJSON(
        getSuccessData(translateWidgetToJSON(propsWith({ any: items }), eitherTypeOptions)),
      );
      expect((json.dataOptions ?? {}).any).toMatchObject(expectedJson);

      const back = asCustomWidgetProps(
        getSuccessData(translateWidgetFromJSON({ data: json, context }, eitherTypeOptions)),
      );
      expect(((back.dataOptions ?? {}).any as { name: string }[]).map(({ name }) => name)).toEqual(
        names,
      );
    },
  );

  it('writes the one item of a slot that holds one, and reads it back as the props list', () => {
    // The JSON side follows the composed schema, where a `'single'` slot is one item; the props
    // side is a `GenericDataOptions`, whose every value is a list.
    const singleSlotType: WidgetMetadata = {
      ...MOCK_CUSTOM_WIDGET_METADATA,
      dataPanel: {
        config: { inputs: [{ name: 'size', type: 'measure', cardinality: 'single', minItems: 1 }] },
      },
    };
    const singleOptions = { widgetMetadata: [singleSlotType] };
    const json = asCustomWidgetJSON(
      getSuccessData(
        translateWidgetToJSON(propsWith({ size: [{ column: revenue }] }), singleOptions),
      ),
    );
    expect((json.dataOptions ?? {}).size).toMatchObject({ function: 'measureFactory.sum' });

    const back = asCustomWidgetProps(
      getSuccessData(translateWidgetFromJSON({ data: json, context }, singleOptions)),
    );
    expect((back.dataOptions ?? {}).size).toMatchObject([{ name: 'Total Revenue' }]);
  });

  it('writes both items of a slot that holds one, and the output is rejected on read', () => {
    // The writer is a projection of the props: it writes what they hold, so the second item is
    // neither dropped nor reported here, exactly as a chart writer writes 60 items under a
    // `maxItems: 50` key. The reader is what rejects the shape.
    const singleSlotType: WidgetMetadata = {
      ...MOCK_CUSTOM_WIDGET_METADATA,
      dataPanel: {
        config: { inputs: [{ name: 'size', type: 'measure', cardinality: 'single' }] },
      },
    };
    const json = asCustomWidgetJSON(
      getSuccessData(
        translateWidgetToJSON(propsWith({ size: [{ column: revenue }, { column: revenue }] }), {
          widgetMetadata: [singleSlotType],
        }),
      ),
    );
    expect((json.dataOptions ?? {}).size).toMatchObject([
      { function: 'measureFactory.sum' },
      { function: 'measureFactory.sum' },
    ]);

    const result = translateWidgetFromJSON(
      { data: json, context },
      {
        widgetMetadata: [singleSlotType],
      },
    );
    expect(result.success).toBe(false);
    expect(getErrors(result).join('\n')).toContain(
      `Slot 'size' of custom widget type '${MOCK_CUSTOM_WIDGET_TYPE}' holds one item, but a list of 2 items was sent.`,
    );
  });

  it('writes an attribute saved under a measure slot as dimension JSON, rejected on read', () => {
    // Content decides what an item is written as, whatever its slot declares — the chart writer's
    // rule. The reader keeps the declared type, so it rejects dimension JSON under a measure slot,
    // as the chart reader rejects dimension JSON under `value`.
    const json = asCustomWidgetJSON(
      getSuccessData(
        translateWidgetToJSON(
          propsWith({ ...customProps.dataOptions, value: [{ column: years }] }),
          options,
        ),
      ),
    );
    expect((json.dataOptions ?? {}).value).toEqual(['DM.Commerce.Date.Years']);

    const result = translateWidgetFromJSON({ data: json, context }, options);
    expect(result.success).toBe(false);
    expect(getErrors(result).length).toBeGreaterThan(0);
  });

  it('writes a declared setting as it stands, and reads it back over a round trip', () => {
    // A setting is plain data, not items: both directions pass it through under its declared key,
    // and since it IS declared, the undeclared-key copy of neither direction would carry it.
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
    const props = propsWith({ ...customProps.dataOptions, mode: 'stacked' });

    const json = asCustomWidgetJSON(getSuccessData(translateWidgetToJSON(props, settingOptions)));
    expect(Object.keys(json.dataOptions ?? {})).toEqual(['category', 'breakBy', 'value', 'mode']);
    expect((json.dataOptions ?? {}).mode).toBe('stacked');

    const back = asCustomWidgetProps(
      getSuccessData(translateWidgetFromJSON({ data: json, context }, settingOptions)),
    );
    expect((back.dataOptions ?? {}).mode).toBe('stacked');
  });

  it('writes no key for a declared setting the props do not hold', () => {
    const settingType: WidgetMetadata = {
      ...MOCK_CUSTOM_WIDGET_METADATA,
      dataPanel: {
        config: {
          ...MOCK_CUSTOM_WIDGET_METADATA.dataPanel?.config,
          settings: { type: 'object', properties: { mode: { type: 'string' } } },
        },
      },
    };
    const json = asCustomWidgetJSON(
      getSuccessData(translateWidgetToJSON(customProps, { widgetMetadata: [settingType] })),
    );
    expect(Object.keys(json.dataOptions ?? {})).toEqual(['category', 'breakBy', 'value']);
  });

  it('keeps the fixed number of a slot that accepts one, zero included', () => {
    // A slot with `acceptsConstant` takes a number instead of an item — the composed schema offers
    // it as an alternative — and `0` is as much a value as any other.
    const constantType: WidgetMetadata = {
      ...MOCK_CUSTOM_WIDGET_METADATA,
      dataPanel: {
        config: {
          inputs: [
            { name: 'target', type: 'measure', cardinality: 'single', acceptsConstant: true },
          ],
        },
      },
    };
    const constantOptions = { widgetMetadata: [constantType] };
    const props = asCustomWidgetProps(
      getSuccessData(
        translateWidgetFromJSON(
          {
            data: {
              widgetType: 'custom',
              id: 'w-plugin',
              customWidgetType: MOCK_CUSTOM_WIDGET_TYPE,
              dataOptions: { target: 0 },
            },
            context,
          },
          constantOptions,
        ),
      ),
    );
    expect((props.dataOptions ?? {}).target).toEqual([0]);

    const json = asCustomWidgetJSON(getSuccessData(translateWidgetToJSON(props, constantOptions)));
    expect((json.dataOptions ?? {}).target).toBe(0);
  });

  it('leaves out an undeclared key whose value JSON omits', () => {
    // `JSON.stringify` omits a property whose value is `undefined`, as the whole-record
    // pass-through always has; serializing the value on its own would throw instead.
    const props = propsWith({ ...customProps.dataOptions, legacy: undefined });
    const json = asCustomWidgetJSON(getSuccessData(translateWidgetToJSON(props, options)));
    expect(Object.keys(json.dataOptions ?? {})).toEqual(['category', 'breakBy', 'value']);
  });

  it('reports an undeclared key the metadata-aware path cannot serialize', () => {
    // The opaque path already catches this. The metadata-aware path must too, or a cycle in an
    // undeclared value throws out of the translation and takes the errors collected with it.
    const cyclic: Record<string, unknown> = {};
    cyclic.self = cyclic;
    const props = propsWith({ ...customProps.dataOptions, legacy: cyclic });

    const result = translateWidgetToJSON(props, options);

    expect(result.success).toBe(false);
    const messages = (result.success ? [] : result.errors).map(({ message }) => message);
    expect(messages.join('\n')).toContain("Failed to serialize the 'legacy' data option");
    // the declared slots are still translated, so the failure is attributed to the one key
    expect((result.success ? [] : result.errors).map(({ path }) => path)).toContain(
      'dataOptions.legacy',
    );
  });

  it('reports a dataOptions whose own toJSON returns a scalar', () => {
    // The parsed value is the caller's too: `dataOptions` holds a record, so a record that
    // serializes to a number is an error rather than a number written under the key.
    const result = translateWidgetToJSON(propsWith({ toJSON: () => 1 }));
    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.errors[0].path).toBe('dataOptions');
    expect(result.errors[0].message).toContain(
      'The dataOptions of the custom widget serialized to a value that is not an object.',
    );
  });

  it('writes the dataOptions as opaque JSON without the options', () => {
    const json = asCustomWidgetJSON(getSuccessData(translateWidgetToJSON(customProps)));
    expect(json.dataOptions).toEqual(
      JSON.parse(JSON.stringify(customProps.dataOptions)) as Record<string, unknown>,
    );
  });

  it('reports a dataOptions the opaque path cannot serialize, with the errors already found', () => {
    // A cyclic record throws inside `JSON.stringify`; reported as a translation error, the
    // highlight error found before it survives instead of being lost with the thrown one.
    const cyclic: Record<string, unknown> = {};
    cyclic.self = cyclic;
    const result = translateWidgetToJSON({
      ...propsWith(cyclic),
      highlights: [
        { notAFilter: true } as unknown as NonNullable<CustomWidgetProps['highlights']>[number],
      ],
    });
    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.errors.some((error) => error.path === 'dataOptions')).toBe(true);
    expect(result.errors.map(({ message }) => message).join(' ')).toMatch(
      /Failed to serialize the dataOptions/,
    );
    expect(result.errors.length).toBeGreaterThan(1);
  });
});
