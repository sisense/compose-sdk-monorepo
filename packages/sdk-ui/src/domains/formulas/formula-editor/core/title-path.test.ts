import { describe, expect, it } from 'vitest';

import { type CrumbWidths, foldPath } from './title-path';

const label = (width: number): CrumbWidths => ({ natural: width, min: width });
const name = (width: number): CrumbWidths => ({ natural: width, min: 56 });

// Five crumbs of 100 px and a 100 px title: with 24 px around each crumb and a 50 px `…`.
const five = [label(100), label(100), label(100), label(100), label(100)];
const measure = (crumbs: CrumbWidths[], available: number) => ({
  crumbs,
  title: 100,
  separator: 24,
  fold: 50,
  available,
});

describe('foldPath', () => {
  it('shows every crumb when the path fits', () => {
    expect(foldPath(measure(five, 720))).toEqual([0, 1, 2, 3, 4]);
  });

  it('lets a shared formula’s name give way before anything folds', () => {
    const crumbs = [label(100), label(100), name(160), label(100)];
    // 4 × 24 + 100 + 100 + 56 + 100 + the title's 100 = 552: the name at its first letters fits.
    expect(foldPath(measure(crumbs, 552))).toEqual([0, 1, 2, 3]);
  });

  it('folds the middle from the outermost, as few levels as it takes', () => {
    // Every crumb takes 124 with its separator and `…` 50, so all five need 720, `0 … 2 3 4` 646,
    // `0 … 3 4` 522 and `0 … 4` 398.
    expect(foldPath(measure(five, 650))).toEqual([0, 'fold', 2, 3, 4]);
    expect(foldPath(measure(five, 600))).toEqual([0, 'fold', 3, 4]);
    expect(foldPath(measure(five, 400))).toEqual([0, 'fold', 4]);
  });

  it('folds the first crumb last, and never the parent', () => {
    expect(foldPath(measure(five, 300))).toEqual(['fold', 4]);
    expect(foldPath(measure(five, 10))).toEqual(['fold', 4]);
  });

  it('folds a path of two into `…` and its parent', () => {
    expect(foldPath(measure([label(300), label(300)], 500))).toEqual(['fold', 1]);
  });

  it('never folds a lone crumb', () => {
    expect(foldPath(measure([label(300)], 100))).toEqual([0]);
    expect(foldPath(measure([], 10))).toEqual([]);
  });
});
