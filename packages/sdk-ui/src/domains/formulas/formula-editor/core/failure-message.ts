const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

/**
 * Why the instance refused a request, in its own words, when it gave any. The Sisense HTTP client's
 * error names only the status (`Request failed with status 400 Bad Request.`) and keeps the answer
 * beside it, in `interpolationOptions`; its other errors, a network failure for one, are its own
 * words too. The query client throws the instance's answer as a plain error's message; a
 * `TypeError`, an `AbortError` or another kind of error is the client's own failure, not a reason.
 *
 * @param reason - What the request rejected with.
 * @returns The instance's answer, or `undefined` when it gave none.
 */
export function instanceReason(reason: unknown): string | undefined {
  // Read by shape: the error may come from another copy of the client than the editor's.
  const options = isRecord(reason) ? reason.interpolationOptions : undefined;
  if (isRecord(options)) {
    const answer = options.errorMessage;
    return typeof answer === 'string' && answer.trim() ? answer : undefined;
  }
  return reason instanceof Error && reason.name === 'Error' && reason.message.trim()
    ? reason.message
    : undefined;
}

/**
 * What the editor says of a save the host made and the instance refused: the instance's own answer
 * when it gave one, as Fusion's own editor shows it (a cycle between shared formulas, for one), else
 * the error's message, else the fallback.
 *
 * @param reason - What the save rejected with.
 * @param fallback - What is said when the rejection says nothing.
 * @returns The message for the user.
 */
export function failureMessage(reason: unknown, fallback: string): string {
  return instanceReason(reason) ?? (reason instanceof Error ? reason.message : fallback);
}
