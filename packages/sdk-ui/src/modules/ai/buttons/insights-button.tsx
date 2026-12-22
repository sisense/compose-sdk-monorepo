import { useTranslation } from 'react-i18next';

import LightBulbIcon from '../icons/light-bulb-icon.js';
import ClickableMessage from '../messages/clickable-message.js';

type InsightsButtonProps = {
  onClick?: () => void;
};

/**
 * Clickable message with a light bulb icon that shows or hides the insights of a chart response.
 *
 * @param props - The click handler.
 * @returns The insights button element.
 */
export default function InsightsButton(props: InsightsButtonProps) {
  const { onClick } = props;
  const { t } = useTranslation();

  return (
    <ClickableMessage align="left" onClick={onClick}>
      <div
        className={`csdk-py-[5px] csdk-px-2 csdk-flex csdk-items-center csdk-gap-x-1 csdk-select-none`}
      >
        <LightBulbIcon />
        {t('ai.buttons.insights')}
      </div>
    </ClickableMessage>
  );
}
