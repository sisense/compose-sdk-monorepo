import { type JaqlPanel, type JaqlRequest, UserType } from '@sisense/sdk-pivot-query-client';
import { type PivotTreeNode } from '@sisense/sdk-pivot-ui';

import { createHeaderCellHighlightFormatter } from './header-cell-highlight-formatter';

describe('createHeaderCellHighlightFormatter', () => {
  const jaqlPanelItem = {
    jaql: {
      dim: 'dimension',
      datatype: 'text',
    },
    panel: 'rows',
  } as JaqlPanel;

  const jaqlWithHighlight = {
    metadata: [
      {
        panel: 'rows',
        jaql: {
          dim: 'dimension',
          datatype: 'text',
          in: {
            selected: {
              jaql: {
                filter: {
                  members: ['value1', 'value2'],
                },
              },
            },
          },
        },
      },
    ],
  } as JaqlRequest;

  it('should highlight cell when it matches highlight filter', () => {
    const cell = {
      value: 'value1',
      state: {},
      userType: 'user',
    } as PivotTreeNode;

    const formatter = createHeaderCellHighlightFormatter();
    formatter(cell, jaqlPanelItem, jaqlWithHighlight);

    expect(cell.state?.isSelected).toBeTruthy();
  });

  it('should not highlight cell when it does not match highlight filter', () => {
    const cell = {
      value: 'value3',
      state: {},
      userType: 'user',
    } as PivotTreeNode;

    const formatter = createHeaderCellHighlightFormatter();
    formatter(cell, jaqlPanelItem, jaqlWithHighlight);

    expect(cell.state?.isSelected).toBeFalsy();
  });

  it('should not highlight a cell of another dimension whose value matches the highlight filter', () => {
    const otherDimensionItem = {
      jaql: {
        dim: 'otherDimension',
        datatype: 'text',
      },
      panel: 'rows',
    } as JaqlPanel;
    const cell = {
      value: 'value1',
      state: {},
      userType: 'user',
    } as PivotTreeNode;

    const formatter = createHeaderCellHighlightFormatter();
    formatter(cell, otherDimensionItem, jaqlWithHighlight);

    expect(cell.state?.isSelected).toBeFalsy();
  });

  it('should match a text-condition highlight literally and case-insensitively', () => {
    const jaqlWithContainsHighlight = {
      metadata: [
        {
          panel: 'rows',
          jaql: {
            dim: 'dimension',
            datatype: 'text',
            in: {
              selected: {
                jaql: {
                  datatype: 'text',
                  filter: { contains: 'a.b' },
                },
              },
            },
          },
        },
      ],
    } as JaqlRequest;
    const isHighlighted = (value: string) => {
      const cell = { value, state: {}, userType: 'user' } as PivotTreeNode;
      createHeaderCellHighlightFormatter()(cell, jaqlPanelItem, jaqlWithContainsHighlight);
      return Boolean(cell.state?.isSelected);
    };

    expect(isHighlighted('A.B')).toBe(true);
    expect(isHighlighted('axb')).toBe(false);
  });

  it('should not highlight cell when no highlight filter is found', () => {
    const cell = {
      value: 'value1',
      state: {},
      userType: 'user',
    } as PivotTreeNode;
    const jaqlWithoutHighlight = {
      metadata: [],
    };

    const formatter = createHeaderCellHighlightFormatter();
    formatter(cell, jaqlPanelItem, jaqlWithoutHighlight);

    expect(cell.state?.isSelected).toBeFalsy();
  });

  it('should not highlight corner cell', () => {
    const cell = {
      value: 'value1',
      state: {},
      userType: UserType.CORNER,
    } as PivotTreeNode;

    const formatter = createHeaderCellHighlightFormatter();
    formatter(cell, jaqlPanelItem, jaqlWithHighlight);

    expect(cell.state?.isSelected).toBeFalsy();
  });

  it('should not highlight a measure header cell that matches a highlighted row item', () => {
    // a date measure now sends the same dim, datatype and level as the row it aggregates, so the
    // panel is the only thing left that separates a measure title from a member
    const dateMeasureHeaderItem = {
      jaql: {
        dim: '[Commerce.Date (Calendar)]',
        datatype: 'datetime',
        level: 'days',
      },
      panel: 'measures',
    } as JaqlPanel;
    const jaqlWithExcludeHighlight = {
      metadata: [
        {
          panel: 'rows',
          jaql: {
            dim: '[Commerce.Date (Calendar)]',
            datatype: 'datetime',
            level: 'days',
            in: {
              selected: {
                jaql: {
                  datatype: 'datetime',
                  filter: {
                    exclude: { members: ['2013-01-01T00:00:00'] },
                  },
                },
              },
            },
          },
        },
      ],
    } as JaqlRequest;
    const cell = {
      value: 'Max Date',
      state: {},
      userType: 'user',
    } as PivotTreeNode;

    const formatter = createHeaderCellHighlightFormatter();
    formatter(cell, dateMeasureHeaderItem, jaqlWithExcludeHighlight);

    expect(cell.state?.isSelected).toBeFalsy();
  });

  describe('datetime calculated dimensions', () => {
    const ORIGINAL_TZ = process.env.TZ;

    afterAll(() => {
      process.env.TZ = ORIGINAL_TZ;
    });

    /** A datetime calculated dimension as Fusion stores it: each copy has its own context key. */
    const dateCdJaql = (key: string, days: number, level: string) => ({
      type: 'calculated_dimension',
      title: `Admission + ${days}`,
      formula: `adddays([${key}],${days})`,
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
    /**
     * A query with two calculated dimensions in rows; only the first one is highlighted.
     * The pivot `Jaql` type requires `dim`, `table` and `column`, which a calculated dimension does
     * not have, so these fixtures are cast through `unknown`.
     */
    const jaqlWithCdHighlight = (level: string, member: string) =>
      ({
        metadata: [
          {
            panel: 'rows',
            jaql: {
              ...dateCdJaql('B6453-605', 7, level),
              in: {
                selected: {
                  jaql: {
                    ...dateCdJaql('7FCC4-314', 7, level),
                    filter: { members: [member] },
                  },
                },
              },
            },
          },
          { panel: 'rows', jaql: dateCdJaql('A0D11-002', 8, level) },
        ],
      } as unknown as JaqlRequest);
    const isHighlighted = (value: string, panelJaql: object, jaql: JaqlRequest) => {
      const cell = { value, state: {}, userType: 'user' } as PivotTreeNode;
      createHeaderCellHighlightFormatter()(
        cell,
        { jaql: panelJaql, panel: 'rows' } as JaqlPanel,
        jaql,
      );
      return Boolean(cell.state?.isSelected);
    };

    describe.each(['UTC', 'Asia/Jerusalem', 'America/New_York'])('in a %s browser', (tz) => {
      beforeEach(() => {
        process.env.TZ = tz;
      });

      it('should highlight the member of the highlighted calculated dimension', () => {
        const jaql = jaqlWithCdHighlight('years', '2012-01-01T00:00:00');
        const highlighted = dateCdJaql('B6453-605', 7, 'years');

        expect(isHighlighted('1/1/2012 00:00:00 AM', highlighted, jaql)).toBe(true);
        expect(isHighlighted('1/1/2013 00:00:00 AM', highlighted, jaql)).toBe(false);
      });

      it('should read the engine text day first', () => {
        const jaql = jaqlWithCdHighlight('months', '2012-08-01T00:00:00');
        const highlighted = dateCdJaql('B6453-605', 7, 'months');

        expect(isHighlighted('1/8/2012 00:00:00 AM', highlighted, jaql)).toBe(true);
        expect(isHighlighted('8/1/2012 00:00:00 AM', highlighted, jaql)).toBe(false);
      });

      it('should highlight a copy of the calculated dimension whose context key differs', () => {
        const jaql = jaqlWithCdHighlight('years', '2012-01-01T00:00:00');

        expect(
          isHighlighted('1/1/2012 00:00:00 AM', dateCdJaql('C1D2E-777', 7, 'years'), jaql),
        ).toBe(true);
        expect(
          isHighlighted('1/1/2012 00:00:00 AM', dateCdJaql('C1D2E-777', 7, 'months'), jaql),
        ).toBe(false);
      });

      it('should not highlight another calculated dimension at the same level', () => {
        const jaql = jaqlWithCdHighlight('years', '2012-01-01T00:00:00');

        expect(
          isHighlighted('1/1/2012 00:00:00 AM', dateCdJaql('A0D11-002', 8, 'years'), jaql),
        ).toBe(false);
      });
    });
  });

  it('should not highlight subtotal cell', () => {
    const cell = {
      value: 'value1',
      state: {},
      userType: UserType.SUB_TOTAL,
    } as PivotTreeNode;

    const formatter = createHeaderCellHighlightFormatter();
    formatter(cell, jaqlPanelItem, jaqlWithHighlight);

    expect(cell.state?.isSelected).toBeFalsy();
  });
});
