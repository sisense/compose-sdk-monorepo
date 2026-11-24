const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

/**
 * What the editor says of a save the host refused: the instance's own answer when the rejection
 * carries one, as Fusion's own editor shows it (a cycle between shared formulas, for one), else the
 * error's message, else the fallback. The Sisense HTTP client's error names only the status
 * (`Request failed with status 400 Bad Request.`) and keeps the answer beside it.
 *
 * @param reason - What the host's save rejected with.
 * @param fallback - What is said when the rejection says nothing.
 * @returns The message for the user.
 */
export function saveFailureMessage(reason: unknown, fallback: string): string {
  // Read by shape: the error may come from another copy of the client than the editor's.
  const options = isRecord(reason) ? reason.interpolationOptions : undefined;
  const answer = isRecord(options) ? options.errorMessage : undefined;
  if (typeof answer === 'string' && answer.trim()) return answer;
  return reason instanceof Error ? reason.message : fallback;
}
