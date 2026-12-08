import { createDimensionalElementFromJaql } from '../../utils.js';
import { DimensionalDateDimension } from '../dimensions/dimensions.js';
import { create } from '../factory.js';
import * as filterFactory from '../filters/factory.js';
import { getAttributeCompareId, getFilterCompareId } from '../filters/filter-relations.js';
import { isDateRangeFilter, isMembersFilter } from '../filters/filters.js';
import { createFilterFromJaqlInternal } from '../filters/utils/filter-from-jaql-util.js';
import type { FilterJaqlInternal } from '../filters/utils/types.js';
import {
  type Attribute,
  type DateLevelJaql,
  isLevelAttribute,
  type LevelAttribute,
} from '../interfaces.js';
import { parseComposeCodeToFunctionCall } from '../parse-compose-code.js';
import type { FormulaJaql } from '../types.js';
import { DateLevels, MetadataTypes, Sort } from '../types.js';
import {
  asCalculatedLevelAttribute,
  createAttribute,
  createCalculatedAttribute,
  DimensionalCalculatedAttribute,
  DimensionalCalculatedLevelAttribute,
  isDimensionalCalculatedAttribute,
  isDimensionalCalculatedLevelAttribute,
} from './attributes.js';
import { customFormula } from './factory.js';

// A datetime calculated dimension as Fusion stores it on a widget panel item. FormulaJaql has no
// date level fields, so the stored shape is asserted; the level fields themselves are typed.
const cdJaql = (key: string, levelFields: DateLevelJaql, extra: Partial<FormulaJaql> = {}) =>
  ({
    type: 'calculated_dimension',
    title: 'Plus month',
    formula: `AddMonths([${key}],[B2])`,
    context: {
      [`[${key}]`]: { dim: '[Commerce.Date]', datatype: 'datetime', level: 'days', title: 'Date' },
      '[B2]': { dim: '[Commerce.Quantity]', datatype: 'numeric', title: 'Quantity' },
    },
    datatype: 'datetime',
    ...levelFields,
    ...extra,
  } as unknown as FormulaJaql);

const mask = { years: 'yyyy', quarters: 'yyyy Q', months: 'MM/yyyy', days: 'shortDate' };

const yearsCd = () =>
  createDimensionalElementFromJaql(cdJaql('A1', { level: 'years' }), mask.years) as Attribute;

// Compile-time check: the leveled class is accepted where a LevelAttribute is required, no cast
const levelName = (level: LevelAttribute) => level.granularity;

describe('DimensionalCalculatedLevelAttribute', () => {
  it('reads a years level and mask, emits them and round-trips', () => {
    const cd = yearsCd();

    expect(isDimensionalCalculatedLevelAttribute(cd)).toBe(true);
    expect(isLevelAttribute(cd)).toBe(true);
    const level = cd as LevelAttribute;
    expect(level.granularity).toBe(DateLevels.Years);
    expect(level.getFormat()).toBe('yyyy');
    expect(cd.id).toBe('AddMonths([A1],[B2])_years');

    const jaql = cd.jaql();
    expect(jaql.jaql.level).toBe('years');
    expect(jaql.jaql.type).toBe('calculated_dimension');
    expect(jaql.jaql.datatype).toBe('datetime');
    expect(jaql.format).toEqual({ mask: { years: 'yyyy' } });
    // the context date still drops its own level
    expect(jaql.jaql.context['[A1]'].level).toBeUndefined();

    const serialized = cd.serialize();
    expect(serialized.granularity).toBe(DateLevels.Years);
    expect(serialized.format).toBe('yyyy');

    const restored = create(JSON.parse(JSON.stringify(serialized))) as Attribute;
    expect(isDimensionalCalculatedLevelAttribute(restored)).toBe(true);
    expect(restored.jaql()).toEqual(jaql);
    expect(restored.id).toBe(cd.id);

    const sorted = level.sort(Sort.Ascending);
    expect(isDimensionalCalculatedLevelAttribute(sorted)).toBe(true);
    expect(sorted.jaql(true).level).toBe('years');
    expect(sorted.jaql(true).sort).toBe('asc');

    const months = level.setGranularity(DateLevels.Months).format('MM/yyyy');
    expect(months.jaql()).toMatchObject({
      jaql: { level: 'months' },
      format: { mask: { months: 'MM/yyyy' } },
    });
    expect(months.id).toBe('AddMonths([A1],[B2])_months');
    expect(level.granularity).toBe(DateLevels.Years); // the original is unchanged
  });

  it('reads time levels: dateTimeLevel minutes/60 -> Hours, level minutes/60 -> AggHours', () => {
    const hours = createDimensionalElementFromJaql(
      cdJaql('A1', { dateTimeLevel: 'minutes', bucket: '60' }),
      'HH:mm',
    ) as LevelAttribute;
    expect(hours.granularity).toBe(DateLevels.Hours);
    expect(hours.jaql(true)).toMatchObject({ dateTimeLevel: 'minutes', bucket: '60' });
    expect(hours.jaql().format).toEqual({ mask: { minutes: 'HH:mm' } });
    expect(hours.id).toBe('AddMonths([A1],[B2])_minutes_60');

    const aggHours = createDimensionalElementFromJaql(
      cdJaql('A1', { level: 'minutes', bucket: '60' }),
    ) as LevelAttribute;
    expect(aggHours.granularity).toBe(DateLevels.AggHours);
    expect(aggHours.jaql(true)).toMatchObject({ level: 'minutes', bucket: '60' });
    expect(aggHours.jaql().format).toBeUndefined();
  });

  it('still counts as a calculated dimension and as a level attribute', () => {
    const leveled = new DimensionalCalculatedLevelAttribute('t', 'Now()', {}, DateLevels.Years);

    expect(MetadataTypes.isCalculatedAttribute(leveled)).toBe(true);
    expect(MetadataTypes.isCalculatedAttribute(leveled.serialize())).toBe(true);
    // typed as a date level, so code that reads the type treats it as a date
    expect(leveled.type).toBe(MetadataTypes.DateLevel);
    expect(leveled.serialize().type).toBe(MetadataTypes.DateLevel);
    expect(MetadataTypes.isAttribute(leveled)).toBe(true);
    expect(isLevelAttribute(leveled)).toBe(true);
    expect(levelName(leveled)).toBe(DateLevels.Years);
    expect(leveled).toBeInstanceOf(DimensionalCalculatedAttribute);
    // the plain guard stays exact, so CustomSuperJSON keeps the two classes apart
    expect(isDimensionalCalculatedAttribute(leveled)).toBe(false);
  });

  it('createAttribute(serialized) rebuilds the leveled class', () => {
    const cd = yearsCd() as LevelAttribute;
    const rebuilt = createAttribute(JSON.parse(JSON.stringify(cd.serialize())));

    expect(isDimensionalCalculatedLevelAttribute(rebuilt)).toBe(true);
    expect((rebuilt as LevelAttribute).getFormat()).toBe('yyyy');
    expect(rebuilt.jaql()).toEqual(cd.jaql());
  });

  it('createCalculatedAttribute reads a JAQL format.mask for the level', () => {
    const cd = createCalculatedAttribute({
      ...cdJaql('A1', { level: 'months' }),
      format: { mask },
    }) as LevelAttribute;
    expect(cd.granularity).toBe(DateLevels.Months);
    expect(cd.getFormat()).toBe('MM/yyyy');
  });
});

describe('a calculated dimension without a level', () => {
  it('stays a plain DimensionalCalculatedAttribute, as on master', () => {
    const cd = createDimensionalElementFromJaql(
      cdJaql('A1', {}, { datatype: 'text' }),
      'ignored-mask',
    ) as DimensionalCalculatedAttribute;

    expect(isDimensionalCalculatedAttribute(cd)).toBe(true);
    expect('granularity' in cd).toBe(false);
    expect('setGranularity' in cd).toBe(false);
    expect(isLevelAttribute(cd)).toBe(false);
    expect(cd.id).toBe('AddMonths([A1],[B2])');

    const expectedJaql = {
      jaql: {
        type: 'calculated_dimension',
        title: 'Plus month',
        formula: 'AddMonths([A1],[B2])',
        context: {
          '[A1]': {
            title: 'Date',
            dim: '[Commerce.Date]',
            datatype: 'datetime',
            table: 'Commerce',
            column: 'Date',
          },
          '[B2]': { title: 'Quantity', dim: '[Commerce.Quantity]', datatype: 'numeric' },
        },
        datatype: 'text',
      },
    };
    expect(JSON.stringify(cd.jaql())).toBe(JSON.stringify(expectedJaql));

    expect(Object.keys(cd.serialize())).toEqual([
      'name',
      'title',
      'type',
      'description',
      'dataSource',
      'composeCode',
      '__serializable',
      'expression',
      'context',
      'datatype',
    ]);

    const sorted = cd.sort(Sort.Descending);
    expect(isDimensionalCalculatedAttribute(sorted)).toBe(true);
    expect('granularity' in sorted).toBe(false);
  });

  it('a datetime calculated dimension with no level gets no default level', () => {
    const cd = createDimensionalElementFromJaql(cdJaql('A1', {}), 'yyyy') as Attribute;
    expect(isDimensionalCalculatedAttribute(cd)).toBe(true);
    expect(cd.jaql().format).toBeUndefined();
    expect(cd.jaql(true).level).toBeUndefined();
  });
});

describe('filters on a leveled calculated dimension', () => {
  const filterJaql = (key: string, levelFields: object, filter: object) =>
    ({ ...cdJaql(key, levelFields), filter } as unknown as FilterJaqlInternal);

  it('a members filter at years keeps level years', () => {
    const filter = createFilterFromJaqlInternal(
      filterJaql('A1', { level: 'years' }, { members: ['2013-01-01T00:00:00'] }),
      'members-guid',
    );
    expect(isDimensionalCalculatedLevelAttribute(filter.attribute)).toBe(true);
    expect(filter.jaql().jaql).toMatchObject({
      type: 'calculated_dimension',
      level: 'years',
      filter: { members: ['2013-01-01T00:00:00'] },
    });
  });

  it('a range filter at days builds a DateRangeFilter with granularity Days', () => {
    const warn = vi.spyOn(console, 'warn');
    const filter = createFilterFromJaqlInternal(
      filterJaql('A1', { level: 'days' }, { from: '2013-01-01', to: '2013-12-31' }),
      'range-guid',
    );
    expect(isDateRangeFilter(filter)).toBe(true);
    expect((filter.attribute as LevelAttribute).granularity).toBe(DateLevels.Days);
    expect(filter.jaql().jaql).toMatchObject({
      level: 'days',
      filter: { from: '2013-01-01', to: '2013-12-31' },
    });
    expect(warn).not.toHaveBeenCalledWith('Unsupported granularity', expect.anything());
    warn.mockRestore();
  });

  it('compare ids: years vs days differ, different context keys at years are equal', () => {
    const members = { members: ['2013-01-01T00:00:00'] };
    const years = createFilterFromJaqlInternal(filterJaql('A1', { level: 'years' }, members), 'g1');
    const days = createFilterFromJaqlInternal(filterJaql('A1', { level: 'days' }, members), 'g2');
    const yearsOtherKey = createFilterFromJaqlInternal(
      filterJaql('Z9-RANDOM', { level: 'years' }, members),
      'g3',
    );

    expect(getFilterCompareId(years)).not.toBe(getFilterCompareId(days));
    expect(getFilterCompareId(years)).toBe(getFilterCompareId(yearsOtherKey));
  });

  it('a sub-day filter falls back to the generic pass-through filter with the raw JAQL', () => {
    const debug = vi.spyOn(console, 'debug').mockImplementation(() => {});
    const jaql = filterJaql(
      'A1',
      { dateTimeLevel: 'minutes', bucket: '60' },
      { members: ['2013-01-01T10:00:00'] },
    );
    const filter = createFilterFromJaqlInternal(jaql, 'hour-guid');

    expect(isMembersFilter(filter)).toBe(false);
    expect(filter.config.originalFilterJaql).toBe(jaql);
    expect(filter.jaql(true)).toBe(jaql);
    debug.mockRestore();
  });

  it('compare ids: a generic sub-day filter uses the canonical formula and its stored level', () => {
    const debug = vi.spyOn(console, 'debug').mockImplementation(() => {});
    const hoursMembers = { members: ['2013-01-01T10:00:00'] };
    const hours = createFilterFromJaqlInternal(
      filterJaql('A1', { dateTimeLevel: 'minutes', bucket: '60' }, hoursMembers),
      'g1',
    );
    const hoursOtherKey = createFilterFromJaqlInternal(
      filterJaql('Z9-RANDOM', { dateTimeLevel: 'minutes', bucket: '60' }, hoursMembers),
      'g2',
    );
    const aggHours = createFilterFromJaqlInternal(
      filterJaql('A1', { level: 'minutes', bucket: '60' }, hoursMembers),
      'g3',
    );
    const hoursAttribute = createDimensionalElementFromJaql(
      cdJaql('A1', { dateTimeLevel: 'minutes', bucket: '60' }),
    ) as Attribute;

    expect(getFilterCompareId(hours)).toBe(getFilterCompareId(hoursOtherKey));
    expect(getFilterCompareId(hours)).not.toBe(getFilterCompareId(aggHours));
    expect(getFilterCompareId(hours)).toBe(getAttributeCompareId(hoursAttribute));
    expect(getFilterCompareId(hours)).not.toContain('[A1]');
    debug.mockRestore();
  });

  it('compare ids: a datetime calculated dimension with no level adds no granularity and no warning', () => {
    const warn = vi.spyOn(console, 'warn');
    const filter = createFilterFromJaqlInternal(
      filterJaql('A1', {}, { members: ['2013-01-01T00:00:00'] }),
      'g1',
    );

    expect(getFilterCompareId(filter)).not.toContain('undefined');
    expect(getFilterCompareId(filter)).toBe(getAttributeCompareId(filter.attribute));
    expect(warn).not.toHaveBeenCalledWith('Unsupported granularity', undefined);
    warn.mockRestore();
  });
});

describe('only a datetime calculated dimension reads a level from JAQL', () => {
  it('ignores a stray level on a calculated dimension of another type', () => {
    const numericWithLevel = {
      ...cdJaql('A1', { level: 'years' }),
      datatype: 'numeric',
    } as FormulaJaql;

    expect(
      isDimensionalCalculatedAttribute(createDimensionalElementFromJaql(numericWithLevel)),
    ).toBe(true);
    expect(isDimensionalCalculatedAttribute(createCalculatedAttribute(numericWithLevel))).toBe(
      true,
    );
  });

  it('ignores level fields that map to no known granularity, so they are not rewritten', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const datePart = cdJaql('A1', { dateTimePart: 'months' });

    expect(isDimensionalCalculatedLevelAttribute(createDimensionalElementFromJaql(datePart))).toBe(
      false,
    );
    expect(isDimensionalCalculatedLevelAttribute(createCalculatedAttribute(datePart))).toBe(false);
    expect(isDimensionalCalculatedAttribute(createCalculatedAttribute(datePart))).toBe(true);
    warn.mockRestore();
  });

  it('still rebuilds a serialized leveled calculated dimension that has no data type', () => {
    const leveled = new DimensionalCalculatedLevelAttribute('t', 'Now()', {}, DateLevels.Months);
    const rebuilt = createAttribute(JSON.parse(JSON.stringify(leveled.serialize())));

    expect(isDimensionalCalculatedLevelAttribute(rebuilt)).toBe(true);
    expect((rebuilt as LevelAttribute).granularity).toBe(DateLevels.Months);
  });
});

describe('compose code of a leveled calculated dimension read from JSON', () => {
  const lastArgs = (attribute: Attribute) =>
    parseComposeCodeToFunctionCall(attribute.composeCode ?? '').args.slice(3);

  it('names the level read from a Fusion widget item', () => {
    expect(lastArgs(yearsCd())).toEqual(['datetime', 'Years']);
    const hours = createDimensionalElementFromJaql(
      cdJaql('A1', { dateTimeLevel: 'minutes', bucket: '60' }),
    ) as Attribute;
    expect(lastArgs(hours)).toEqual(['datetime', 'Hours']);
  });

  it('names the level read from filter JAQL', () => {
    expect(lastArgs(createCalculatedAttribute(cdJaql('A1', { level: 'days' })))).toEqual([
      'datetime',
      'Days',
    ]);
  });

  it('leaves out a date part the factory does not accept, so the code still runs', () => {
    const weekOfYear = createCalculatedAttribute(cdJaql('A1', { dateTimePart: 'weeks' }));

    expect((weekOfYear as LevelAttribute).granularity).toBe(DateLevels.WeekOfYear);
    expect(lastArgs(weekOfYear)).toEqual(['datetime']);
  });

  it('rebuilds the code of a serialized element, so an older code without a level gets one', () => {
    const serialized = {
      ...(yearsCd() as DimensionalCalculatedLevelAttribute).serialize(),
      composeCode:
        "attributeFactory.customFormula('Plus month', 'AddMonths([A1],[B2])', {}, 'datetime')",
    };

    expect(lastArgs(create(serialized) as Attribute)).toEqual(['datetime', 'Years']);
  });

  it('gives a leveled calculated dimension with no data type the datetime type in JAQL and code', () => {
    const leveled = asCalculatedLevelAttribute(
      new DimensionalCalculatedAttribute('t', 'Now()', {}),
      DateLevels.Months,
    );

    expect(leveled.dataType).toBe('datetime');
    expect(leveled.jaql(true).datatype).toBe('datetime');
    expect(lastArgs(leveled)).toEqual(['datetime', 'Months']);
  });

  it('names the new level after a level change', () => {
    const months = asCalculatedLevelAttribute(
      yearsCd() as DimensionalCalculatedLevelAttribute,
      DateLevels.Months,
    );

    expect(lastArgs(months)).toEqual(['datetime', 'Months']);
    expect(lastArgs((yearsCd() as LevelAttribute).setGranularity(DateLevels.Days))).toEqual([
      'datetime',
      'Days',
    ]);
  });
});

describe('a code-built and a Fusion-read leveled calculated dimension', () => {
  const date = new DimensionalDateDimension('Date', '[Commerce.Date]');
  const quantity = createAttribute({
    name: 'Quantity',
    type: 'numeric-attribute',
    expression: '[Commerce.Quantity]',
  });
  const codeBuilt = (level: 'Years' | 'Days') =>
    customFormula('Plus month', 'AddMonths([d],[q])', { d: date, q: quantity }, 'datetime', level);

  it('build filters with the same compare id at the same level', () => {
    const members = ['2013-01-01T00:00:00'];
    const fusionRead = createFilterFromJaqlInternal(
      { ...cdJaql('A1', { level: 'years' }), filter: { members } } as unknown as FilterJaqlInternal,
      'g1',
    );

    expect(getFilterCompareId(filterFactory.members(codeBuilt('Years'), members))).toBe(
      getFilterCompareId(fusionRead),
    );
    expect(getFilterCompareId(filterFactory.members(codeBuilt('Days'), members))).not.toBe(
      getFilterCompareId(fusionRead),
    );
  });
});
