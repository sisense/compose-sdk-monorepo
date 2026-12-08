import { type Filter, isFilterRelations, isMembersFilter } from '@sisense/sdk-data';
import { describe, expect, it } from 'vitest';

import {
  MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
  MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
} from '../../../__mocks__/mock-data-sources.js';
import { translateFiltersFromJSON } from '../../constructs/filters/translate-filters-from-json.js';
import type { Arg, FunctionCall } from '../../types.js';
import { getErrors, getSuccessData } from '../utils/translation-helpers.js';
import { combineEntriesOnOneColumn, normalizeFilterNode } from './normalize-filter-json.js';

const context = {
  dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
  tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
};
const fn = (name: string, ...args: Arg[]): FunctionCall => ({
  function: `filterFactory.${name}`,
  args,
});
const COUNTRY = 'DM.Country.Country';

function translate(data: unknown[]): Filter[] {
  const result = translateFiltersFromJSON({ data, context });
  if (!result.success) throw new Error(getErrors(result).join('; '));
  const filters = getSuccessData(result);
  if (isFilterRelations(filters)) throw new Error('expected plain filters');
  return filters;
}

/** The filter type the JAQL carries (`members`, `contains`, `or`, `and`, `last`, …). */
function jaqlFilterKeys(filter: Filter): string[] {
  return Object.keys((filter.jaql().jaql as { filter: object }).filter);
}

describe('normalizeFilterNode', () => {
  it('gathers union arguments given one by one into the list the factory takes', () => {
    expect(
      normalizeFilterNode(fn('union', fn('equals', COUNTRY, 'A'), fn('equals', COUNTRY, 'B'))),
    ).toEqual(fn('union', [fn('equals', COUNTRY, 'A'), fn('equals', COUNTRY, 'B')]));
  });

  it('gathers a list among spread union arguments into the list instead of the config slot', () => {
    const [a, b] = [fn('equals', COUNTRY, 'A'), fn('equals', COUNTRY, 'B')];
    expect(normalizeFilterNode(fn('union', a, [b]))).toEqual(fn('union', [a, b]));
  });

  it('leaves exclude with more arguments than the factory takes for the translator to reject', () => {
    const node = fn('exclude', fn('contains', COUNTRY, 'an'), null, {}, 'extra');
    expect(normalizeFilterNode(node)).toEqual(node);
  });

  it('leaves a config in the anchor slot when the config slot is taken', () => {
    const node = fn(
      'dateRelativeTo',
      'DM.Commerce.Date.Months',
      0,
      6,
      { a: 1 },
      { disabled: true },
    );
    expect(normalizeFilterNode(node)).toEqual(node);
  });

  it('turns exclude around a text condition into the negated condition', () => {
    expect(normalizeFilterNode(fn('exclude', fn('contains', COUNTRY, 'land')))).toEqual(
      fn('doesntContain', COUNTRY, 'land'),
    );
  });

  it('keeps exclude around a members filter as it is', () => {
    const node = fn('exclude', fn('members', COUNTRY, ['Canada']));
    expect(normalizeFilterNode(node)).toEqual(node);
  });

  it('moves a config passed as the dateRelative anchor to the config slot', () => {
    const config = { disabled: false };
    expect(
      normalizeFilterNode(fn('dateRelativeTo', 'DM.Commerce.Date.Months', 0, 6, config)),
    ).toEqual(fn('dateRelativeTo', 'DM.Commerce.Date.Months', 0, 6, null, config));
  });

  it('turns logic.or of conditions on one column into one union filter', () => {
    expect(
      normalizeFilterNode(
        fn('logic.or', fn('startsWith', COUNTRY, 'A'), fn('endsWith', COUNTRY, 'a')),
      ),
    ).toEqual(fn('union', [fn('startsWith', COUNTRY, 'A'), fn('endsWith', COUNTRY, 'a')]));
  });

  it('flattens a list inside logic.and on one column into one intersection', () => {
    const [a, b, c] = [
      fn('startsWith', COUNTRY, 'U'),
      fn('endsWith', COUNTRY, 's'),
      fn('contains', COUNTRY, 'n'),
    ];
    expect(normalizeFilterNode(fn('logic.and', [a, b], c))).toEqual(fn('intersection', [a, b, c]));
  });

  it('keeps a list inside logic.or as one AND group of the union', () => {
    expect(
      normalizeFilterNode(
        fn(
          'logic.or',
          [fn('startsWith', COUNTRY, 'S'), fn('endsWith', COUNTRY, 'n')],
          fn('equals', COUNTRY, 'Belgium'),
        ),
      ),
    ).toEqual(
      fn('union', [
        fn('intersection', [fn('startsWith', COUNTRY, 'S'), fn('endsWith', COUNTRY, 'n')]),
        fn('equals', COUNTRY, 'Belgium'),
      ]),
    );
  });

  it('negates an exclude inside a list of logic.or before combining it', () => {
    expect(
      normalizeFilterNode(
        fn(
          'logic.or',
          [fn('contains', COUNTRY, 'a'), fn('exclude', fn('contains', COUNTRY, 'x'))],
          fn('equals', COUNTRY, 'Belgium'),
        ),
      ),
    ).toEqual(
      fn('union', [
        fn('intersection', [fn('contains', COUNTRY, 'a'), fn('doesntContain', COUNTRY, 'x')]),
        fn('equals', COUNTRY, 'Belgium'),
      ]),
    );
  });

  it('combines logic.and of a condition and a one-column logic.or', () => {
    expect(
      normalizeFilterNode(
        fn(
          'logic.and',
          fn('contains', COUNTRY, 'a'),
          fn('logic.or', fn('startsWith', COUNTRY, 'S'), fn('endsWith', COUNTRY, 'n')),
        ),
      ),
    ).toEqual(
      fn('intersection', [
        fn('contains', COUNTRY, 'a'),
        fn('union', [fn('startsWith', COUNTRY, 'S'), fn('endsWith', COUNTRY, 'n')]),
      ]),
    );
  });

  it('leaves logic.or as a relation when a list inside it spans two columns', () => {
    const node = fn(
      'logic.or',
      [fn('startsWith', COUNTRY, 'S'), fn('equals', 'DM.Brand.Brand', 'Apple')],
      fn('equals', COUNTRY, 'Belgium'),
    );
    expect(normalizeFilterNode(node)).toEqual(node);
  });

  it('leaves logic.or across columns as a relation', () => {
    const node = fn(
      'logic.or',
      fn('equals', COUNTRY, 'Canada'),
      fn('equals', 'DM.Brand.Brand', 'Apple'),
    );
    expect(normalizeFilterNode(node)).toEqual(node);
  });
});

describe('combineEntriesOnOneColumn', () => {
  const entries = (...nodes: FunctionCall[]) =>
    nodes.map((node, index) => ({ index, original: node, node }));

  it('keeps different date levels apart', () => {
    const input = entries(
      fn('members', 'DM.Commerce.Date.Years', ['2012']),
      fn('members', 'DM.Commerce.Date.Months', ['2012-01']),
    );
    expect(combineEntriesOnOneColumn(input)).toEqual(input);
  });

  it('leaves a ranking and a members filter on one column apart', () => {
    const input = entries(
      fn(
        'topRanking',
        'DM.Brand.Brand',
        { function: 'measureFactory.sum', args: ['DM.Commerce.Revenue'] },
        5,
      ),
      fn('members', 'DM.Brand.Brand', ['Apple']),
    );
    expect(combineEntriesOnOneColumn(input)).toEqual(input);
  });

  it('keeps date levels whose case differs apart, since levels are case-sensitive', () => {
    const input = entries(
      fn('members', 'DM.Commerce.Date.Years', ['2012']),
      fn('members', 'DM.Commerce.Date.years', ['2013']),
    );
    expect(combineEntriesOnOneColumn(input)).toEqual(input);
  });

  it('combines table and column names whose case differs', () => {
    const input = entries(
      fn('members', COUNTRY, ['Canada']),
      fn('members', 'DM.country.COUNTRY', ['Spain']),
    );
    expect(combineEntriesOnOneColumn(input)).toHaveLength(1);
  });

  it('leaves single-select members entries apart', () => {
    const input = entries(
      fn('members', COUNTRY, ['Canada'], { enableMultiSelection: false }),
      fn('members', COUNTRY, ['Spain'], { enableMultiSelection: false }),
    );
    expect(combineEntriesOnOneColumn(input)).toEqual(input);
  });

  it('combines a one-column union with a sibling filter on that column', () => {
    const union = normalizeFilterNode(
      fn('logic.or', fn('equals', COUNTRY, 'United States'), fn('equals', COUNTRY, 'Canada')),
    );
    const members = fn('members', COUNTRY, ['Germany']);
    const [combined, ...rest] = combineEntriesOnOneColumn(entries(union, members));
    expect(rest).toHaveLength(0);
    expect(combined.node).toEqual(fn('intersection', [union, members]));
    expect(combined).toMatchObject({ index: 0, original: [union, members] });
  });
});

describe('translateFiltersFromJSON with the rewrites', () => {
  it('combines two members entries on one column into one filter with both values', () => {
    const [filter, ...rest] = translate([
      fn('members', COUNTRY, ['United States']),
      fn('members', COUNTRY, ['Canada']),
    ]);
    expect(rest).toHaveLength(0);
    expect(isMembersFilter(filter) && filter.members).toEqual(['United States', 'Canada']);
  });

  it('combines two conditions on one column into one AND filter, as the query engine reads them', () => {
    const filters = translate([fn('startsWith', COUNTRY, 'U'), fn('endsWith', COUNTRY, 'a')]);
    expect(filters).toHaveLength(1);
    expect(jaqlFilterKeys(filters[0])).toContain('and');
  });

  it('combines an included and an excluded members entry on one column into one filter', () => {
    const filters = translate([
      fn('members', COUNTRY, ['United States', 'Canada']),
      fn('members', COUNTRY, ['Canada'], { excludeMembers: true }),
    ]);
    expect(filters).toHaveLength(1);
    expect(jaqlFilterKeys(filters[0])).toContain('and');
  });

  it('reports an error at the caller index and JSON after combining earlier entries', () => {
    const unknown = fn('members', 'DM.Nope.Nope', ['x']);
    const result = translateFiltersFromJSON({
      data: [
        fn('members', COUNTRY, ['United States']),
        fn('members', COUNTRY, ['Canada']),
        unknown,
      ],
      context,
    });
    expect(result).toMatchObject({
      success: false,
      errors: [{ path: 'filters[2]', input: unknown }],
    });
  });

  it('translates exclude around equals, which failed before', () => {
    const [filter] = translate([fn('exclude', fn('equals', COUNTRY, 'Canada'))]);
    expect(jaqlFilterKeys(filter)).toContain('doesntEqual');
  });

  it('translates union with spread arguments, which failed before', () => {
    const filters = translate([
      fn('union', fn('equals', COUNTRY, 'Canada'), fn('equals', COUNTRY, 'Spain')),
    ]);
    expect(filters).toHaveLength(1);
    expect(jaqlFilterKeys(filters[0])).toContain('or');
  });

  it('translates a config in the dateRelative anchor slot, which failed before', () => {
    const filters = translate([
      fn('dateRelativeTo', 'DM.Commerce.Date.Months', 0, 6, { disabled: false }),
    ]);
    expect(filters).toHaveLength(1);
  });

  it('combines members entries whose configs differ only in default values', () => {
    const [filter, ...rest] = translate([
      fn('members', COUNTRY, ['United States'], null),
      fn('members', COUNTRY, ['Canada'], { excludeMembers: false }),
    ]);
    expect(rest).toHaveLength(0);
    expect(isMembersFilter(filter) && filter.members).toEqual(['United States', 'Canada']);
  });

  it('combines members entries when one sets only a members default', () => {
    const [filter, ...rest] = translate([
      fn('members', COUNTRY, ['United States'], { enableMultiSelection: true }),
      fn('members', COUNTRY, ['Canada']),
    ]);
    expect(rest).toHaveLength(0);
    expect(isMembersFilter(filter) && filter.members).toEqual(['United States', 'Canada']);
  });

  it('combines members entries whose configs differ only in key order or guid', () => {
    const filters = translate([
      fn('members', COUNTRY, ['United States'], { locked: true, disabled: true, guid: 'a' }),
      fn('members', COUNTRY, ['Canada'], { disabled: true, locked: true, guid: 'b' }),
    ]);
    expect(filters).toHaveLength(1);
    expect(isMembersFilter(filters[0]) && filters[0].members).toEqual(['United States', 'Canada']);
  });

  it('lists a value repeated across members entries once', () => {
    const [filter] = translate([
      fn('members', COUNTRY, ['United States']),
      fn('members', COUNTRY, ['United States', 'Canada']),
    ]);
    expect(isMembersFilter(filter) && filter.members).toEqual(['United States', 'Canada']);
  });

  it('reports a union list with a non-filter item instead of throwing while combining', () => {
    const result = translateFiltersFromJSON({
      data: [fn('union', [fn('equals', COUNTRY, 'A'), 'B']), fn('members', COUNTRY, ['C'])],
      context,
    });
    expect(result).toMatchObject({ success: false, errors: [{ path: 'filters[0]' }] });
  });

  it('merges date members that only repeat after level normalization', () => {
    const [filter, ...rest] = translate([
      fn('members', 'DM.Commerce.Date.Years', ['2012']),
      fn('members', 'DM.Commerce.Date.Years', ['2012-01-01T00:00:00']),
    ]);
    expect(rest).toHaveLength(0);
    expect(isMembersFilter(filter) && filter.members).toHaveLength(1);
  });

  it('does not combine a column reference that fails on its own into a valid entry', () => {
    const invalid = fn('members', 'dm.country.country', ['Canada']);
    const result = translateFiltersFromJSON({
      data: [fn('members', COUNTRY, ['United States']), invalid],
      context,
    });
    expect(result).toMatchObject({
      success: false,
      errors: [{ path: 'filters[1]', input: invalid }],
    });
  });

  it('reports the caller JSON, not the rewrite, for an entry that fails after a rewrite', () => {
    const spread = fn('union', fn('equals', 'DM.Nope.Nope', 'a'), fn('equals', COUNTRY, 'b'));
    const result = translateFiltersFromJSON({ data: [spread], context });
    expect(result).toMatchObject({
      success: false,
      errors: [{ path: 'filters[0]', input: spread }],
    });
  });

  it('keeps exclude to its input filter when it negates a condition', () => {
    const [filter] = translate([
      fn('exclude', fn('equals', COUNTRY, 'Canada'), fn('members', COUNTRY, ['Canada', 'Spain'])),
    ]);
    expect((filter.jaql().jaql as { filter: object }).filter).toEqual({
      and: [{ members: ['Canada', 'Spain'] }, { doesntEqual: 'Canada' }],
    });
  });

  it("keeps exclude's own config on the intersection with its input filter", () => {
    const [filter] = translate([
      fn('exclude', fn('equals', COUNTRY, 'Canada'), fn('members', COUNTRY, ['Canada', 'Spain']), {
        disabled: true,
      }),
    ]);
    expect(filter.config.disabled).toBe(true);
  });

  it('keeps the config of a union given its filters one by one', () => {
    const [filter] = translate([
      fn('union', fn('equals', COUNTRY, 'A'), fn('equals', COUNTRY, 'B'), { disabled: true }),
    ]);
    expect(filter.config.disabled).toBe(true);
  });

  it("keeps exclude's own config when it negates a condition", () => {
    const [filter] = translate([
      fn('exclude', fn('contains', COUNTRY, 'an'), null, { disabled: true }),
    ]);
    expect(filter).toMatchObject({ operatorA: 'doesntContain', valueA: 'an' });
    expect(filter.config.disabled).toBe(true);
  });

  it('builds one filter for logic.or of an AND group and a condition on one column', () => {
    const filters = translate([
      fn(
        'logic.or',
        [fn('contains', COUNTRY, 'a'), fn('exclude', fn('contains', COUNTRY, 'x'))],
        fn('equals', COUNTRY, 'Belgium'),
      ),
    ]);
    expect(filters).toHaveLength(1);
    expect(jaqlFilterKeys(filters[0])).toEqual(['or']);
  });

  it('builds one filter for logic.or of conditions on one column instead of a relation', () => {
    const result = translateFiltersFromJSON({
      data: [fn('logic.or', fn('startsWith', COUNTRY, 'A'), fn('endsWith', COUNTRY, 'a'))],
      context,
    });
    const data = getSuccessData(result);
    expect(isFilterRelations(data)).toBe(false);
    expect(data).toHaveLength(1);
  });
});
