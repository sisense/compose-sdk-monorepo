import { useTranslation } from 'react-i18next';

import { keyframes } from '@emotion/react';
import Skeleton from '@mui/material/Skeleton';

import { LoadingDotsOverlay } from '@/shared/components/loading-overlay';
import { useLoadingIndicatorConfig } from '@/shared/components/visualization-loading-indicator/visualization-loading-indicator';

import { FIELD_HEIGHT, FIELD_RADIUS } from './components/design-tokens';
import { membersFilterWidgetDesign, resolveFilterWidgetControlStyle } from './filter-widget-design';
import type { FilterWidgetControlStyleOptions } from './types';

const fadeIn = keyframes`
  to {
    opacity: 1;
  }
`;

const shimmer = keyframes`
  from {
    transform: translateX(-100%);
  }
  to {
    transform: translateX(100%);
  }
`;

// Drawn in the host's text colour: the theme does not exist yet while the skeleton is shown.
const shimmerSx = {
  bgcolor: 'color-mix(in srgb, currentColor 8%, transparent)',
  // Not focusable, so no focus-visible state to reveal it.
  opacity: 0, // eslint-disable-line rulesdir/opacity-zero-needs-focus-visible
  animation: `${fadeIn} 0.3s ease-in-out forwards`,
  // The sweep of the other visualizations' skeletons, in place of MUI's slower wave with a pause.
  '&::after': {
    background:
      'linear-gradient(90deg, transparent, color-mix(in srgb, currentColor 7%, transparent), transparent)',
    animation: `${shimmer} 1.5s ease-in-out infinite`,
  },
  '@media (prefers-reduced-motion: reduce)': {
    animationDuration: '0s',
    '&::after': { animation: 'none' },
  },
};

/** Props of the filter widget loading skeleton. */
export type FilterWidgetLoadingIndicatorProps = {
  /** The control's Filter Style, so the skeleton has the control's size and placement. */
  controlStyleOptions?: FilterWidgetControlStyleOptions;
};

/**
 * Placeholder for the FilterWidget control while it loads, shaped and placed like the control.
 * Follows `loadingIndicatorConfig` for a first load: the loading overlay's dots when its `type`
 * is `'dots'`, and an empty field-sized space when the loading indicator is disabled.
 *
 * @param props - Skeleton props.
 * @returns Filter widget skeleton.
 */
export const FilterWidgetLoadingIndicator = (props: FilterWidgetLoadingIndicatorProps) => {
  const { t } = useTranslation();
  const { enabled, type, delay } = useLoadingIndicatorConfig('initial');
  const { tokens, containerAlign } = resolveFilterWidgetControlStyle(props.controlStyleOptions);
  const { padding, minWidth, maxWidth } = membersFilterWidgetDesign;
  const height = FIELD_HEIGHT[tokens.size];

  return (
    <div data-testid="filter-widget-skeleton" style={containerAlign}>
      <div
        style={{
          padding: `${padding.top}px ${padding.right}px ${padding.bottom}px ${padding.left}px`,
          width: '100%',
          minWidth,
          maxWidth,
          boxSizing: 'border-box',
        }}
      >
        {/* Field-sized in every case, so the widget keeps its height until the control shows. */}
        <div style={{ height }}>
          {enabled && type === 'dots' && <LoadingDotsOverlay isVisible delay={delay} />}
          {enabled && type === 'skeleton' && (
            <Skeleton
              data-testid="filter-widget-skeleton-field"
              role="status"
              aria-busy="true"
              aria-label={t('loadingOverlay.label')}
              variant="rectangular"
              animation="wave"
              height={height}
              sx={{
                ...shimmerSx,
                animationDelay: `${delay}ms`,
                borderRadius: FIELD_RADIUS[tokens.cornerRadius],
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
};
