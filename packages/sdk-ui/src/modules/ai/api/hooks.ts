import { useCallback, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { TranslatableError } from '@/infra/translation/translatable-error';

import { useChatApi } from './chat-api-provider.js';
import { CHAT_HISTORY_QUERY_KEY } from './chat-history.js';
import type { ChatContextDetails, ChatMessage, ChatResponse } from './types.js';

/**
 * Returns the available AI chat data topics.
 *
 * @returns The query result with the data topics.
 */
export const useGetDataTopics = () => {
  const api = useChatApi();

  const { data, isLoading, fetchStatus } = useQuery({
    queryKey: ['getDataTopics', api],
    queryFn: async () => {
      if (!api) {
        return;
      }

      return api.getChatContexts();
    },
    enabled: !!api,
  });

  return { data, isLoading, fetchStatus };
};

/**
 * Returns all existing AI chats.
 *
 * @returns The query result with the chats.
 */
export const useGetAllChats = () => {
  const api = useChatApi();

  const { data, isLoading } = useQuery({
    queryKey: ['getAllChats', api],
    queryFn: () => api?.ai.chat.getAll(),
    enabled: !!api,
  });

  return {
    data: data ?? [],
    isLoading,
  };
};

/**
 * Creates an AI chat for a context when requested and none exists.
 *
 * @param contextId - The ID of the chat context.
 * @param shouldCreate - Whether a chat should be created.
 * @param contextDetails - Optional details of the chat context.
 * @returns The mutation state of the chat creation.
 */
export const useMaybeCreateChat = (
  contextId: string | undefined,
  shouldCreate: boolean,
  contextDetails?: ChatContextDetails,
) => {
  const queryClient = useQueryClient();
  const api = useChatApi();

  const mutation = useMutation({
    mutationFn: async () => {
      if (!api || !contextId) {
        return;
      }

      return api.ai.chat.create(contextId, contextDetails);
    },
    onSuccess: () => queryClient.invalidateQueries(['getAllChats']),
  });

  useEffect(() => {
    if (shouldCreate && mutation.isIdle) {
      mutation.mutate();
    }
  }, [shouldCreate, mutation]);

  return mutation;
};

const mapToChatMessage = (response: ChatResponse, errorMessage: string): ChatMessage => {
  // TODO: Remove this in the next release.
  response.responseType = response.responseType.toLowerCase() as ChatResponse['responseType'];

  switch (response.responseType) {
    case 'nlq':
      return {
        content: JSON.stringify(response.data),
        role: 'assistant',
        type: 'nlq',
      };
    case 'text':
    case 'error':
      return {
        content: response.data.answer,
        role: 'assistant',
      };
    default:
      throw Error(`${errorMessage}${JSON.stringify(response)}`);
  }
};

/**
 * Returns a function that sends a message to an AI chat.
 *
 * @param chatId - The ID of the chat to send messages to.
 * @param enableFollowupQuestions - Whether to request follow-up questions.
 * @returns The mutation for sending a chat message.
 */
// eslint-disable-next-line max-lines-per-function
export const useSendChatMessage = (
  chatId: string | undefined,
  enableFollowupQuestions?: boolean,
) => {
  const queryClient = useQueryClient();
  const appendToHistory = useCallback(
    (messageObj: ChatMessage) => {
      if (!chatId) {
        return;
      }
      queryClient.setQueriesData<ChatMessage[]>([CHAT_HISTORY_QUERY_KEY, chatId], (old) => {
        return old ? [...old, messageObj] : old;
      });
    },
    [queryClient, chatId],
  );

  const { t } = useTranslation();
  const api = useChatApi();
  const { mutate, isLoading } = useMutation({
    mutationFn: async (message: string) => {
      if (!api || !chatId) {
        return;
      }

      return api.ai.chat.post(chatId, {
        text: message,
        options: { enableFollowup: enableFollowupQuestions },
      });
    },
    onMutate: (message) => {
      appendToHistory({
        content: message,
        role: 'user',
      });
    },
    onError: (error: TranslatableError) => {
      if (error instanceof Error) {
        console.error('Error when sending message:', error.message);
        appendToHistory({
          content: t(`ai.errors.${error.interpolationOptions.errorCode}`, {
            defaultValue: t('ai.errors.unexpectedChatResponse'),
          }),
          role: 'assistant',
        });
      }
    },
    onSuccess: (response) => {
      if (!response) {
        return;
      }

      const errorMessage = t('ai.errors.unknownResponse');
      appendToHistory(mapToChatMessage(response, errorMessage));
    },
  });

  return { mutate, isLoading };
};
