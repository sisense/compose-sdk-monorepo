import { useMemo } from 'react';

import type { ChatMessage, NlqResponseData } from './api/types.js';
import { isNlqMessage } from './use-chat-session.js';

/**
 * React hook that returns the last NLQ response from chat history.
 *
 * @param chatHistory - Chat messages, oldest first. Only the last message is read.
 * @returns The NLQ response of the last message, or `null` when it is not an NLQ response.
 */
export const useLastNlqResponseFromHistory = (chatHistory?: ChatMessage[]) => {
  return useMemo(() => {
    if (chatHistory?.length) {
      const lastNlqMessage = chatHistory[chatHistory.length - 1];
      if (isNlqMessage(lastNlqMessage)) {
        return JSON.parse(lastNlqMessage.content) as NlqResponseData;
      }
    }

    return null;
  }, [chatHistory]);
};
