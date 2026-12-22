import { isFilterWidgetProps } from '@/domains/widgets/components/widget-by-id/utils.js';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';

/**
 * A filter widget's header: hidden while the dashboard is not
 * in edit mode, unless Show title in view mode is on (`showTitleInViewMode`). A widget that does
 * not say — every widget saved before the setting existed — has it off.
 *
 * @param isEditing - Whether the dashboard is in edit mode.
 * @returns A widget transformer; widgets other than a filter widget without the setting on pass through.
 */
export const withFilterWidgetTitleBar =
  (isEditing: boolean) =>
  (widget: WidgetProps): WidgetProps => {
    if (!isFilterWidgetProps(widget) || widget.showTitleInViewMode === true) {
      return widget;
    }
    /* With the setting off or absent the mode alone decides — a header already hidden in the widget's style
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
