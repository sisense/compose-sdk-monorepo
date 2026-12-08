import {
  type CalculatedMeasure,
  createAttribute,
  DimensionalCalculatedMeasure,
  filterFactory,
  isRankingFilter,
  measureFactory,
} from '@sisense/sdk-data';
import { describe, expect, it } from 'vitest';

import {
  referenceSharedFormula,
  referenceSharedFormulas,
  sharedFormulaOidOf,
  sharedFormulaOutputType,
  withoutSharedFormula,
  withSavedSharedFormula,
} from './shared-formula-reference';

const cost = createAttribute({
  name: 'Cost',
  type: 'numeric-attribute',
  expression: '[Commerce.Cost]',
  dataSource: { title: 'Sample ECommerce', live: false },
});
const myFormula = measureFactory.customFormula('My Formula', 'SUM([Cost])', { Cost: cost });

describe('referenceSharedFormula', () => {
  it('reads as the shared formula it stands for', () => {
    const reference = referenceSharedFormula(myFormula, 'f-1');

    expect(reference.name).toBe('My Formula');
    expect(reference.expression).toBe('SUM([Cost])');
    expect(sharedFormulaOidOf(reference)).toBe('f-1');
    expect(sharedFormulaOidOf(myFormula)).toBeUndefined();
  });

  it('names the shared formula by id in the JAQL of a formula that uses it', () => {
    const outer = measureFactory.customFormula('Outer', '[My Formula] * 2', {
      'My Formula': referenceSharedFormula(myFormula, 'f-1'),
    });

    expect(outer.jaql().jaql.context['[My Formula]']).toMatchObject({
      title: 'My Formula',
      formula: 'SUM([Cost])',
      oid: 'f-1',
    });
  });

  it('names it on its own as well', () => {
    expect(referenceSharedFormula(myFormula, 'f-1').jaql()).toMatchObject({
      jaql: { formula: 'SUM([Cost])', oid: 'f-1' },
    });
  });
});

describe('referenceSharedFormulas', () => {
  const saved = [{ name: 'My Formula', expression: 'SUM([Cost])', oid: 'f-1' }];

  it('keeps a copy of a listed shared formula as a reference to it, by name', () => {
    const context = referenceSharedFormulas({ Cost: cost, 'My Formula': myFormula }, saved);

    expect(sharedFormulaOidOf(context['My Formula'])).toBe('f-1');
    expect(context.Cost).toBe(cost);
  });

  it('returns the same context when nothing in it is a listed shared formula', () => {
    const context = { Cost: cost };

    expect(referenceSharedFormulas(context, saved)).toBe(context);
    expect(referenceSharedFormulas({ Other: myFormula }, [])).toEqual({ Other: myFormula });
  });
});

describe('withSavedSharedFormula', () => {
  const formula = { name: 'My Formula', oid: 'f-1' };
  const quantity = createAttribute({
    name: 'Quantity',
    type: 'numeric-attribute',
    expression: '[Commerce.Quantity]',
    dataSource: { title: 'Sample ECommerce', live: false },
  });
  // The definition as Edit shared formula saves it, under whatever name its draft had.
  const definition = measureFactory.customFormula('Custom formula', 'SUM([Quantity]) / 2', {
    Quantity: quantity,
  });
  const redefined = { definition, name: 'My Formula', description: 'Half the units.' };

  it("points a token of the shared formula at its new definition, under the token's own name", () => {
    const context = withSavedSharedFormula(
      {
        Cost: cost,
        Spend: referenceSharedFormula(
          measureFactory.customFormula('Spend', 'SUM([Cost])', { Cost: cost }),
          'f-1',
        ),
      },
      formula,
      redefined,
    );

    const token = context.Spend as CalculatedMeasure;
    expect(token.name).toBe('Spend');
    expect(token.expression).toBe('SUM([Quantity]) / 2');
    expect(token.context).toEqual({ '[Quantity]': quantity });
    expect(token.description).toBe('Half the units.');
    expect(sharedFormulaOidOf(token)).toBe('f-1');
    expect(context.Cost).toBe(cost);
  });

  it('updates a copy that came in with the formula, by name', () => {
    const context = withSavedSharedFormula({ 'My Formula': myFormula }, formula, redefined);

    expect(context['My Formula'].expression).toBe('SUM([Quantity]) / 2');
    expect(sharedFormulaOidOf(context['My Formula'])).toBe('f-1');
  });

  it('updates the shared formula inside another shared formula that uses it', () => {
    const outer = referenceSharedFormula(
      measureFactory.customFormula('Outer', '[My Formula] * 2', {
        'My Formula': referenceSharedFormula(myFormula, 'f-1'),
      }),
      'f-2',
    );

    const context = withSavedSharedFormula({ Outer: outer }, formula, redefined);

    const updated = context.Outer;
    expect(updated.expression).toBe('[My Formula] * 2');
    expect(sharedFormulaOidOf(updated)).toBe('f-2');
    expect((updated.context['[My Formula]'] as CalculatedMeasure).expression).toBe(
      'SUM([Quantity]) / 2',
    );
  });

  it('gives its element the new name and description, and keeps its definition, when only its details change', () => {
    const context = withSavedSharedFormula(
      { 'My Formula': referenceSharedFormula(myFormula, 'f-1') },
      formula,
      { name: 'Units', description: 'All the units.' },
    );

    const token = context['My Formula'];
    expect(token.name).toBe('Units');
    expect(token.description).toBe('All the units.');
    expect(token.expression).toBe('SUM([Cost])');
    expect(sharedFormulaOidOf(token)).toBe('f-1');
  });

  it('takes the type the server read the definition as, and keeps the stored one without it', () => {
    // A formula that answers with a date says so only through the type it was stored with.
    const dated = referenceSharedFormula(
      new DimensionalCalculatedMeasure(
        'My Formula',
        'ADDMONTHS(MAX([Cost]), 1)',
        { '[Cost]': cost },
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        'datetime',
      ),
      'f-1',
    );

    const save = (saved: Parameters<typeof withSavedSharedFormula>[2]) =>
      withSavedSharedFormula({ Mine: dated }, formula, saved).Mine;

    expect(save(redefined)).toHaveProperty('datatype', 'datetime');
    expect(save({ name: 'Units' })).toHaveProperty('datatype', 'datetime');
    expect(save({ ...redefined, datatype: 'numeric' })).toHaveProperty('datatype', 'numeric');
  });

  it('returns the same context when the save does not change it, or it does not use the formula', () => {
    const context = { Cost: cost, Mine: referenceSharedFormula(myFormula, 'f-1') };

    expect(withSavedSharedFormula(context, formula, { name: 'My Formula' })).toBe(context);
    expect(withSavedSharedFormula(context, { name: 'Elsewhere', oid: 'f-9' }, redefined)).toBe(
      context,
    );
  });
});

describe('withoutSharedFormula', () => {
  it('turns each reference to the deleted formula into a copy of it, also inside another formula', () => {
    const deleted = referenceSharedFormula(myFormula, 'f-1');
    const outer = referenceSharedFormula(
      measureFactory.customFormula('Outer', '[My Formula] * 2', { 'My Formula': deleted }),
      'f-2',
    );

    const context = withoutSharedFormula(
      { 'My Formula': deleted, Outer: outer, Cost: cost },
      'f-1',
    );

    // The definition stays, with the context it reads; only the link to the deleted formula goes.
    const definition = { expression: 'SUM([Cost])', context: { '[Cost]': cost } };
    expect(context['My Formula']).toMatchObject(definition);
    expect(sharedFormulaOidOf(context['My Formula'])).toBeUndefined();
    expect(context.Outer).toMatchObject({
      expression: '[My Formula] * 2',
      context: { '[My Formula]': definition },
    });
    expect(sharedFormulaOidOf(context.Outer)).toBe('f-2');
    expect(context.Outer).not.toBe(outer);
    expect(
      sharedFormulaOidOf((context.Outer as CalculatedMeasure).context['[My Formula]']),
    ).toBeUndefined();
    expect(context.Cost).toBe(cost);
  });

  it('returns the same context when nothing in it refers to the deleted formula', () => {
    const context = { Outer: referenceSharedFormula(myFormula, 'f-2'), Cost: cost };

    expect(withoutSharedFormula(context, 'f-1')).toBe(context);
  });

  it('ranks a Top or Bottom filter by a copy, also one inside what another filter ranks by', () => {
    const brand = createAttribute({
      name: 'Brand',
      type: 'text-attribute',
      expression: '[Brand.Brand]',
    });
    const ranking = measureFactory.customFormula('Ranking', '(SUM([Cost]), [csdkFilter0])', {
      Cost: cost,
      csdkFilter0: filterFactory.topRanking(brand, referenceSharedFormula(myFormula, 'f-1'), 5),
    });
    const outer = filterFactory.bottomRanking(brand, ranking, 10);

    const { Brand } = withoutSharedFormula({ Brand: outer }, 'f-1');

    // The same filter — a Bottom 10 on Brand — ranked by a copy of what it ranked by.
    expect(isRankingFilter(Brand)).toBe(true);
    expect(Brand).toMatchObject({ attribute: brand, count: 10 });
    const sent = JSON.stringify(Brand.jaql());
    expect(sent).toContain('"bottom":10');
    expect(sent).not.toContain('"oid"');
    expect(sent).toContain('SUM([Cost])');
  });
});

describe('sharedFormulaOutputType', () => {
  it('reads a calculated dimension, or a column saved as a formula, as one, and the rest as measures', () => {
    expect(sharedFormulaOutputType({ kind: 'calculated_dimension' })).toBe('calculatedDimension');
    expect(sharedFormulaOutputType({ kind: 'dimension' })).toBe('calculatedDimension');
    expect(sharedFormulaOutputType({ kind: 'measure' })).toBe('measure');
    // Saved before instances recorded the kind.
    expect(sharedFormulaOutputType({})).toBe('measure');
  });
});
