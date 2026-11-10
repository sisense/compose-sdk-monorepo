import { describe, expect, it } from 'vitest';

import { extractDashboardFilters } from '@/domains/dashboarding/dashboard-model/translate-dashboard-utils';
import type { CascadingFilterDto, FilterDto } from '@/infra/api/types/dashboard-dto';

import {
  cascading,
  dateJaql,
  type FilterClause,
  numericJaql,
  regular,
  textJaql,
} from './__test-helpers__/filter-fixtures';
import { classifyFilter } from './classify-filter';
import { planFilterConversion } from './plan-filter-conversion';
import { toRawDashboardFilter } from './to-raw-dashboard-filter';

/** The dashboard's own translation of a stored filter, which is what the host holds. */
const asDashboardFilter = (dto: FilterDto | CascadingFilterDto) => {
  const filters = extractDashboardFilters([dto]);
  if (!Array.isArray(filters)) throw new Error('A single filter must not translate to relations');
  return filters[0];
};

const through = (dto: FilterDto) => {
  const raw = toRawDashboardFilter(asDashboardFilter(dto));
  if (!raw) throw new Error('The filter has a raw form');
  return raw;
};

const members = (list: string[], extra: FilterClause = {}): FilterClause => ({
  members: list,
  multiSelection: true,
  ...extra,
});

/**
 * Drops the keys the dashboard's write translation adds to every clause it saves (a multi-select
 * flag that is on, a sort order), so that two plans compare on what they decide.
 */
const withoutWriteDefaults = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(withoutWriteDefaults);
  if (value === null || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.entries(value)
      .filter(([key, entry]) => key !== 'sort' && !(key === 'multiSelection' && entry === true))
      .map(([key, entry]) => [key, withoutWriteDefaults(entry)]),
  );
};

// One raw filter per kind the classifier tells apart: what the adapter returns must classify and
// plan exactly as the stored filter does, so the two hosts cannot diverge.
const SAME_AS_STORED: Array<[string, FilterDto]> = [
  ['an include-all filter', regular(textJaql({ all: true }))],
  ['an include filter', regular(textJaql(members(['Cell Phones', 'Calculators'])))],
  [
    'an exclude filter',
    regular(textJaql({ exclude: { members: ['Cell Phones'] }, multiSelection: true })),
  ],
  [
    'a single-select filter',
    regular(textJaql({ members: ['Cell Phones'], multiSelection: false })),
  ],
  [
    'a filter with turned-off members',
    regular(
      textJaql({
        members: ['Apple Mac Desktops', 'Calculators'],
        filter: { turnedOff: true, exclude: { members: ['Calculators'] } },
      }),
    ),
  ],
  ['a locked filter', regular(textJaql(members(['Cell Phones'])), { locked: true })],
  ['a primary filter', regular(textJaql(members(['Cell Phones']), { isPrimary: true }))],
  [
    'a locked primary filter',
    regular(textJaql(members(['Cell Phones']), { isPrimary: true }), { locked: true }),
  ],
  ['a text condition', regular(textJaql({ contains: 'Phone' }))],
  [
    'a numeric condition',
    regular(numericJaql({ fromNotEqual: 10 }, { title: 'Revenue over ten' })),
  ],
  ['a numeric range', regular(numericJaql({ from: 10, to: 100 }))],
  ['a date range', regular(dateJaql({ from: '2020-01-01', to: '2020-12-31' }))],
  ['a date filter with members', regular(dateJaql(members(['2020-01-01T00:00:00'])))],
  [
    'a filter with a background clause',
    regular(textJaql({ all: true, filter: { members: ['Cell Phones'] } })),
  ],
];

describe('toRawDashboardFilter — what the planner reads', () => {
  it.each(SAME_AS_STORED)('classifies %s like the stored filter', (_name, dto) => {
    expect(classifyFilter(through(dto))).toEqual(classifyFilter(dto));
  });

  it.each(SAME_AS_STORED)('plans %s like the stored filter', (_name, dto) => {
    expect(withoutWriteDefaults(planFilterConversion(through(dto), {}))).toEqual(
      withoutWriteDefaults(planFilterConversion(dto, {})),
    );
  });
});

describe('toRawDashboardFilter — identity and flags', () => {
  it('keeps the filter guid as the instance id', () => {
    expect(through(regular(textJaql({ all: true }))).instanceid).toBe('filter-1');
  });

  it('keeps locked and disabled', () => {
    const raw = through(regular(textJaql(members(['Cell Phones'])), { locked: true }));

    expect(raw.locked).toBe(true);
    expect(raw.disabled).toBe(false);
  });

  it('keeps the primary flag, which only the original JAQL still carries', () => {
    const raw = through(regular(textJaql(members(['Cell Phones']), { isPrimary: true })));

    expect(raw.jaql.isPrimary).toBe(true);
  });

  // The dashboard translates an include-all filter without keeping its original JAQL, so the
  // primary flag is gone by the time the host holds the filter and no confirmation can name it.
  it('cannot see the primary flag of an include-all filter', () => {
    const raw = through(regular(textJaql({ all: true }, { isPrimary: true })));

    expect(classifyFilter(raw)?.reasons).toEqual([]);
  });

  it('keeps a filter that is not primary without the flag', () => {
    const raw = through(regular(textJaql({ all: true })));

    expect(raw.jaql.isPrimary).toBeFalsy();
  });
});

describe('toRawDashboardFilter — a cascading filter', () => {
  it('has no raw form, so no item is offered on any level', () => {
    const group = asDashboardFilter(
      cascading([textJaql({ all: true }), textJaql({ all: true }, { dim: '[Brand.Brand]' })]),
    );

    expect(toRawDashboardFilter(group)).toBeNull();
  });
});
