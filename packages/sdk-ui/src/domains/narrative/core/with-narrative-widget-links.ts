import type { NarrativeWidgetLinks } from '@/domains/narrative/components/narrative/types.js';
import { isNarrativeWidgetProps } from '@/domains/widgets/components/widget-by-id/utils.js';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';
import type { ContextfulTransformer } from '@/shared/utils/utility-types/transformer.js';

/**
 * Hands every narrative widget the dashboard's answers for the widgets its figures link to.
 * Answers the widget already carries are kept.
 *
 * @param widgetLinks - The dashboard's answers, keyed by widget id.
 * @returns Transformer of the widget props: the same list, with `widgetLinks` set on each
 *   narrative widget; the input when there is none.
 */
export const withNarrativeWidgetLinks: ContextfulTransformer<WidgetProps[], NarrativeWidgetLinks> =
  (widgetLinks) => (widgets) => {
    if (!widgets.some(isNarrativeWidgetProps)) return widgets as WidgetProps[];

    return widgets.map((widget) =>
      isNarrativeWidgetProps(widget) && !widget.widgetLinks ? { ...widget, widgetLinks } : widget,
    );
  };
