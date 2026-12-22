import type { ReactNode } from 'react';
import { createContext, useCallback, useContext, useState } from 'react';

import type { ChatContextDetails } from '@/modules/ai/api/types';

/** Props of {@link ChatIdStorageProvider}. */
export interface ChatIdMapProviderProps {
  children: ReactNode;
}

/** Stores chat IDs per data topic and dashboard for the lifetime of the provider. */
export interface ChatIdStorage {
  saveChatId: (chatId: string, contextTitle: string, contextDetails?: ChatContextDetails) => void;
  getChatId: (contextTitle: string, contextDetails?: ChatContextDetails) => string | undefined;
}

export const ChatIdStorageContext = createContext<ChatIdStorage>({} as ChatIdStorage);

/**
 * Returns the chat ID storage from the nearest `ChatIdStorageProvider`.
 *
 * @returns The chat ID storage.
 */
export const useChatIdStorage = () => useContext(ChatIdStorageContext);

/**
 * Keeps chat IDs in memory, keyed by data topic and dashboard ID.
 *
 * @param props - The children.
 * @returns The children wrapped in the chat ID storage context.
 */
export const ChatIdStorageProvider = (props: ChatIdMapProviderProps) => {
  const { children } = props;
  const [storage, setStorage] = useState<Record<string, string>>({});

  const getKey = useCallback(
    (contextTitle: string, contextDetails?: ChatContextDetails) =>
      `${contextTitle}_${contextDetails?.dashboardId ?? ''}`,
    [],
  );

  const saveChatId = useCallback(
    (chatId: string, contextTitle: string, contextDetails?: ChatContextDetails) => {
      setStorage((prevStorage) => ({
        ...prevStorage,
        [getKey(contextTitle, contextDetails)]: chatId,
      }));
    },
    [getKey],
  );

  const getChatId = useCallback(
    (contextTitle: string, contextDetails?: ChatContextDetails) =>
      storage[getKey(contextTitle, contextDetails)],
    [storage, getKey],
  );

  return (
    <ChatIdStorageContext.Provider value={{ saveChatId, getChatId }}>
      {children}
    </ChatIdStorageContext.Provider>
  );
};
