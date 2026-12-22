import { describe, expect, it } from 'vitest';

import { fitQueryDefinitionToRow } from './query-definition-overflow';
import type { QueryDefinitionViewModel } from './types';

const viewModel: QueryDefinitionViewModel = [
  { type: 'pill', label: 'Total revenue', category: 'measure', id: 'm' },
  { type: 'connector', label: 'by' },
  { type: 'pill', label: 'Country', category: 'dimension', id: 'd' },
  { type: 'connector', label: 'where' },
  { type: 'pill', label: 'Top 10', category: 'filter', id: 'f1' },
  { type: 'pill', label: 'Age: 18+', category: 'filter', id: 'f2' },
];

// Row of all items: 100 + 20 + 60 + 30 + 50 + 50 + 5 gaps of 4 = 330.
const base = {
  itemWidths: [100, 20, 60, 30, 50, 50],
  overflowWidth: 24,
  gap: 4,
};

const labels = (items: QueryDefinitionViewModel) =>
  items.map((item) => (item.type === 'pill' ? item.label : `<${item.label}>`));

describe('fitQueryDefinitionToRow', () => {
  it('shows everything when it fits', () => {
    const { visible, hidden } = fitQueryDefinitionToRow(viewModel, {
      ...base,
      availableWidth: 400,
    });
    expect(visible).toBe(viewModel);
    expect(hidden).toEqual([]);
  });

  it('keeps a pixel of slack so a measured fit is never squeezed', () => {
    const exact = fitQueryDefinitionToRow(viewModel, { ...base, availableWidth: 330 });
    expect(exact.hidden).not.toHaveLength(0);
    const roomy = fitQueryDefinitionToRow(viewModel, { ...base, availableWidth: 331 });
    expect(roomy.hidden).toEqual([]);
  });

  it('hides trailing pills behind the indicator, reserving its width', () => {
    // 100 + 4 + 20 + 4 + 60 = 188; plus gap and indicator = 216; the next pill would need 306.
    const { visible, hidden } = fitQueryDefinitionToRow(viewModel, {
      ...base,
      availableWidth: 250,
    });
    expect(labels(visible)).toEqual(['Total revenue', '<by>', 'Country']);
    expect(hidden.map((pill) => pill.label)).toEqual(['Top 10', 'Age: 18+']);
  });

  it('never leaves a connector dangling before the indicator', () => {
    // Fits through "Country" and its connector but not the next pill.
    const { visible } = fitQueryDefinitionToRow(viewModel, { ...base, availableWidth: 270 });
    expect(labels(visible).at(-1)).toBe('Country');
  });

  it('keeps only the first pill when nothing else fits', () => {
    const { visible, hidden } = fitQueryDefinitionToRow(viewModel, {
      ...base,
      availableWidth: 130,
    });
    expect(labels(visible)).toEqual(['Total revenue']);
    expect(hidden).toHaveLength(3);
  });

  it('keeps the first pill even when it alone is wider than the row', () => {
    const { visible, hidden } = fitQueryDefinitionToRow(viewModel, { ...base, availableWidth: 40 });
    expect(labels(visible)).toEqual(['Total revenue']);
    expect(hidden).toHaveLength(3);
  });

  it('shows everything when measurements do not match the view model', () => {
    const { visible, hidden } = fitQueryDefinitionToRow(viewModel, {
      ...base,
      itemWidths: [100],
      availableWidth: 10,
    });
    expect(visible).toBe(viewModel);
    expect(hidden).toEqual([]);
  });

  it('shows everything for an empty view model', () => {
    const { visible, hidden } = fitQueryDefinitionToRow([], {
      itemWidths: [],
      availableWidth: 0,
      overflowWidth: 0,
      gap: 4,
    });
    expect(visible).toEqual([]);
    expect(hidden).toEqual([]);
  });

  it('does not mutate the view model', () => {
    const snapshot = [...viewModel];
    fitQueryDefinitionToRow(viewModel, { ...base, availableWidth: 250 });
    expect(viewModel).toEqual(snapshot);
  });
});
