import { useChatConfig } from '../chat-config.js';
import TextMessage from './text-message.js';

/**
 * Welcome text message from the chat config; renders nothing when `welcomeText` is `false`.
 *
 * @returns The welcome message element, or `null` when disabled.
 */
export default function ChatWelcomeMessage() {
  const { welcomeText } = useChatConfig();

  if (welcomeText === false) {
    return null;
  }

  return <TextMessage align="left">{welcomeText}</TextMessage>;
}
