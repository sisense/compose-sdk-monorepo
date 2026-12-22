import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { TranslatableError } from '@/infra/translation/translatable-error';

import { useChatSession } from './use-chat-session.js';

const flags = vi.hoisted(() => ({ isCreateChatError: false, isFetchHistoryError: false }));

vi.mock('@/modules/ai/use-get-chat', () => ({
  useGetChat: () => ({ chatId: 'chat-1', isError: flags.isCreateChatError }),
}));
vi.mock('./api/chat-history', () => ({
  useChatHistory: () => ({ history: [], isLoading: false, isError: flags.isFetchHistoryError }),
}));
vi.mock('./api/hooks', () => ({
  useSendChatMessage: () => ({ mutate: vi.fn(), isLoading: false }),
}));
vi.mock('@/modules/ai/use-last-nlq-response-from-history', () => ({
  useLastNlqResponseFromHistory: () => null,
}));

const chatUnavailable = new TranslatableError('ai.errors.chatUnavailable').message;
const fetchHistory = new TranslatableError('ai.errors.fetchHistory').message;

describe('useChatSession errors', () => {
  beforeEach(() => {
    flags.isCreateChatError = false;
    flags.isFetchHistoryError = false;
  });

  it('has no error while the chat and its history load', () => {
    const { result, rerender } = renderHook(() => useChatSession('Model 1'));
    rerender();
    expect(result.current.lastError).toBeNull();
  });

  it('reports a chat that cannot be created, even when the history failed too', () => {
    flags.isCreateChatError = true;
    flags.isFetchHistoryError = true;
    const { result } = renderHook(() => useChatSession('Model 1'));

    expect(result.current.lastError).toBeInstanceOf(TranslatableError);
    expect(result.current.lastError?.message).toBe(chatUnavailable);
  });

  it('reports a history failure and keeps the error after the failure clears', () => {
    const { result, rerender } = renderHook(() => useChatSession('Model 1'));
    expect(result.current.lastError).toBeNull();

    flags.isFetchHistoryError = true;
    rerender();
    const historyError = result.current.lastError;
    expect(historyError?.message).toBe(fetchHistory);

    // The same error object while the flags stay the same.
    rerender();
    expect(result.current.lastError).toBe(historyError);

    // Sticky: the error stays once the failure clears.
    flags.isFetchHistoryError = false;
    rerender();
    expect(result.current.lastError).toBe(historyError);

    // A later failure replaces it.
    flags.isCreateChatError = true;
    rerender();
    expect(result.current.lastError?.message).toBe(chatUnavailable);
    expect(result.current.lastError).not.toBe(historyError);
  });

  it('creates a new error object when a failure recurs', () => {
    flags.isFetchHistoryError = true;
    const { result, rerender } = renderHook(() => useChatSession('Model 1'));
    const firstError = result.current.lastError;

    flags.isFetchHistoryError = false;
    rerender();
    flags.isFetchHistoryError = true;
    rerender();

    expect(result.current.lastError?.message).toBe(fetchHistory);
    expect(result.current.lastError).not.toBe(firstError);
  });
});
