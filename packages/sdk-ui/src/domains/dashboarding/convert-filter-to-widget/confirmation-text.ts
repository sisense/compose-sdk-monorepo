import type { TFunction } from '@sisense/sdk-common';

import type { ConversionReasonCode } from './types';

type Change = 'unlock' | 'makeRegular' | 'includeAll';

/**
 * The text of the confirmation: one sentence for a single change, or a stem and a line per change.
 */
export type ConfirmationText =
  | { kind: 'sentence'; sentence: string }
  | { kind: 'list'; stem: string; lines: string[] };

const CHANGE_OF_REASON: Record<ConversionReasonCode, Change> = {
  locked: 'unlock',
  primary: 'makeRegular',
  isWithin: 'includeAll',
  custom: 'includeAll',
  unsupported: 'includeAll',
};

// The order the changes are listed in, whatever the order of the reasons.
const CHANGE_ORDER: readonly Change[] = ['unlock', 'makeRegular', 'includeAll'];

/**
 * Builds the confirmation text for the changes a conversion makes. Reasons that lead to the same
 * change, such as an is within, a custom and an unsupported filter, are listed once.
 *
 * @param reasons - The reasons of the conversion plan.
 * @param t - The translation function.
 * @returns The text, or `null` when nothing changes and so nothing needs confirming.
 */
export function buildConfirmationText(
  reasons: readonly ConversionReasonCode[],
  t: TFunction,
): ConfirmationText | null {
  const requested = new Set(reasons.map((reason) => CHANGE_OF_REASON[reason]));
  const changes = CHANGE_ORDER.filter((change) => requested.has(change));

  if (changes.length === 0) return null;
  if (changes.length === 1) {
    return {
      kind: 'sentence',
      sentence: t(`filterTile.convertToWidget.dialog.single.${changes[0]}`),
    };
  }
  return {
    kind: 'list',
    stem: t('filterTile.convertToWidget.dialog.stem'),
    lines: changes.map((change) => t(`filterTile.convertToWidget.dialog.changes.${change}`)),
  };
}
