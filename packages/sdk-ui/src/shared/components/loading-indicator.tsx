import { useTranslation } from 'react-i18next';

import type { CompleteThemeSettingsInternal } from '../../types.js';
import { LoadingDots } from './loading-dots.js';

type LoadingIndicatorProps = {
  /** Theme settings to use for the loading indicator. */
  themeSettings?: CompleteThemeSettingsInternal;
  /** Function to call when cancel is clicked. */
  onCancel?: () => void;
};

/**
 * Component that displays a loading indicator.
 *
 * @param props - Loading indicator props.
 * @returns A loading indicator with optional cancel.
 *
 * @deprecated Use LoadingOverlay instead.
 *
 * @sisenseInternal
 */
export const LoadingIndicator = (props: LoadingIndicatorProps) => {
  const { themeSettings, onCancel } = props;
  const { t } = useTranslation();
  const backgroundColor = themeSettings?.chart.backgroundColor
    ? { backgroundColor: themeSettings.chart.backgroundColor }
    : undefined;

  return (
    <div
      style={backgroundColor}
      className="csdk-h-full csdk-bg-white csdk-p-[20px]"
      data-testid="csdk-loading-indicator"
      role="status"
      aria-label={t('loadingOverlay.label')}
    >
      <div
        style={backgroundColor}
        className="csdk-h-full csdk-bg-background-priority csdk-flex csdk-flex-col csdk-gap-y-4 csdk-items-center csdk-justify-center"
      >
        <LoadingDots color={themeSettings?.chart.textColor} />
        {onCancel && (
          <div
            className="csdk-text-ai-sm csdk-text-text-link csdk-cursor-pointer"
            onClick={onCancel}
          >
            {t('cancel')}
          </div>
        )}
      </div>
    </div>
  );
};
