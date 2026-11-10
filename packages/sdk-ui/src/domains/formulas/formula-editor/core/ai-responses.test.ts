import { describe, expect, it } from 'vitest';

import {
  aiRequestHeaders,
  buildResponsesRequest,
  GATEWAY_MODEL,
  readResponseText,
  type ResponsesResult,
} from './ai-responses';

/**
 * The response shape is the risky half of talking to the Responses API: `output` is a heterogeneous
 * array (reasoning and tool-call items sit beside the assistant's message), only `output` is
 * guaranteed by the contract, and a refusal arrives as a content part rather than an error. Reading
 * it wrong shows up as an empty prompt bar or a refusal pasted into the user's formula.
 */
describe('formula editor :: Responses API helpers', () => {
  describe('buildResponsesRequest', () => {
    const body = buildResponsesRequest({ systemPrompt: 'be terse', userPrompt: 'average revenue' });

    it('sends the grounding as a system item and the request as an input_text part', () => {
      // The shape is copied from the AI SDK provider every other AI feature reaches the gateway
      // through; a bare string content or an `instructions` field is legal API but unexercised.
      expect(body.input).toEqual([
        { role: 'system', content: 'be terse' },
        { role: 'user', content: [{ type: 'input_text', text: 'average revenue' }] },
      ]);
    });

    it('sends the placeholder model the gateway swaps for the instance model', () => {
      expect(body.model).toBe(GATEWAY_MODEL);
    });

    it('leaves temperature and the output ceiling to the gateway', () => {
      // Both are rejected or silently eaten when the instance resolves to a reasoning model, and
      // the client cannot see which model that is.
      expect(body).not.toHaveProperty('temperature');
      expect(body).not.toHaveProperty('max_output_tokens');
    });
  });

  describe('aiRequestHeaders', () => {
    it('sends x-quota-id only when there is one', () => {
      expect(aiRequestHeaders('q-1')['x-quota-id']).toBe('q-1');
      expect('x-quota-id' in aiRequestHeaders()).toBe(false);
      expect('x-quota-id' in aiRequestHeaders('')).toBe(false);
    });

    it('repeats the JSON headers, which httpClient.post would otherwise drop', () => {
      const headers = aiRequestHeaders('q-1');

      expect(headers['Content-Type']).toBe('application/json;charset=UTF-8');
      expect(headers.Accept).toContain('application/json');
    });

    it('identifies the caller for tracing and bills it to the registered feature', () => {
      const headers = aiRequestHeaders('q-1');

      expect(headers['x-interface-name']).toBe('FORMULA-EDITOR');
      expect(headers['x-feature-name']).toBe('ASSISTANT');
      expect(headers['x-user-action-id']).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
      );
      expect(headers.traceparent).toMatch(/^00-[0-9a-f]{32}-[0-9a-f]{16}-01$/);
    });

    it('gives every call its own action id', () => {
      expect(aiRequestHeaders()['x-user-action-id']).not.toBe(
        aiRequestHeaders()['x-user-action-id'],
      );
    });
  });

  describe('readResponseText', () => {
    const messageResult = (...texts: string[]): ResponsesResult => ({
      status: 'completed',
      output: [
        {
          type: 'message',
          role: 'assistant',
          content: texts.map((text) => ({ type: 'output_text', text })),
        },
      ],
    });

    it('reads the assistant message content', () => {
      expect(readResponseText(messageResult('sum([Revenue])'))).toBe('sum([Revenue])');
    });

    it('concatenates a message split across parts', () => {
      expect(readResponseText(messageResult('sum(', '[Revenue])'))).toBe('sum([Revenue])');
    });

    it('prefers the output_text convenience field when a provider supplies it', () => {
      expect(
        readResponseText({ ...messageResult('from parts'), output_text: 'from convenience' }),
      ).toBe('from convenience');
    });

    it('falls back to the parts when output_text is present but blank', () => {
      expect(readResponseText({ ...messageResult('from parts'), output_text: '   ' })).toBe(
        'from parts',
      );
    });

    it('ignores reasoning and tool-call items sitting beside the message', () => {
      const result: ResponsesResult = {
        output: [
          { type: 'reasoning', content: [{ type: 'output_text', text: 'thinking out loud' }] },
          { type: 'function_call' },
          ...(messageResult('avg([Cost])').output ?? []),
        ],
      };

      expect(readResponseText(result)).toBe('avg([Cost])');
    });

    it('raises a refusal instead of returning it as the formula', () => {
      const result: ResponsesResult = {
        output: [
          {
            type: 'message',
            role: 'assistant',
            content: [{ type: 'refusal', refusal: 'I cannot help' }],
          },
        ],
      };

      expect(() => readResponseText(result)).toThrow('I cannot help');
    });

    it('surfaces the gateway error message when one is attached', () => {
      expect(() => readResponseText({ error: { message: 'model unavailable' } })).toThrow(
        'model unavailable',
      );
    });

    it('rejects a failed or cancelled generation', () => {
      expect(() => readResponseText({ status: 'failed' })).toThrow('failed');
      expect(() => readResponseText({ status: 'cancelled' })).toThrow('cancelled');
    });

    it('keeps the text of a truncated (incomplete) generation', () => {
      expect(readResponseText({ ...messageResult('sum([Rev'), status: 'incomplete' })).toBe(
        'sum([Rev',
      );
    });

    it('reports an empty or unreadable payload rather than returning nothing', () => {
      expect(() => readResponseText(undefined)).toThrow('empty response');
      expect(() => readResponseText({})).toThrow('empty response');
      expect(() => readResponseText(messageResult('   '))).toThrow('empty response');
    });
  });
});
