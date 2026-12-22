import type { FallbackProps } from 'react-error-boundary';
import { ErrorBoundary } from 'react-error-boundary';
import { useTranslation } from 'react-i18next';

import type { ChatMessage } from '../api/types.js';
import MessageResolver from './message-resolver.js';
import TextMessage from './text-message.js';

const unexpectedErrorHandler = ({
  error,
  displayMessage,
}: FallbackProps & { displayMessage: string }) => {
  console.debug('Unexpected error occurred when resolving a chat message:', error);
  return <TextMessage align="left">{displayMessage}</TextMessage>;
};

/** Props for {@link MessageListResolver}. */
export type MessageListResolverProps = {
  /** Chat messages to render, oldest first. */
  messages: ChatMessage[];
};

/**
 * Renders each chat message with its matching message component, wrapping each one in an error
 * boundary that shows a generic error message if it fails to render.
 *
 * @param props - The chat messages to render.
 * @returns The rendered message list.
 */
export default function MessageListResolver(props: MessageListResolverProps) {
  const { messages } = props;
  const { t } = useTranslation();
  return (
    <>
      {messages.map((msg, i) => (
        <ErrorBoundary
          key={i}
          fallbackRender={(props) =>
            unexpectedErrorHandler({
              ...props,
              displayMessage: t('ai.errors.unexpected'),
            })
          }
        >
          <MessageResolver key={i} message={msg} isLastMessage={i === messages.length - 1} />
        </ErrorBoundary>
      ))}
    </>
  );
}
