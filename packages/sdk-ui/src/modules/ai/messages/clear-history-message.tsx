import { useTranslation } from 'react-i18next';

import ClickableMessage from './clickable-message.js';
import TextMessage from './text-message.js';

/** Props for {@link ClearHistoryMessage}. */
export type ClearHistoryMessageProps = {
  /** Called when the user confirms clearing the chat history. */
  onConfirm: () => void;
  /** Called when the user cancels clearing the chat history. */
  onCancel: () => void;
};

/**
 * Prompt asking the user to confirm clearing the chat history, with yes and no buttons.
 *
 * @param props - The confirm and cancel handlers.
 * @returns The clear-history prompt element.
 */
export default function ClearHistoryMessage(props: ClearHistoryMessageProps) {
  const { onCancel, onConfirm } = props;
  const { t } = useTranslation();

  return (
    <>
      <TextMessage align="left">{t('ai.clearHistoryPrompt')}</TextMessage>
      <div className="csdk-flex csdk-gap-x-2">
        <ClickableMessage align="right" onClick={onConfirm} accessibleName="confirm clear chat">
          <div className="csdk-py-[6px] csdk-px-[20px]">{t('ai.buttons.yes')}</div>
        </ClickableMessage>
        <ClickableMessage align="right" onClick={onCancel} accessibleName="cancel clear chat">
          <div className="csdk-py-[6px] csdk-px-[20px]">{t('ai.buttons.no')}</div>
        </ClickableMessage>
      </div>
    </>
  );
}
