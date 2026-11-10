import { type RefObject, useMemo } from 'react';

import type { WidgetsPanelLayout } from '@/domains/dashboarding/dashboard-model/types.js';
import { revealWidget } from '@/domains/dashboarding/reveal-widget/reveal-widget.js';
import type { NarrativeWidgetLinks } from '@/domains/narrative/components/narrative/types.js';
import { getNarrativeSiblings } from '@/domains/narrative/core/with-narrative-siblings.js';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';
import { useThemeContext } from '@/infra/contexts/theme-provider';

/**
 * Finds the layout cell of a widget; both layouts mark it with `data-widget-id`.
 * @param panel - The element that holds the layout cells.
 * @param widgetId - Id of the widget.
 * @returns The cell, or `undefined` when the widget has none on the page.
 */
function findWidgetCell(panel: HTMLElement | null, widgetId: string): HTMLElement | undefined {
  return Array.from(panel?.querySelectorAll<HTMLElement>('[data-widget-id]') ?? []).find(
    (cell) => cell.dataset.widgetId === widgetId,
  );
}

/**
 * The dashboard's answers for the widgets a narrative's figures link to. A widget a narrative
 * describes — visible in the layout, not a narrative — gives its title and, on click, is scrolled
 * to and highlighted in the brand colour; any other widget is not on the page.
 * @param widgets - Dashboard widgets.
 * @param layout - Widgets-panel layout, hidden cells included.
 * @param panelRef - The element that holds the layout cells.
 * @returns Answers keyed by widget id.
 */
export function useDashboardWidgetLinks(
  widgets: readonly WidgetProps[],
  layout: WidgetsPanelLayout,
  panelRef: RefObject<HTMLElement | null>,
): NarrativeWidgetLinks {
  const { themeSettings } = useThemeContext();
  const brandColor = themeSettings.general.brandColor;

  return useMemo(() => {
    const linkable = new Map(
      getNarrativeSiblings(widgets, layout).map((widget) => [widget.id, widget]),
    );
    return {
      getWidgetTitle: (widgetId) => {
        const widget = linkable.get(widgetId);
        return widget && (('title' in widget && widget.title) || '');
      },
      onWidgetLinkClick: (widgetId) => {
        const cell = findWidgetCell(panelRef.current, widgetId);
        if (cell) revealWidget(cell, { color: brandColor });
      },
    };
  }, [widgets, layout, panelRef, brandColor]);
}
