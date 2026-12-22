import type { JaqlDataSource } from '@sisense/sdk-data';
import {
  CascadingFilter,
  CustomFilter,
  DateMeasureMembersFilter,
  DateMeasureRelativeFilter,
  DateRangeFilter,
  DimensionalAttribute,
  DimensionalBaseMeasure,
  DimensionalCalculatedAttribute,
  DimensionalCalculatedLevelAttribute,
  DimensionalCalculatedMeasure,
  DimensionalDateDimension,
  DimensionalDimension,
  DimensionalLevelAttribute,
  DimensionalMeasureTemplate,
  EmptyFilter,
  ExcludeFilter,
  JaqlElement,
  LogicalAttributeFilter,
  MeasureFilter,
  MeasureRankingFilter,
  MembersFilter,
  NumericFilter,
  RankingFilter,
  RelativeDateFilter,
  Sort,
  TextFilter,
} from '@sisense/sdk-data';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { MOCK_QUERY_MODEL_1, MOCK_QUERY_MODEL_2 } from '../__mocks__/mock-queries.js';
import * as widgetComposer from '../widget/widget-composer.js';
import { CustomSuperJSON } from './custom-superjson.js';

describe('CustomSuperJSON', () => {
  describe('queryModel', () => {
    it('should stringify and parse back to widget props', () => {
      [MOCK_QUERY_MODEL_1, MOCK_QUERY_MODEL_2].forEach((queryModel) => {
        const widgetProps = widgetComposer.toWidgetProps(queryModel);
        expect(widgetProps).toBeDefined();
        if (!widgetProps) return;

        expect(CustomSuperJSON.parse(CustomSuperJSON.stringify(widgetProps))).toStrictEqual(
          widgetProps,
        );
      });
    });
  });
  it('passes serialized element JSON through as plain JSON instead of calling serialize()', () => {
    const attribute = new DimensionalAttribute('Country', '[Country.Country]', 'text-attribute');
    const value = JSON.parse(JSON.stringify({ items: [{ column: attribute }] }));

    const { json, meta } = CustomSuperJSON.serialize(value);

    expect(json).toEqual(value);
    expect(meta).toBeUndefined();
  });

  describe('DimensionalElement', () => {
    const jaqlDataSource: JaqlDataSource = {
      title: 'some-title',
      live: true,
      id: 'some-id',
      address: 'some-address',
    };

    const jaqlElement = new JaqlElement({ jaql: { title: 'test' } }, 'some-type');

    const attribute = new DimensionalAttribute(
      'some-attribute-name',
      '[some.expression]',
      'some-type',
      'some-description',
      Sort.Ascending,
      jaqlDataSource,
      'some-attribute-compose-code',
      'some-attribute-panel',
    );
    const levelAttribute = new DimensionalLevelAttribute(
      'some-level-attribute-name',
      'some-expression',
      'Years',
      'some-format',
      'some-description',
      Sort.Ascending,
      jaqlDataSource,
      'some-level-attribute-compose-code',
      'some-level-attribute-panel',
    );
    const dimension = new DimensionalDimension(
      'some-dimension-name',
      'some-expression',
      [attribute, levelAttribute],
      undefined,
      'textdimension',
      'some-description',
      Sort.Ascending,
      jaqlDataSource,
      'some-dimension-compose-code',
      attribute,
    );

    const dateDimension = new DimensionalDateDimension(
      'some-date-dimension-name',
      '[some.expression]',
      'some-description',
      Sort.Ascending,
      jaqlDataSource,
      'some-date-dimension-compose-code',
    );

    const baseMeasure = new DimensionalBaseMeasure(
      'some-base-measure-name',
      attribute,
      'some-aggregation',
      'some-format',
      'some-description',
      Sort.Ascending,
      jaqlDataSource,
      'some-base-measure-compose-code',
    );
    const measureContext = {
      'some-name': 'some-value',
      'some-attribute': attribute,
      'some-level-attribute': levelAttribute,
      'some-base-measure': baseMeasure,
      'some-calculated-measure': new DimensionalCalculatedMeasure(
        'some-calculated-measure-name',
        '[some.expression]',
        {},
      ),
    };
    const calculatedMeasure = new DimensionalCalculatedMeasure(
      'some-calculated-measure-name',
      '[some.expression]',
      measureContext,
      'some-format',
      'some-description',
      Sort.Ascending,
      jaqlDataSource,
      'some-calculated-measure-compose-code',
    );

    const measureTemplate = new DimensionalMeasureTemplate(
      'some-measure-template-name',
      attribute,
      'some-format',
      'some-description',
      Sort.Ascending,
      jaqlDataSource,
      'some-measure-template-compose-code',
    );

    const textFilter = new TextFilter(
      attribute,
      'some-operator',
      'some-value',
      {
        guid: 'some-guid',
      },
      'some-text-filter-compose-code',
    );
    const membersFilter = new MembersFilter(
      attribute,
      ['some-member-1', 'some-member-2'],
      {
        guid: 'some-guid',
        backgroundFilter: textFilter,
      },
      'some-members-filter-compose-code',
    );

    const logicalAttributeFilter = new LogicalAttributeFilter(
      [textFilter, membersFilter],
      'some-operator',
      { guid: 'some-guid' },
      'some-logical-attribute-filter-compose-code',
    );

    const cascadingFilter = new CascadingFilter(
      [textFilter, membersFilter, logicalAttributeFilter],
      { guid: 'some-guid' },
      'some-cascading-filter-compose-code',
    );

    const excludeFilter = new ExcludeFilter(
      logicalAttributeFilter,
      cascadingFilter,
      {
        guid: 'some-guid',
      },
      'some-exclude-filter-compose-code',
    );

    const measureFilter1 = new MeasureFilter(
      attribute,
      baseMeasure,
      'some-operator-a',
      1,
      'some-operator-b',
      2,
      { guid: 'some-guid' },
      'some-measure-filter-1-compose-code',
    );

    const measureFilter2 = new MeasureFilter(
      attribute,
      calculatedMeasure,
      'some-operator-a',
      1,
      'some-operator-b',
      2,
      { guid: 'some-guid' },
      'some-measure-filter-2-compose-code',
    );

    const measureFilter3 = new MeasureFilter(
      attribute,
      measureTemplate,
      'some-operator-a',
      1,
      'some-operator-b',
      2,
      { guid: 'some-guid' },
      'some-measure-filter-3-compose-code',
    );

    const rankingFilter = new RankingFilter(
      attribute,
      baseMeasure,
      'some-operator',
      1,
      {
        guid: 'some-guid',
      },
      'some-ranking-filter-compose-code',
    );

    const measureRankingFilter = new MeasureRankingFilter(
      baseMeasure,
      'some-operator',
      1,
      {
        guid: 'some-guid',
      },
      'some-measure-ranking-filter-compose-code',
    );

    const calculatedMeasureRankingFilter = new MeasureRankingFilter(
      calculatedMeasure,
      'some-operator',
      1,
      {
        guid: 'some-guid',
      },
      'some-calculated-measure-ranking-filter-compose-code',
    );

    const numericFilter = new NumericFilter(
      attribute,
      'some-operator-a',
      1,
      'some-operator-b',
      2,
      {
        guid: 'some-guid',
      },
      'some-numeric-filter-compose-code',
    );

    const dateRangeFilter = new DateRangeFilter(
      levelAttribute,
      '2020-01-01',
      '2020-01-02',
      {
        guid: 'some-guid',
      },
      'some-date-range-filter-compose-code',
    );

    const relativeDateFilter = new RelativeDateFilter(
      levelAttribute,
      1,
      2,
      'last',
      'some-anchor',
      {
        guid: 'some-guid',
      },
      'some-relative-date-filter-compose-code',
    );

    const customFilter = new CustomFilter(
      attribute,
      'some-jaql-expression',
      {
        guid: 'some-guid',
      },
      'some-custom-filter-compose-code',
    );

    it('should have id', () => {
      expect(dimension.id).toBeDefined();
      expect(dateDimension.id).toBeDefined();
      expect(attribute.id).toBeDefined();
      expect(levelAttribute.id).toBeDefined();
      expect(baseMeasure.id).toBeDefined();
      expect(calculatedMeasure.id).toBeDefined();
      expect(measureTemplate.id).toBeDefined();
      expect(membersFilter.id).toBeDefined();
      expect(textFilter.id).toBeDefined();
      expect(logicalAttributeFilter.id).toBeDefined();
      expect(cascadingFilter.id).toBeDefined();
      expect(excludeFilter.id).toBeDefined();
      expect(measureFilter1.id).toBeDefined();
      expect(rankingFilter.id).toBeDefined();
      expect(measureRankingFilter.id).toBeDefined();
      expect(numericFilter.id).toBeDefined();
      expect(dateRangeFilter.id).toBeDefined();
      expect(relativeDateFilter.id).toBeDefined();
      expect(customFilter.id).toBeDefined();
    });

    it('should sort DimensionalDimension', () => {
      expect(dimension.sort(Sort.Ascending)).toBeDefined();
    });

    it('should stringify and parse back JaqlElement', () => {
      const element = new JaqlElement({ jaql: { title: 'test' } }, 'some-type');
      expect(CustomSuperJSON.parse(CustomSuperJSON.stringify(element))).toStrictEqual(element);
    });
    it('should stringify and parse back DimensionalAttribute', () => {
      expect(CustomSuperJSON.parse(CustomSuperJSON.stringify(attribute))).toStrictEqual(attribute);
    });
    it('should stringify and parse back DimensionalLevelAttribute', () => {
      expect(CustomSuperJSON.parse(CustomSuperJSON.stringify(levelAttribute))).toStrictEqual(
        levelAttribute,
      );
    });
    it('should stringify and parse back DimensionalDimension', () => {
      expect(CustomSuperJSON.parse(CustomSuperJSON.stringify(dimension))).toStrictEqual(dimension);
    });
    it('should stringify and parse back DimensionalDateDimension', () => {
      expect(CustomSuperJSON.parse(CustomSuperJSON.stringify(dateDimension))).toStrictEqual(
        dateDimension,
      );
    });
    it('should stringify and parse back DimensionalBaseMeasure', () => {
      expect(CustomSuperJSON.parse(CustomSuperJSON.stringify(baseMeasure))).toStrictEqual(
        baseMeasure,
      );
    });
    it('should stringify and parse back DimensionalCalculatedMeasure', () => {
      expect(CustomSuperJSON.parse(CustomSuperJSON.stringify(calculatedMeasure))).toStrictEqual(
        calculatedMeasure,
      );
    });
    /* Narrowed rather than cast: a cast is compile-time only, so a plain object carrying the
       right keys would read as a measure and pass. */
    const roundTrip = (measure: DimensionalCalculatedMeasure) => {
      const parsed = CustomSuperJSON.parse(CustomSuperJSON.stringify(measure));

      if (!(parsed instanceof DimensionalCalculatedMeasure)) {
        throw new Error('expected parse to rebuild a DimensionalCalculatedMeasure');
      }

      return parsed;
    };

    /* A date measure whose formula is not a bare MIN or MAX has nothing to re-derive the datatype
       from, so losing it here turns it back into a number: no mask, and the leading digits of the
       date rendered as a value. */
    it('should keep the stamped datatype of a date measure through a round trip', () => {
      const dateMeasure = new DimensionalCalculatedMeasure(
        'Last sale',
        'MAX([D], [F])',
        measureContext,
        undefined,
        undefined,
        undefined,
        jaqlDataSource,
        undefined,
        undefined,
        'datetime',
      );

      expect(roundTrip(dateMeasure).datatype).toBe('datetime');
    });

    it('should leave a measure that never carried a datatype without one', () => {
      expect(roundTrip(calculatedMeasure).datatype).toBeUndefined();
    });

    /* Both classes override __serializable, so without their own registrations superjson has no
       rule that applies and a round trip hands back a plain object with no jaql(). */
    // a max over the same level, so it is a date measure on the dimension the level belongs to
    const lastOrder = new DimensionalBaseMeasure('Last Order', levelAttribute, 'max');
    const dateMeasureMembersFilter = new DateMeasureMembersFilter(lastOrder, levelAttribute, [
      '2013-01-01T00:00:00',
    ]);
    const dateMeasureRelativeFilter = new DateMeasureRelativeFilter(
      lastOrder,
      levelAttribute,
      0,
      1,
      undefined,
      '2013-06-01',
    );

    it.each([
      ['DateMeasureMembersFilter', () => dateMeasureMembersFilter, DateMeasureMembersFilter],
      ['DateMeasureRelativeFilter', () => dateMeasureRelativeFilter, DateMeasureRelativeFilter],
    ])('should rebuild a %s as an instance, not a plain object', (_name, build, ctor) => {
      const parsed = CustomSuperJSON.parse(CustomSuperJSON.stringify(build()));

      expect(parsed).toBeInstanceOf(ctor);
      expect((parsed as DateMeasureMembersFilter).jaql().jaql.level).toBe('years');
    });

    /* A calculated measure rebuilds its context through its own list of filter classes, so one
       missing there comes back as plain JSON and jaql() puts that JSON in the context as-is. */
    it.each([
      ['DateMeasureMembersFilter', () => dateMeasureMembersFilter, DateMeasureMembersFilter],
      ['DateMeasureRelativeFilter', () => dateMeasureRelativeFilter, DateMeasureRelativeFilter],
    ])('should rebuild a %s inside a calculated measure context', (_name, build, ctor) => {
      const filter = build();
      const measure = new DimensionalCalculatedMeasure(
        'Filtered last order',
        '([M], [F])',
        { '[M]': lastOrder, '[F]': filter },
        undefined,
        undefined,
        undefined,
        jaqlDataSource,
      );

      const parsed = roundTrip(measure);

      expect(parsed.context['[F]']).toBeInstanceOf(ctor);
      expect(parsed.jaql()).toEqual(measure.jaql());
    });

    it('should stringify and parse back DimensionalMeasureTemplate', () => {
      expect(CustomSuperJSON.parse(CustomSuperJSON.stringify(measureTemplate))).toStrictEqual(
        measureTemplate,
      );
    });
    it('should stringify and parse back TextFilter', () => {
      expect(CustomSuperJSON.parse(CustomSuperJSON.stringify(textFilter))).toStrictEqual(
        textFilter,
      );
    });

    it('should stringify and parse back MembersFilter', () => {
      expect(CustomSuperJSON.parse(CustomSuperJSON.stringify(membersFilter))).toStrictEqual(
        membersFilter,
      );
    });

    it('should stringify and parse back LogicalAttributeFilter', () => {
      expect(
        CustomSuperJSON.parse(CustomSuperJSON.stringify(logicalAttributeFilter)),
      ).toStrictEqual(logicalAttributeFilter);
    });

    it('should stringify and parse back CascadingFilter', () => {
      expect(CustomSuperJSON.parse(CustomSuperJSON.stringify(cascadingFilter))).toStrictEqual(
        cascadingFilter,
      );
    });

    it('should stringify and parse back ExcludeFilter', () => {
      expect(CustomSuperJSON.parse(CustomSuperJSON.stringify(excludeFilter))).toStrictEqual(
        excludeFilter,
      );
    });

    it('should stringify and parse back MeasureFilter', () => {
      expect(CustomSuperJSON.parse(CustomSuperJSON.stringify(measureFilter1))).toStrictEqual(
        measureFilter1,
      );
      expect(CustomSuperJSON.parse(CustomSuperJSON.stringify(measureFilter2))).toStrictEqual(
        measureFilter2,
      );
      expect(CustomSuperJSON.parse(CustomSuperJSON.stringify(measureFilter3))).toStrictEqual(
        measureFilter3,
      );
    });

    it('should stringify and parse back RankingFilter', () => {
      expect(CustomSuperJSON.parse(CustomSuperJSON.stringify(rankingFilter))).toStrictEqual(
        rankingFilter,
      );
    });

    it('should stringify and parse back MeasureRankingFilter', () => {
      expect(CustomSuperJSON.parse(CustomSuperJSON.stringify(measureRankingFilter))).toStrictEqual(
        measureRankingFilter,
      );
    });

    it('should stringify and parse back MeasureRankingFilter on a calculated measure', () => {
      expect(
        CustomSuperJSON.parse(CustomSuperJSON.stringify(calculatedMeasureRankingFilter)),
      ).toStrictEqual(calculatedMeasureRankingFilter);
    });

    it('should stringify and parse back NumericFilter', () => {
      expect(CustomSuperJSON.parse(CustomSuperJSON.stringify(numericFilter))).toStrictEqual(
        numericFilter,
      );
    });

    it('should stringify and parse back DateRangeFilter', () => {
      expect(CustomSuperJSON.parse(CustomSuperJSON.stringify(dateRangeFilter))).toStrictEqual(
        dateRangeFilter,
      );
    });

    it('should keep the exclusive bounds of a DateRangeFilter', () => {
      const exclusiveRange = new DateRangeFilter(
        levelAttribute,
        '2020-01-01',
        '2020-01-31',
        { guid: 'some-guid' },
        undefined,
        'fromNotEqual',
        'toNotEqual',
      );

      const parsed = CustomSuperJSON.parse<DateRangeFilter>(
        CustomSuperJSON.stringify(exclusiveRange),
      );

      expect(parsed).toStrictEqual(exclusiveRange);
      expect(parsed.filterJaql()).toMatchObject({
        fromNotEqual: '2020-01-01',
        toNotEqual: '2020-01-31',
      });
    });

    it('should stringify and parse back RelativeDateFilter', () => {
      expect(CustomSuperJSON.parse(CustomSuperJSON.stringify(relativeDateFilter))).toStrictEqual(
        relativeDateFilter,
      );
    });

    it('should stringify and parse back CustomFilter', () => {
      expect(CustomSuperJSON.parse(CustomSuperJSON.stringify(customFilter))).toStrictEqual(
        customFilter,
      );
    });

    it('should serialize and deserialize complex JS object', () => {
      const complexObject = {
        attributes: [jaqlElement, attribute, levelAttribute],
        dimensions: [dimension, dateDimension],
        measures: [baseMeasure, calculatedMeasure, measureTemplate],
        filters: [
          textFilter,
          membersFilter,
          logicalAttributeFilter,
          cascadingFilter,
          excludeFilter,
          measureFilter1,
          measureFilter2,
          measureFilter3,
          rankingFilter,
          measureRankingFilter,
          numericFilter,
          dateRangeFilter,
          relativeDateFilter,
          customFilter,
        ],
        sort: [Sort.Ascending, Sort.Descending],
        limit: 10,
        offset: 0,
        groupBy: [attribute, levelAttribute],
        timeDimension: dateDimension,
        timeZone: 'UTC',
      };
      const serialized = CustomSuperJSON.serialize(complexObject);
      expect(CustomSuperJSON.deserialize(serialized)).toStrictEqual(complexObject);
    });

    const calculatedAttribute = new DimensionalCalculatedAttribute(
      'Category prefix',
      'left([cat], 3)',
      { '[cat]': attribute },
      undefined,
      undefined,
      jaqlDataSource,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      'text',
    );
    const calculatedLevelAttribute = new DimensionalCalculatedLevelAttribute(
      'Plus month',
      'AddMonths([d], 1)',
      { '[d]': attribute },
      'Years',
      'yyyy',
      undefined,
      Sort.Ascending,
      jaqlDataSource,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      'datetime',
    );
    const emptyFilter = new EmptyFilter(attribute, true);

    /* What a client that stores props between calls does: persist the serialized props as JSON,
       read them back, and serialize again. */
    const jsonRoundTrip = <T>(value: T): T =>
      CustomSuperJSON.deserialize<T>(JSON.parse(JSON.stringify(CustomSuperJSON.serialize(value))));

    /* One fixture per concrete sdk-data class that sets its own __serializable. The first test
       below fails when sdk-data gains such a class and this map does not. */
    const fixtures: Record<string, () => object> = {
      JaqlElement: () => jaqlElement,
      DimensionalAttribute: () => attribute,
      DimensionalLevelAttribute: () => levelAttribute,
      DimensionalCalculatedAttribute: () => calculatedAttribute,
      DimensionalCalculatedLevelAttribute: () => calculatedLevelAttribute,
      DimensionalDimension: () => dimension,
      DimensionalDateDimension: () => dateDimension,
      DimensionalBaseMeasure: () => baseMeasure,
      DimensionalCalculatedMeasure: () => calculatedMeasure,
      DimensionalMeasureTemplate: () => measureTemplate,
      MembersFilter: () => membersFilter,
      LogicalAttributeFilter: () => logicalAttributeFilter,
      CascadingFilter: () => cascadingFilter,
      ExcludeFilter: () => excludeFilter,
      MeasureFilter: () => measureFilter1,
      RankingFilter: () => rankingFilter,
      MeasureRankingFilter: () => measureRankingFilter,
      NumericFilter: () => numericFilter,
      TextFilter: () => textFilter,
      EmptyFilter: () => emptyFilter,
      DateRangeFilter: () => dateRangeFilter,
      RelativeDateFilter: () => relativeDateFilter,
      DateMeasureMembersFilter: () => dateMeasureMembersFilter,
      DateMeasureRelativeFilter: () => dateMeasureRelativeFilter,
      CustomFilter: () => customFilter,
    };

    it('should have a fixture for every serializable class in sdk-data', () => {
      expect(Object.keys(fixtures).sort()).toEqual(serializableClassNamesInSdkData());
    });

    it.each(Object.entries(fixtures))(
      'should rebuild %s after a JSON round trip and serialize it again',
      (_name, build) => {
        const value = build();
        const parsed = jsonRoundTrip(value);

        expect(parsed).toStrictEqual(value);
        expect(() => CustomSuperJSON.serialize(parsed)).not.toThrow();
      },
    );

    /* A context entry is written as plain JSON inside its parent, so it is revived by a separate
       path from a standalone instance. */
    it.each(Object.entries(fixtures))(
      'should rebuild %s inside a calculated measure context',
      (_name, build) => {
        const value = build();
        const measure = new DimensionalCalculatedMeasure('Wrapper', '[X]', { '[X]': value });

        const parsed = jsonRoundTrip(measure);

        expect(parsed.context['[X]']).toBeInstanceOf(value.constructor);
        expect(parsed.context['[X]']).toStrictEqual(value);
      },
    );

    it('should keep the panel of a calculated attribute used as a pivot column', () => {
      const column = new DimensionalCalculatedAttribute(
        'Category prefix',
        'left([cat], 3)',
        { '[cat]': attribute },
        undefined,
        undefined,
        jaqlDataSource,
        undefined,
        'columns',
        true,
        false,
      );

      const parsed = jsonRoundTrip(column);

      expect(parsed.panel).toBe('columns');
      expect(parsed.jaql()).toEqual(column.jaql());
    });

    it('should keep the level and format of a leveled calculated attribute', () => {
      const parsed = jsonRoundTrip(calculatedLevelAttribute);

      expect(parsed).toBeInstanceOf(DimensionalCalculatedLevelAttribute);
      expect(parsed.granularity).toBe('Years');
      expect(parsed.getFormat()).toBe('yyyy');
      expect(parsed.jaql()).toEqual(calculatedLevelAttribute.jaql());
      expect(parsed.jaql()).toMatchObject({
        jaql: { level: 'years' },
        format: { mask: { years: 'yyyy' } },
      });
    });

    it('should rebuild a calculated attribute with a live context', () => {
      const parsed = jsonRoundTrip({
        widgets: [{ dataOptions: { category: [calculatedAttribute] } }],
      }).widgets[0].dataOptions.category[0];

      expect(parsed).toBeInstanceOf(DimensionalCalculatedAttribute);
      expect(parsed.context['[cat]']).toBeInstanceOf(DimensionalAttribute);
      expect(parsed.jaql()).toEqual(calculatedAttribute.jaql());
    });

    it('should rebuild a filter on a calculated attribute', () => {
      const filter = new MembersFilter(calculatedAttribute, ['abc']);
      const parsed = jsonRoundTrip(filter);

      expect(parsed.attribute).toBeInstanceOf(DimensionalCalculatedAttribute);
      expect(parsed.jaql()).toEqual(filter.jaql());
    });

    it.each([
      ['EmptyFilter', () => new EmptyFilter(dimension, true)],
      ['MembersFilter', () => new MembersFilter(dimension, ['abc'])],
    ])('should rebuild a dimension used as the attribute of %s', (_, createFilter) => {
      const filter = createFilter();
      const parsed = jsonRoundTrip(filter);

      expect(parsed.attribute).toBeInstanceOf(DimensionalDimension);
      expect(parsed.jaql()).toEqual(filter.jaql());
      expect(() => CustomSuperJSON.serialize(parsed)).not.toThrow();
    });

    it('should rebuild a calculated attribute inside a calculated measure context', () => {
      const measure = new DimensionalCalculatedMeasure(
        'Count by prefix',
        'count([P])',
        { '[P]': calculatedAttribute },
        undefined,
        undefined,
        undefined,
        jaqlDataSource,
      );
      const parsed = roundTrip(measure);

      expect(parsed.context['[P]']).toBeInstanceOf(DimensionalCalculatedAttribute);
      expect(parsed.jaql()).toEqual(measure.jaql());
    });
  });
});

/* Abstract or never instantiated on their own, so they need no registration. */
const NOT_REGISTERED = [
  'DimensionalElement',
  'AbstractFilter',
  'AbstractMeasure',
  'DoubleOperatorFilter',
];

/** Every `__serializable` value assigned anywhere in sdk-data's source, read from the files. */
function serializableClassNamesInSdkData(): string[] {
  const root = resolve(__dirname, '../../../../../sdk-data/src');
  const files = readdirSync(root, { recursive: true, encoding: 'utf8' }).filter(
    (file) => file.endsWith('.ts') && !file.endsWith('.test.ts'),
  );
  const names = files.flatMap((file) => {
    // the path is this test's own directory plus a file name listed from it
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    const source = readFileSync(resolve(root, file), 'utf8');
    // any assignment, with or without a type annotation; comparisons (`===`) do not match
    return [...source.matchAll(/__serializable[^=\n]*=\s*['"](\w+)['"]/g)].map((match) => match[1]);
  });
  // an empty scan (a moved folder, a changed declaration style) must not pass as "nothing to register"
  expect(names.length).toBeGreaterThan(NOT_REGISTERED.length);
  return [...new Set(names)].filter((name) => !NOT_REGISTERED.includes(name)).sort();
}
