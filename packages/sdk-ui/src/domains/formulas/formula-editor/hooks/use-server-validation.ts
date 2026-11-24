import { useEffect, useMemo, useState } from 'react';

import { type CalculatedMeasure, type DataSource, getDataSourceName } from '@sisense/sdk-data';

import { useSisenseContext } from '@/infra/contexts/sisense-context/sisense-context';
import { i18nextInstance } from '@/infra/translation/initialize-i18n';

import type { FormulaDiagnostic } from '../types';

/** Server response of `POST /api/datasources/{ds}/parse` (returns HTTP 200 even for invalid formulas). */
interface ParseResponse {
  error?: boolean;
  message?: string;
  dataType?: string;
}

/**
 * State returned by {@link useServerValidation}.
 */
export interface ServerValidationState {
  isValidating: boolean;
  serverDiagnostic: FormulaDiagnostic | null;
  /**
   * The type the server reads the formula as (`numeric`, `text`, `datetime`), from its answer for
   * the formula as it is now. `undefined` while that answer is pending, when the server turned the
   * formula down or could not be asked, and when it named no type.
   */
  dataType?: string;
}

/**
 * What {@link useServerValidation} validates, and how.
 */
export interface ServerValidationParams {
  /** The data source the formula is validated against. */
  dataSource: DataSource | undefined;
  /** The client-valid measure to validate; `null` while the formula is empty or client-invalid. */
  measure: CalculatedMeasure | null;
  /** Length of the expression, used to span the (whole-formula) diagnostic. */
  expressionLength: number;
  /** Whether to validate at all; defaults to `true`. */
  enabled?: boolean;
  /** Validate against the calculated-dimension endpoint (`/calculated-dimension/parse`) instead. */
  calculatedDimension?: boolean;
  /** Debounce before hitting the server (ms). */
  debounceMs?: number;
}

/**
 * Serializes a calculated measure into the `{ formula, context }` payload the `/parse` endpoint
 * expects.
 *
 * @param measure - The client-valid measure to validate.
 * @returns The formula text and its context keyed by single-bracketed token; an entry that cannot
 *   be serialized is left out.
 */
function buildParsePayload(measure: CalculatedMeasure): {
  formula: string;
  context: Record<string, unknown>;
} {
  const context: Record<string, unknown> = {};
  // Measure context keys are already bracketed; normalize to a single pair (a `[[...]]` key is rejected).
  for (const [name, element] of Object.entries(
    (measure as unknown as { context?: Record<string, { jaql?: () => unknown }> }).context ?? {},
  )) {
    const clean = name.replace(/^\[+/, '').replace(/\]+$/, '');
    try {
      const jaql = element.jaql?.();
      context[`[${clean}]`] = jaql && typeof jaql === 'object' && 'jaql' in jaql ? jaql.jaql : jaql;
    } catch {
      // Skip entries that can't be serialized.
    }
  }
  return {
    formula: (measure as unknown as { expression?: string }).expression ?? '',
    context,
  };
}

/**
 * Whether two dependency lists hold the same values, compared the way React compares a hook's
 * dependencies.
 *
 * @param a - One dependency list.
 * @param b - The other dependency list.
 * @returns `true` when both have the same length and every position holds the same value.
 */
function sameDeps(a: readonly unknown[], b: readonly unknown[]): boolean {
  return a.length === b.length && a.every((value, index) => Object.is(value, b[index]));
}

/**
 * Validates a formula against the Sisense server (`POST /api/datasources/{ds}/parse`, debounced),
 * mirroring the legacy Fusion editor. Catches semantic errors the client validator can't (unknown
 * functions, bad argument types, invalid combinations). Requires a connected instance; when offline
 * or on an infrastructure error it degrades silently (no diagnostic, never blocks the user).
 *
 * @param params - What to validate, and how; see {@link ServerValidationParams}.
 * @returns Whether a validation is pending, the server's error for the formula, if it reported one,
 *   and the type it reads the formula as.
 */
export function useServerValidation(params: ServerValidationParams): ServerValidationState {
  const {
    dataSource,
    measure,
    expressionLength,
    enabled = true,
    calculatedDimension = false,
    debounceMs = 300,
  } = params;
  const { app } = useSisenseContext();

  const payload = useMemo(() => (measure ? buildParsePayload(measure) : null), [measure]);
  // Stable primitive dependency so the effect only re-runs when the payload actually changes.
  const payloadKey = useMemo(() => (payload ? JSON.stringify(payload) : ''), [payload]);
  const isActive = enabled && !!app && !!dataSource && !!payload;

  const [state, setState] = useState<ServerValidationState>({
    isValidating: isActive,
    serverDiagnostic: null,
  });

  // Each change to the effect's dependencies (below) starts a new run, or stands the hook down. The
  // state is adjusted for that here, during render, rather than synchronously at the top of the
  // effect: React's "adjust state when a prop changes" pattern. Keep this list in step with the
  // effect's.
  const runDeps: readonly unknown[] = [
    enabled,
    app,
    dataSource,
    payloadKey,
    calculatedDimension,
    debounceMs,
  ];
  const [startedFor, setStartedFor] = useState(runDeps);
  if (!sameDeps(startedFor, runDeps)) {
    setStartedFor(runDeps);
    if (isActive) {
      // The previous diagnostic stays up until the server answers for the new formula; its type
      // does not: it is the old formula's.
      setState((prev) => ({ ...prev, isValidating: true, dataType: undefined }));
    } else {
      setState({ isValidating: false, serverDiagnostic: null });
    }
  }

  useEffect(() => {
    if (!enabled || !app || !dataSource || !payload) return;

    const controller = new AbortController();
    let cancelled = false;

    const timer = setTimeout(() => {
      app.httpClient
        .post<ParseResponse>(
          `api/datasources/${encodeURIComponent(getDataSourceName(dataSource))}/${
            calculatedDimension ? 'calculated-dimension/parse' : 'parse'
          }`,
          payload,
          undefined,
          controller.signal,
        )
        .then((response) => {
          if (cancelled) return;
          setState({
            isValidating: false,
            serverDiagnostic: response?.error
              ? {
                  from: 0,
                  to: expressionLength,
                  severity: 'error',
                  // The server's own message as it is; ours only when it sent none.
                  message:
                    response.message ||
                    i18nextInstance.t('formulaEditor.formulaCard.status.invalidFormula'),
                }
              : null,
            dataType: (response && !response.error && response.dataType) || undefined,
          });
        })
        .catch(() => {
          // Network / abort / infrastructure error — don't surface as a formula error or block save.
          if (!cancelled) setState({ isValidating: false, serverDiagnostic: null });
        });
    }, debounceMs);

    return () => {
      cancelled = true;
      controller.abort();
      clearTimeout(timer);
    };
    // payloadKey captures formula+context changes; expressionLength only affects the diagnostic span.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, app, dataSource, payloadKey, calculatedDimension, debounceMs]);

  return state;
}
