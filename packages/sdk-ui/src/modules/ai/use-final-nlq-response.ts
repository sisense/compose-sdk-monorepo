import { useMemo } from 'react';

import { isNlqMessage } from '@/modules/ai/use-chat-session';
import { useGetChat } from '@/modules/ai/use-get-chat';

import { useChatHistory } from './api/chat-history';
import type { ChatContextDetails, NlqResponseData } from './api/types';

/**
 * Parameters for the useFinalNlqResponse hook.
 */
export interface UseFinalNlqResponseParams {
  /** The title of the data model or perspective. */
  contextTitle: string;

  /** Optional chat context details. */
  contextDetails?: ChatContextDetails;
}

/**
 * React hook that returns the final NLQ response for the chat that corresponds
 * to the given data model or perspective.
 *
 * @param params - Parameters for the hook.
 * @returns The newest NLQ response in the chat history, or `null` when there is none.
 * @internal
 */
export const useFinalNlqResponse = (params: UseFinalNlqResponseParams): NlqResponseData | null => {
  const { contextTitle, contextDetails } = params;
  const { chatId } = useGetChat(contextTitle, contextDetails);

  const { history: chatHistory } = useChatHistory(chatId);

  return useMemo(() => {
    if (chatHistory?.length) {
      const lastNlqMessage = chatHistory.slice().reverse().find(isNlqMessage);
      if (lastNlqMessage) {
        return JSON.parse(lastNlqMessage.content) as NlqResponseData;
      }
    }

    return null;
  }, [chatHistory]);
};
