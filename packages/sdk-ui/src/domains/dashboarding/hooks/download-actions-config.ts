import type { WidgetProps } from '@/domains/widgets/components/widget/types.js';
import { abilitiesOf, type WidgetMetadataLookup } from '@/domains/widgets/widget-identity';

/** Widget props whose `config` carries `actions` (download settings). */
export type WidgetPropsWithActionsConfig = Extract<
  WidgetProps,
  { widgetType: 'chart' | 'pivot' | 'custom' }
>;

/**
 * Checks whether a widget takes the dashboard's download settings: its abilities declare
 * `data: 'query'` (plugins resolve theirs through the registry) and its config has an `actions`
 * section. The widget itself still checks its data options before offering a download.
 *
 * @param widget - The widget props.
 * @param registry - Registry that resolves plugin abilities.
 * @returns True when the widget takes the download settings.
 */
export const isDownloadableWidget = (
  widget: WidgetProps,
  registry: WidgetMetadataLookup,
): widget is WidgetPropsWithActionsConfig =>
  abilitiesOf(widget, registry).data === 'query' &&
  // The config shape of the families that carry `actions`, not a feature check.
  (widget.widgetType === 'chart' ||
    widget.widgetType === 'pivot' ||
    widget.widgetType === 'custom');
