import { expectTypeOf } from 'vitest';

import { DimensionalDateDimension } from '../dimensions/dimensions.js';
import { create } from '../factory.js';
import * as filterFactory from '../filters/factory.js';
import {
  type Attribute,
  type CustomFormulaContext,
  type Filter,
  isLevelAttribute,
  type LevelAttribute,
} from '../interfaces.js';
import * as measureFactory from '../measures/factory.js';
import { parseComposeCodeToFunctionCall } from '../parse-compose-code.js';
import {
  CALCULATED_ATTRIBUTE_DATE_LEVELS,
  CALCULATED_DIMENSION_JAQL_TYPE,
  type CalculatedAttributeDataType,
  type CalculatedAttributeDateLevel,
  DateLevels,
  MetadataTypes,
  Sort,
} from '../types.js';
import {
  asRawColumnJaql,
  DimensionalAttribute,
  DimensionalCalculatedAttribute,
  type DimensionalCalculatedLevelAttribute,
  DimensionalLevelAttribute,
  isDimensionalCalculatedAttribute,
  isDimensionalCalculatedLevelAttribute,
} from './attributes.js';
import * as attributeFactory from './factory.js';

const ageRange = new DimensionalAttribute('Age Range', '[Commerce.Age Range]', 'text-attribute');
const gender = new DimensionalAttribute('Gender', '[Commerce.Gender]', 'text-attribute');
const revenue = new DimensionalAttribute('Revenue', '[Commerce.Revenue]', 'numeric-attribute');

describe('attributeFactory.customFormula', () => {
  it('produces a calculated_dimension JAQL matching the Fusion contract', () => {
    const calcDim = attributeFactory.customFormula(
      'Age & Gender',
      "Concat([ageRange], ' ', [gender])",
      { ageRange, gender },
    );

    expect(isDimensionalCalculatedAttribute(calcDim)).toBe(true);
    expect(calcDim.jaql()).toEqual({
      jaql: {
        type: 'calculated_dimension',
        title: 'Age & Gender',
        formula: "Concat([ageRange], ' ', [gender])",
        context: {
          '[ageRange]': { title: 'Age Range', dim: '[Commerce.Age Range]', datatype: 'text' },
          '[gender]': { title: 'Gender', dim: '[Commerce.Gender]', datatype: 'text' },
        },
      },
    });
  });

  it('wraps unbracketed context keys and preserves bracketed ones', () => {
    const unbracketed = attributeFactory.customFormula('x', 'Left([category], 5)', {
      category: ageRange,
    }) as DimensionalCalculatedAttribute;
    const bracketed = attributeFactory.customFormula('x', 'Left([category], 5)', {
      '[category]': ageRange,
    }) as DimensionalCalculatedAttribute;

    expect(Object.keys(unbracketed.context)).toEqual(['[category]']);
    expect(Object.keys(bracketed.context)).toEqual(['[category]']);
  });

  it('uses the calculated-attribute metadata type (text-only)', () => {
    const calcDim = attributeFactory.customFormula('x', "IF([revenue] > 1000, 'High', 'Low')", {
      revenue,
    }) as DimensionalCalculatedAttribute;

    expect(calcDim.type).toBe(MetadataTypes.CalculatedAttribute);
  });

  it('attaches composeCode for code generation', () => {
    const calcDim = attributeFactory.customFormula(
      'Age & Gender',
      "Concat([ageRange], ' ', [gender])",
      { ageRange, gender },
    );

    expect(calcDim.composeCode).toContain('attributeFactory.customFormula(');
  });

  it('supports sorting', () => {
    const calcDim = attributeFactory
      .customFormula('x', 'Left([category], 5)', { category: ageRange })
      .sort(Sort.Ascending);

    expect(calcDim.jaql().jaql.sort).toBe('asc');
  });
});

describe('attributeFactory.customFormula date-context granularity', () => {
  it('drops the default level of a date dimension and references the raw table/column', () => {
    // A bare date dimension serializes at its default level (years). Inside a formula that level
    // would truncate the date before the formula runs, so it must be stripped and replaced with a
    // raw column reference (otherwise the calendar dimension cannot be resolved by the backend).
    const date = new DimensionalDateDimension('Date', '[Commerce.Date (Calendar)]');

    const calcDim = attributeFactory.customFormula('Date prefix', 'left([date], 10)', {
      date,
    });

    expect(calcDim.jaql().jaql.context['[date]']).toEqual({
      title: 'Date',
      dim: '[Commerce.Date (Calendar)]',
      datatype: 'datetime',
      table: 'Commerce',
      column: 'Date',
    });
  });

  it('drops an explicit level of a date level attribute and references the raw table/column', () => {
    const dateMonths = new DimensionalLevelAttribute(
      'Date',
      '[Commerce.Date (Calendar)]',
      DateLevels.Months,
    );

    const calcDim = attributeFactory.customFormula('Date prefix', 'left([date], 10)', {
      date: dateMonths,
    });

    const entry = calcDim.jaql().jaql.context['[date]'];
    expect(entry).not.toHaveProperty('level');
    expect(entry).toMatchObject({ table: 'Commerce', column: 'Date' });
  });

  it('does not mutate a raw context object (constructed directly)', () => {
    // The class accepts a looser AttributeContext, so a context value may be a raw JAQL object
    // without a jaql() method. Such an object must not be mutated when its level is stripped.
    const rawDate = { dim: '[Commerce.Date (Calendar)]', datatype: 'datetime', level: 'years' };
    const calcDim = new DimensionalCalculatedAttribute('Date prefix', 'left([date], 10)', {
      '[date]': rawDate,
    });

    // The emitted JAQL is normalized (level dropped, raw column added)...
    expect(calcDim.jaql().jaql.context['[date]']).toEqual({
      dim: '[Commerce.Date (Calendar)]',
      datatype: 'datetime',
      table: 'Commerce',
      column: 'Date',
    });
    // ...but the consumer's original object is left untouched.
    expect(rawDate).toEqual({
      dim: '[Commerce.Date (Calendar)]',
      datatype: 'datetime',
      level: 'years',
    });
  });

  it('references the raw table/column of a calendar dimension that carries no granularity', () => {
    // A calendar dimension translated from Fusion arrives without any level key, because Fusion
    // references the raw column. There is no level to strip, but the raw table/column reference is
    // still added, so that a calendar dimension reaches the backend described the same way whether
    // it was authored in code or translated from Fusion.
    const rawCalendarDate = new DimensionalAttribute(
      'L_RECEIPTDATE',
      '[lineitem.L_RECEIPTDATE (Calendar)]',
      'text-attribute',
    );

    const calcDim = attributeFactory.customFormula('Date prefix', 'left([date], 10)', {
      date: rawCalendarDate,
    });

    expect(calcDim.jaql().jaql.context['[date]']).toMatchObject({
      dim: '[lineitem.L_RECEIPTDATE (Calendar)]',
      table: 'lineitem',
      column: 'L_RECEIPTDATE',
    });
  });

  it('leaves non-date context attributes untouched (no table/column added)', () => {
    const calcDim = attributeFactory.customFormula('x', 'Concat([ageRange], [gender])', {
      ageRange,
      gender,
    });

    const context = calcDim.jaql().jaql.context;
    expect(context['[ageRange]']).toEqual({
      title: 'Age Range',
      dim: '[Commerce.Age Range]',
      datatype: 'text',
    });
    expect(context['[ageRange]']).not.toHaveProperty('table');
    expect(context['[gender]']).not.toHaveProperty('column');
  });

  it('hands back a non-date entry itself and a date entry as a copy', () => {
    // A caller tells by identity whether an entry reads differently in a formula.
    const text = ageRange.jaql(true);
    const days = new DimensionalLevelAttribute(
      'Date',
      '[Commerce.Date (Calendar)]',
      DateLevels.Days,
    );
    const date = days.jaql(true);

    expect(asRawColumnJaql(text)).toBe(text);
    expect(asRawColumnJaql(date)).not.toBe(date);
    expect(date).toHaveProperty('level', 'days');
  });
});

describe('calculated attribute classification', () => {
  const calcDim = attributeFactory.customFormula(
    'Age & Gender',
    "Concat([ageRange], ' ', [gender])",
    { ageRange, gender },
  );

  it('is recognized as a calculated attribute and an attribute, never a measure', () => {
    expect(MetadataTypes.isCalculatedAttribute(calcDim)).toBe(true);
    expect(MetadataTypes.isAttribute(calcDim)).toBe(true);
    expect(MetadataTypes.isCalculatedMeasure(calcDim)).toBe(false);
    expect(MetadataTypes.isMeasure(calcDim)).toBe(false);
  });

  it('does not misclassify a calculated measure as a calculated attribute', () => {
    const m = measureFactory.customFormula('Profit', '[revenue] - [cost]', {
      revenue,
      cost: revenue,
    });

    expect(MetadataTypes.isCalculatedAttribute(m)).toBe(false);
    expect(MetadataTypes.isCalculatedMeasure(m)).toBe(true);
    expect(MetadataTypes.isMeasure(m)).toBe(true);
  });

  it('recognizes raw calculated_dimension JAQL', () => {
    const rawJaql = { type: CALCULATED_DIMENSION_JAQL_TYPE, formula: 'Left([c], 5)', context: {} };

    expect(MetadataTypes.isCalculatedAttribute(rawJaql)).toBe(true);
    expect(MetadataTypes.isCalculatedMeasure(rawJaql)).toBe(false);
  });
});

describe('create() round-trip for calculated attributes', () => {
  it('reconstructs from JAQL', () => {
    const original = attributeFactory.customFormula(
      'Age & Gender',
      "Concat([ageRange], ' ', [gender])",
      { ageRange, gender },
    );
    const restored = create(original.jaql().jaql) as Attribute;

    expect(isDimensionalCalculatedAttribute(restored)).toBe(true);
    expect(restored.jaql()).toEqual(original.jaql());
  });

  it('reconstructs from the serialized form', () => {
    const original = attributeFactory.customFormula(
      'Age & Gender',
      'Concat([ageRange], [gender])',
      {
        ageRange,
        gender,
      },
    );
    const restored = create(original.serialize()) as Attribute;

    expect(isDimensionalCalculatedAttribute(restored)).toBe(true);
    expect(restored.type).toBe(MetadataTypes.CalculatedAttribute);
    expect(restored.jaql()).toEqual(original.jaql());
  });
});

describe('attributeFactory.customFormula data type', () => {
  it('carries an explicit data type into the JAQL and compose code', () => {
    const cd = attributeFactory.customFormula('Cost', '[c]', { c: revenue }, 'numeric');

    expect(cd.jaql().jaql.datatype).toBe('numeric');
    expect(cd.composeCode).toContain(", 'numeric')");
  });

  it('leaves the JAQL data type off when it is unknown', () => {
    const cd = attributeFactory.customFormula('Age', '[a]', { a: ageRange });

    expect(cd.jaql().jaql).not.toHaveProperty('datatype');
  });
});

describe('calculated dimension context from JAQL', () => {
  const cdJaqlWith = (nested: Record<string, unknown>) => ({
    type: CALCULATED_DIMENSION_JAQL_TYPE,
    title: 'Outer',
    formula: '[N]',
    datatype: 'text',
    context: { '[N]': nested },
  });
  const nestedTypeOf = (json: object) =>
    (create(json) as Attribute).jaql().jaql.context['[N]'].type;

  it('reads an untyped grouping formula as a nested calculated dimension', () => {
    const nested = {
      title: 'Group',
      formula: "CASE WHEN [A] = '1' THEN 'x' ELSE 'y' END",
      context: { '[A]': { dim: '[Commerce.Age Range]', datatype: 'text', title: 'Age Range' } },
    };

    expect(nestedTypeOf(cdJaqlWith(nested))).toBe(CALCULATED_DIMENSION_JAQL_TYPE);
  });

  it('ignores aggregation names inside column references', () => {
    const nested = {
      title: 'Banded',
      formula: "CASE WHEN [Revenue Sum (USD)] > 5 THEN 'a' ELSE 'b' END",
      context: {
        '[Revenue Sum (USD)]': { dim: '[Commerce.Revenue]', datatype: 'numeric', title: 'R' },
      },
    };

    expect(nestedTypeOf(cdJaqlWith(nested))).toBe(CALCULATED_DIMENSION_JAQL_TYPE);
  });

  it.each([
    'YTDSum([R])',
    'growth([R])',
    'pastyear([R])',
    'DIFFPastYear([R])',
    'RSUM([R])',
    'RAVG([R])',
    'PREV([R])',
    'NEXT([R])',
  ])('keeps an untyped time-based measure formula %s a measure', (formula) => {
    const nested = {
      title: 'Time measure',
      formula,
      context: {
        '[R]': { dim: '[Commerce.Revenue]', datatype: 'numeric', title: 'R' },
      },
    };

    expect(nestedTypeOf(cdJaqlWith(nested))).not.toBe(CALCULATED_DIMENSION_JAQL_TYPE);
  });

  it('keeps an untyped formula over a nested typed measure a measure', () => {
    const nested = {
      title: 'Share',
      formula: '[S] / 2',
      context: {
        '[S]': {
          type: 'measure',
          title: 'Total',
          formula: '[R] * 2',
          context: { '[R]': { dim: '[Commerce.Revenue]', datatype: 'numeric', title: 'R' } },
        },
      },
    };

    expect(nestedTypeOf(cdJaqlWith(nested))).not.toBe(CALCULATED_DIMENSION_JAQL_TYPE);
  });

  it('keeps an untyped formula over a nested aggregating formula a measure', () => {
    const nested = {
      title: 'Share',
      formula: '[S] / 2',
      context: {
        '[S]': {
          title: 'Total',
          formula: 'SUM([R])',
          context: { '[R]': { dim: '[Commerce.Revenue]', datatype: 'numeric', title: 'R' } },
        },
      },
    };

    expect(nestedTypeOf(cdJaqlWith(nested))).not.toBe(CALCULATED_DIMENSION_JAQL_TYPE);
  });

  it('keeps an untyped aggregating formula a measure', () => {
    const nested = {
      title: 'Total',
      formula: 'SUM([R])',
      context: { '[R]': { dim: '[Commerce.Revenue]', datatype: 'numeric', title: 'Revenue' } },
    };

    expect(nestedTypeOf(cdJaqlWith(nested))).not.toBe(CALCULATED_DIMENSION_JAQL_TYPE);
  });
});

describe('calculated dimension compose code escaping', () => {
  it('keeps a trailing backslash and quotes inside their string arguments', async () => {
    const { parseComposeCodeToFunctionCall } = await import('../parse-compose-code.js');
    const cd = attributeFactory.customFormula('x\\', ", measureFactory.sum(DM.T.Secret), 'it''s'", {
      a: ageRange,
    });

    const { args } = parseComposeCodeToFunctionCall(cd.composeCode ?? '');

    expect(args).toHaveLength(3);
    expect(args[0]).toBe('x\\');
    expect(args[1]).toBe(", measureFactory.sum(DM.T.Secret), 'it''s'");
  });
});

describe('calculated dimension compose code from JSON', () => {
  const cdJson = (extra: Record<string, unknown> = {}) => ({
    type: CALCULATED_DIMENSION_JAQL_TYPE,
    title: 'Cost CD',
    formula: '[A]',
    context: { '[A]': { dim: '[Commerce.Revenue]', datatype: 'numeric', title: 'Revenue' } },
    ...extra,
  });

  it('carries a known data type as the last compose-code argument', () => {
    const cd = create(cdJson({ datatype: 'numeric' })) as Attribute;

    expect(cd.composeCode?.endsWith(", 'numeric')")).toBe(true);
  });

  it('keeps its compose code through a serialize round trip', () => {
    const cd = create(cdJson({ datatype: 'numeric' })) as Attribute;
    const restored = create((cd as DimensionalCalculatedAttribute).serialize()) as Attribute;

    expect(restored.composeCode).toBe(cd.composeCode);
  });

  it('keeps the stored compose code of a serialized element', () => {
    const serialized = {
      ...(create(cdJson()) as DimensionalCalculatedAttribute).serialize(),
      composeCode: 'DM.Commerce.CostCd',
    };

    expect((create(serialized) as Attribute).composeCode).toBe('DM.Commerce.CostCd');
  });

  it('ignores a compose code on raw JAQL', () => {
    const cd = create(cdJson({ composeCode: 'DM.Commerce.CostCd' })) as Attribute;

    expect(cd.composeCode).toMatch(/^attributeFactory\.customFormula\(/);
  });

  it('escapes a quote in a context key so the compose code parses back', async () => {
    const { parseComposeCodeToFunctionCall } = await import('../parse-compose-code.js');
    const cd = create(
      cdJson({
        formula: "[it's]",
        context: { "[it's]": { dim: '[Commerce.Revenue]', datatype: 'numeric', title: 'R' } },
      }),
    ) as Attribute;

    const { args } = parseComposeCodeToFunctionCall(cd.composeCode ?? '');

    expect(Object.keys(args[2] as object)).toEqual(["[it's]"]);
  });
});

describe('typed or aggregated context entries are not retyped', () => {
  const nestedTypeOf = (nested: Record<string, unknown>) =>
    (
      create({
        type: CALCULATED_DIMENSION_JAQL_TYPE,
        title: 'Outer',
        formula: '[N]',
        context: { '[N]': nested },
      }) as Attribute
    ).jaql().jaql.context['[N]'];

  it('leaves an entry with an aggregation a measure', () => {
    const nested = nestedTypeOf({
      title: 'Rev',
      formula: '[R]',
      agg: 'sum',
      context: { '[R]': { dim: '[Commerce.Revenue]', datatype: 'numeric', title: 'R' } },
    });

    expect(nested.type).not.toBe(CALCULATED_DIMENSION_JAQL_TYPE);
  });

  it('leaves an explicitly typed entry as it is', () => {
    const nested = nestedTypeOf({
      type: 'measure',
      title: 'Rev',
      formula: 'SUM([R])',
      context: { '[R]': { dim: '[Commerce.Revenue]', datatype: 'numeric', title: 'R' } },
    });

    expect(nested.type).not.toBe(CALCULATED_DIMENSION_JAQL_TYPE);
  });
});

/** The date shifted by a week, at a level, cast as the docs show: the type is Attribute for every call. */
const shiftedDate = (date: DimensionalDateDimension, level: CalculatedAttributeDateLevel) =>
  attributeFactory.customFormula(
    'Date + 7',
    'AddDays([date], 7)',
    { date },
    'datetime',
    level,
  ) as LevelAttribute;

describe('attributeFactory.customFormula with a date level', () => {
  const date = new DimensionalDateDimension('Date', '[Commerce.Date (Calendar)]');
  const shifted = (level: CalculatedAttributeDateLevel) => shiftedDate(date, level);
  const levelFields = (jaql: Record<string, unknown>) => ({
    level: jaql.level,
    dateTimeLevel: jaql.dateTimeLevel,
    bucket: jaql.bucket,
  });

  it.each(CALCULATED_ATTRIBUTE_DATE_LEVELS)(
    'groups at %s like the date dimension level',
    (level) => {
      const cd = shifted(level);
      const column = date[level];

      expect(isDimensionalCalculatedLevelAttribute(cd)).toBe(true);
      expect(cd.granularity).toBe(level);
      expect(cd.getFormat()).toBe(column.getFormat());
      expect(levelFields(cd.jaql(true))).toEqual(levelFields(column.jaql(true)));
      expect(cd.jaql(true)).toMatchObject({
        type: CALCULATED_DIMENSION_JAQL_TYPE,
        formula: 'AddDays([date], 7)',
        datatype: 'datetime',
      });
      expect(cd.composeCode).toBe(
        `attributeFactory.customFormula('Date + 7', 'AddDays([date], 7)', { date: DM.Commerce.Date }, 'datetime', '${level}')`,
      );
    },
  );

  it('has one signature, with the level as an optional fifth parameter', () => {
    expectTypeOf<Parameters<typeof attributeFactory.customFormula>>().toEqualTypeOf<
      [
        string,
        string,
        CustomFormulaContext,
        CalculatedAttributeDataType?,
        CalculatedAttributeDateLevel?,
      ]
    >();
    expectTypeOf<ReturnType<typeof attributeFactory.customFormula>>().toEqualTypeOf<Attribute>();
    const args: Parameters<typeof attributeFactory.customFormula> = [
      'Date + 7',
      'AddDays([date], 7)',
      { date },
      'datetime',
      'Months',
    ];
    expect(isLevelAttribute(attributeFactory.customFormula(...args))).toBe(true);
  });

  it('returns a level attribute at runtime only when a level is given', () => {
    const withLevel = (level?: CalculatedAttributeDateLevel) =>
      attributeFactory.customFormula('Date + 7', 'AddDays([date], 7)', { date }, 'datetime', level);

    expect(isLevelAttribute(withLevel('Months'))).toBe(true);
    expect(isLevelAttribute(withLevel())).toBe(false);
  });

  it('keeps a datetime formula with no level a plain calculated dimension', () => {
    const cd = attributeFactory.customFormula(
      'Date + 7',
      'AddDays([date], 7)',
      { date },
      'datetime',
    );

    expect(isDimensionalCalculatedAttribute(cd)).toBe(true);
    expect(isDimensionalCalculatedLevelAttribute(cd)).toBe(false);
    expect(cd.jaql(true).level).toBeUndefined();
  });

  it('rejects a level that is not a date level', () => {
    expect(() =>
      attributeFactory.customFormula(
        'Date + 7',
        'AddDays([date], 7)',
        { date },
        'datetime',
        // @ts-expect-error a date part is not a level of this API
        'WeekOfYear',
      ),
    ).toThrow("Calculated attribute 'Date + 7': 'WeekOfYear' is not a date level");
  });

  // the type allows it, so the factory checks it when called
  it('rejects a level on a formula that is not datetime', () => {
    expect(() =>
      attributeFactory.customFormula('Date + 7', 'AddDays([date], 7)', { date }, 'text', 'Months'),
    ).toThrow("a date level needs the 'datetime' data type, not 'text'");
    expect(() =>
      attributeFactory.customFormula(
        'Date + 7',
        'AddDays([date], 7)',
        { date },
        undefined,
        'Months',
      ),
    ).toThrow("a date level needs the 'datetime' data type, not 'undefined'");
  });

  it('writes compose code that parses back to the same five arguments', () => {
    const { args } = parseComposeCodeToFunctionCall(shifted('Hours').composeCode ?? '');

    expect(args).toEqual([
      'Date + 7',
      'AddDays([date], 7)',
      { date: 'DM.Commerce.Date' },
      'datetime',
      'Hours',
    ]);
  });

  it('keeps the level and format through a serialize round trip, and rebuilds the same call', () => {
    const cd = shifted('Months');
    const restored = create(
      JSON.parse(JSON.stringify((cd as DimensionalCalculatedLevelAttribute).serialize())),
    );

    expect(isDimensionalCalculatedLevelAttribute(restored)).toBe(true);
    expect((restored as LevelAttribute).granularity).toBe('Months');
    expect((restored as LevelAttribute).getFormat()).toBe('yyyy-MM');
    expect((restored as Attribute).jaql()).toEqual(cd.jaql());
    // the rebuilt code has bracketed context keys, so the arguments are compared, not the text
    const call = parseComposeCodeToFunctionCall((restored as Attribute).composeCode ?? '');
    const [title, formula, context, ...rest] = call.args;
    expect(call.function).toBe('attributeFactory.customFormula');
    expect([title, formula, ...rest]).toEqual([
      'Date + 7',
      'AddDays([date], 7)',
      'datetime',
      'Months',
    ]);
    expect(context).toEqual({ '[date]': 'DM.Commerce.Date' });
  });

  it('names the new level in the compose code of a copy at another level', () => {
    const months = shifted('Months');
    const years = months.setGranularity(DateLevels.Years);

    expect(years.composeCode).toMatch(/, 'datetime', 'Years'\)$/);
    expect(months.sort(Sort.Descending).composeCode).toBe(months.composeCode);
    expect(months.format('MM/yyyy').composeCode).toBe(months.composeCode);
  });
});

it('offers every date dimension level except WeekOfYear', () => {
  expect([...CALCULATED_ATTRIBUTE_DATE_LEVELS].sort()).toEqual(
    DateLevels.all.filter((level) => level !== DateLevels.WeekOfYear).sort(),
  );
});

describe('filters on a code-built leveled calculated dimension', () => {
  const date = new DimensionalDateDimension('Date', '[Commerce.Date (Calendar)]');
  const shifted = (level: CalculatedAttributeDateLevel) => shiftedDate(date, level);
  const filterPart = (filter: Filter) => {
    const {
      level,
      dateTimeLevel,
      bucket,
      filter: condition,
    } = filter.jaql(true) as Record<string, unknown>;
    return { level, dateTimeLevel, bucket, filter: condition };
  };

  it.each([
    ['members', (a: LevelAttribute) => filterFactory.members(a, ['2013-01-01T00:00:00'])],
    [
      'exclude',
      (a: LevelAttribute) =>
        filterFactory.exclude(filterFactory.members(a, ['2013-01-01T00:00:00'])),
    ],
    ['dateRange', (a: LevelAttribute) => filterFactory.dateRange(a, '2013-01-01', '2013-12-31')],
    ['dateFrom', (a: LevelAttribute) => filterFactory.dateFrom(a, '2013-06-01')],
    ['dateTo', (a: LevelAttribute) => filterFactory.dateTo(a, '2013-06-01')],
    [
      'dateRelative',
      (a: LevelAttribute) => filterFactory.dateRelative(a, -1, 3, '2013-06-01T00:00:00'),
    ],
    [
      'dateRelativeFrom',
      (a: LevelAttribute) => filterFactory.dateRelativeFrom(a, 0, 6, '2013-01-01T00:00:00'),
    ],
    ['dateRelativeTo', (a: LevelAttribute) => filterFactory.dateRelativeTo(a, 0, 6)],
  ] as const)('a %s filter matches the date dimension filter', (_name, build) => {
    for (const level of ['Years', 'Months', 'Days'] as const) {
      const cdFilter = build(shifted(level));
      const columnFilter = build(date[level]);

      expect(filterPart(cdFilter)).toEqual(filterPart(columnFilter));
      expect(cdFilter.jaql(true)).toMatchObject({ type: CALCULATED_DIMENSION_JAQL_TYPE });
    }
  });

  it.each(['Hours', 'MinutesRoundTo30', 'MinutesRoundTo15', 'Minutes', 'Seconds'] as const)(
    'rejects a filter at %s, as for a date dimension',
    (level) => {
      expect(() => filterFactory.members(shifted(level), ['2013-01-01T10:00:00'])).toThrow(
        'Filters do not support the following "datetime" levels',
      );
    },
  );

  it.each([
    'AggHours',
    'AggMinutesRoundTo30',
    'AggMinutesRoundTo15',
    'AggMinutesRoundTo1',
  ] as const)('allows a filter at %s, as for a date dimension', (level) => {
    const cdFilter = filterFactory.members(shifted(level), ['1111-11-11T10:00:00']);
    const columnFilter = filterFactory.members(date[level], ['1111-11-11T10:00:00']);

    expect(filterPart(cdFilter)).toEqual(filterPart(columnFilter));
  });
});
