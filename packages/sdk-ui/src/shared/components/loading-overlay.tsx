/* eslint-disable rulesdir/opacity-zero-needs-focus-visible */
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import styled from '@emotion/styled';

import { useSisenseContext } from '@/infra/contexts/sisense-context/sisense-context';
import { useThemeContext } from '@/infra/contexts/theme-provider/theme-context';

import { LoadingDots } from './loading-dots.js';

const LoaderWrapper = styled.div<{ delay: number }>`
  opacity: 0;
  // z-index is set to 401, which is higher than max z-index of 400 on areamap
  z-index: 401;
  width: 100%;
  height: 100%;
  position: absolute;
  animation: fadeIn 0.3s ease-in-out forwards;
  animation-delay: ${({ delay }) => delay}ms;

  @keyframes fadeIn {
    from {
      opacity: 0;
    }
    to {
      opacity: 0.8;
    }
  }
`;

/**
 * Loading overlay props.
 *
 * @public
 */
export type LoadingOverlayProps = {
  /**
   * Visibility of the overlay (does not work if loading indicator is disabled in app config).
   */
  isVisible?: boolean;
  /**
   * Child component to wrap in the overlay.
   */
  children?: ReactNode;
};

/**
 * Component that displays a loading overlay.
 *
 * @param props - Loading overlay props.
 * @returns Child component wrapped in dynamic overlay.
 *
 * @example
 * Example of a loading overlay:
 * ```tsx
 * <LoadingOverlay isVisible={isLoading}>
 *   <Chart {...chartOptions} />
 * </LoadingOverlay>
 * ```
 * @group Primitives
 * @public
 */
export const LoadingOverlay = (props: LoadingOverlayProps) => {
  const { isVisible = true, children } = props;
  const { app } = useSisenseContext();
  const isLoaderEnabled = app?.settings?.loadingIndicatorConfig?.enabled ?? true;
  // 500 ms by default, to avoid flickering between re-renders; none while the app is created.
  const loaderDelay = app?.settings?.loadingIndicatorConfig?.delay ?? (app ? 500 : 0);
  return (
    <LoadingDotsOverlay isVisible={isLoaderEnabled && isVisible} delay={loaderDelay}>
      {children}
    </LoadingDotsOverlay>
  );
};

/** Props of {@link LoadingDotsOverlay}. */
export type LoadingDotsOverlayProps = {
  /** Whether the dots show. */
  isVisible: boolean;
  /** Delay in milliseconds before the dots show. */
  delay: number;
  /** Child component to wrap in the overlay. */
  children?: ReactNode;
};

/**
 * The dots of {@link LoadingOverlay}, with the visibility and delay given by the caller instead
 * of read from the app settings.
 *
 * @param props - Overlay props.
 * @returns Child component wrapped in the dots overlay.
 */
export const LoadingDotsOverlay = (props: LoadingDotsOverlayProps) => {
  const { isVisible, delay, children } = props;
  const { t } = useTranslation();
  const { themeSettings } = useThemeContext();
  return (
    <div id="overlay" className="csdk-relative csdk-h-full">
      {isVisible && (
        <LoaderWrapper
          delay={delay}
          role="status"
          aria-label={t('loadingOverlay.label')}
          data-testid="csdk-loading-overlay"
        >
          <div className={`csdk-h-full csdk-bg-transparent`}>
            <div
              className={`csdk-h-full csdk-flex csdk-flex-col csdk-gap-y-4 csdk-items-center csdk-justify-center csdk-bg-transparent`}
            >
              <div
                style={{ backgroundColor: themeSettings.general.backgroundColor }}
                className="csdk-p-1.5 csdk-bg-background-priority csdk-rounded-full"
              >
                <LoadingDots color={themeSettings?.chart.textColor} />
              </div>
            </div>
          </div>
        </LoaderWrapper>
      )}
      {children}
    </div>
  );
};
