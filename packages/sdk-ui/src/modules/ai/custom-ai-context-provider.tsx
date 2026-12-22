import type { PropsWithChildren } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { registerClientCache } from '../../infra/client/client-caches';
import type { CustomContextProviderProps } from '../../types';
import { ChatApiContext } from './api/chat-api-provider';
import { type ChatRestApi } from './api/chat-rest-api';
import { ChatIdStorageProvider } from './chat-id-storage-provider';

/** @internal */
export type CustomAiContext = {
  api?: ChatRestApi;
};

/** @internal */
export type CustomAiContextProviderProps = CustomContextProviderProps<CustomAiContext>;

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
 * AI context provider that takes a ready-made chat API instead of creating one.
 *
 * @param props - The children and the custom AI context.
 * @returns The children wrapped in the chat ID storage, chat API and query client providers.
 * @internal
 */
export function CustomAiContextProvider(props: PropsWithChildren<CustomAiContextProviderProps>) {
  const { children, context } = props;
  return (
    <ChatIdStorageProvider>
      <ChatApiContext.Provider value={context?.api}>
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      </ChatApiContext.Provider>
    </ChatIdStorageProvider>
  );
}
