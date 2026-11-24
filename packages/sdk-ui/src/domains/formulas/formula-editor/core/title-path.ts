/**
 * How a title-bar path reads in the room it has: which crumbs fold into `…`.
 */

/** A crumb's widths, in px. */
export interface CrumbWidths {
  /** The label's natural width, up to the crumb's cap. */
  natural: number;
  /** The least it gives way to: a shared formula's name shrinks to its first letters, a label not at all. */
  min: number;
}

/** The widths a path is laid out from, in px. */
export interface PathMeasure {
  /** The crumbs, outermost first; the last one is the parent, the level Back goes to. */
  crumbs: CrumbWidths[];
  /** The title's natural width. */
  title: number;
  /** What a crumb adds besides its label: its chevron and the gaps around it. */
  separator: number;
  /** The `…` button, with its chevron and gaps. */
  fold: number;
  /** The room the crumbs and the title have. */
  available: number;
}

/** A shown crumb, by its index, or the `…` that stands for the folded ones. */
export type PathEntry = number | 'fold';

/**
 * The crumbs a path shows, in order, with `'fold'` where the folded ones stand. The path gives way
 * in this order: a shared formula's name, down to its first letters; then the middle levels, the
 * outermost first and as few as it takes; then the first crumb. The parent and the title never fold:
 * past that they shrink, the title last.
 *
 * @param measure - The widths of the crumbs, the title and the separators, and the room they have.
 * @returns The crumbs to show, by index, with `'fold'` in place of the folded run.
 */
export function foldPath(measure: PathMeasure): PathEntry[] {
  const { crumbs, title, separator, fold, available } = measure;
  const all = crumbs.map((_, index) => index);
  const width = (shown: number[], folded: boolean) =>
    shown.reduce((sum, index) => sum + crumbs[index].min + separator, title) + (folded ? fold : 0);
  if (crumbs.length < 2 || width(all, false) <= available) return all;

  const parent = crumbs.length - 1;
  for (let folded = 1; folded < parent; folded += 1) {
    const kept = all.slice(1 + folded);
    if (width([0, ...kept], true) <= available) return [0, 'fold', ...kept];
  }
  return ['fold', parent];
}
