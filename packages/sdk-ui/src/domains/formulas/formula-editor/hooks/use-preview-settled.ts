import type { CalculatedMeasure } from '@sisense/sdk-data';

import { useDebouncedValue } from '@/shared/hooks/use-debounced-value';

/** How long, in ms, a formula stays as it is before the preview runs it when there is no server check. */
export const PREVIEW_PAUSE_MS = 500;

/**
 * The server check's verdict on the formula on screen, as `useServerValidation` reports it.
 */
export interface PreviewServerCheck {
  /** Whether the check of the formula on screen is still pending. */
  isValidating: boolean;
  /** Whether the server found the formula on screen invalid. */
  failed: boolean;
}

/**
 * Whether the formula on screen has settled, so the results preview may run it: the server check
 * passed it — that check waits for a 300 ms pause of its own — or, with no server check, it has been
 * left as it is for {@link PREVIEW_PAUSE_MS}. Until then the preview shows its placeholder, so typing
 * runs one query per pause instead of one per keystroke.
 *
 * @param measure - The formula on screen, as a measure; `null` while it is empty or broken.
 * @param serverCheck - The server check's verdict, or `null` when the editor runs no server check.
 * @returns `true` once the preview may run the formula.
 */
export function usePreviewSettled(
  measure: CalculatedMeasure | null,
  serverCheck: PreviewServerCheck | null,
): boolean {
  // With a server check the pause is the check's, so nothing is debounced here.
  const paused = useDebouncedValue(serverCheck ? null : measure, PREVIEW_PAUSE_MS);
  return serverCheck ? !serverCheck.isValidating && !serverCheck.failed : paused === measure;
}
