/** The text of a failure that has none to give. */
export const PIVOT_QUERY_FAILED_MESSAGE = 'The pivot query failed.';

/** The message of a stream that ended before the query did. */
export const ENDED_WITHOUT_DATA_MESSAGE = 'The pivot query ended without its data.';

/**
 * Returns a thrown value as an `Error`: an `Error` as it is, anything else as an `Error` with its
 * text. A value that has no text (an object without a prototype) gets a fixed message, so turning a
 * failure into an error never fails itself.
 *
 * @param error - Any thrown or rejected value.
 * @returns The error.
 */
export function asError(error: unknown): Error {
  if (error instanceof Error) return error;
  if (typeof error === 'string') return new Error(error);
  try {
    return new Error(String(error));
  } catch {
    return new Error(PIVOT_QUERY_FAILED_MESSAGE);
  }
}
