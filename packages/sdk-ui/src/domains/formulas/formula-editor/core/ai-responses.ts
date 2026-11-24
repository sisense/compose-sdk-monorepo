/**
 * Wire format for the Sisense AI gateway's Responses API (`POST api/v2/ai/responses`) — the one
 * surface every other LLM feature on an instance uses (the assistant, NLQ, semantic search all
 * reach it through `@sisense/sdk-ai-core`'s AI-SDK provider, whose default model is a Responses
 * model rather than a chat-completions one).
 *
 * The editor used to post to `api/v2/ai/chat/completions` instead. That route still exists, but it
 * belongs to the AI Studio API surface, nothing else on a Fusion instance exercises it, and — with
 * no `x-quota-id` — the proxy routes it to the gateway's legacy `/llm/v1/...` tier, where a failure
 * is reported as an opaque `LlmUnknownError`. Everything here exists to speak the same dialect as
 * the rest of the product instead.
 *
 * Pure: request building and response reading live here so they can be tested without a network or
 * a Sisense context; the `useFormulaAi` hook owns the transport.
 */
import type { TFunction } from '@sisense/sdk-common';

import { i18nextInstance } from '@/infra/translation/initialize-i18n';

/**
 * Model id the gateway replaces with the instance-configured model before forwarding. The value is
 * meaningless downstream but the field is required by the route, so it cannot simply be left out.
 */
export const GATEWAY_MODEL = 'LLM_PLACEHOLDER';

export const RESPONSES_PATH = 'api/v2/ai/responses';
/**
 * Opens the quota window whose id promotes the call to the gateway's v2 tier.
 */
export const QUOTA_CAPTURE_PATH = 'api/v2/ai/llm/consumption/capture';
export const QUOTA_REPORT_PATH = 'api/v2/ai/llm/consumption/report';

/**
 * Feature the call is billed and model-resolved under. The gateway maps this to an LLM category and
 * falls back to `ASSISTANT` for anything it does not recognise, so sending a name of our own
 * (`FORMULA-EDITOR`) would silently land on that fallback with no model of its own — send the
 * registered name and carry our identity in the interface header instead.
 */
export const AI_FEATURE_NAME = 'ASSISTANT';

/**
 * Interface the call is attributed to in tracing. Free-form, unlike the feature name.
 */
export const AI_INTERFACE_NAME = 'FORMULA-EDITOR';

/**
 * One content part of an output item.
 */
export interface ResponsesOutputContent {
  type?: string;
  text?: string;
  refusal?: string;
}

/**
 * One item of the response's `output` array.
 */
export interface ResponsesOutputItem {
  type?: string;
  role?: string;
  content?: ResponsesOutputContent[];
}

/**
 * The parts of a non-streaming Responses API result we read. Only `output` is guaranteed by the
 * contract; `output_text` is a convenience some providers add, and `status`/`error` are echoed when
 * populated.
 */
export interface ResponsesResult {
  output?: ResponsesOutputItem[];
  output_text?: string;
  status?: 'queued' | 'in_progress' | 'completed' | 'incomplete' | 'failed' | 'cancelled';
  error?: { message?: string } | null;
  incomplete_details?: { reason?: string } | null;
}

/**
 * One item of the request's `input` array.
 */
export type ResponsesInputItem =
  | { role: 'system'; content: string }
  | { role: 'user'; content: Array<{ type: 'input_text'; text: string }> };

/**
 * Request body for a single non-streaming completion.
 */
export interface ResponsesRequest {
  model: string;
  input: ResponsesInputItem[];
}

/**
 * The two prompts a single completion request carries.
 */
export interface ResponsesRequestParams {
  /** Instructions, sent as the leading `system` input item. */
  systemPrompt: string;
  /** The user's message, sent as a single `input_text` part. */
  userPrompt: string;
}

/**
 * Builds the request body, deliberately byte-for-byte the shape the AI SDK provider behind
 * `@sisense/sdk-ai-core` puts on the wire — a leading `system` item, and user text as an
 * `input_text` part rather than a bare string. Both are legal Responses API, but only this one is
 * exercised against the gateway and its per-provider bridge by every other AI feature, and "legal
 * but never exercised" is what the editor already shipped once.
 *
 * Two parameters are deliberately NOT sent, because the client cannot know what it is talking to:
 * the gateway substitutes the instance's configured model for {@link GATEWAY_MODEL} server-side,
 * and if that model is a reasoning one, `temperature` is rejected outright and `max_output_tokens`
 * is spent on hidden reasoning tokens before any text is produced. The gateway applies its own
 * output ceiling when we omit it.
 *
 * @param params - The system and user prompts to send.
 * @returns The request body to post to `RESPONSES_PATH`.
 */
export function buildResponsesRequest(params: ResponsesRequestParams): ResponsesRequest {
  return {
    model: GATEWAY_MODEL,
    input: [
      { role: 'system', content: params.systemPrompt },
      { role: 'user', content: [{ type: 'input_text', text: params.userPrompt }] },
    ],
  };
}

/**
 * Random bytes, falling back to `Math.random` where WebCrypto is unavailable. They only make
 * tracing ids (`x-user-action-id`, `traceparent`), which are not secrets, so the fallback is safe.
 *
 * @param length - Number of bytes to generate.
 * @returns A new array of `length` random bytes.
 */
function randomBytes(length: number): Uint8Array {
  const webCrypto = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined;
  // `getRandomValues` is available in insecure contexts; `randomUUID` is NOT, and a Sisense
  // instance served over plain http is exactly that — so this never reaches for `randomUUID`.
  if (webCrypto?.getRandomValues) {
    return webCrypto.getRandomValues(new Uint8Array(length));
  }
  return Uint8Array.from({ length }, () => Math.floor(Math.random() * 256));
}

const toHex = (bytes: Uint8Array): string =>
  Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');

/**
 * A v4 UUID.
 *
 * @returns A random version-4 UUID in its canonical hyphenated, lowercase hex form.
 */
export function uuidV4(): string {
  const bytes = randomBytes(16);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = toHex(bytes);
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join('-');
}

/**
 * A W3C `traceparent`, which the gateway uses to continue the trace server-side.
 *
 * @returns A version `00` header value with a random trace id and parent id, flagged as sampled.
 */
export function traceparent(): string {
  return `00-${toHex(randomBytes(16))}-${toHex(randomBytes(8))}-01`;
}

/**
 * Headers every AI call carries: the same tracking set `@sisense/sdk-ai-core` puts on its own AI
 * requests, plus the JSON pair. `httpClient.post` spreads the caller's `headers` OVER its own
 * defaults rather than merging, so `Accept`/`Content-Type` have to be repeated here or they are
 * lost. Auth and the host's product-tracking headers are appended by `httpClient` itself.
 *
 * @param quotaId - Id of the open consumption window; sent as `x-quota-id` only when not empty.
 * @returns The headers to pass as the request's `headers`, with a fresh action id and trace.
 */
export function aiRequestHeaders(quotaId?: string): Record<string, string> {
  return {
    Accept: 'application/json, text/plain, */*',
    'Content-Type': 'application/json;charset=UTF-8',
    'x-sisense-ai': 'true',
    'x-user-action-id': uuidV4(),
    traceparent: traceparent(),
    'x-interface-name': AI_INTERFACE_NAME,
    'x-feature-name': AI_FEATURE_NAME,
    // An empty value buys nothing — the proxy treats a blank `x-quota-id` exactly like a missing
    // one and drops to the v1 tier — so omit the header rather than send it hollow.
    ...(quotaId ? { 'x-quota-id': quotaId } : {}),
  };
}

/**
 * Reads the assistant's text out of a Responses result.
 *
 * `output_text` is preferred when a provider supplies it, otherwise the `output_text` parts of the
 * assistant message items are concatenated. A refusal is raised as an error rather than returned as
 * text, so the editor reports it instead of pasting it into the formula.
 *
 * @param result - The parsed Responses API result, or `undefined` when the call returned no body.
 * @param t - Translates the errors the reader raises itself; the service's own messages pass as they
 *   are.
 * @returns The assistant's reply text, which is never blank: an empty reply throws instead.
 */
export function readResponseText(
  result: ResponsesResult | undefined,
  t: TFunction = i18nextInstance.t,
): string {
  if (result?.error?.message) {
    throw new Error(result.error.message);
  }
  if (result?.status === 'failed' || result?.status === 'cancelled') {
    throw new Error(
      t('formulaEditor.ai.errors.serviceStatus', {
        status: result.status,
        interpolation: { escapeValue: false },
      }),
    );
  }

  if (typeof result?.output_text === 'string' && result.output_text.trim()) {
    return result.output_text;
  }

  const parts: string[] = [];
  for (const item of result?.output ?? []) {
    // Reasoning and tool-call items ride in the same array; only assistant message content is text.
    if (item?.type !== 'message' && item?.role !== 'assistant') continue;
    for (const part of item?.content ?? []) {
      if (part?.type === 'refusal' && part.refusal) {
        throw new Error(part.refusal);
      }
      if (part?.type === 'output_text' && typeof part.text === 'string') {
        parts.push(part.text);
      }
    }
  }

  const text = parts.join('');
  if (!text.trim()) {
    throw new Error(t('formulaEditor.ai.errors.emptyResponse'));
  }
  return text;
}
