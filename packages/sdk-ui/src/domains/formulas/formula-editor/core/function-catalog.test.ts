import { describe, expect, it } from 'vitest';

import {
  defaultFunctionCatalog as catalog,
  filterCatalogForOutputType,
  formatSignature,
  FUNCTION_GROUP_ORDER,
  parseParams,
  searchCatalog,
} from './function-catalog';

const byGroup = (group: string) => catalog.filter((entry) => entry.group === group);
const find = (name: string) => {
  const entry = catalog.find((candidate) => candidate.name === name);
  if (!entry) throw new Error(`no catalogue entry named ${name}`);
  return entry;
};

describe('the catalogue', () => {
  it('is Fusion’s own — 97 functions in 5 groups', () => {
    expect(catalog).toHaveLength(97);
    expect(FUNCTION_GROUP_ORDER).toEqual(['statistical', 'text', 'math', 'datetime', 'other']);
    expect(byGroup('statistical')).toHaveLength(27);
    expect(byGroup('text')).toHaveLength(5);
    expect(byGroup('math')).toHaveLength(22);
    expect(byGroup('datetime')).toHaveLength(35);
    expect(byGroup('other')).toHaveLength(8);
  });

  it('keeps the keyword apart from the name the list reads', () => {
    expect(find('Avg').displayName).toBe('Average');
    expect(find('DupCount').displayName).toBe('Count All');
    expect(find('Sqrt').displayName).toBe('Square root');
  });

  it('keeps the source’s own oddities rather than tidying them', () => {
    // Same shape, same use, two groups — the board flags it, the source says so.
    expect(find('Sum').group).toBe('math');
    expect(find('Avg').group).toBe('statistical');
    // And the names say the opposite of what these two do.
    expect(find('Count').description).toContain('unique');
    expect(find('DupCount').description).toContain('including duplicates');
  });

  it('carries every form a function takes', () => {
    const min = find('MIN');
    expect(min.signatures).toHaveLength(3);
    expect(min.signatures.map((s) => s.description)).toEqual([
      'Returns the minimum value among the given values.',
      'Returns the earliest date among the given dates.',
      'Returns the minimal aggregation value from all aggregated group-by members.',
    ]);
  });

  it('marks what a Live model does not have', () => {
    expect(find('CORREL').live).toBe(false);
    expect(find('Sum').live).toBeUndefined();
    expect(catalog.filter((entry) => entry.live === false)).toHaveLength(34);
  });

  it('marks the functions that mean nothing outside a scope', () => {
    expect(catalog.filter((entry) => entry.scopeOnly).map((entry) => entry.name)).toEqual([
      'Next',
      'Now',
      'Prev',
    ]);
    // The flag replaces the sentence it was read from.
    expect(find('Prev').description).not.toContain('Scope function only');
  });
});

describe('filterCatalogForOutputType', () => {
  it('drops Text and the calc-dim-only entries from a measure formula', () => {
    const measure = filterCatalogForOutputType(catalog, 'measure');
    expect(measure.some((entry) => entry.group === 'text')).toBe(false);
    expect(measure.some((entry) => entry.name === 'CurrentDate')).toBe(false);
    expect(measure.some((entry) => entry.name === 'Sum')).toBe(true);
  });

  it('leaves a calculated dimension the twelve it can actually use', () => {
    const calcDim = filterCatalogForOutputType(catalog, 'calculatedDimension');
    expect(calcDim).toHaveLength(12);
    expect([...new Set(calcDim.map((entry) => entry.group))].sort()).toEqual([
      'datetime',
      'other',
      'text',
    ]);
  });
});

describe('searchCatalog', () => {
  it('finds a row by the keyword its name hides', () => {
    const hits = searchCatalog(catalog, 'avg');
    expect(hits.map((entry) => entry.displayName)).toContain('Average');
  });

  it('finds a whole group by its name', () => {
    expect(searchCatalog(catalog, 'text')).toEqual(byGroup('text'));
  });

  it('matches the display name too', () => {
    expect(searchCatalog(catalog, 'square root').map((entry) => entry.name)).toEqual(['Sqrt']);
  });

  it('returns everything for an empty query', () => {
    expect(searchCatalog(catalog, '  ')).toHaveLength(97);
  });
});

describe('parseParams', () => {
  it('reads required and optional arguments off the notation', () => {
    expect(parseParams('( <aggregation>, [ASC/DESC], [Rank Type] )')).toEqual([
      { name: 'aggregation', optional: false },
      { name: 'ASC/DESC', optional: true },
      { name: 'Rank Type', optional: true },
    ]);
  });

  it('reads an optional trailing argument', () => {
    expect(
      parseParams('( <Expression>, <numeric value index>, [<numeric value length>] )'),
    ).toEqual([
      { name: 'Expression', optional: false },
      { name: 'numeric value index', optional: false },
      { name: 'numeric value length', optional: true },
    ]);
  });

  it('reads a call with no arguments', () => {
    expect(parseParams('()')).toEqual([]);
  });

  it('builds the signature line the hover shows', () => {
    expect(formatSignature(find('CORREL'))).toBe('CORREL( <numeric field A>, <numeric field B> )');
    expect(formatSignature(find('MIN'), 1)).toBe('MIN( <date field> )');
  });
});
