import { describe, expect, it } from 'vitest';

import { CHIPS_GAP, CHIPS_STACK_WIDTH, planChips } from './chips-layout';

/** Eight items, `a`…`h`, every chip 60px wide; the `+N` chip 30px. */
const IDS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const WIDTHS = Object.fromEntries(IDS.map((id) => [id, 60]));
const MORE = 30;

/** The width `count` 60px chips take on one line, with or without `+N`. */
const lineOf = (count: number, withMore: boolean) =>
  count * 60 + (count - 1) * CHIPS_GAP + (withMore ? CHIPS_GAP + MORE : 0);

const plan = (available: number, selected: string | null = null, ids = IDS) =>
  planChips({ ids, widths: WIDTHS, moreWidth: MORE, available, selected });

describe('planChips — one line', () => {
  it('shows every chip on one line when they all fit, with no +N', () => {
    expect(plan(lineOf(8, false))).toEqual({ mode: 'line', visible: IDS, hidden: [] });
  });

  it('shows as many whole chips as fit beside +N, the rest behind it in order', () => {
    expect(plan(lineOf(6, true))).toEqual({
      mode: 'line',
      visible: ['a', 'b', 'c', 'd', 'e', 'f'],
      hidden: ['g', 'h'],
    });
  });

  it('allows +1', () => {
    expect(plan(lineOf(7, true)).hidden).toEqual(['h']);
  });

  it('surfaces a pick from +N into the last visible slot, the leading chips staying put', () => {
    expect(plan(lineOf(6, true), 'h')).toEqual({
      mode: 'line',
      visible: ['a', 'b', 'c', 'd', 'e', 'h'],
      hidden: ['f', 'g'],
    });
  });

  it('keeps catalogue order whatever is selected when every chip fits', () => {
    expect(plan(lineOf(8, false), 'h').visible).toEqual(IDS);
  });

  it('never widens the row for a wider pick: one more leading chip goes behind +N', () => {
    const widths = { ...WIDTHS, h: 120 };
    const layout = planChips({
      ids: IDS,
      widths,
      moreWidth: MORE,
      available: lineOf(6, true),
      selected: 'h',
    });
    expect(layout.visible).toEqual(['a', 'b', 'c', 'd', 'h']);
    expect(layout.hidden).toEqual(['e', 'f', 'g']);
  });
});

describe('planChips — wrap', () => {
  it('wraps, five chips and +N, once five chips and +N no longer fit one line', () => {
    expect(plan(lineOf(5, true) - 1)).toEqual({
      mode: 'wrap',
      visible: ['a', 'b', 'c', 'd', 'e'],
      hidden: ['f', 'g', 'h'],
    });
  });

  it('shows all six of a set of six rather than five and +1', () => {
    expect(plan(lineOf(5, true) - 1, null, IDS.slice(0, 6))).toEqual({
      mode: 'wrap',
      visible: IDS.slice(0, 6),
      hidden: [],
    });
  });

  it('surfaces a hidden pick into the fifth slot', () => {
    expect(plan(lineOf(5, true) - 1, 'g').visible).toEqual(['a', 'b', 'c', 'd', 'g']);
  });

  it('wraps a set of five or fewer that does not fit one line, every chip shown', () => {
    expect(lineOf(4, false)).toBeGreaterThan(200);
    expect(plan(200, null, IDS.slice(0, 4))).toEqual({
      mode: 'wrap',
      visible: ['a', 'b', 'c', 'd'],
      hidden: [],
    });
  });
});

describe('planChips — stack', () => {
  it('stacks at a content width of 188px — a 204px widget less its padding', () => {
    expect(plan(CHIPS_STACK_WIDTH).mode).toBe('stack');
    expect(plan(CHIPS_STACK_WIDTH + 1).mode).not.toBe('stack');
  });

  it('stacks five chips and +N, a pick surfaced into the fifth slot', () => {
    expect(plan(150, 'h')).toEqual({
      mode: 'stack',
      visible: ['a', 'b', 'c', 'd', 'h'],
      hidden: ['e', 'f', 'g'],
    });
  });
});
