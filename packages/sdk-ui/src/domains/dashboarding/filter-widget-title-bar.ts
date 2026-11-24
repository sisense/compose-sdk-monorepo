import { isFilterWidgetProps } from '@/domains/widgets/components/widget-by-id/utils.js';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';

/**
 * A filter widget's header: hidden while the dashboard is not
 * in edit mode, unless Show title in view mode is on (`showTitleInViewMode`). A widget that does
 * not say — every widget saved before the setting existed — keeps its header in both modes.
 *
 * @param isEditing - Whether the dashboard is in edit mode.
 * @returns A widget transformer; widgets other than a filter widget with the setting off pass through.
 */
export const withFilterWidgetTitleBar =
  (isEditing: boolean) =>
  (widget: WidgetProps): WidgetProps => {
    if (!isFilterWidgetProps(widget) || widget.showTitleInViewMode !== false) {
      return widget;
    }
    /* With the setting off the mode alone decides — a header already hidden in the widget's style
       comes back in edit mode, where the menu and the title live. */
    const hidden = !isEditing;
    if (widget.styleOptions?.header?.hidden === hidden) {
      return widget;
    }
    return {
      ...widget,
      styleOptions: {
        ...widget.styleOptions,
        header: { ...widget.styleOptions?.header, hidden },
      },
    };
  };
