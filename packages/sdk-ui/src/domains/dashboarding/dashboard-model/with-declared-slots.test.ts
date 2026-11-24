import { measureFactory } from '@sisense/sdk-data';

import * as DM from '@/__test-helpers__/sample-ecommerce';
import type { DataPanelInput, WidgetMetadata } from '@/domains/widgets/widget-metadata/types';
import type { GenericDataOptions } from '@/types.js';

import { withDeclaredSlotPanels, withDeclaredSlots } from './with-declared-slots';

const revenue = { column: measureFactory.sum(DM.Commerce.Revenue) };
const cost = { column: measureFactory.sum(DM.Commerce.Cost) };
const ageRange = { column: DM.Commerce.AgeRange };

const INPUTS: DataPanelInput[] = [
  { name: 'category', type: 'dimension' },
  { name: 'breakBy', type: 'dimension' },
  { name: 'value', type: 'measure' },
];

const SINGLE_FIRST: DataPanelInput[] = [
  { name: 'value', type: 'measure', cardinality: 'single' },
  { name: 'category', type: 'dimension' },
];

const typeWithSlots = (inputs: readonly DataPanelInput[]): Pick<WidgetMetadata, 'dataPanel'> => ({
  dataPanel: { config: { inputs } },
});

describe('withDeclaredSlots', () => {
  it('adds every slot the caller left out, in declared order', () => {
    const result = withDeclaredSlots(typeWithSlots(INPUTS))({ value: [revenue] });

    expect(Object.keys(result)).toEqual(['category', 'breakBy', 'value']);
    expect(result).toEqual({ category: [], breakBy: [], value: [revenue] });
  });

  it('reorders the caller keys into declared order and keeps undeclared keys after them', () => {
    const dataOptions = {
      value: [revenue],
      category: [ageRange],
      seriesToColorMap: [],
    };

    const result = withDeclaredSlots(typeWithSlots(INPUTS))(dataOptions);

    expect(Object.keys(result)).toEqual(['category', 'breakBy', 'value', 'seriesToColorMap']);
    expect(result.value).toEqual([revenue]);
    expect(result.category).toEqual([ageRange]);
  });

  it('keeps the caller items of every declared slot', () => {
    const result = withDeclaredSlots(typeWithSlots(INPUTS))({ value: [revenue, cost] });

    expect(result.value).toEqual([revenue, cost]);
  });

  it('reads the keys of a declared name that is not a data options key through the mapping', () => {
    const result = withDeclaredSlots(typeWithSlots([{ name: 'break by', type: 'dimension' }]))({
      breakBy: [ageRange],
    });

    // The mapping maps the slot `break by` to the data options key `breakBy`.
    expect(result).toEqual({ breakBy: [ageRange] });
  });

  it('creates the data options key of a declared name the caller left out', () => {
    const result = withDeclaredSlots(typeWithSlots([{ name: 'break by', type: 'dimension' }]))({});

    // The key comes from the slot, not from the caller: without the mapping the result is `{}`.
    expect(result).toEqual({ breakBy: [] });
  });

  it('goes through the type own mapping when it declares one', () => {
    const ownMapping = {
      dataPanel: { config: { inputs: INPUTS } },
      dataOptionsMapping: {
        toDataOptions: () => ({ onlyKey: [revenue] }),
        fromDataOptions: () => ({ slots: {}, settings: {} }),
      },
    };

    expect(withDeclaredSlots(ownMapping)({ value: [cost] })).toEqual({
      onlyKey: [revenue],
      value: [cost],
    });
  });

  it('folds a caller key written as the declared name onto the key of its slot', () => {
    const result = withDeclaredSlots(typeWithSlots([{ name: 'break by', type: 'dimension' }]))({
      'break by': [ageRange],
    });

    // One key, so the widget posts one panel for the slot, not an empty one and a full one.
    expect(result).toEqual({ breakBy: [ageRange] });
  });

  it('folds a caller key that is another spelling of the declared name onto the slot key', () => {
    // `break-by` is not the declared name, but it camelCases to the slot's key, and loading reads
    // every saved panel into `camelCase(panel.name)` — so it is an alias, not a key of its own.
    const result = withDeclaredSlots(typeWithSlots([{ name: 'break by', type: 'dimension' }]))({
      'break-by': [ageRange],
    });

    expect(result).toEqual({ breakBy: [ageRange] });
  });

  it('keeps one key when several spellings of one slot are given, by precedence', () => {
    // The declared name wins over any other spelling; every other alias is dropped, because they
    // would post panels named alike that loading cannot tell apart.
    const result = withDeclaredSlots(typeWithSlots([{ name: 'break by', type: 'dimension' }]))({
      'break-by': [revenue],
      'break by': [ageRange],
    });

    expect(result).toEqual({ breakBy: [ageRange] });
  });

  it('drops a caller key written as the declared name when the slot key is given too', () => {
    const result = withDeclaredSlots(typeWithSlots([{ name: 'break by', type: 'dimension' }]))({
      breakBy: [ageRange],
      'break by': [revenue],
    });

    // A declared name is an alias of its slot's key, not a key of its own. Keeping both would
    // post two panels named `break by` — the mapping's key renamed by the overlay, and the alias
    // passed through under that same name — which loading cannot tell apart.
    expect(result).toEqual({ breakBy: [ageRange] });
  });

  it('writes a slot of cardinality single as a list, as loading reads it', () => {
    const result = withDeclaredSlots(typeWithSlots(SINGLE_FIRST))({ category: [ageRange] });

    expect(Object.keys(result)).toEqual(['value', 'category']);
    expect(result).toEqual({ value: [], category: [ageRange] });
  });

  it('keeps the item of a single slot an untyped caller passed bare', () => {
    // `GenericDataOptions` types every key as a list; an untyped caller can pass the bare item a
    // `'single'` slot holds in the editor's data options.
    const result = withDeclaredSlots(typeWithSlots(SINGLE_FIRST))({
      value: revenue,
    } as unknown as GenericDataOptions);

    expect(result).toEqual({ value: [revenue], category: [] });
  });

  it('keeps the items of a single slot the caller passed as a list', () => {
    const result = withDeclaredSlots(typeWithSlots(SINGLE_FIRST))({ value: [revenue] });

    expect(result).toEqual({ value: [revenue], category: [] });
  });

  it('writes a cleared optional-tuple slot as an empty list', () => {
    const result = withDeclaredSlots(
      typeWithSlots([{ name: 'size', type: 'measure', cardinality: 'optional-tuple' }]),
    )({});

    expect(result).toEqual({ size: [] });
  });

  it('takes data options an untyped caller left undefined as empty ones', () => {
    expect(withDeclaredSlots(typeWithSlots(INPUTS))(undefined)).toEqual({
      category: [],
      breakBy: [],
      value: [],
    });
  });

  it('gives a type without a data panel the caller data options unchanged', () => {
    expect(withDeclaredSlots({})({ value: [revenue] })).toEqual({ value: [revenue] });
  });
});

describe('withDeclaredSlotPanels', () => {
  it('sets one empty panel per declared slot, in declared order, under the declared name', () => {
    const result = withDeclaredSlotPanels(INPUTS, 'my-plugin')();

    expect(result.partialDtoOptions?.panels).toEqual([
      { name: 'category', items: [] },
      { name: 'breakBy', items: [] },
      { name: 'value', items: [] },
    ]);
    expect(result.partialDtoOptions?.type).toBe('my-plugin');
  });

  it('writes a declared name that is no data options key as declared', () => {
    const result = withDeclaredSlotPanels([{ name: 'break by', type: 'dimension' }], 'my-plugin');

    expect(result()?.partialDtoOptions?.panels).toEqual([{ name: 'break by', items: [] }]);
  });

  it('keeps the other options and the other partialDtoOptions fields', () => {
    const result = withDeclaredSlotPanels(
      INPUTS,
      'my-plugin',
    )({
      filtersOptions: { applyMode: 'filter' },
      partialDtoOptions: { options: { dashboardFiltersMode: 'filter', selector: false } },
    });

    expect(result.filtersOptions).toEqual({ applyMode: 'filter' });
    expect(result.partialDtoOptions?.options).toEqual({
      dashboardFiltersMode: 'filter',
      selector: false,
    });
    expect(result.partialDtoOptions?.panels).toHaveLength(3);
  });
});
