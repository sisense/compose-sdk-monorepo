import { useState } from 'react';

import { TranslatableError } from '@/infra/translation/translatable-error';
import { useGetChat } from '@/modules/ai/use-get-chat';
import { useLastNlqResponseFromHistory } from '@/modules/ai/use-last-nlq-response-from-history';

import { useChatHistory } from './api/chat-history';
import { useSendChatMessage } from './api/hooks';
import type {
  ChatContextDetails,
  ChatMessage,
  NlqMessage,
  NlqResponseData,
  TextMessage,
} from './api/types';
import { useChatConfig } from './chat-config';

/**
 * Result of the useChatSession hook.
 *
 * @internal
 */
export interface UseChatSessionResult {
  chatId: string | undefined;
  history: ChatMessage[];
  lastNlqResponse: NlqResponseData | null;
  sendMessage: (message: string) => void;
  isAwaitingResponse: boolean;
  isLoading: boolean;
  lastError: Error | null;
}

/**
 * Checks whether a chat message carries an NLQ result.
 *
 * @param message - The chat message.
 * @returns `true` for an NLQ message.
 */
export const isNlqMessage = (message: ChatMessage | null | undefined): message is NlqMessage =>
  !!message && 'type' in message && message.type === 'nlq';

/**
 * Checks whether a chat message carries a text answer.
 *
 * @param message - The chat message.
 * @returns `true` for a text message.
 */
export const isTextMessage = (message: ChatMessage | null | undefined): message is TextMessage =>
  !!message && 'type' in message && message.type === 'text';

/**
 * React hook that returns a chat session object for the given data model or
 * perspective.
 *
 * Maintains chat history and updates when a message is sent/received or when
 * history is cleared.
 *
 * If a chat session does not already exist, then one is created.
 *
 * @param contextTitle - The title of the data model or perspective.
 * @param contextDetails - Optional chat context details.
 * @returns The chat ID, history, last NLQ response, a `sendMessage` function and the loading and
 *   error state.
 * @internal
 */
export const useChatSession = (
  contextTitle: string,
  contextDetails?: ChatContextDetails,
): UseChatSessionResult => {
  const { enableFollowupQuestions } = useChatConfig();

  const { chatId, isError: isCreateChatError } = useGetChat(contextTitle, contextDetails, true);

  const [lastError, setLastError] = useState<Error | null>(null);

  const { history: chatHistory, isLoading, isError: isFetchHistoryError } = useChatHistory(chatId);

  // The error is (re)created whenever a failure flag changes, and kept once the failure clears.
  // Its message is always the English one, so a change of language does not recreate it.
  const [checkedFlags, setCheckedFlags] = useState<{
    isCreateChatError: boolean;
    isFetchHistoryError: boolean;
  } | null>(null);
  if (
    checkedFlags?.isCreateChatError !== isCreateChatError ||
    checkedFlags.isFetchHistoryError !== isFetchHistoryError
  ) {
    setCheckedFlags({ isCreateChatError, isFetchHistoryError });
    if (isCreateChatError) {
      setLastError(new TranslatableError('ai.errors.chatUnavailable'));
    } else if (isFetchHistoryError) {
      setLastError(new TranslatableError('ai.errors.fetchHistory'));
    }
  }

  const { mutate: sendMessage, isLoading: isSendMessageLoading } = useSendChatMessage(
    chatId,
    enableFollowupQuestions,
  );

  const lastNlqResponse = useLastNlqResponseFromHistory(chatHistory);

  return {
    chatId,
    history: chatHistory ?? [],
    lastNlqResponse,
    sendMessage,
    isAwaitingResponse: isSendMessageLoading,
    isLoading,
    lastError,
  };
};
