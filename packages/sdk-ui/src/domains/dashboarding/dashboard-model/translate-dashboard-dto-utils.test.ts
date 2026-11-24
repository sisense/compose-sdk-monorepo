import type { DateLevelJaql, FilterJaql, MembersFilter } from '@sisense/sdk-data';
import { createFilterFromJaql, filterFactory, measureFactory } from '@sisense/sdk-data';

import * as DM from '@/__test-helpers__/sample-ecommerce';
import { filterToFilterDto } from '@/domains/dashboarding/dashboard-model/translate-dashboard-dto-utils';
import { layoutToLayoutDto } from '@/domains/dashboarding/dashboard-model/translate-dashboard-dto-utils';
import {
  type CascadingFilterDto,
  type FilterDto,
  isCascadingFilterDto,
} from '@/infra/api/types/dashboard-dto';

describe('baseFilterToFilterDto', () => {
  it('should return correctly translated simple filter', () => {
    const filter = filterFactory.members(DM.Commerce.Gender, ['Male']);
    const result = filterToFilterDto(filter);
    expect(withoutInstanceId(result)).toMatchSnapshot();
  });

  it('should return correctly translated disabled filter', () => {
    const filter = filterFactory.members(DM.Commerce.Gender, ['Female'], {
      guid: 'filter-id',
      disabled: true,
    });
    const result = filterToFilterDto(filter);
    expect(withoutInstanceId(result)).toMatchSnapshot();
  });

  it('should return correctly translated members filter with disabled members', () => {
    const filter = filterFactory.members(DM.Commerce.Gender, ['Female']) as MembersFilter;
    filter.config.deactivatedMembers = ['Male'];
    const result = filterToFilterDto(filter) as FilterDto;

    expect(result.jaql.filter).toMatchSnapshot();
  });

  it('should return correctly translated exclude members filter', () => {
    const config = { excludeMembers: true };
    const filter = filterFactory.members(DM.Commerce.Gender, ['Female'], config);
    const result = filterToFilterDto(filter) as FilterDto;

    expect(result.jaql.filter).toMatchSnapshot();
  });

  it('should keep the tile expand state saved in the original filter JAQL', () => {
    const jaql: FilterJaql = {
      dim: '[Commerce.Gender]',
      table: 'Commerce',
      column: 'Gender',
      datatype: 'text',
      title: 'Gender',
      filter: { members: ['Male'] },
    };

    const expanded = filterToFilterDto(
      createFilterFromJaql({ ...jaql, collapsed: false }, 'f1'),
    ) as FilterDto;
    const unsaved = filterToFilterDto(createFilterFromJaql(jaql, 'f1')) as FilterDto;

    expect(expanded.jaql.collapsed).toBe(false);
    expect(unsaved.jaql).not.toHaveProperty('collapsed');
  });

  it('should round-trip select-all (empty exclusions) as Fusion all:true', () => {
    const filter = filterFactory.members(DM.Commerce.Gender, [], {
      guid: 'select-all-id',
      excludeMembers: true,
      enableMultiSelection: true,
    });
    const result = filterToFilterDto(filter) as FilterDto;

    expect(result.jaql.filter).toEqual({
      all: true,
      multiSelection: true,
    });
  });

  it('should preserve deactivated members on select-all as turned-off nested exclude', () => {
    const filter = filterFactory.members(DM.Commerce.Gender, [], {
      guid: 'select-all-deactivated-id',
      excludeMembers: true,
      enableMultiSelection: true,
      deactivatedMembers: ['Male'],
    });
    const result = filterToFilterDto(filter) as FilterDto;

    expect(result.jaql.filter).toMatchObject({
      all: true,
      multiSelection: true,
      filter: {
        exclude: { members: ['Male'] },
        turnedOff: true,
      },
    });
  });

  it('should keep cleared include (empty members, excludeMembers false) as members:[]', () => {
    const filter = filterFactory.members(DM.Commerce.Gender, [], {
      guid: 'clear-id',
      excludeMembers: false,
      enableMultiSelection: true,
    });
    const result = filterToFilterDto(filter) as FilterDto;

    expect(result.jaql.filter).toMatchObject({
      members: [],
      multiSelection: true,
    });
    expect(result.jaql.filter).not.toHaveProperty('all');
  });

  it('should return correctly translated members filter with background filter', () => {
    const config = {
      excludeMembers: false,
      backgroundFilter: filterFactory.members(DM.Commerce.Gender, ['Female', 'Male']),
    };

    const filter = filterFactory.members(DM.Commerce.Gender, ['Female'], config);
    const result = filterToFilterDto(filter) as FilterDto;

    expect(result.jaql.filter.filter).toMatchSnapshot();
  });

  it('should keep the selection and turned-off members of an exclude filter with a background filter', () => {
    const filter = filterFactory.members(DM.Commerce.Gender, ['Female'], {
      excludeMembers: true,
      deactivatedMembers: ['Male'],
      backgroundFilter: filterFactory.members(DM.Commerce.Gender, [
        'Female',
        'Male',
        'Unspecified',
      ]),
    });

    const result = filterToFilterDto(filter);
    if (isCascadingFilterDto(result)) throw new Error('A members filter must not be cascading');
    const clause: unknown = result.jaql.filter;
    if (typeof clause !== 'object' || clause === null || !('and' in clause)) {
      throw new Error('A members filter with a background filter must be an `and`');
    }
    if (!Array.isArray(clause.and)) throw new Error('The `and` of the filter must be a list');

    expect(clause.and[0]).toEqual({ exclude: { members: ['Female', 'Male'] } });
    expect(result.jaql.filter.filter).toMatchObject({
      members: ['Female', 'Male', 'Unspecified'],
      filter: { exclude: { members: ['Male'] }, turnedOff: true },
    });
  });

  it('should return correctly translated ranking filter', () => {
    const filter = filterFactory.bottomRanking(
      DM.Commerce.AgeRange,
      measureFactory.sum(DM.Commerce.Revenue),
      5,
    );
    const result = filterToFilterDto(filter) as FilterDto;

    expect(result.jaql.filter).toMatchSnapshot();
  });

  it('should return correctly translated cascading filter', () => {
    const filter = filterFactory.cascading(
      [
        filterFactory.members(DM.Commerce.BrandID, ['1'], { guid: 'BRAND_FILTER_ID' }),
        filterFactory.members(DM.Commerce.Gender, ['Female'], { guid: 'GENDER_FILTER_ID' }),
      ],
      { guid: 'CASCADING_FILTER_ID' },
    );
    const result = filterToFilterDto(filter);

    expect(result).toMatchSnapshot();
  });

  it('should set locked on root FilterDto when filter config has locked true', () => {
    const filter = filterFactory.members(DM.Commerce.Gender, ['Male'], { locked: true });
    const result = filterToFilterDto(filter) as FilterDto;

    expect(result.locked).toBe(true);
  });

  it('should set locked on root CascadingFilterDto only, not on level jaql payloads', () => {
    const filter = filterFactory.cascading(
      [
        filterFactory.members(DM.Commerce.BrandID, ['1'], { guid: 'BRAND_FILTER_ID' }),
        filterFactory.members(DM.Commerce.Gender, ['Female'], { guid: 'GENDER_FILTER_ID' }),
      ],
      { guid: 'CASCADING_FILTER_ID', locked: true },
    );
    const result = filterToFilterDto(filter) as CascadingFilterDto;

    expect(result.locked).toBe(true);
    for (const level of result.levels) {
      expect(level).not.toHaveProperty('locked');
    }
  });
});

describe('filterToFilterDto with a datetime calculated dimension', () => {
  // A datetime calculated dimension filter as Fusion stores it. FilterJaql has no date level
  // fields, so the stored shape is asserted; the level fields and the filter are typed.
  const cdFilterJaql = (levelFields: DateLevelJaql, filter: FilterJaql['filter']) =>
    ({
      type: 'calculated_dimension',
      title: 'Plus month',
      formula: 'AddMonths([A1],[B2])',
      context: {
        '[A1]': { dim: '[Commerce.Date]', datatype: 'datetime', title: 'Date' },
        '[B2]': { dim: '[Commerce.Quantity]', datatype: 'numeric', title: 'Quantity' },
      },
      datatype: 'datetime',
      ...levelFields,
      filter,
    } as unknown as FilterJaql);

  it('keeps the level of a members filter and writes no table or column', () => {
    const filter = createFilterFromJaql(
      cdFilterJaql({ level: 'years' }, { members: ['2013-01-01T00:00:00'] }),
      'cd-members',
    );
    const result = filterToFilterDto(filter) as FilterDto;

    expect(result.jaql).toMatchObject({
      type: 'calculated_dimension',
      formula: 'AddMonths([A1],[B2])',
      level: 'years',
      filter: { members: ['2013-01-01T00:00:00'] },
    });
    expect(result.jaql).not.toHaveProperty('table');
    expect(result.jaql).not.toHaveProperty('column');
  });

  it('saves a sub-day (pass-through) filter as it was read', () => {
    const debug = vi.spyOn(console, 'debug').mockImplementation(() => {});
    const jaql = cdFilterJaql(
      { dateTimeLevel: 'minutes', bucket: '60' },
      { members: ['2013-01-01T10:00:00'] },
    );
    const result = filterToFilterDto(createFilterFromJaql(jaql, 'cd-hours')) as FilterDto;

    expect(result.jaql).toMatchObject({ dateTimeLevel: 'minutes', bucket: '60' });
    expect(result.jaql).not.toHaveProperty('table');
    expect(result.jaql).not.toHaveProperty('column');
    debug.mockRestore();
  });

  it('saves a pass-through filter on a column, which has no attribute expression, as it was read', () => {
    const debug = vi.spyOn(console, 'debug').mockImplementation(() => {});
    // a sub-day members filter on a date column is not translated: it stays a pass-through filter
    const jaql = {
      dim: '[Commerce.Date (Calendar)]',
      datatype: 'datetime',
      dateTimeLevel: 'minutes',
      bucket: '60',
      title: 'Hours in Date',
      filter: { members: ['2013-01-01T10:00:00'] },
    } as unknown as FilterJaql;
    const result = filterToFilterDto(createFilterFromJaql(jaql, 'column-hours')) as FilterDto;

    expect(result.jaql).toMatchObject({
      dim: '[Commerce.Date (Calendar)]',
      dateTimeLevel: 'minutes',
      bucket: '60',
      filter: { members: ['2013-01-01T10:00:00'] },
    });
    expect(result.jaql).not.toHaveProperty('table');
    debug.mockRestore();
  });

  it('still writes the table and column of a date column filter', () => {
    const filter = filterFactory.members(DM.Commerce.Date.Years, ['2013-01-01T00:00:00']);
    const result = filterToFilterDto(filter) as FilterDto;

    expect(result.jaql).toMatchObject({ table: 'Commerce', column: 'Date', level: 'years' });
  });
});

describe('layoutToLayoutDto', () => {
  it('should correctly translate a simple layout with one column and one row', () => {
    const layout = {
      columns: [
        {
          widthPercentage: 100,
          rows: [
            {
              cells: [
                {
                  widthPercentage: 100,
                  height: '200px',
                  widgetId: 'widget-1',
                },
              ],
            },
          ],
        },
      ],
    };

    const result = layoutToLayoutDto(layout);

    expect(result).toEqual({
      columns: [
        {
          width: 100,
          cells: [
            {
              subcells: [
                {
                  width: 100,
                  elements: [
                    {
                      height: '200px',
                      widgetid: 'widget-1',
                      minWidth: 128,
                      maxWidth: 2048,
                      minHeight: 60,
                      maxHeight: 1500,
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    });
  });

  it('should correctly translate a layout with multiple columns and rows', () => {
    const layout = {
      columns: [
        {
          widthPercentage: 50,
          rows: [
            {
              cells: [
                {
                  widthPercentage: 100,
                  height: 300,
                  widgetId: 'widget-1',
                },
              ],
            },
            {
              cells: [
                {
                  widthPercentage: 50,
                  height: '250px',
                  widgetId: 'widget-2',
                },
                {
                  widthPercentage: 50,
                  height: '250px',
                  widgetId: 'widget-3',
                },
              ],
            },
          ],
        },
        {
          widthPercentage: 50,
          rows: [
            {
              cells: [
                {
                  widthPercentage: 100,
                  height: '400px',
                  widgetId: 'widget-4',
                },
              ],
            },
          ],
        },
      ],
    };

    const result = layoutToLayoutDto(layout);

    expect(result).toEqual({
      columns: [
        {
          width: 50,
          cells: [
            {
              subcells: [
                {
                  width: 100,
                  elements: [
                    {
                      height: 300,
                      widgetid: 'widget-1',
                      minWidth: 128,
                      maxWidth: 2048,
                      minHeight: 60,
                      maxHeight: 1500,
                    },
                  ],
                },
              ],
            },
            {
              subcells: [
                {
                  width: 50,
                  elements: [
                    {
                      height: '250px',
                      widgetid: 'widget-2',
                      minWidth: 128,
                      maxWidth: 2048,
                      minHeight: 60,
                      maxHeight: 1500,
                    },
                  ],
                },
                {
                  width: 50,
                  elements: [
                    {
                      height: '250px',
                      widgetid: 'widget-3',
                      minWidth: 128,
                      maxWidth: 2048,
                      minHeight: 60,
                      maxHeight: 1500,
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          width: 50,
          cells: [
            {
              subcells: [
                {
                  width: 100,
                  elements: [
                    {
                      height: '400px',
                      widgetid: 'widget-4',
                      minWidth: 128,
                      maxWidth: 2048,
                      minHeight: 60,
                      maxHeight: 1500,
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    });
  });

  it('should correctly translate an empty layout', () => {
    const layout = {
      columns: [],
    };

    const result = layoutToLayoutDto(layout);

    expect(result).toEqual({
      columns: [],
    });
  });

  it('should correctly translate a layout with default height', () => {
    const layout = {
      columns: [
        {
          widthPercentage: 100,
          rows: [
            {
              cells: [
                {
                  widthPercentage: 100,
                  widgetId: 'widget-1',
                },
              ],
            },
          ],
        },
      ],
    };

    const result = layoutToLayoutDto(layout);

    expect(result).toEqual({
      columns: [
        {
          width: 100,
          cells: [
            {
              subcells: [
                {
                  width: 100,
                  elements: [
                    {
                      height: '500px',
                      widgetid: 'widget-1',
                      minWidth: 128,
                      maxWidth: 2048,
                      minHeight: 60,
                      maxHeight: 1500,
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    });
  });

  it('should correctly translate layout with custom minWidth, maxWidth, minHeight, maxHeight properties', () => {
    const layout = {
      columns: [
        {
          widthPercentage: 100,
          rows: [
            {
              cells: [
                {
                  widthPercentage: 50,
                  height: '300px',
                  widgetId: 'widget-1',
                  minWidth: 200,
                  maxWidth: 800,
                  minHeight: 100,
                  maxHeight: 600,
                },
                {
                  widthPercentage: 50,
                  height: '250px',
                  widgetId: 'widget-2',
                  minWidth: 150,
                  maxWidth: 1000,
                  minHeight: 80,
                  maxHeight: 500,
                },
              ],
            },
          ],
        },
      ],
    };

    const result = layoutToLayoutDto(layout);

    expect(result).toEqual({
      columns: [
        {
          width: 100,
          cells: [
            {
              subcells: [
                {
                  width: 50,
                  elements: [
                    {
                      height: '300px',
                      widgetid: 'widget-1',
                      minWidth: 200,
                      maxWidth: 800,
                      minHeight: 100,
                      maxHeight: 600,
                    },
                  ],
                },
                {
                  width: 50,
                  elements: [
                    {
                      height: '250px',
                      widgetid: 'widget-2',
                      minWidth: 150,
                      maxWidth: 1000,
                      minHeight: 80,
                      maxHeight: 500,
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    });
  });

  it('should correctly translate layout with default values for minWidth, maxWidth, minHeight, maxHeight when not provided', () => {
    const layout = {
      columns: [
        {
          widthPercentage: 100,
          rows: [
            {
              cells: [
                {
                  widthPercentage: 100,
                  height: '400px',
                  widgetId: 'widget-1',
                },
              ],
            },
          ],
        },
      ],
    };

    const result = layoutToLayoutDto(layout);

    expect(result).toEqual({
      columns: [
        {
          width: 100,
          cells: [
            {
              subcells: [
                {
                  width: 100,
                  elements: [
                    {
                      height: '400px',
                      widgetid: 'widget-1',
                      minWidth: 128,
                      maxWidth: 2048,
                      minHeight: 60,
                      maxHeight: 1500,
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    });
  });

  it('should correctly translate layout with mixed custom and default values', () => {
    const layout = {
      columns: [
        {
          widthPercentage: 60,
          rows: [
            {
              cells: [
                {
                  widthPercentage: 100,
                  height: '350px',
                  widgetId: 'widget-1',
                  minWidth: 300,
                  maxHeight: 800,
                },
              ],
            },
          ],
        },
        {
          widthPercentage: 40,
          rows: [
            {
              cells: [
                {
                  widthPercentage: 100,
                  height: '200px',
                  widgetId: 'widget-2',
                  maxWidth: 1200,
                  minHeight: 120,
                },
              ],
            },
          ],
        },
      ],
    };

    const result = layoutToLayoutDto(layout);

    expect(result).toEqual({
      columns: [
        {
          width: 60,
          cells: [
            {
              subcells: [
                {
                  width: 100,
                  elements: [
                    {
                      height: '350px',
                      widgetid: 'widget-1',
                      minWidth: 300,
                      maxWidth: 2048,
                      minHeight: 60,
                      maxHeight: 800,
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          width: 40,
          cells: [
            {
              subcells: [
                {
                  width: 100,
                  elements: [
                    {
                      height: '200px',
                      widgetid: 'widget-2',
                      minWidth: 128,
                      maxWidth: 1200,
                      minHeight: 120,
                      maxHeight: 1500,
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    });
  });

  it('should correctly translate layout with edge case values for min/max properties', () => {
    const layout = {
      columns: [
        {
          widthPercentage: 100,
          rows: [
            {
              cells: [
                {
                  widthPercentage: 100,
                  height: '500px',
                  widgetId: 'widget-1',
                  minWidth: 0,
                  maxWidth: 9999,
                  minHeight: 1,
                  maxHeight: 2000,
                },
              ],
            },
          ],
        },
      ],
    };

    const result = layoutToLayoutDto(layout);

    expect(result).toEqual({
      columns: [
        {
          width: 100,
          cells: [
            {
              subcells: [
                {
                  width: 100,
                  elements: [
                    {
                      height: '500px',
                      widgetid: 'widget-1',
                      minWidth: 0,
                      maxWidth: 9999,
                      minHeight: 1,
                      maxHeight: 2000,
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    });
  });

  it('should correctly translate complex layout with multiple rows and cells having different min/max properties', () => {
    const layout = {
      columns: [
        {
          widthPercentage: 70,
          rows: [
            {
              cells: [
                {
                  widthPercentage: 60,
                  height: '300px',
                  widgetId: 'widget-1',
                  minWidth: 200,
                  maxWidth: 600,
                  minHeight: 100,
                  maxHeight: 500,
                },
                {
                  widthPercentage: 40,
                  height: '300px',
                  widgetId: 'widget-2',
                  minWidth: 150,
                  maxWidth: 400,
                  minHeight: 100,
                  maxHeight: 500,
                },
              ],
            },
            {
              cells: [
                {
                  widthPercentage: 100,
                  height: '200px',
                  widgetId: 'widget-3',
                  minWidth: 300,
                  maxWidth: 800,
                  minHeight: 80,
                  maxHeight: 400,
                },
              ],
            },
          ],
        },
        {
          widthPercentage: 30,
          rows: [
            {
              cells: [
                {
                  widthPercentage: 100,
                  height: '400px',
                  widgetId: 'widget-4',
                  minWidth: 100,
                  maxWidth: 500,
                  minHeight: 150,
                  maxHeight: 600,
                },
              ],
            },
          ],
        },
      ],
    };

    const result = layoutToLayoutDto(layout);

    expect(result).toEqual({
      columns: [
        {
          width: 70,
          cells: [
            {
              subcells: [
                {
                  width: 60,
                  elements: [
                    {
                      height: '300px',
                      widgetid: 'widget-1',
                      minWidth: 200,
                      maxWidth: 600,
                      minHeight: 100,
                      maxHeight: 500,
                    },
                  ],
                },
                {
                  width: 40,
                  elements: [
                    {
                      height: '300px',
                      widgetid: 'widget-2',
                      minWidth: 150,
                      maxWidth: 400,
                      minHeight: 100,
                      maxHeight: 500,
                    },
                  ],
                },
              ],
            },
            {
              subcells: [
                {
                  width: 100,
                  elements: [
                    {
                      height: '200px',
                      widgetid: 'widget-3',
                      minWidth: 300,
                      maxWidth: 800,
                      minHeight: 80,
                      maxHeight: 400,
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          width: 30,
          cells: [
            {
              subcells: [
                {
                  width: 100,
                  elements: [
                    {
                      height: '400px',
                      widgetid: 'widget-4',
                      minWidth: 100,
                      maxWidth: 500,
                      minHeight: 150,
                      maxHeight: 600,
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    });
  });
});

/** Removes the instanceid from the filter dto */
function withoutInstanceId<T extends FilterDto | CascadingFilterDto>(
  filter: T,
): Omit<T, 'instanceid'> {
  const { instanceid, ...rest } = filter;
  return rest;
}
