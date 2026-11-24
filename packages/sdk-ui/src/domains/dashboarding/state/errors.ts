import type { DashboardAction } from './actions/index.js';

/**
 * Why a dashboard controller call was rejected.
 *
 * @sisenseInternal
 */
export type DashboardControllerErrorCode =
  | 'disposed'
  | 'invalidWidget'
  | 'unknownWidget'
  | 'duplicateWidgetId'
  | 'invalidLayout'
  | 'invalidFilters'
  | 'persistenceFailed'
  | 'unsupportedUpdate'
  | 'unsupportedAction'
  | 'invalidPayload';

/**
 * Options of a {@link DashboardControllerError}.
 */
export type DashboardControllerErrorOptions = {
  /** The underlying error, for example the persistence failure. */
  cause?: unknown;
};

/**
 * Error a dashboard controller call rejects with. Nothing was committed when it is thrown.
 *
 * @sisenseInternal
 */
export class DashboardControllerError extends Error {
  readonly name = 'DashboardControllerError';

  /** The underlying error, for example the persistence failure. */
  readonly cause?: unknown;

  /**
   * Creates the error.
   *
   * @param code - Why the call was rejected.
   * @param message - Human-readable description.
   * @param action - The rejected action, when it is a public one.
   * @param options - Error options: `cause` is the underlying error.
   */
  constructor(
    readonly code: DashboardControllerErrorCode,
    message: string,
    readonly action?: DashboardAction,
    options?: DashboardControllerErrorOptions,
  ) {
    super(message);
    this.cause = options?.cause;
  }
}

/**
 * Type guard for {@link DashboardControllerError}.
 *
 * @param e - Any thrown value.
 * @returns True when `e` is a dashboard controller error.
 * @sisenseInternal
 */
export function isDashboardControllerError(e: unknown): e is DashboardControllerError {
  return e instanceof DashboardControllerError;
}
