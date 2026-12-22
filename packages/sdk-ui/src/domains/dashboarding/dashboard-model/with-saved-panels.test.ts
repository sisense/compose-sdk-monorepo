import { afterEach, describe, expect, it, vi } from 'vitest';

import type { StyledColumn } from '@/domains/visualizations/core/chart-data-options/types';
import { normalizeColumn } from '@/domains/visualizations/core/chart-data-options/utils';
import { daysAndTimeItems } from '@/domains/widgets/components/widget-by-id/__mocks__/days-and-time-mock';
import {
  createDataColumn,
  createPanelItem,
} from '@/domains/widgets/components/widget-by-id/translate-widget-data-options';
import type {
  DatetimeMask,
  Panel,
  PanelItem,
} from '@/domains/widgets/components/widget-by-id/types';

import { panelItemIdentity, panelsSnapshotOf, withSavedPanels } from './with-saved-panels.js';

const item = (jaql: Record<string, unknown>, rest: Partial<PanelItem> = {}): PanelItem =>
  ({ jaql, ...rest } as PanelItem);

const revenue = { dim: '[Commerce.Revenue]', agg: 'sum', title: 'Revenue' };
const cost = { dim: '[Commerce.Cost]', agg: 'sum', title: 'Cost' };
const country = { dim: '[Country.Country]', title: 'Country' };
const ageRange = { dim: '[Commerce.Age Range]', title: 'Age Range' };
const gender = { dim: '[Commerce.Gender]', title: 'Gender' };
const filtersPanel: Panel = { name: 'filters', items: [] };

describe('panelItemIdentity', () => {
  it('compares dim, aggregation and level, not the title', () => {
    expect(panelItemIdentity(item({ ...revenue, title: 'A' }))).toBe(
      panelItemIdentity(item({ ...revenue, title: 'B' })),
    );
    expect(panelItemIdentity(item(revenue))).not.toBe(
      panelItemIdentity(item({ ...revenue, agg: 'avg' })),
    );
    expect(panelItemIdentity(item({ dim: '[D.Date]', level: 'years' }))).not.toBe(
      panelItemIdentity(item({ dim: '[D.Date]', level: 'months' })),
    );
  });

  it('compares formulas by their text', () => {
    expect(panelItemIdentity(item({ formula: 'SUM([a])', context: {} }))).toBe(
      panelItemIdentity(item({ formula: 'SUM([a])', title: 'x' })),
    );
    expect(panelItemIdentity(item({ formula: 'SUM([a])' }))).not.toBe(
      panelItemIdentity(item({ formula: 'AVG([a])' })),
    );
  });

  it('reads a drilled item through its root', () => {
    const drilled = item(ageRange, { parent: item(country) });
    expect(panelItemIdentity(drilled)).toBe(panelItemIdentity(item(country)));
  });
});

describe('withSavedPanels', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('items', () => {
    it('carries Fusion item keys from the matched saved item; keys the writer set win', () => {
      const saved: Panel[] = [
        {
          name: 'values',
          items: [
            item(revenue, {
              instanceid: 'R-1',
              field: { id: '[Commerce.Revenue]', index: 0 },
              handlers: [{ type: 'h' }],
            }),
          ],
        },
      ];
      const written: Panel[] = [
        { name: 'values', items: [item(revenue, { field: { id: '0', index: 0 } })] },
        filtersPanel,
      ];

      expect(withSavedPanels(saved)(written)).toEqual([
        {
          name: 'values',
          items: [
            item(revenue, {
              instanceid: 'R-1',
              field: { id: '0', index: 0 },
              handlers: [{ type: 'h' }],
            }),
          ],
        },
        filtersPanel,
      ]);
    });

    it('takes the order of enabled items from the writer', () => {
      const saved: Panel[] = [
        {
          name: 'values',
          items: [
            item(revenue, { instanceid: 'R-1' }),
            item({ dim: '[Commerce.Quantity]', agg: 'sum' }, { disabled: true, instanceid: 'Q' }),
            item(cost, { instanceid: 'C-1' }),
          ],
        },
      ];
      const written: Panel[] = [{ name: 'values', items: [item(cost), item(revenue)] }];

      expect(withSavedPanels(saved)(written)[0].items).toEqual([
        item(cost, { instanceid: 'C-1' }),
        item(revenue, { instanceid: 'R-1' }),
        item({ dim: '[Commerce.Quantity]', agg: 'sum' }, { disabled: true, instanceid: 'Q' }),
      ]);
    });

    it('matches equal items once each, first unused match first', () => {
      const saved: Panel[] = [
        {
          name: 'values',
          items: [item(revenue, { instanceid: 'A' }), item(revenue, { instanceid: 'B' })],
        },
      ];
      const written: Panel[] = [{ name: 'values', items: [item(revenue), item(revenue)] }];

      expect(
        withSavedPanels(saved)(written)[0].items.map((panelItem) => panelItem.instanceid),
      ).toEqual(['A', 'B']);
    });

    it('matches by instanceid before identity', () => {
      const saved: Panel[] = [
        {
          name: 'values',
          items: [item(revenue, { instanceid: 'A' }), item(revenue, { instanceid: 'B' })],
        },
      ];
      const written: Panel[] = [{ name: 'values', items: [item(revenue, { instanceid: 'B' })] }];

      expect(withSavedPanels(saved)(written)[0].items).toEqual([
        item(revenue, { instanceid: 'B' }),
      ]);
    });

    it('keeps an unmatched written item as written', () => {
      const saved: Panel[] = [{ name: 'values', items: [item(revenue, { instanceid: 'A' })] }];
      const written: Panel[] = [{ name: 'values', items: [item(cost)] }];

      expect(withSavedPanels(saved)(written)[0].items).toEqual([item(cost)]);
    });

    it('keeps the drill chain and replaces its root with the written item', () => {
      const through = item({ ...country, filter: { members: ['USA'] } });
      const savedRoot = item(country, {
        instanceid: 'ROOT',
        format: { mask: { years: 'yyyy' } as never },
      });
      const saved: Panel[] = [
        {
          name: 'categories',
          items: [item(ageRange, { instanceid: 'TOP', through, parent: savedRoot })],
        },
      ];
      const writtenRoot = item({ ...country, title: 'Country (model)' }, { panel: 'categories' });
      const written: Panel[] = [{ name: 'categories', items: [writtenRoot] }];

      expect(withSavedPanels(saved)(written)[0].items).toEqual([
        item(ageRange, {
          instanceid: 'TOP',
          through,
          parent: { ...writtenRoot, instanceid: 'ROOT' },
        }),
      ]);
    });
    it('carries no key the writer writes on any item of the widget', () => {
      const saved: Panel[] = [
        { name: 'rows', items: [item(country, { field: { id: 'r', index: 0 }, instanceid: 'R' })] },
        { name: 'values', items: [item(revenue, { field: { id: 'v', index: 1 } })] },
      ];
      const written: Panel[] = [
        { name: 'rows', items: [item(country)] },
        { name: 'values', items: [item(revenue, { field: { id: '0', index: 0 } })] },
      ];

      expect(withSavedPanels(saved)(written)).toEqual([
        { name: 'rows', items: [item(country, { instanceid: 'R' })] },
        { name: 'values', items: [item(revenue, { field: { id: '0', index: 0 } })] },
      ]);
    });

    it('drops writer-owned keys from the saved items it writes as saved', () => {
      const saved: Panel[] = [
        {
          name: 'values',
          items: [
            item(revenue),
            item(cost, { field: { id: 'c', index: 0 }, instanceid: 'OFF', disabled: true }),
          ],
        },
        { name: 'legacy', items: [item(ageRange, { field: { id: 'a', index: 0 } })] },
      ];
      const written: Panel[] = [
        { name: 'values', items: [item(revenue, { field: { id: '0', index: 0 } })] },
      ];

      expect(withSavedPanels(saved)(written)).toEqual([
        {
          name: 'values',
          items: [
            item(revenue, { field: { id: '0', index: 0 } }),
            item(cost, { instanceid: 'OFF', disabled: true }),
          ],
        },
        { name: 'legacy', items: [item(ageRange)] },
      ]);
    });

    it('drops writer-owned keys from every drill level of a disabled item', () => {
      const drilledRow = item(ageRange, {
        disabled: true,
        field: { id: 'top', index: 2 },
        parent: item(gender, { field: { id: 'root', index: 1 }, instanceid: 'ROOT' }),
      });
      const saved: Panel[] = [
        { name: 'rows', items: [item(country), drilledRow] },
        { name: 'values', items: [item(revenue)] },
      ];
      const written: Panel[] = [
        { name: 'rows', items: [item(country)] },
        { name: 'values', items: [item(revenue, { field: { id: '0', index: 0 } })] },
      ];

      expect(withSavedPanels(saved)(written)[0].items[1]).toEqual(
        item(ageRange, { disabled: true, parent: item(gender, { instanceid: 'ROOT' }) }),
      );
    });

    it('keeps the saved colours of a drilled root and merges the written ones on the top item', () => {
      const topMembers = { '25-34': { color: '#ff0000', isHandPickedColor: false } };
      const rootMembers = { USA: { color: '#00ff00', isHandPickedColor: false } };
      const saved: Panel[] = [
        {
          name: 'break by',
          items: [
            item(ageRange, {
              format: { members: topMembers },
              parent: item(country, { format: { members: rootMembers } }),
            }),
          ],
        },
      ];
      const written: Panel[] = [
        {
          name: 'break by',
          items: [
            item(country, {
              format: {
                members: { '25-34': { color: '#ff0000', colored: true, isHandPickedColor: true } },
              },
            }),
          ],
        },
      ];

      const [merged] = withSavedPanels(saved)(written)[0].items;
      expect(merged.format?.members).toEqual(topMembers);
      expect(merged.parent?.format?.members).toEqual(rootMembers);
    });
  });

  describe('disabled items', () => {
    const quantity = { dim: '[Commerce.Quantity]', agg: 'sum', title: 'Quantity' };
    const off = (jaql: Record<string, unknown>, instanceid: string): PanelItem =>
      item(jaql, { disabled: true, instanceid });
    const overlay = (savedItems: PanelItem[], writtenItems: PanelItem[]): PanelItem[] =>
      withSavedPanels([{ name: 'values', items: savedItems }])([
        { name: 'values', items: writtenItems },
      ])[0].items;

    it('keeps a disabled item in the middle at its place', () => {
      expect(
        overlay(
          [item(revenue, { instanceid: 'R' }), off(quantity, 'Q'), item(cost, { instanceid: 'C' })],
          [item(revenue), item(cost)],
        ),
      ).toEqual([
        item(revenue, { instanceid: 'R' }),
        off(quantity, 'Q'),
        item(cost, { instanceid: 'C' }),
      ]);
    });

    it('keeps a disabled item first when it was saved first', () => {
      expect(
        overlay(
          [off(quantity, 'Q'), item(revenue, { instanceid: 'R' }), item(cost, { instanceid: 'C' })],
          [item(revenue), item(cost)],
        ),
      ).toEqual([
        off(quantity, 'Q'),
        item(revenue, { instanceid: 'R' }),
        item(cost, { instanceid: 'C' }),
      ]);
    });

    it('keeps a disabled item last when it was saved last', () => {
      expect(
        overlay(
          [item(revenue, { instanceid: 'R' }), item(cost, { instanceid: 'C' }), off(quantity, 'Q')],
          [item(revenue), item(cost)],
        ),
      ).toEqual([
        item(revenue, { instanceid: 'R' }),
        item(cost, { instanceid: 'C' }),
        off(quantity, 'Q'),
      ]);
    });

    it('places a disabled item after the nearest matched saved item, skipping unmatched ones', () => {
      expect(
        overlay(
          [
            item(revenue, { instanceid: 'R' }),
            item(country, { instanceid: 'X' }),
            off(quantity, 'Q'),
          ],
          [item(cost), item(revenue)],
        ),
      ).toEqual([item(cost), item(revenue, { instanceid: 'R' }), off(quantity, 'Q')]);
    });

    it('places a disabled item first when no saved item before it was matched', () => {
      expect(
        overlay(
          [
            item(country, { instanceid: 'X' }),
            off(quantity, 'Q'),
            item(revenue, { instanceid: 'R' }),
          ],
          [item(revenue)],
        ),
      ).toEqual([off(quantity, 'Q'), item(revenue, { instanceid: 'R' })]);
    });

    it('follows the written item it is placed after when the writer reorders', () => {
      expect(
        overlay(
          [item(revenue, { instanceid: 'R' }), off(quantity, 'Q'), item(cost, { instanceid: 'C' })],
          [item(cost), item(revenue)],
        ),
      ).toEqual([
        item(cost, { instanceid: 'C' }),
        item(revenue, { instanceid: 'R' }),
        off(quantity, 'Q'),
      ]);
    });

    it('keeps consecutive disabled items together in saved order', () => {
      expect(
        overlay(
          [
            item(revenue, { instanceid: 'R' }),
            off(quantity, 'Q'),
            off(country, 'X'),
            off(gender, 'G'),
            item(cost, { instanceid: 'C' }),
          ],
          [item(revenue), item(cost)],
        ),
      ).toEqual([
        item(revenue, { instanceid: 'R' }),
        off(quantity, 'Q'),
        off(country, 'X'),
        off(gender, 'G'),
        item(cost, { instanceid: 'C' }),
      ]);
    });

    it('writes a panel the writer did not emit as saved, disabled items in place', () => {
      const saved: Panel[] = [
        { name: 'values', items: [item(revenue)] },
        { name: 'legacy', items: [item(country), off(quantity, 'Q'), item(ageRange)] },
      ];
      const written: Panel[] = [{ name: 'values', items: [item(revenue)] }];

      expect(withSavedPanels(saved)(written)[1]).toEqual(saved[1]);
    });
  });

  describe('member colours', () => {
    const members = {
      USA: { color: '#ff0000', colored: true, isHandPickedColor: true },
      UK: { color: '#00CEE6', colored: true, isHandPickedColor: false },
      'a%46b': { color: '#111111', colored: true, isHandPickedColor: false },
      Legacy: { color: '#222222', colored: true },
      Spain: { color: '#333333', colored: true, isHandPickedColor: false },
    };
    const saved: Panel[] = [{ name: 'break by', items: [item(country, { format: { members } })] }];
    const writtenMembers = (
      entries: Record<string, string>,
    ): Record<string, { color: string; colored: boolean; isHandPickedColor: boolean }> =>
      Object.fromEntries(
        Object.entries(entries).map(([member, color]) => [
          member,
          { color, colored: true, isHandPickedColor: true },
        ]),
      );

    it('keeps a member whose colour is unchanged as saved, flag included', () => {
      const written: Panel[] = [
        {
          name: 'break by',
          items: [
            item(country, {
              format: {
                members: writtenMembers({
                  USA: '#ff0000',
                  UK: '#00cee6',
                  'a.b': '#111111',
                  Legacy: '#222222',
                }),
              },
            }),
          ],
        },
      ];

      expect(withSavedPanels(saved)(written)[0].items[0].format?.members).toEqual(members);
    });

    it('writes a changed or added member with the model colour and an explicit flag', () => {
      const written: Panel[] = [
        {
          name: 'break by',
          items: [
            item(country, {
              format: { members: writtenMembers({ UK: '#123456', France: '#654321' }) },
            }),
          ],
        },
      ];

      expect(withSavedPanels(saved)(written)[0].items[0].format?.members).toEqual({
        ...members,
        UK: { color: '#123456', colored: true, isHandPickedColor: true },
        France: { color: '#654321', colored: true, isHandPickedColor: true },
      });
    });

    it('keeps saved members on an item the writer gave none (a plugin item)', () => {
      const written: Panel[] = [{ name: 'breakBy', items: [item(country)] }];

      expect(withSavedPanels(saved)(written)).toEqual([
        { name: 'break by', items: [item(country, { format: { members } })] },
      ]);
    });
  });

  describe('date masks', () => {
    // A saved Fusion date mask holds every level; a partial one stands in for what a writer or a
    // drill level carries.
    const mask = (entries: Record<string, unknown>): DatetimeMask => entries as DatetimeMask;
    const date = { dim: '[Commerce.Date (Calendar)]', level: 'months', datatype: 'datetime' };
    const savedMask = {
      isdefault: true,
      years: 'yyyy',
      quarters: 'yyyy Q',
      months: 'MM/yyyy',
      weeks: 'ww yyyy',
      days: 'shortDate',
      type: 'date',
    };
    const savedDatePanels = (): Panel[] => [
      { name: 'categories', items: [item(date, { format: { mask: mask(savedMask) } })] },
    ];

    it('carries every level of the saved mask when the model writes the same format', () => {
      const written: Panel[] = [
        {
          name: 'categories',
          items: [item(date, { format: { mask: mask({ months: 'MM/yyyy' }) } })],
        },
      ];

      expect(withSavedPanels(savedDatePanels())(written)[0].items[0].format?.mask).toEqual(
        savedMask,
      );
    });

    it('writes a changed format for the current level only, with isdefault false', () => {
      const written: Panel[] = [
        {
          name: 'categories',
          items: [item(date, { format: { mask: mask({ months: 'MMM yy' }) } })],
        },
      ];

      expect(withSavedPanels(savedDatePanels())(written)[0].items[0].format?.mask).toEqual({
        ...savedMask,
        months: 'MMM yy',
        isdefault: false,
      });
    });

    it('keeps the saved mask on an item the writer gave none', () => {
      const written: Panel[] = [{ name: 'categories', items: [item(date)] }];

      expect(withSavedPanels(savedDatePanels())(written)[0].items[0].format?.mask).toEqual(
        savedMask,
      );
    });

    it('keeps the saved mask of a drilled root and the levels above as saved', () => {
      const drillLevel = { ...date, level: 'years' };
      const saved: Panel[] = [
        {
          name: 'categories',
          items: [
            item(drillLevel, {
              format: { mask: mask({ years: 'yy' }) },
              parent: item(date, { format: { mask: mask(savedMask) } }),
            }),
          ],
        },
      ];
      const written: Panel[] = [
        {
          name: 'categories',
          items: [item(date, { format: { mask: mask({ months: 'MMM yy' }) } })],
        },
      ];

      const merged = withSavedPanels(saved)(written)[0].items[0];
      expect(merged.format?.mask).toEqual({ years: 'yy' });
      expect(merged.parent?.format?.mask).toEqual({
        ...savedMask,
        months: 'MMM yy',
        isdefault: false,
      });
    });

    it('leaves a numeric mask to the writer', () => {
      const saved: Panel[] = [
        {
          name: 'values',
          items: [item(revenue, { format: { mask: { isdefault: true, decimals: 'auto' } } })],
        },
      ];
      const written: Panel[] = [
        { name: 'values', items: [item(revenue, { format: { mask: { decimals: 2 } } })] },
      ];

      expect(withSavedPanels(saved)(written)[0].items[0].format?.mask).toEqual({ decimals: 2 });
    });

    it('leaves the numeric mask of a formula over a date to the writer', () => {
      // `count([Date])` takes its level from the single datetime operand, but answers with a
      // number and carries a numeric mask: the saved mask must not overwrite it.
      const countOfDate = {
        title: 'Count of Date',
        formula: 'count([date])',
        context: { '[date]': date },
      };
      const saved: Panel[] = [
        {
          name: 'values',
          items: [item(countOfDate, { format: { mask: { isdefault: true, decimals: 'auto' } } })],
        },
      ];
      const written: Panel[] = [
        { name: 'values', items: [item(countOfDate, { format: { mask: { decimals: 2 } } })] },
      ];

      expect(withSavedPanels(saved)(written)[0].items[0].format?.mask).toEqual({ decimals: 2 });
    });

    // `count`/`sum`/`avg` over `Date` at `months` carry the level but answer with a number,
    // exactly as the reader reads them (`isDateMeasure` keeps only `min`/`max`): the mask is the
    // writer's. Every aggregation but `min`/`max` goes through one branch, so all three are here.
    it.each(['count', 'sum', 'avg'])(
      'leaves the numeric mask of a %s over a leveled date to the writer',
      (agg) => {
        const aggOfMonths = { ...date, agg, title: `${agg} of Date` };
        const saved: Panel[] = [
          {
            name: 'values',
            items: [
              item(aggOfMonths, {
                format: { mask: { type: 'number', isdefault: true, decimals: 'auto' } },
              }),
            ],
          },
        ];
        const written: Panel[] = [
          { name: 'values', items: [item(aggOfMonths, { format: { mask: { decimals: 5 } } })] },
        ];

        expect(withSavedPanels(saved)(written)[0].items[0].format?.mask).toEqual({ decimals: 5 });
      },
    );

    it('still carries the saved date mask of a min over a date, which answers with a date', () => {
      const minOfDate = { ...date, agg: 'min', title: 'First Date' };
      const saved: Panel[] = [
        { name: 'values', items: [item(minOfDate, { format: { mask: mask(savedMask) } })] },
      ];
      const written: Panel[] = [
        {
          name: 'values',
          items: [item(minOfDate, { format: { mask: mask({ months: 'MM/yyyy' }) } })],
        },
      ];

      expect(withSavedPanels(saved)(written)[0].items[0].format?.mask).toEqual(savedMask);
    });

    // An item whose own jaql carries `dateTimeLevel`: Fusion keys and draws its mask under
    // `dateAndTime`. The SDK reads `dateAndTime` first on a Days & Time item
    // (`dateTimeLevel: 'minutes'`) and falls back to the granularity key.
    const hours = {
      dim: '[Commerce.Date (Calendar)]',
      datatype: 'datetime',
      dateTimeLevel: 'minutes',
      bucket: '60',
    };

    it('leaves a sub-day item whose format reached the model through `dateAndTime` untouched', () => {
      // The reader takes `mask.dateAndTime`, the writer puts that value under the granularity
      // key as well, and the saved mask has no entry there: comparing by the level key alone
      // would read that as a user edit and clear `isdefault` on an item nobody edited.
      const savedHoursMask = { ...savedMask, dateAndTime: 'HH:mm' };
      const saved: Panel[] = [
        { name: 'categories', items: [item(hours, { format: { mask: mask(savedHoursMask) } })] },
      ];
      const written: Panel[] = [
        {
          name: 'categories',
          items: [
            item(hours, { format: { mask: mask({ minutes: 'HH:mm', dateAndTime: 'HH:mm' }) } }),
          ],
        },
      ];

      expect(withSavedPanels(saved)(written)[0].items[0].format?.mask).toEqual(savedHoursMask);
    });

    it('writes a changed sub-day format under `dateAndTime` too, the key Fusion draws it with', () => {
      // Fusion keys a `dateTimeLevel` item's mask under `dateAndTime`, not under the granularity,
      // so the writer fills both keys and the merge must overlay both: handing back the saved
      // `dateAndTime` would draw the format the user replaced.
      const savedHoursMask = { ...savedMask, minutes: 'HH:mm', dateAndTime: 'HH:mm' };
      const saved: Panel[] = [
        { name: 'categories', items: [item(hours, { format: { mask: mask(savedHoursMask) } })] },
      ];
      const written: Panel[] = [
        {
          name: 'categories',
          items: [
            item(hours, {
              format: { mask: mask({ minutes: 'HH:mm:ss', dateAndTime: 'HH:mm:ss' }) },
            }),
          ],
        },
      ];

      expect(withSavedPanels(saved)(written)[0].items[0].format?.mask).toEqual({
        ...savedHoursMask,
        minutes: 'HH:mm:ss',
        dateAndTime: 'HH:mm:ss',
        isdefault: false,
      });
    });

    describe('a Days & Time item saved by the Fusion UI, read and written back by the SDK', () => {
      // the written item comes from the real read and write path, so a reader, writer and merge
      // that disagree on which mask key holds the format fail here
      const panelsOf = (items: PanelItem[]): Panel[] => [{ name: 'rows', items }];
      const readAndWrite = (saved: PanelItem, dateFormat?: string): PanelItem => {
        const column = normalizeColumn(createDataColumn(saved) as StyledColumn);
        return createPanelItem(dateFormat ? { ...column, dateFormat } : column);
      };

      it.each([
        ['Hours, default mask', daysAndTimeItems.hoursDefault],
        ['15 minutes, custom format', daysAndTimeItems.fifteenMinutesUserMask],
        ['Seconds, custom format', daysAndTimeItems.secondsUserMask],
        ['hour of day, default mask', daysAndTimeItems.hourOfDayDefault],
        ['calculated dimension at Hours, default mask', daysAndTimeItems.calculatedHoursDefault],
      ])('keeps the saved mask of an unedited %s', (_, saved) => {
        const merged = withSavedPanels(panelsOf([saved]))(panelsOf([readAndWrite(saved)]));

        expect(merged[0].items[0].format?.mask).toEqual(saved.format?.mask);
      });

      it('writes an edited format under both keys with isdefault false', () => {
        const saved = daysAndTimeItems.hoursDefault;
        const merged = withSavedPanels(panelsOf([saved]))(
          panelsOf([readAndWrite(saved, 'yyyy-MM-dd HH:mm')]),
        );

        expect(merged[0].items[0].format?.mask).toEqual({
          ...saved.format?.mask,
          minutes: 'yyyy-MM-dd HH:mm',
          dateAndTime: 'yyyy-MM-dd HH:mm',
          isdefault: false,
        });
      });
    });

    it('leaves an unmatched date item as written', () => {
      const written: Panel[] = [
        {
          name: 'categories',
          items: [
            item(
              { ...date, dim: '[Commerce.Delivery Date (Calendar)]' },
              { format: { mask: mask({ months: 'MM/yyyy' }) } },
            ),
          ],
        },
      ];

      expect(withSavedPanels(savedDatePanels())(written)[0].items[0].format?.mask).toEqual({
        months: 'MM/yyyy',
      });
    });
  });

  describe('panel list', () => {
    it('keeps the writer list and order under saved names; unmatched saved panels follow', () => {
      const saved: Panel[] = [
        { name: 'category', items: [item(country, { instanceid: 'C' })] },
        { name: 'break by', items: [item(cost, { disabled: true }), item(ageRange)] },
        { name: 'value', items: [item(revenue, { instanceid: 'V' })] },
        { name: 'details', items: [] },
      ];
      const written: Panel[] = [
        { name: 'value', items: [item(revenue)] },
        { name: 'category', items: [item(country)] },
        { name: 'extra', items: [item(cost)] },
        filtersPanel,
      ];

      expect(withSavedPanels(saved)(written)).toEqual([
        { name: 'value', items: [item(revenue, { instanceid: 'V' })] },
        { name: 'category', items: [item(country, { instanceid: 'C' })] },
        { name: 'extra', items: [item(cost)] },
        { name: 'break by', items: [item(cost, { disabled: true }), item(ageRange)] },
        { name: 'details', items: [] },
        filtersPanel,
      ]);
    });

    it('keeps only the disabled items of an unemitted panel whose items were read elsewhere', () => {
      const saved: Panel[] = [
        { name: 'values', items: [item(revenue)] },
        {
          name: 'size',
          items: [item(cost, { instanceid: 'S' }), item(ageRange, { disabled: true })],
        },
      ];
      const written: Panel[] = [{ name: 'values', items: [item(revenue), item(cost)] }];

      expect(withSavedPanels(saved)(written)).toEqual([
        { name: 'values', items: [item(revenue), item(cost)] },
        { name: 'size', items: [item(ageRange, { disabled: true })] },
      ]);
    });

    it('matches a written key to the saved non-camelCase name', () => {
      const saved: Panel[] = [{ name: 'break by', items: [item(country, { instanceid: 'B' })] }];
      const written: Panel[] = [{ name: 'breakBy', items: [item(country)] }, filtersPanel];

      expect(withSavedPanels(saved)(written)).toEqual([
        { name: 'break by', items: [item(country, { instanceid: 'B' })] },
        filtersPanel,
      ]);
    });

    it('matches the first saved panel with the same name, as a reader finds it', () => {
      const saved: Panel[] = [
        { name: 'values', items: [item(revenue, { instanceid: 'A' })] },
        { name: 'values', items: [item(revenue, { instanceid: 'B' })] },
      ];
      const written: Panel[] = [{ name: 'values', items: [item(revenue)] }];

      expect(withSavedPanels(saved)(written)[0].items[0].instanceid).toBe('A');
    });

    it('matches the last of two names that share a camelCase key', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const saved: Panel[] = [
        { name: 'break by', items: [item(cost, { instanceid: 'A' })] },
        { name: 'Break By', items: [item(revenue, { instanceid: 'B' })] },
      ];
      const written: Panel[] = [{ name: 'breakBy', items: [item(revenue)] }];

      expect(withSavedPanels(saved)(written)[0]).toEqual({
        name: 'Break By',
        items: [item(revenue, { instanceid: 'B' })],
      });
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it('matches the panel with the exact name in a camelCase collision, writes the other as saved and warns', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const panelA: Panel = { name: 'break by', items: [item(cost, { instanceid: 'A' })] };
      const panelB: Panel = { name: 'breakBy', items: [item(revenue, { instanceid: 'B' })] };
      const written: Panel[] = [{ name: 'breakBy', items: [item(revenue)] }, filtersPanel];

      expect(withSavedPanels([panelA, panelB])(written)).toEqual([
        { name: 'breakBy', items: [item(revenue, { instanceid: 'B' })] },
        panelA,
        filtersPanel,
      ]);
      expect(warn).toHaveBeenCalledTimes(1);
    });
  });
});

describe('panelsSnapshotOf', () => {
  it('keeps the metadata keys but panels and ignore', () => {
    const snapshot = panelsSnapshotOf({
      type: 'pivot2',
      metadata: {
        panels: [{ name: 'filters', items: [] }],
        ignore: { all: false, ids: [] },
        drillHistory: [],
        usedFormulasMapping: {},
      },
    });

    expect(snapshot).toEqual({
      panels: [],
      type: 'pivot2',
      metadata: { drillHistory: [], usedFormulasMapping: {} },
    });
  });

  it('takes no metadata from a DTO with only panels and ignore', () => {
    const snapshot = panelsSnapshotOf({
      type: 'pivot2',
      metadata: { panels: [], ignore: { all: false, ids: [] } },
    });

    expect(snapshot).not.toHaveProperty('metadata');
  });
});
