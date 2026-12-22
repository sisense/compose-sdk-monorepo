import { useEffect } from 'react';

import { useGetAllChats, useMaybeCreateChat } from '@/modules/ai/api/hooks';
import type { ChatContextDetails } from '@/modules/ai/api/types';
import { useChatIdStorage } from '@/modules/ai/chat-id-storage-provider';

/**
 * Finds the chat of a data topic and dashboard, and optionally creates one.
 *
 * The chat ID comes from the chat ID storage, else from the user's existing chats. A chat created
 * here is saved to the storage.
 *
 * @param contextTitle - The data model or perspective title.
 * @param contextDetails - Optional chat context details, such as the dashboard ID.
 * @param createIfNotExist - Whether to create the chat when none exists.
 * @returns The chat ID (`undefined` until found or created) and the loading and error state.
 */
export const useGetChat = (
  contextTitle: string,
  contextDetails?: ChatContextDetails,
  createIfNotExist = false,
) => {
  const { data: chats, isLoading } = useGetAllChats();

  const chatIdStorage = useChatIdStorage();

  const chatId =
    chatIdStorage.getChatId(contextTitle, contextDetails) ||
    chats.find(
      (c) =>
        c.contextTitle === contextTitle &&
        c.contextDetails?.dashboardId === contextDetails?.dashboardId,
    )?.chatId;

  const { isError, data, isSuccess } = useMaybeCreateChat(
    contextTitle,
    createIfNotExist && !isLoading && !chatId,
    contextDetails,
  );

  useEffect(() => {
    if (isSuccess && data && !chatId) {
      chatIdStorage.saveChatId(data.chatId, contextTitle, contextDetails);
    }
  }, [data, isSuccess, contextTitle, contextDetails, chatId, chatIdStorage]);

  return { chatId, isLoading, isError };
};
