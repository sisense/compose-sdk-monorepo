import { useGetChat } from '@/modules/ai/use-get-chat';
import { useLastNlqResponseFromHistory } from '@/modules/ai/use-last-nlq-response-from-history';

import { useChatHistory } from './api/chat-history';
import type { ChatContextDetails, NlqResponseData } from './api/types';

/**
 * Parameters for the useLastNlqResponse hook.
 */
export interface UseLastNlqResponseParams {
  /** The title of the data model or perspective. */
  contextTitle: string;

  /** Optional chat context details. */
  contextDetails?: ChatContextDetails;
}

/**
 * React hook that returns the last NLQ response for the chat that corresponds
 * to the given data model or perspective.
 *
 * @param params - Parameters for the hook.
 * @returns The NLQ response of the last chat message, or `null` when that message is not an NLQ
 *   response.
 * @internal
 */
export const useLastNlqResponse = (params: UseLastNlqResponseParams): NlqResponseData | null => {
  const { contextTitle, contextDetails } = params;
  const { chatId } = useGetChat(contextTitle, contextDetails);

  const { history: chatHistory } = useChatHistory(chatId);

  return useLastNlqResponseFromHistory(chatHistory);
};
