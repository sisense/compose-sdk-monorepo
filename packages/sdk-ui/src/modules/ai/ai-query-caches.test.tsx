import type { ReactNode } from 'react';

import { useQueryClient } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { clearClientCaches } from '../../infra/client/client-caches';
import { ChatApiProvider } from './api/chat-api-provider';
import { CustomAiContextProvider } from './custom-ai-context-provider';

// Chats, their history and narratives are not keyed by the user, so a client clears them when its user may change
describe('AI query caches', () => {
  it.each([
    [
      'ChatApiProvider',
      ({ children }: { children: ReactNode }) => <ChatApiProvider>{children}</ChatApiProvider>,
    ],
    [
      'CustomAiContextProvider',
      ({ children }: { children: ReactNode }) => (
        <CustomAiContextProvider context={{}}>{children}</CustomAiContextProvider>
      ),
    ],
  ])('clears the queries of %s with the caches of the client', (_, wrapper) => {
    const { result } = renderHook(() => useQueryClient(), { wrapper });
    result.current.setQueryData(['narrative'], 'A narrative of the previous user');

    clearClientCaches();

    expect(result.current.getQueryData(['narrative'])).toBeUndefined();
  });
});
