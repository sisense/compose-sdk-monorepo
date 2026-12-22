import { isPillItem, type QueryDefinitionViewModel, type QueryPillItem } from './types';

/** Horizontal gap, in px, between the items of a single-row query definition. */
export const QUERY_DEFINITION_ROW_GAP = 4;

/**
 * Slack, in px, kept free in the row so that sub-pixel rounding never squeezes a pill that was
 * measured to fit.
 */
const FIT_TOLERANCE = 1;

/**
 * Measurements needed to decide how much of a query definition fits on one row.
 */
export type QueryDefinitionFitInput = {
  /** Natural (unshrunk) width of every view model item, in order. */
  readonly itemWidths: readonly number[];
  /** Width of the row the items are laid out in. */
  readonly availableWidth: number;
  /** Width of the "+N" indicator, reserved whenever some pills are hidden. */
  readonly overflowWidth: number;
  /** Gap between neighbouring items. */
  readonly gap: number;
};

/**
 * Result of fitting a query definition on one row.
 */
export type QueryDefinitionFit = {
  /** Items rendered in the row, always ending with a pill. */
  readonly visible: QueryDefinitionViewModel;
  /** Pills that did not fit, in display order, for the "+N" tooltip. */
  readonly hidden: readonly QueryPillItem[];
};

const sum = (values: readonly number[]): number =>
  values.reduce((total, value) => total + value, 0);

/**
 * Width of the first `count` items laid out in a row, gaps included.
 *
 * @param widths - Natural width of every item.
 * @param count - How many leading items are in the row.
 * @param gap - Gap between neighbouring items.
 * @returns The row's width.
 */
const rowWidth = (widths: readonly number[], count: number, gap: number): number =>
  count === 0 ? 0 : sum(widths.slice(0, count)) + gap * (count - 1);

/**
 * Decides which items of a query definition stay on a single row.
 *
 * Items are kept in order, and the visible part always ends with a pill, so a "by" or "where"
 * connector is never left dangling before the "+N" indicator. The first pill is always kept: when
 * it alone is wider than the row it is expected to be ellipsized by the caller.
 * When the measurements are missing or do not match the view model, everything is shown.
 *
 * @param viewModel - Ordered pills and connectors.
 * @param input - Measured widths of the items and of the row.
 * @returns The visible items and the hidden pills.
 */
export function fitQueryDefinitionToRow(
  viewModel: QueryDefinitionViewModel,
  input: QueryDefinitionFitInput,
): QueryDefinitionFit {
  const { itemWidths, availableWidth, overflowWidth, gap } = input;
  const showAll: QueryDefinitionFit = { visible: viewModel, hidden: [] };

  if (itemWidths.length !== viewModel.length) {
    return showAll;
  }

  const budget = availableWidth - FIT_TOLERANCE;
  if (rowWidth(itemWidths, viewModel.length, gap) <= budget) {
    return showAll;
  }

  const pillEnds = viewModel.flatMap((item, index) => (isPillItem(item) ? [index + 1] : []));
  const fittingEnds = pillEnds.filter(
    (end) => rowWidth(itemWidths, end, gap) + gap + overflowWidth <= budget,
  );
  const visibleEnd = fittingEnds.length > 0 ? fittingEnds[fittingEnds.length - 1] : pillEnds[0];

  if (visibleEnd === undefined) {
    return showAll;
  }

  return {
    visible: viewModel.slice(0, visibleEnd),
    hidden: viewModel.slice(visibleEnd).filter(isPillItem),
  };
}
