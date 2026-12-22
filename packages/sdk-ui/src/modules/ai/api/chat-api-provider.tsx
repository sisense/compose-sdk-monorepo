import type { ReactNode } from 'react';
import { createContext, useContext, useMemo } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { registerClientCache } from '../../../infra/client/client-caches';
import { useSisenseContext } from '../../../infra/contexts/sisense-context/sisense-context';
import { ChatRestApi } from './chat-rest-api';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      refetchOnMount: false,
    },
  },
});
// Chats and their history belong to the signed-in user
registerClientCache(() => queryClient.clear());

/**
 * Exported for testing purposes only.
 */
export const ChatApiContext = createContext<ChatRestApi | undefined>(undefined);

/**
 * Returns the chat REST API from the nearest `ChatApiProvider`.
 *
 * @returns The chat API, or `undefined` outside a provider or before the Sisense app is ready.
 */
export const useChatApi = () => useContext(ChatApiContext);

/** Props of {@link ChatApiProvider}. */
type ChatApiProviderProps = {
  children: ReactNode;
  /** Whether the chat session is volatile: a new session with no history on each load. */
  volatile?: boolean;
};

/**
 * React component that initializes the necessary wrappers to enable API calls and caching.
 *
 * @param props - The children and the `volatile` flag.
 * @returns The children wrapped in the chat API and query client providers.
 */
export const ChatApiProvider = (props: ChatApiProviderProps) => {
  const { children, volatile } = props;
  const { app } = useSisenseContext();
  const api = useMemo(
    () => (app ? new ChatRestApi(app.httpClient, volatile) : undefined),
    [app, volatile],
  );

  return (
    <ChatApiContext.Provider value={api}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </ChatApiContext.Provider>
  );
};
