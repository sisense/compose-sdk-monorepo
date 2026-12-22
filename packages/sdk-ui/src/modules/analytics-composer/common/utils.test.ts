import type { ChartWidgetProps } from '@/domains/widgets/components/chart-widget/types';

import { checkIfMeasuresExist, sanitizeDimensionId } from './utils.js';

describe('utils', () => {
  it('should sanitizeDimensionId', () => {
    expect(sanitizeDimensionId('[Table Name.Column Name (Calendar)]')).toBe(
      '[Table Name.Column Name]',
    );
    expect(sanitizeDimensionId('[Commerce.Date (Calendar)]')).toBe('[Commerce.Date]');
    expect(sanitizeDimensionId('[Commerce.Date  (Calendar) ]')).toBe(
      '[Commerce.Date  (Calendar) ]',
    );
    expect(sanitizeDimensionId('[(Calendar)]')).toBe('[(Calendar)]');
    expect(sanitizeDimensionId('[Table Name.(Calendar)]')).toBe('[Table Name.(Calendar)]');
  });
});

describe('checkIfMeasuresExist', () => {
  const widget = (chartType: string, dataOptions: object) =>
    ({ chartType, dataOptions, dataSource: 'Sample ECommerce' } as ChartWidgetProps);

  it('counts a scattermap size column as a measure, with or without an expression', () => {
    expect(checkIfMeasuresExist(widget('scattermap', { geo: [], size: { column: {} } }))).toBe(
      true,
    );
    expect(
      checkIfMeasuresExist(
        widget('scattermap', { geo: [], size: { column: { expression: '[a]' } } }),
      ),
    ).toBe(true);
    expect(checkIfMeasuresExist(widget('scattermap', { geo: [] }))).toBe(false);
  });

  it('returns false, not the missing expression, for a scattermap color column without one', () => {
    expect(checkIfMeasuresExist(widget('scattermap', { geo: [], colorBy: { column: {} } }))).toBe(
      false,
    );
  });

  it('counts a table column as a measure only when its expression has parentheses', () => {
    expect(
      checkIfMeasuresExist(widget('table', { columns: [{ column: { expression: 'sum([a])' } }] })),
    ).toBe(true);
    expect(
      checkIfMeasuresExist(widget('table', { columns: [{ column: { expression: '[a]' } }] })),
    ).toBe(false);
    expect(checkIfMeasuresExist(widget('table', { columns: [{ column: {} }] }))).toBe(false);
  });
});
