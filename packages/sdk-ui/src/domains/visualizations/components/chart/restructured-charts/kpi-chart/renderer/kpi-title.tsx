import type { RefObject } from 'react';

import type { KpiTextStyleInternal } from '@/domains/visualizations/core/chart-options-processor/translations/design-options.js';
import { useThemeContext } from '@/infra/contexts/theme-provider/index.js';
import type { KpiTitleAlign } from '@/types';

import { PeriodText, TitleArea, TitleText } from './kpi-card-styles.js';

/**
 * Defines the props of {@link KpiTitle}.
 */
export type KpiTitleProps = {
  /** Title text -- the design option override, or the value measure's own title. */
  title: string;
  /** Controls whether the title text is shown (resolved `title.enabled && title.showValueTitle`). */
  showText: boolean;
  /** Formatted current-period caption (e.g. `'Jun 2026'`), shown when the headline is a single bucket. */
  period?: string;
  /** Whether the card has a custom background, so text needs to contrast against it instead of the theme. */
  onColor: boolean;
  /** Horizontal alignment of the title text and the period caption within the title row. */
  align: KpiTitleAlign;
  /** Resolved typography of the title text (`designOptions.title.textStyle`). */
  textStyle: KpiTextStyleInternal;
  /**
   * External ref to `TitleArea`, so the orchestrator can measure its height as an input to the
   * headline auto-fit budget on sparkline cards (see `kpi-chart-renderer.tsx`). Stays unattached
   * when the component renders nothing -- an absent title measures as zero, which is exactly
   * what the budget arithmetic expects.
   */
  areaRef?: RefObject<HTMLDivElement | null>;
};

/**
 * Renders the KPI card's header: the title text and, when present, the current-period caption.
 * Renders nothing when there's neither a title to show nor a period caption.
 *
 * @param props - The title text and whether to show it, the period caption, the alignment and
 * typography, whether the card has a custom background, and the ref the title row is measured by.
 * @returns The title row, or `null` when there is neither title text to show nor a period caption.
 */
export function KpiTitle(props: KpiTitleProps) {
  const { title, showText, period, onColor, align, textStyle, areaRef } = props;
  const { themeSettings } = useThemeContext();

  if (!showText && !period) {
    return null;
  }

  return (
    <TitleArea ref={areaRef} $align={align} data-kpi-area="title">
      {showText && (
        <TitleText theme={themeSettings} $onColor={onColor} $textStyle={textStyle}>
          {title}
        </TitleText>
      )}
      {period && (
        <PeriodText theme={themeSettings} $onColor={onColor}>
          {period}
        </PeriodText>
      )}
    </TitleArea>
  );
}
