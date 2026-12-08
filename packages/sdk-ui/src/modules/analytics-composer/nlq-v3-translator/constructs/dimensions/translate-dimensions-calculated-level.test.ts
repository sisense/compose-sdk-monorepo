import {
  createDimensionalElementFromJaql,
  createFilterFromJaql,
  type Filter,
  isDateRangeFilter,
  isMembersFilter,
  type LevelAttribute,
  parseComposeCodeToFunctionCall,
} from '@sisense/sdk-data';
import { describe, expect, it } from 'vitest';

import {
  MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
  MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
} from '../../../__mocks__/mock-data-sources.js';
import { createSchemaIndex } from '../../shared/utils/schema-index.js';
import {
  getErrors,
  getSuccessData,
  stripDelimitersFromJson,
} from '../../shared/utils/translation-helpers.js';
import type { FunctionCall } from '../../types.js';
import { translateFiltersFromJSONFunctionCall } from '../filters/translate-filters-from-json.js';
import { translateFiltersToJSON } from '../filters/translate-filters-to-json.js';
import { translateDimensionsFromJSON } from './translate-dimensions-from-json.js';
import { translateDimensionsToJSON } from './translate-dimensions-to-json.js';

const CONTEXT = {
  dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
  schemaIndex: createSchemaIndex(MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE),
};

/** A datetime calculated dimension at a date level, as a parsed compose-code call. */
const leveledCall = (
  level: string,
  dataType = 'datetime',
  formula = 'AddDays([d], 7)',
): FunctionCall => ({
  function: 'attributeFactory.customFormula',
  args: ['Date + 7', formula, { d: 'DM.Commerce.Date' }, dataType, level],
});

/** The same calculated dimension as Fusion stores it on a widget item or a filter. */
const fusionJaql = (levelFields: object, extra: object = {}) => ({
  type: 'calculated_dimension',
  title: 'Date + 7',
  formula: 'AddDays([5A1C2-0B3], 7)',
  context: {
    '[5A1C2-0B3]': { dim: '[Commerce.Date]', datatype: 'datetime', level: 'days', title: 'Date' },
  },
  datatype: 'datetime',
  ...levelFields,
  ...extra,
});

const levelFieldsOf = (jaql: Record<string, unknown>) => ({
  level: jaql.level,
  dateTimeLevel: jaql.dateTimeLevel,
  bucket: jaql.bucket,
});

describe('a calculated dimension at a date level in the dimensions channel', () => {
  it.each(['Months', 'Hours', 'Seconds', 'AggHours', 'AggMinutesRoundTo1'])(
    'translates the level argument %s into a leveled calculated dimension and back',
    (level) => {
      const result = translateDimensionsFromJSON({ data: [leveledCall(level)], context: CONTEXT });

      expect(result.success).toBe(true);
      const { attribute } = getSuccessData(result)[0];
      expect((attribute as LevelAttribute).granularity).toBe(level);
      expect(attribute.jaql(true)).toMatchObject({
        type: 'calculated_dimension',
        datatype: 'datetime',
      });

      const back = translateDimensionsToJSON([attribute]);
      expect(back.success).toBe(true);
      expect(getSuccessData(back)[0]).toMatchObject({
        function: 'attributeFactory.customFormula',
        args: ['Date + 7', 'AddDays([d], 7)', expect.anything(), 'datetime', level],
      });
    },
  );

  it('rebuilds a Fusion widget item at a level with the same JAQL, through its compose code', () => {
    const source = fusionJaql({ dateTimeLevel: 'minutes', bucket: '60' });
    const fromFusion = createDimensionalElementFromJaql(
      source as unknown as Parameters<typeof createDimensionalElementFromJaql>[0],
    );
    const call = parseComposeCodeToFunctionCall(fromFusion.composeCode ?? '');

    const result = translateDimensionsFromJSON({ data: [call], context: CONTEXT });

    expect(result.success).toBe(true);
    const { attribute } = getSuccessData(result)[0];
    expect((attribute as LevelAttribute).granularity).toBe('Hours');
    const jaql = attribute.jaql(true);
    expect(levelFieldsOf(jaql)).toEqual(levelFieldsOf(source));
    expect(jaql).toMatchObject({ type: 'calculated_dimension', datatype: 'datetime' });
    expect(jaql.formula).toBe(source.formula);
  });

  it('reports a level that is not a date level', () => {
    const result = translateDimensionsFromJSON({
      data: [leveledCall('WeekOfYear')],
      context: CONTEXT,
    });

    expect(result.success).toBe(false);
    expect(getErrors(result)[0]).toContain("args[4]: 'WeekOfYear' is not a date level");
  });

  it('reports a level on a formula that returns text, even when datetime is given', () => {
    const result = translateDimensionsFromJSON({
      data: [leveledCall('Months', 'datetime', "CASE WHEN [d] > 0 THEN 'a' ELSE 'b' END")],
      context: CONTEXT,
    });

    expect(result.success).toBe(false);
    expect(getErrors(result)[0]).toContain('a date level needs a formula that returns a date');
  });

  it('asks for the datetime type when a level is given and the result type is not known', () => {
    const result = translateDimensionsFromJSON({
      data: [
        {
          function: 'attributeFactory.customFormula',
          args: ['Date + 7', 'AddDays([d], 7)', { d: 'DM.Commerce.Date' }, null, 'Months'],
        },
      ],
      context: CONTEXT,
    });

    expect(result.success).toBe(false);
    expect(getErrors(result)[0]).toContain("pass 'datetime' as the 4th argument");
    expect(getErrors(result)[0]).not.toContain('undefined');
  });
});

describe('a date filter on a calculated dimension at a date level', () => {
  const roundTrip = (filter: Filter): Filter => {
    const toJson = translateFiltersToJSON([filter]);
    expect(toJson.success).toBe(true);
    const fromJson = translateFiltersFromJSONFunctionCall({
      data: stripDelimitersFromJson(getSuccessData(toJson)),
      context: CONTEXT,
    });
    expect(fromJson.success).toBe(true);
    return (getSuccessData(fromJson) as Filter[])[0];
  };
  const toFilter = (jaql: object): Filter =>
    createFilterFromJaql(jaql as Parameters<typeof createFilterFromJaql>[0]);

  it('round-trips a members filter at years with its level and members', () => {
    const source = fusionJaql({ level: 'years' }, { filter: { members: ['2013-01-01T00:00:00'] } });

    const filter = roundTrip(toFilter(source));

    expect(isMembersFilter(filter)).toBe(true);
    expect((filter.attribute as LevelAttribute).granularity).toBe('Years');
    const jaql = filter.jaql(true);
    expect(levelFieldsOf(jaql)).toEqual(levelFieldsOf(source));
    expect(jaql.filter).toMatchObject({ members: ['2013-01-01T00:00:00'] });
  });

  it('round-trips a date range filter at days', () => {
    const source = fusionJaql(
      { level: 'days' },
      { filter: { from: '2013-01-01', to: '2013-03-31' } },
    );

    const filter = roundTrip(toFilter(source));

    expect(isDateRangeFilter(filter)).toBe(true);
    expect((filter.attribute as LevelAttribute).granularity).toBe('Days');
    expect(filter.jaql(true).filter).toMatchObject({ from: '2013-01-01', to: '2013-03-31' });
  });

  it.each([
    ['dateFrom', ['2013-01-01']],
    ['dateTo', ['2013-03-31']],
    ['dateRange', ['2013-01-01', '2013-03-31']],
    ['dateRelative', [-1, 3]],
    ['dateRelativeFrom', [0, 3]],
    ['dateRelativeTo', [0, 3]],
  ] as const)('takes a calculated dimension at a date level in %s', (name, rest) => {
    const result = translateFiltersFromJSONFunctionCall({
      data: [{ function: `filterFactory.${name}`, args: [leveledCall('Months'), ...rest] }],
      context: CONTEXT,
    });

    expect(result.success).toBe(true);
    const filter = (getSuccessData(result) as Filter[])[0];
    expect((filter.attribute as LevelAttribute).granularity).toBe('Months');
    expect(filter.jaql(true)).toMatchObject({ type: 'calculated_dimension', level: 'months' });
  });

  it('builds a relative date filter on a calculated dimension at months', () => {
    const result = translateFiltersFromJSONFunctionCall({
      data: [{ function: 'filterFactory.dateRelativeFrom', args: [leveledCall('Months'), 0, 3] }],
      context: CONTEXT,
    });

    expect(result.success).toBe(true);
    const filter = (getSuccessData(result) as Filter[])[0];
    expect((filter.attribute as LevelAttribute).granularity).toBe('Months');
    expect(filter.jaql(true)).toMatchObject({
      type: 'calculated_dimension',
      level: 'months',
      filter: { next: { count: 3, offset: 0 } },
    });
  });

  it('reports a date filter on a calculated dimension without a date level', () => {
    const result = translateFiltersFromJSONFunctionCall({
      data: [
        {
          function: 'filterFactory.dateRange',
          args: [
            {
              function: 'attributeFactory.customFormula',
              args: ['Date + 7', 'AddDays([d], 7)', { d: 'DM.Commerce.Date' }, 'datetime'],
            },
            '2013-01-01',
            '2013-03-31',
          ],
        },
      ],
      context: CONTEXT,
    });

    expect(result.success).toBe(false);
    expect(getErrors(result)[0]).toContain(
      'A date filter on a calculated dimension needs a date level',
    );
  });

  it('reports a date filter on a calculated dimension at a level filters do not support', () => {
    const result = translateFiltersFromJSONFunctionCall({
      data: [
        {
          function: 'filterFactory.dateRange',
          args: [leveledCall('Hours'), '2013-01-01T00:00:00', '2013-03-31T00:00:00'],
        },
      ],
      context: CONTEXT,
    });

    expect(result.success).toBe(false);
    expect(getErrors(result)[0]).toContain('Filters do not support');
  });

  it('keeps a date-measure filter level a date column level only', () => {
    const result = translateFiltersFromJSONFunctionCall({
      data: [
        {
          function: 'filterFactory.dateMeasureMembers',
          args: [
            { function: 'measureFactory.max', args: ['DM.Commerce.Date'] },
            leveledCall('Years'),
            ['2013-01-01T00:00:00'],
          ],
        },
      ],
      context: CONTEXT,
    });

    expect(result.success).toBe(false);
    expect(getErrors(result)[0]).toContain('Expected date attribute string');
  });

  it('checks the members against the level, as for a date column', () => {
    const result = translateFiltersFromJSONFunctionCall({
      data: [
        {
          function: 'filterFactory.members',
          args: [leveledCall('Years'), ['not a date']],
        },
      ],
      context: CONTEXT,
    });

    expect(result.success).toBe(false);
    expect(getErrors(result)[0]).toContain("invalid Years member 'not a date'");
  });
});
