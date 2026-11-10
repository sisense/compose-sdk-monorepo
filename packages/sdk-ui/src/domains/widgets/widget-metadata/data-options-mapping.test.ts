import {
  getDataOptionsMapping,
  settingKeysOf,
  slotDataOptionsMapping,
} from './data-options-mapping';
import type { DataPanelConfig, WidgetDataOptionsMapping } from './types';

const category = { name: 'Category' };
const year = { name: 'Year' };
const revenue = { name: 'Revenue', aggregation: 'sum' };
const cost = { name: 'Cost', aggregation: 'sum' };

const config: DataPanelConfig = {
  inputs: [
    { name: 'category', type: 'dimension' },
    { name: 'value', type: 'measure' },
    { name: 'x', type: 'dimension', cardinality: 'single' },
    { name: 'break-by', type: 'dimension' },
  ],
  settings: {
    type: 'object',
    properties: { boxType: { enum: ['iqr', 'extremums'] }, outliersEnabled: { type: 'boolean' } },
  },
};

describe('settingKeysOf', () => {
  it('lists the keys of the schema properties', () => {
    expect(settingKeysOf(config.settings)).toEqual(['boxType', 'outliersEnabled']);
  });

  it('is empty without a schema or properties', () => {
    expect(settingKeysOf(undefined)).toEqual([]);
    expect(settingKeysOf({ type: 'object' })).toEqual([]);
  });
});

describe('slotDataOptionsMapping', () => {
  const mapping = slotDataOptionsMapping(config);

  it('maps the items of each slot to camelCase(name): the list, or the first item when single', () => {
    expect(
      mapping.toDataOptions({
        slots: { category: [category, year], value: [revenue], x: [year], 'break-by': [category] },
        settings: { boxType: 'iqr' },
      }),
    ).toStrictEqual({
      boxType: 'iqr',
      outliersEnabled: undefined,
      category: [category, year],
      value: [revenue],
      x: year,
      breakBy: [category],
    });
  });

  it('returns every owned key: a cleared slot is [] or undefined, never missing', () => {
    const dataOptions = mapping.toDataOptions({ slots: {}, settings: {} });
    expect(dataOptions).toStrictEqual({
      boxType: undefined,
      outliersEnabled: undefined,
      category: [],
      value: [],
      x: undefined,
      breakBy: [],
    });
  });

  it('owns only its slots and declared settings', () => {
    const dataOptions = mapping.toDataOptions({
      slots: { value: [revenue] },
      settings: { boxType: 'iqr', undeclared: true },
    });
    expect(dataOptions).not.toHaveProperty('undeclared');
    expect(
      mapping.fromDataOptions({
        value: [revenue],
        seriesToColorMap: { a: '#fff' },
        boxType: 'iqr',
      }),
    ).toStrictEqual({
      slots: { category: [], value: [revenue], x: [], 'break-by': [] },
      settings: { boxType: 'iqr' },
    });
  });

  it('reads the slot items and the settings back', () => {
    expect(
      mapping.fromDataOptions({
        category: [category],
        value: [revenue, cost],
        x: year,
        breakBy: [category],
        boxType: 'extremums',
        outliersEnabled: false,
      }),
    ).toStrictEqual({
      slots: { category: [category], value: [revenue, cost], x: [year], 'break-by': [category] },
      settings: { boxType: 'extremums', outliersEnabled: false },
    });
  });

  it('round-trips data options when the editor overlays the output on the previous options', () => {
    const previous = {
      category: [category],
      value: [revenue],
      x: year,
      breakBy: [],
      boxType: 'iqr',
      seriesToColorMap: { Female: '#f00' },
    };
    const { slots, settings } = mapping.fromDataOptions(previous);
    expect({ ...previous, ...mapping.toDataOptions({ slots, settings }) }).toEqual(previous);
  });

  it('maps nothing for a type without a data panel', () => {
    const empty = slotDataOptionsMapping(undefined);
    expect(empty.toDataOptions({ slots: { value: [revenue] }, settings: {} })).toStrictEqual({});
    expect(empty.fromDataOptions({ value: [revenue] })).toStrictEqual({ slots: {}, settings: {} });
  });
});

describe('getDataOptionsMapping', () => {
  it("returns the type's own mapping when it has one", () => {
    const own: WidgetDataOptionsMapping = {
      toDataOptions: () => ({}),
      fromDataOptions: () => ({ slots: {}, settings: {} }),
    };
    expect(getDataOptionsMapping({ dataPanel: { config }, dataOptionsMapping: own })).toBe(own);
  });

  it('falls back to the default mapping over the data panel', () => {
    const mapping = getDataOptionsMapping({ dataPanel: { config } });
    expect(mapping.fromDataOptions({ x: year }).slots.x).toEqual([year]);
  });
});
