import type { Attribute, Jaql, MetadataItem } from '@sisense/sdk-data';
import { ExcludeFilter, MembersFilter } from '@sisense/sdk-data';
import {
  createDimensionalElementFromJaql,
  DateLevels,
  DimensionalAttribute,
  DimensionalCalculatedAttribute,
  DimensionalDateDimension,
  DimensionalLevelAttribute,
  measureFactory,
} from '@sisense/sdk-data';

import {
  applyHighlightFilters,
  getMetadataItemId,
  matchHighlightsWithAttributes,
} from './index.js';

describe('Highlight filters applying', () => {
  it('must apply highlight filter to metadata item', () => {
    const result = {
      jaql: {
        title: 'Gender',
        dim: '[Commerce.Gender]',
        datatype: 'text',
        in: {
          selected: {
            jaql: {
              title: 'Gender',
              dim: '[Commerce.Gender]',
              datatype: 'text',
              filter: { members: ['Female'] },
            },
          },
        },
      },
    };
    const attribute = new DimensionalAttribute('Gender', '[Commerce.Gender]', 'text-attribute');
    const filter = new MembersFilter(new DimensionalAttribute('Gender', '[Commerce.Gender]'), [
      'Female',
    ]);

    const metadata = applyHighlightFilters(attribute.jaql(), [filter]);

    expect(metadata).toStrictEqual(result);
  });

  it('must apply highlight filter to metadata item with level', () => {
    const result = {
      format: { mask: { years: 'yyyy' } },
      jaql: {
        title: 'Date',
        dim: '[Commerce.Date (Calendar)]',
        level: 'years',
        datatype: 'datetime',
        in: {
          selected: {
            jaql: {
              title: 'CommerceDateCalendar',
              dim: '[Commerce.Date (Calendar)]',
              level: 'years',
              datatype: 'datetime',
              filter: { exclude: { members: ['2010-01-01T00:00:00'] } },
            },
          },
        },
      },
    };
    const dimension = new DimensionalDateDimension('Date', '[Commerce.Date (Calendar)]');
    const filter = new ExcludeFilter(
      new MembersFilter(
        new DimensionalLevelAttribute(
          'CommerceDateCalendar',
          '[Commerce.Date (Calendar)]',
          'Years',
        ),
        ['2010-01-01T00:00:00'],
      ),
    );

    const metadata = applyHighlightFilters(dimension.jaql(), [filter]);

    expect(metadata).toStrictEqual(result);
  });

  it('must not apply highlight filter to metadata item', () => {
    const result = { jaql: { title: 'Brand', dim: '[Brand.Brand]', datatype: 'text' } };
    const attribute = new DimensionalAttribute('Brand', '[Brand.Brand]', 'text-attribute');

    const filter = new MembersFilter(
      new DimensionalAttribute('[Commerce.Gender]', '[Commerce.Gender]'),
      ['Female'],
    );

    const metadata = applyHighlightFilters(attribute.jaql(), [filter]);

    expect(metadata).toStrictEqual(result);
  });

  it('must not apply an include-all members highlight filter (empty members)', () => {
    const result = { jaql: { title: 'Gender', dim: '[Commerce.Gender]', datatype: 'text' } };
    const attribute = new DimensionalAttribute('Gender', '[Commerce.Gender]', 'text-attribute');

    const filter = new MembersFilter(new DimensionalAttribute('Gender', '[Commerce.Gender]'), []);

    const metadata = applyHighlightFilters(attribute.jaql(), [filter]);

    expect(metadata).toStrictEqual(result);
  });

  it('must not apply an exclude-mode empty members highlight filter (also a no-op)', () => {
    const result = { jaql: { title: 'Gender', dim: '[Commerce.Gender]', datatype: 'text' } };
    const attribute = new DimensionalAttribute('Gender', '[Commerce.Gender]', 'text-attribute');

    const filter = new MembersFilter(new DimensionalAttribute('Gender', '[Commerce.Gender]'), [], {
      excludeMembers: true,
    });

    const metadata = applyHighlightFilters(attribute.jaql(), [filter]);

    expect(metadata).toStrictEqual(result);
  });
});

describe('Match Highlights with Attributes', () => {
  it('must detect base case - one match and one missing', () => {
    const dimensionsMetadata = [
      new DimensionalAttribute('[Commerce.Gender]', '[Commerce.Gender]').jaql(),
    ];
    const highlights = [
      new MembersFilter(new DimensionalAttribute('[Commerce.Gender]', '[Commerce.Gender]'), [
        'Female',
      ]),
      new MembersFilter(new DimensionalAttribute('[Brand.Brand]', '[Brand.Brand]'), ['Universal']),
    ];

    const [hWith, hWithout] = matchHighlightsWithAttributes(dimensionsMetadata, highlights);

    expect(hWith).toHaveLength(1);
    expect(hWith[0]?.attribute.id).toBe('[Commerce.Gender]');

    expect(hWithout).toHaveLength(1);
    expect(hWithout[0]?.attribute.id).toBe('[Brand.Brand]');
  });

  it('must match a calculated-dimension highlight to its dimension (by formula, no dim)', () => {
    const makeCd = () =>
      new DimensionalCalculatedAttribute('CD Age Range', 'left([ageRange], 2)', {
        '[ageRange]': new DimensionalAttribute('AgeRange', '[Commerce.Age Range]'),
      });
    const dimensionsMetadata = [makeCd().jaql()];
    const highlights = [new MembersFilter(makeCd(), ['65'])];

    const [hWith, hWithout] = matchHighlightsWithAttributes(dimensionsMetadata, highlights);

    expect(hWith).toHaveLength(1);
    expect(hWith[0]?.attribute.id).toBe('left([ageRange], 2)');
    expect(hWithout).toHaveLength(0);
  });

  describe('a calculated dimension whose copies have different context keys', () => {
    /** A datetime calculated dimension as Fusion stores it: each copy has its own context key. */
    const fusionDateCd = (key: string, level: string, formula = `adddays([${key}],7)`) => ({
      type: 'calculated_dimension',
      title: 'Admission + 7',
      formula,
      context: {
        [`[${key}]`]: {
          dim: '[Admissions.Admission_Time]',
          datatype: 'datetime',
          title: 'Admission_Time',
          table: 'Admissions',
        },
      },
      datatype: 'datetime',
      level,
    });
    /** The dashboard filter's attribute, read from its own copy. */
    const filterAttribute = (key: string, level: string, formula?: string) =>
      createDimensionalElementFromJaql(
        fusionDateCd(key, level, formula) as unknown as Jaql,
      ) as Attribute;
    /** The widget's own copy as a query sends it: the JAQL of the attribute read from Fusion. */
    const widgetItem = () =>
      (
        filterAttribute('B6453-605', 'years') as DimensionalCalculatedAttribute
      ).jaql() as MetadataItem;

    it('must match the widget copy of the highlighted calculated dimension', () => {
      const highlight = new MembersFilter(filterAttribute('7FCC4-314', 'years'), [
        '2012-01-01T00:00:00',
      ]);
      const [hWith, hWithout] = matchHighlightsWithAttributes([widgetItem()], [highlight]);

      expect(hWith).toEqual([highlight]);
      expect(hWithout).toHaveLength(0);
    });

    it('must embed the highlight in the widget copy', () => {
      const highlight = new MembersFilter(filterAttribute('7FCC4-314', 'years'), [
        '2012-01-01T00:00:00',
      ]);
      const result = applyHighlightFilters(widgetItem(), [highlight]);

      expect(result.jaql.in?.selected).toEqual(highlight.jaql());
    });

    it('must not match the same calculated dimension at another level', () => {
      const highlight = new MembersFilter(filterAttribute('7FCC4-314', 'months'), [
        '2012-01-01T00:00:00',
      ]);
      const [hWith, hWithout] = matchHighlightsWithAttributes([widgetItem()], [highlight]);

      expect(hWith).toHaveLength(0);
      expect(hWithout).toEqual([highlight]);
    });

    it('must not match another formula on the same column', () => {
      const highlight = new MembersFilter(
        filterAttribute('7FCC4-314', 'years', 'adddays([7FCC4-314],8)'),
        ['2012-01-01T00:00:00'],
      );
      const [hWith] = matchHighlightsWithAttributes([widgetItem()], [highlight]);

      expect(hWith).toHaveLength(0);
    });
  });

  it('must match a calculated dimension whose context holds a calculated measure', () => {
    // The raw JAQL of a calculated measure in a context keeps its key in the compare id, while the
    // attribute resolves it, so the compare ids of one copy differ: the plain id still matches it.
    const makeCd = () =>
      new DimensionalCalculatedAttribute('Big order', 'if([m] > 100, 1, 0)', {
        '[m]': measureFactory.customFormula('Revenue sum', 'sum([r])', {
          r: new DimensionalAttribute('Revenue', '[Commerce.Revenue]', 'numeric-attribute'),
        }),
      });
    const highlight = new MembersFilter(makeCd(), ['1']);

    const [hWith, hWithout] = matchHighlightsWithAttributes([makeCd().jaql()], [highlight]);

    expect(hWith).toEqual([highlight]);
    expect(hWithout).toHaveLength(0);
  });

  it('must drop include-all (empty members) highlights from both buckets', () => {
    const dimensionsMetadata = [
      new DimensionalAttribute('[Commerce.Gender]', '[Commerce.Gender]').jaql(),
    ];
    const highlights = [
      new MembersFilter(new DimensionalAttribute('[Commerce.Gender]', '[Commerce.Gender]'), []),
      new MembersFilter(new DimensionalAttribute('[Brand.Brand]', '[Brand.Brand]'), []),
    ];

    const [hWith, hWithout] = matchHighlightsWithAttributes(dimensionsMetadata, highlights);

    expect(hWith).toHaveLength(0);
    expect(hWithout).toHaveLength(0);
  });
});

describe('Get metadataItem id', () => {
  it('generated id must match to base attribute id', () => {
    const attribute = new DimensionalAttribute('AgeRange', '[Commerce.Age Range]');
    expect(getMetadataItemId(attribute.jaql())).toEqual(attribute.id);
  });

  it('generated id must match to base level attribute id', () => {
    const attribute = new DimensionalLevelAttribute(
      DateLevels.Years,
      '[Commerce.Date (Calendar)]',
      DateLevels.Years,
    );
    expect(getMetadataItemId(attribute.jaql())).toEqual(attribute.id);
  });

  it('generated id must match to minutes level attribute id', () => {
    const attribute = new DimensionalLevelAttribute(
      DateLevels.AggMinutesRoundTo1,
      '[Commerce.Date (Calendar)]',
      DateLevels.AggMinutesRoundTo1,
    );
    expect(getMetadataItemId(attribute.jaql())).toEqual(attribute.id);
  });

  it('generated id must match a calculated-dimension id (by formula, no dim)', () => {
    const attribute = new DimensionalCalculatedAttribute('CD Age Range', 'left([ageRange], 2)', {
      '[ageRange]': new DimensionalAttribute('AgeRange', '[Commerce.Age Range]'),
    });
    expect(getMetadataItemId(attribute.jaql())).toEqual(attribute.id);
  });
});
