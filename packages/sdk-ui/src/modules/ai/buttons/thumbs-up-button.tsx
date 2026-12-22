import { useTranslation } from 'react-i18next';

import { useThemeContext } from '@/infra/contexts/theme-provider/theme-context';
import IconButton from '@/modules/ai/common/icon-button';
import Tooltip from '@/modules/ai/common/tooltip';
import ThumbsUpIcon from '@/modules/ai/icons/thumbs-up-icon';

type ThumbsUpButtonProps = {
  onClick?: () => void;
  disabled?: boolean;
};

/**
 * Thumbs-up icon button, with a tooltip, for marking an AI response as correct.
 *
 * @param props - The click handler and disabled state.
 * @returns The thumbs-up button element.
 */
export default function ThumbsUpButton(props: ThumbsUpButtonProps) {
  const { onClick, disabled } = props;
  const { themeSettings } = useThemeContext();
  const { t } = useTranslation();
  return (
    <Tooltip title={t('ai.buttons.correctResponse')}>
      <IconButton
        aria-label="thumbs-up"
        onClick={onClick}
        $hoverColor={themeSettings.aiChat.icons.feedbackIcons.hoverColor}
        disabled={disabled}
      >
        <ThumbsUpIcon theme={themeSettings} />
      </IconButton>
    </Tooltip>
  );
}
