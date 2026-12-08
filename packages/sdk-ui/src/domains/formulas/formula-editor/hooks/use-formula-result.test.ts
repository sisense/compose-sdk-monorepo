import { createAttribute, measureFactory } from '@sisense/sdk-data';
import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { useFormulaResult } from './use-formula-result';

const dataSource = { title: 'Sample ECommerce', live: false };
const revenue = createAttribute({
  name: 'Revenue',
  type: 'numeric-attribute',
  expression: '[Commerce.Revenue]',
  dataSource,
});
const measure = measureFactory.customFormula('Total', 'SUM([Revenue])', { Revenue: revenue });

describe('useFormulaResult', () => {
  it('settles without a Sisense context instead of re-rendering in a loop', () => {
    let renders = 0;
    const { result } = renderHook(() => {
      renders += 1;
      if (renders > 20) throw new Error('render loop');
      return useFormulaResult('Sample ECommerce', measure, true);
    });

    expect(result.current.isError).toBe(true);
    // The failure itself, for the preview to say why.
    expect(result.current.error).toBeInstanceOf(Error);
    expect(renders).toBeLessThan(10);
  });
});
