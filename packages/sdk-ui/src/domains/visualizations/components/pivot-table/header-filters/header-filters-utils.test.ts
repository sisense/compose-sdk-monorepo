import { createAttribute, filterFactory, measureFactory } from '@sisense/sdk-data';

import * as DM from '@/__test-helpers__/sample-ecommerce';

import {
  createHeaderFilterToEdit,
  findFieldFilter,
  findSavedBackgroundFilter,
  getMembersQueryParentFilters,
  getPivotHeaderFields,
  isClearingFilter,
  isFilterOnFieldColumn,
  withBackgroundFilter,
  withFieldFilter,
  withFieldFilterOnBackground,
  withGuid,
  withoutFieldFilter,
} from './header-filters-utils';

const [conditionField, ageRangeField, genderField] = getPivotHeaderFields({
  rows: [{ column: DM.Commerce.Condition }, { column: DM.Commerce.AgeRange, name: 'Age' }],
  columns: [{ column: DM.Commerce.Gender }],
  values: [{ column: measureFactory.sum(DM.Commerce.Revenue) }],
});

describe('getPivotHeaderFields', () => {
  it('lists Rows then Columns fields with their query index and title', () => {
    expect([conditionField, ageRangeField, genderField].map((f) => [f.jaqlIndex, f.title])).toEqual(
      [
        [0, 'Condition'],
        [1, 'Age'],
        [2, 'Gender'],
      ],
    );
    expect(conditionField.attribute).toBe(DM.Commerce.Condition);
  });

  it('skips a dimension that is not an attribute but keeps the query index of the others', () => {
    const fields = getPivotHeaderFields({
      rows: [
        // a plain column, as a calculated dimension would be
        { column: { name: 'Calculated', type: 'text-attribute' } },
        { column: DM.Commerce.Condition },
      ],
    });
    expect(fields.map((f) => [f.jaqlIndex, f.title])).toEqual([[1, 'Condition']]);
  });

  it('skips an attribute of a type the filter editor does not edit', () => {
    const fields = getPivotHeaderFields({
      rows: [
        {
          column: createAttribute({ name: 'Shape', type: 'geometry-attribute', expression: '[S]' }),
        },
        { column: DM.Commerce.Condition },
      ],
    });
    expect(fields.map((f) => [f.jaqlIndex, f.title])).toEqual([[1, 'Condition']]);
  });

  it('tells two date levels of one dimension apart', () => {
    const [years, months] = getPivotHeaderFields({
      rows: [{ column: DM.Commerce.Date.Years }, { column: DM.Commerce.Date.Months }],
    });
    expect(years.compareId).not.toBe(months.compareId);
  });
});

describe('withFieldFilter and withoutFieldFilter (AC-21)', () => {
  const genderFilter = filterFactory.members(DM.Commerce.Gender, ['Female']);
  const conditionFilter = filterFactory.members(DM.Commerce.Condition, ['New']);
  const categoryFilter = filterFactory.members(DM.Category.Category, ['Cameras']);
  const widgetFilters = [genderFilter, conditionFilter, categoryFilter];

  it("replaces the field's filter in its place and keeps the others", () => {
    const next = filterFactory.members(DM.Commerce.Condition, ['Used']);

    expect(withFieldFilter(widgetFilters, next)).toEqual([genderFilter, next, categoryFilter]);
  });

  it('adds a filter on a field without one at the end', () => {
    const next = filterFactory.members(DM.Commerce.AgeRange, ['0-18']);

    expect(withFieldFilter(widgetFilters, next)).toEqual([...widgetFilters, next]);
  });

  it('keeps one filter per field: every filter on the field is replaced (AC-25)', () => {
    const textFilter = filterFactory.contains(DM.Commerce.Condition, 'e');
    const next = filterFactory.members(DM.Commerce.Condition, ['Used']);

    expect(withFieldFilter([textFilter, genderFilter, conditionFilter], next)).toEqual([
      next,
      genderFilter,
    ]);
  });

  it('puts a filter on another date level in the place of the one it replaces', () => {
    const years = filterFactory.members(DM.Commerce.Date.Years, ['2012-01-01T00:00:00']);
    const months = filterFactory.members(DM.Commerce.Date.Months, ['2011-05-01T00:00:00']);
    const gender = filterFactory.members(DM.Commerce.Gender, ['Male']);
    const newMonths = filterFactory.members(DM.Commerce.Date.Months, ['2012-03-01T00:00:00']);

    expect(withFieldFilter([months, gender, years], newMonths, years)).toEqual([gender, newMonths]);
  });

  it("removes the field's filters and keeps the others", () => {
    expect(withoutFieldFilter(widgetFilters, conditionFilter)).toEqual([
      genderFilter,
      categoryFilter,
    ]);
  });

  it('does not change the list it gets', () => {
    const copy = [...widgetFilters];
    withFieldFilter(widgetFilters, filterFactory.members(DM.Commerce.Condition, ['Used']));
    withoutFieldFilter(widgetFilters, conditionFilter);
    expect(widgetFilters).toEqual(copy);
  });
});

describe('findFieldFilter', () => {
  it("finds the field's enabled filter", () => {
    const disabled = filterFactory.members(DM.Commerce.Condition, ['Used'], { disabled: true });
    const enabled = filterFactory.members(DM.Commerce.Condition, ['New']);

    expect(findFieldFilter([disabled], conditionField)).toBeUndefined();
    expect(findFieldFilter([disabled, enabled], conditionField)).toBe(enabled);
    expect(findFieldFilter([enabled], genderField)).toBeUndefined();
  });
});

describe('getMembersQueryParentFilters', () => {
  const genderFilter = filterFactory.members(DM.Commerce.Gender, ['Female']);

  it("drops the filters on the field, so the list can widen the field's filter", () => {
    const dashboardFilter = filterFactory.members(DM.Commerce.Condition, ['New']);

    expect(getMembersQueryParentFilters([dashboardFilter, genderFilter], conditionField)).toEqual([
      genderFilter,
    ]);
  });

  it("keeps a members filter's background filter on the field (AC-20)", () => {
    const backgroundFilter = filterFactory.members(DM.Commerce.Condition, ['New', 'Used']);
    const dashboardFilter = filterFactory.members(DM.Commerce.Condition, ['New'], {
      backgroundFilter,
    });

    expect(getMembersQueryParentFilters([dashboardFilter, genderFilter], conditionField)).toEqual([
      backgroundFilter,
      genderFilter,
    ]);
  });

  it('drops disabled filters and reads a filter relations tree', () => {
    const disabled = filterFactory.members(DM.Category.Category, ['Cameras'], { disabled: true });
    const relations = filterFactory.logic.and(genderFilter, disabled);

    expect(getMembersQueryParentFilters(relations, conditionField)).toEqual([genderFilter]);
    expect(getMembersQueryParentFilters(undefined, conditionField)).toEqual([]);
  });
});

describe('createHeaderFilterToEdit (AC-18)', () => {
  it("opens the field's current filter, of any kind", () => {
    const ranking = filterFactory.topRanking(
      DM.Commerce.Condition,
      measureFactory.sum(DM.Commerce.Revenue),
      3,
    );
    expect(createHeaderFilterToEdit(conditionField, ranking)).toBe(ranking);
  });

  it('opens a filter that includes all members on a field without one', () => {
    const filter = createHeaderFilterToEdit(conditionField, undefined);

    expect(filter.attribute).toBe(DM.Commerce.Condition);
    expect(isClearingFilter(filter)).toBe(true);
  });
});

describe('isClearingFilter (AC-5)', () => {
  it('clears on "Include all" only', () => {
    expect(isClearingFilter(filterFactory.members(DM.Commerce.Condition, []))).toBe(true);
    expect(isClearingFilter(filterFactory.members(DM.Commerce.Condition, ['New']))).toBe(false);
    expect(isClearingFilter(filterFactory.contains(DM.Commerce.Condition, 'e'))).toBe(false);
  });

  it('keeps an "Include all" with a background filter, which still filters', () => {
    const backgroundFilter = filterFactory.members(DM.Commerce.Condition, ['New', 'Used']);
    expect(
      isClearingFilter(filterFactory.members(DM.Commerce.Condition, [], { backgroundFilter })),
    ).toBe(false);
  });
});

describe('withGuid (AC-18)', () => {
  it('gives a copy of the filter the id of the filter it replaces', () => {
    const edited = filterFactory.contains(DM.Commerce.Condition, 'e', { guid: 'new-id' });

    const filter = withGuid('designer-filter')(edited);

    expect(filter.config.guid).toBe('designer-filter');
    expect(filter.jaql()).toEqual(edited.jaql());
    expect(edited.config.guid).toBe('new-id');
  });

  it('returns the filter itself when it already has the id', () => {
    const filter = filterFactory.members(DM.Commerce.Condition, ['New'], { guid: 'same' });
    expect(withGuid('same')(filter)).toBe(filter);
  });
});

describe('saved background filters', () => {
  const condition = filterFactory.members(DM.Commerce.Condition, ['New'], { guid: 'saved' });
  const background = filterFactory.members(DM.Commerce.Condition, ['New', 'Used'], {
    guid: 'saved',
  });
  const gender = filterFactory.members(DM.Commerce.Gender, ['Female'], { guid: 'saved' });

  it('finds the other enabled filter on the field with the same id', () => {
    expect(findSavedBackgroundFilter([condition, background, gender], condition)).toBe(background);
  });

  it('finds none on another field, with another id, or disabled', () => {
    const other = filterFactory.members(DM.Commerce.Condition, ['Used'], { guid: 'other' });
    const disabled = filterFactory.members(DM.Commerce.Condition, ['Used'], {
      guid: 'saved',
      disabled: true,
    });

    expect(
      findSavedBackgroundFilter([condition, gender, other, disabled], condition),
    ).toBeUndefined();
  });

  it('sets and removes a background filter on a copy', () => {
    const withBackground = withBackgroundFilter(background)(condition);

    expect(withBackground.config).toHaveProperty('backgroundFilter', background);
    expect(condition.config).not.toHaveProperty('backgroundFilter', background);
    expect(withBackgroundFilter(undefined)(withBackground).config).toHaveProperty(
      'backgroundFilter',
      undefined,
    );
    expect(withBackgroundFilter(undefined)(condition)).toBe(condition);
  });

  it('applies a filter keeping the background filter right after it', () => {
    const used = filterFactory.members(DM.Commerce.Condition, ['Used'], { guid: 'saved' });

    expect(
      withFieldFilterOnBackground([gender, condition, background], used, condition, background),
    ).toEqual([gender, used, background]);
  });
});

describe('filters on another date level of a field (as the Fusion widget editor matches them)', () => {
  const [yearsField] = getPivotHeaderFields({
    rows: [{ column: DM.Commerce.Date.Years }],
    columns: [],
    values: [],
  });
  const years = filterFactory.members(DM.Commerce.Date.Years, ['2013-01-01T00:00:00']);
  const months = filterFactory.members(DM.Commerce.Date.Months, ['2013-03-01T00:00:00']);

  it("matches a filter on any date level of the field's column, and no other column", () => {
    expect(isFilterOnFieldColumn(months, yearsField)).toBe(true);
    expect(isFilterOnFieldColumn(years, yearsField)).toBe(true);
    expect(
      isFilterOnFieldColumn(filterFactory.members(DM.Commerce.Condition, []), yearsField),
    ).toBe(false);
    // a column whose id only starts like the field's
    const lookalike = createAttribute({
      name: 'Date note',
      type: 'text-attribute',
      expression: `${yearsField.columnId}Note`,
    });
    expect(isFilterOnFieldColumn(filterFactory.members(lookalike, []), yearsField)).toBe(false);
  });

  it("finds the field's own level first, else another level of its column", () => {
    expect(findFieldFilter([months, years], yearsField)).toBe(years);
    expect(findFieldFilter([months], yearsField)).toBe(months);
  });
});
