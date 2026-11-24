import { useCallback, useLayoutEffect, useMemo, useRef } from 'react';

import type { TFunction } from '@sisense/sdk-common';

import { useSisenseContext } from '@/infra/contexts/sisense-context/sisense-context';
import { i18nextInstance } from '@/infra/translation/initialize-i18n';

import {
  aiRequestHeaders,
  buildResponsesRequest,
  QUOTA_CAPTURE_PATH,
  QUOTA_REPORT_PATH,
  readResponseText,
  RESPONSES_PATH,
  type ResponsesResult,
} from '../core/ai-responses';
import {
  buildExplainSystemPrompt,
  buildExplainUserPrompt,
  buildFormulaSystemPrompt,
  buildFormulaUserPrompt,
  parseFormulaResponse,
} from '../core/formula-ai-prompt';
import type { AiFormulaResult, FormulaColumn, FunctionEntry } from '../types';

/**
 * Built-in AI backend for the formula editor. Calls the connected instance's AI gateway through the
 * same `httpClient` the editor already uses for `/parse` validation, so it needs no extra auth and
 * no new dependency. It is the DEFAULT used when the host does not pass its own
 * `onRequestAiFormula`; a host with its own engine (such as a `@sisense/sdk-ai-core` one) still wins
 * by supplying that callback.
 *
 * Speaks the Responses API (`api/v2/ai/responses`) — the same surface the assistant, NLQ and
 * semantic search reach through sdk-ai-core — and opens a quota window around each call, because the
 * gateway proxies a request WITHOUT `x-quota-id` to its legacy `/llm/v1/...` tier. See
 * `core/ai-responses.ts` for the wire details.
 */

/** Minimal slice of `HttpClient` this module needs — keeps it trivially fakeable in tests. */
type AiHttpClient = {
  post<T>(
    endpoint: string,
    data: unknown,
    options?: RequestInit,
    abortSignal?: AbortSignal,
  ): Promise<T | undefined>;
};

/**
 * Reads the status off an `httpClient` error, which carries it on the thrown error as a string.
 *
 * @param error - Whatever the request threw.
 * @returns The HTTP status as a number, or `undefined` when the error carries none.
 */
function httpStatusOf(error: unknown): number | undefined {
  const status = (error as { status?: unknown } | undefined)?.status;
  const parsed = typeof status === 'string' ? Number(status) : status;
  return typeof parsed === 'number' && Number.isFinite(parsed) ? parsed : undefined;
}

/**
 * Opens a consumption window and returns its id, or `undefined` when the instance cannot open one.
 *
 * Mostly non-fatal, matching the tolerance `sdk-ai-core` applies: a deployment with no LLM
 * configured, or one predating the consumption route, answers 400/422/404, and the request is still
 * worth making without a window (untracked, on the older gateway tier) rather than refused. An
 * exhausted quota is the exception — that is a real answer the user can act on, so it is raised
 * instead of being retried into a confusing failure downstream.
 *
 * @param httpClient - The client of the connected instance.
 * @param signal - Aborts the capture along with the request it opens the window for.
 * @param t - Translates the exhausted-quota error.
 * @returns The consumption window's id, or `undefined` when no window could be opened.
 */
async function captureQuota(
  httpClient: AiHttpClient,
  signal?: AbortSignal,
  t: TFunction = i18nextInstance.t,
): Promise<string | undefined> {
  try {
    const captured = await httpClient.post<{ captureUuid?: string }>(
      QUOTA_CAPTURE_PATH,
      {},
      { headers: aiRequestHeaders() },
      signal,
    );
    return captured?.captureUuid;
  } catch (error) {
    if (httpStatusOf(error) === 429) {
      throw new Error(t('formulaEditor.ai.errors.quotaExhausted'));
    }
    return undefined;
  }
}

/**
 * Closes the consumption window. Fire-and-forget: a lost report must never fail the user's edit.
 *
 * @param httpClient - The client of the connected instance.
 * @param quotaId - The id `captureQuota` returned for the window being closed.
 */
function reportQuota(httpClient: AiHttpClient, quotaId: string): void {
  void httpClient
    .post(
      `${QUOTA_REPORT_PATH}?consumptionId=${encodeURIComponent(quotaId)}`,
      {},
      { headers: aiRequestHeaders(quotaId) },
    )
    .catch(() => {
      /* non-critical */
    });
}

/**
 * The formula-authoring client returned by {@link useFormulaAi}.
 */
export interface FormulaAiClient {
  /** Whether a connected instance is available to serve requests. */
  isAvailable: boolean;
  /** Generates (or revises `currentExpression`) a formula from a natural-language request. */
  requestFormula: (
    request: string,
    currentExpression: string,
    signal?: AbortSignal,
  ) => Promise<AiFormulaResult>;
  /** Returns a plain-language explanation of the given formula. */
  explainFormula: (expression: string, signal?: AbortSignal) => Promise<string>;
}

/**
 * What grounds each request of {@link useFormulaAi}.
 */
export interface FormulaAiParams {
  /** The columns a formula may reference. */
  columns: FormulaColumn[];
  /** The functions a generated formula may use. */
  catalog: FunctionEntry[];
  /** Whether the formula defines a measure or a calculated dimension. */
  outputType: 'measure' | 'calculatedDimension';
}

/**
 * The editor's built-in AI client: generates and explains formulas through the connected
 * instance's AI gateway (see the overview above for the transport).
 *
 * @param params - What grounds each request; see {@link FormulaAiParams}.
 * @returns A client that keeps its identity while the instance is unchanged, yet always sends the
 *   latest grounding.
 */
export function useFormulaAi(params: FormulaAiParams): FormulaAiClient {
  const { app } = useSisenseContext();

  // Latest grounding kept in refs so the memoized callbacks never send a stale catalog/columns.
  // Written after each commit, never during render, so it is current before any request starts.
  const paramsRef = useRef(params);
  useLayoutEffect(() => {
    paramsRef.current = params;
  });

  const complete = useCallback(
    async (systemPrompt: string, userPrompt: string, signal?: AbortSignal): Promise<string> => {
      const httpClient: AiHttpClient | undefined = app?.httpClient;
      if (!httpClient) throw new Error(i18nextInstance.t('formulaEditor.ai.errors.notConnected'));

      const quotaId = await captureQuota(httpClient, signal);
      try {
        const result = await httpClient.post<ResponsesResult>(
          RESPONSES_PATH,
          buildResponsesRequest({ systemPrompt, userPrompt }),
          { headers: aiRequestHeaders(quotaId) },
          signal,
        );
        return readResponseText(result);
      } finally {
        // Closed even on failure or abort: an unreported window stays open against the user's quota.
        if (quotaId) reportQuota(httpClient, quotaId);
      }
    },
    [app],
  );

  const requestFormula = useCallback<FormulaAiClient['requestFormula']>(
    async (request, currentExpression, signal) => {
      const { columns, catalog, outputType } = paramsRef.current;
      const content = await complete(
        buildFormulaSystemPrompt({ columns, catalog, outputType }),
        buildFormulaUserPrompt({ request, currentExpression }),
        signal,
      );
      return parseFormulaResponse(content);
    },
    [complete],
  );

  const explainFormula = useCallback<FormulaAiClient['explainFormula']>(
    async (expression, signal) => {
      const { columns } = paramsRef.current;
      const content = await complete(
        buildExplainSystemPrompt(columns),
        buildExplainUserPrompt(expression),
        signal,
      );
      return content.trim();
    },
    [complete],
  );

  return useMemo<FormulaAiClient>(
    () => ({ isAvailable: !!app?.httpClient, requestFormula, explainFormula }),
    [app, requestFormula, explainFormula],
  );
}
