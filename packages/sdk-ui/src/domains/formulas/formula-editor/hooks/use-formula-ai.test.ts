import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { FormulaColumn, FunctionEntry } from '../types';
import { useFormulaAi } from './use-formula-ai';

// Hoisted so the mocked context hands back the SAME `app` on every render, keeping the memoized
// callbacks stable the way a real provider would.
const { httpClient, app } = vi.hoisted(() => {
  const client = { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() };
  return { httpClient: client, app: { httpClient: client } };
});

const contextValue = { app } as { app: unknown };

vi.mock('@/infra/contexts/sisense-context/sisense-context', () => ({
  useSisenseContext: () => contextValue,
}));

const params = {
  // element is unused by prompt building; a minimal stand-in keeps the test on the transport.
  columns: [
    { name: 'Revenue', type: 'numeric', element: {} as FormulaColumn['element'] },
  ] satisfies FormulaColumn[],
  catalog: [] satisfies FunctionEntry[],
  outputType: 'measure' as const,
};

const answer = (text: string) => ({
  status: 'completed',
  output: [{ type: 'message', role: 'assistant', content: [{ type: 'output_text', text }] }],
});

/** Routes each endpoint independently, the way the instance does. */
const respond = (options: { capture?: unknown; responses?: unknown }) => {
  httpClient.post.mockImplementation((endpoint: string) => {
    if (endpoint.startsWith('api/v2/ai/llm/consumption/capture')) {
      return options.capture instanceof Error
        ? Promise.reject(options.capture)
        : Promise.resolve(options.capture);
    }
    if (endpoint.startsWith('api/v2/ai/llm/consumption/report')) return Promise.resolve(undefined);
    return options.responses instanceof Error
      ? Promise.reject(options.responses)
      : Promise.resolve(options.responses);
  });
};

const callsTo = (path: string) =>
  httpClient.post.mock.calls.filter(([endpoint]) => String(endpoint).startsWith(path));

const setup = () => renderHook(() => useFormulaAi(params)).result;

/**
 * These cases guard the transport, not the prompts: the editor's AI shipped broken because it spoke
 * `chat/completions` (an AI Studio route nothing else on an instance uses) without a quota id, which
 * the gateway proxies to its legacy tier and answers with an opaque 400.
 */
describe('useFormulaAi transport', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    contextValue.app = app;
    respond({ capture: { captureUuid: 'quota-1' }, responses: answer('sum([Revenue])') });
  });

  it('talks to the Responses API, never to chat/completions', async () => {
    const result = setup();

    await result.current.requestFormula('total revenue', '');

    expect(callsTo('api/v2/ai/responses')).toHaveLength(1);
    expect(callsTo('api/v2/ai/chat/completions')).toHaveLength(0);
  });

  it('opens a quota window first and sends its id, which selects the v2 tier', async () => {
    const result = setup();

    await result.current.requestFormula('total revenue', '');

    const [endpoint, , options] = callsTo('api/v2/ai/responses')[0];
    expect(endpoint).toBe('api/v2/ai/responses');
    expect((options as { headers: Record<string, string> }).headers['x-quota-id']).toBe('quota-1');
    // Order matters: the id has to exist before the call it authorizes.
    expect(httpClient.post.mock.calls[0][0]).toBe('api/v2/ai/llm/consumption/capture');
  });

  it('closes the window afterwards, naming the consumption it closes', async () => {
    const result = setup();

    await result.current.requestFormula('total revenue', '');

    const [endpoint] = callsTo('api/v2/ai/llm/consumption/report')[0];
    expect(endpoint).toBe('api/v2/ai/llm/consumption/report?consumptionId=quota-1');
  });

  it('closes the window even when the generation fails', async () => {
    respond({ capture: { captureUuid: 'quota-1' }, responses: new Error('gateway exploded') });
    const result = setup();

    await expect(result.current.requestFormula('total revenue', '')).rejects.toThrow(
      'gateway exploded',
    );
    expect(callsTo('api/v2/ai/llm/consumption/report')).toHaveLength(1);
  });

  it('still answers when the instance cannot open a window, omitting the header', async () => {
    respond({ capture: new Error('capture unavailable'), responses: answer('sum([Revenue])') });
    const result = setup();

    await expect(result.current.requestFormula('total revenue', '')).resolves.toEqual({
      expression: 'sum([Revenue])',
    });
    const [, , options] = callsTo('api/v2/ai/responses')[0];
    // Present-and-empty is rejected by the gateway, so the header must be absent entirely.
    expect('x-quota-id' in (options as { headers: Record<string, string> }).headers).toBe(false);
    expect(callsTo('api/v2/ai/llm/consumption/report')).toHaveLength(0);
  });

  it('grounds the call in the real columns and carries the request and current formula', async () => {
    const result = setup();

    await result.current.requestFormula('total revenue', 'sum([Cost])');

    const [, body] = callsTo('api/v2/ai/responses')[0];
    const { input } = body as {
      input: [{ content: string }, { content: Array<{ text: string }> }];
    };
    expect(input[0].content).toContain('Revenue');
    expect(input[1].content[0].text).toContain('total revenue');
    expect(input[1].content[0].text).toContain('sum([Cost])');
  });

  it('forwards the abort signal so a superseded request is dropped', async () => {
    const controller = new AbortController();
    const result = setup();

    await result.current.explainFormula('sum([Revenue])', controller.signal);

    expect(callsTo('api/v2/ai/responses')[0][3]).toBe(controller.signal);
  });

  it('raises an exhausted quota instead of retrying into a confusing failure', async () => {
    const quotaExceeded = Object.assign(new Error('Request failed'), { status: '429' });
    respond({ capture: quotaExceeded, responses: answer('sum([Revenue])') });
    const result = setup();

    await expect(result.current.requestFormula('total revenue', '')).rejects.toThrow('quota');
    expect(callsTo('api/v2/ai/responses')).toHaveLength(0);
  });

  it('reports being unavailable — and refuses to call — without a connected instance', async () => {
    contextValue.app = undefined;
    const result = setup();

    expect(result.current.isAvailable).toBe(false);
    await expect(result.current.explainFormula('sum([Revenue])')).rejects.toThrow('Not connected');
    expect(httpClient.post).not.toHaveBeenCalled();
  });
});
