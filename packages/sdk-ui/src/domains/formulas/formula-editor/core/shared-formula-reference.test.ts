import { createAttribute, measureFactory } from '@sisense/sdk-data';
import { describe, expect, it } from 'vitest';

import {
  referenceSharedFormula,
  referenceSharedFormulas,
  sharedFormulaOidOf,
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
