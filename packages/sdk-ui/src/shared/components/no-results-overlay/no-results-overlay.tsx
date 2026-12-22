import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useThemeContext } from '@/infra/contexts/theme-provider';

import type { ChartType, TableType } from '../../../types';
import { getNoResultOverlayImage } from './images';
import styles from './no-results-overlay.module.scss';

type NoResultsOverlayProps = {
  /** Icon type related to chart or table. */
  iconType: ChartType | TableType;
  /** When `false`, renders only the chart/table SVG (no title text). Defaults to `true`. */
  isTitleVisible?: boolean;
};

/**
 * This component displays `No Results` overlay for visualization (e.g., Chart, Table) with no data.
 *
 * @param props - Component properties.
 * @returns A NoResultsOverlay component with specific icon.
 */
export const NoResultsOverlay = (props: NoResultsOverlayProps) => {
  const { iconType, isTitleVisible = true } = props;
  const { themeSettings } = useThemeContext();
  const wrapper = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState<{ width: number | null; height: number | null }>({
    width: null,
    height: null,
  });

  useEffect(() => {
    if (wrapper.current) {
      setSize({
        width: wrapper.current.offsetWidth,
        height: wrapper.current.offsetHeight,
      });
    }
  }, []);

  const icon = getNoResultOverlayImage(iconType);

  const { t } = useTranslation();
  const wrapperClassName = isTitleVisible
    ? styles.wrapper
    : `${styles.wrapper} ${styles.wrapperIconOnly}`;

  const iconOnlyStyle = isTitleVisible ? undefined : { filter: 'brightness(0.28)' };

  return (
    <div ref={wrapper} className={wrapperClassName}>
      {isTitleVisible && (
        <div
          className={styles.title}
          style={{
            fontFamily: themeSettings.typography?.fontFamily,
            fontSize: calculateTitleFontSize(size.width, size.height),
            color: themeSettings.typography?.secondaryTextColor,
          }}
        >
          {t('chartNoData')}
        </div>
      )}
      {icon ? (
        <img
          className={isTitleVisible ? styles.image : styles.imageIconOnly}
          src={icon}
          alt={isTitleVisible ? t('chartNoData') : ''}
          role={isTitleVisible ? undefined : 'presentation'}
          style={iconOnlyStyle}
        />
      ) : null}
    </div>
  );
};

function calculateTitleFontSize(width: number | null, height: number | null): string {
  if (!width || !height) return '18px';

  if (width < 300) {
    // calc by diagonal
    return `${Math.max(Math.sqrt(width * width + height * height) * 0.045, 18)}px`;
  } else {
    // calc by height
    return `${Math.min(Math.max(height * 0.09, 18), 60)}px`;
  }
}
