import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import styled from '@emotion/styled';

import { useThemeContext } from '@/infra/contexts/theme-provider';
import type { Themable } from '@/infra/contexts/theme-provider/types';
import type { ChatContextDetails } from '@/modules/ai/api/types';

import LoadingSpinner from '../../shared/components/loading-spinner';
import { QuotaNotification } from '../../shared/components/quota-notification/quota-notification.js';
import { useQuotaNotification } from '../../shared/hooks/use-quota-notification.js';
import AiDisclaimer from './ai-disclaimer';
import { useClearChatHistory } from './api/chat-history';
import { useChatConfig } from './chat-config';
import ChatInput from './chat-input';
import ErrorContainer from './common/error-container';
import Toolbar from './common/toolbar';
import LoadingDotsIcon from './icons/loading-dots-icon';
import ChatWelcomeMessage from './messages/chat-welcome-message';
import ClearHistoryMessage from './messages/clear-history-message';
import ClickableMessage from './messages/clickable-message';
import MessageListResolver from './messages/message-list-resolver';
import TextMessage from './messages/text-message';
import NavBackButton from './nav-back-button';
import { ScrollToBottom } from './scroll-to-bottom';
import { SuggestionsWithIntro } from './suggestions';
import { useChatSession } from './use-chat-session';
import { useGetQueryRecommendationsInternal } from './use-get-query-recommendations';

export type ChatBoxProps = {
  contextTitle: string;
  /** User-visible label of the context shown in the header; defaults to `contextTitle`. */
  contextLabel?: string;
  contextDetails?: ChatContextDetails;
  onGoBack?: () => void;
};

const ChatBody = styled.div<Themable>`
  display: flex;
  flex-direction: column;
  row-gap: ${({ theme }) => theme.aiChat.body.gapBetweenMessages};
  overflow-y: scroll;
  padding-left: ${({ theme }) => theme.aiChat.body.paddingLeft};
  padding-right: ${({ theme }) => theme.aiChat.body.paddingRight};
  padding-top: ${({ theme }) => theme.aiChat.body.paddingTop};
  padding-bottom: ${({ theme }) => theme.aiChat.body.paddingBottom};
  flex: initial;
  height: 100%;
`;

const ChatFooter = styled.div<Themable>`
  padding-left: ${({ theme }) => theme.aiChat.footer.paddingLeft};
  padding-right: ${({ theme }) => theme.aiChat.footer.paddingRight};
  padding-top: ${({ theme }) => theme.aiChat.footer.paddingTop};
  padding-bottom: ${({ theme }) => theme.aiChat.footer.paddingBottom};
  display: flex;
  flex-direction: column;
  row-gap: 6px;
`;

const FollowupQuestionsContainer = styled.div<Themable>`
  display: flex;
  flex-direction: column;
  row-gap: ${({ theme }) => theme.aiChat.suggestions.gap};
`;

export default function ChatBox({
  contextTitle,
  contextLabel = contextTitle,
  onGoBack,
  contextDetails,
}: ChatBoxProps) {
  const { t } = useTranslation();
  const {
    enableFollowupQuestions,
    enableHeader,
    numOfRecentPrompts,
    numOfRecommendations,
    customPrompt,
  } = useChatConfig();
  const { themeSettings } = useThemeContext();
  const { quotaState } = useQuotaNotification();
  const {
    data: queryRecommendations,
    isLoading: recommendationsLoading,
    isError: recommendationsError,
  } = useGetQueryRecommendationsInternal({
    contextTitle: contextTitle,
    count: numOfRecommendations,
    customPrompt: customPrompt,
  });
  const questions = useMemo(
    () => queryRecommendations?.map((q) => q.nlqPrompt),
    [queryRecommendations],
  );

  const {
    history,
    lastNlqResponse,
    isAwaitingResponse,
    sendMessage,
    isLoading,
    chatId,
    lastError,
  } = useChatSession(contextTitle, contextDetails);

  const isChatInputDisabled = isAwaitingResponse || isLoading || (quotaState?.isExceeded ?? false);

  const { mutate: clearHistory, isLoading: isClearingHistory } = useClearChatHistory(chatId);

  const [isClearHistoryOptionsVisible, setIsClearHistoryOptionsVisible] = useState(false);
  const [isScrollToBottomVisible, setIsScrollToBottomVisible] = useState(false);
  const showClearHistoryOptions = () => setIsClearHistoryOptionsVisible(true);
  const hideClearHistoryOptions = () => setIsClearHistoryOptionsVisible(false);
  const onClearHistoryConfirm = () => {
    clearHistory();
    hideClearHistoryOptions();
  };

  const chatContainerRef = useRef<HTMLDivElement | null>(null);
  const chatFooterRef = useRef<HTMLDivElement | null>(null);

  const handleScroll = () => {
    if (!chatContainerRef?.current) return;
    const { scrollTop, clientHeight, scrollHeight } = chatContainerRef.current;
    if (scrollTop === undefined || clientHeight === undefined || scrollHeight === undefined) return;

    const scrollFromBottom = scrollHeight - scrollTop - clientHeight;
    // show the scroll to bottom button when the user scrolls up more than half of the chat window
    const isVisible = scrollFromBottom > clientHeight / 2;
    if (isScrollToBottomVisible !== isVisible) {
      setIsScrollToBottomVisible(isVisible);
    }
  };

  useLayoutEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [history, isClearHistoryOptionsVisible, isAwaitingResponse]);

  const ref = useRef<HTMLDivElement>(null);

  const header = enableHeader ? (
    <Toolbar
      ref={ref}
      title={contextLabel}
      leftNav={
        onGoBack && (
          <NavBackButton onClick={onGoBack} color={themeSettings.aiChat.header.textColor} />
        )
      }
      style={themeSettings.aiChat.header}
    />
  ) : null;

  const uniqueRecentPrompts = useMemo(
    () =>
      [
        ...new Set(
          history
            .filter((m) => m.role === 'user')
            .filter((m) => !questions?.includes(m.content))
            .map((m) => m.content)
            .reverse(),
        ),
      ].slice(0, numOfRecentPrompts),
    [history, numOfRecentPrompts, questions],
  );

  if (lastError?.message === t('ai.errors.chatUnavailable')) {
    return (
      <>
        {enableHeader && header}
        <ErrorContainer text={lastError.message} />
      </>
    );
  }

  return (
    <>
      {header}
      <QuotaNotification />
      <ChatBody ref={chatContainerRef} theme={themeSettings} onScroll={handleScroll}>
        <ScrollToBottom
          isVisible={isScrollToBottomVisible}
          anchorElement={chatFooterRef.current}
          onClick={() => {
            chatContainerRef.current?.scroll({
              top: chatContainerRef.current?.scrollHeight,
              behavior: 'smooth',
            });
          }}
        />
        <ChatWelcomeMessage />
        <SuggestionsWithIntro
          questions={questions || []}
          isLoading={recommendationsLoading}
          onSelection={sendMessage}
        />
        {lastError && <TextMessage align="left">{lastError.message}</TextMessage>}
        {isLoading ? <LoadingSpinner /> : <MessageListResolver messages={history} />}
        {enableFollowupQuestions &&
          lastNlqResponse &&
          (lastNlqResponse.followupQuestions?.length ?? 0) > 0 && (
            <FollowupQuestionsContainer theme={themeSettings}>
              {lastNlqResponse.followupQuestions?.slice(0, 2).map((question, i) => (
                <ClickableMessage
                  key={i}
                  align="left"
                  onClick={() => {
                    sendMessage(question);
                  }}
                >
                  <div className="csdk-py-[7px] csdk-px-4">{question}</div>
                </ClickableMessage>
              ))}
            </FollowupQuestionsContainer>
          )}
        {(isAwaitingResponse || isClearingHistory) && <LoadingDotsIcon />}
        {isClearHistoryOptionsVisible && (
          <ClearHistoryMessage
            onCancel={hideClearHistoryOptions}
            onConfirm={onClearHistoryConfirm}
          />
        )}
      </ChatBody>

      <ChatFooter ref={chatFooterRef} theme={themeSettings}>
        <ChatInput
          onSendMessage={sendMessage}
          disabled={isChatInputDisabled}
          onClearHistoryClick={showClearHistoryOptions}
          suggestions={questions || []}
          recentPrompts={uniqueRecentPrompts}
          isLoading={recommendationsLoading || isLoading}
          recommendationsError={recommendationsError}
          onChange={hideClearHistoryOptions}
        />
        <AiDisclaimer theme={themeSettings} />
      </ChatFooter>
    </>
  );
}
