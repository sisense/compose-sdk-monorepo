import type { WidgetProps } from '@/domains/widgets/components/widget/types.js';
import { abilitiesOf, type WidgetInteraction } from '@/domains/widgets/widget-identity/index.js';

import type { TriggerMethod } from './jtd-types.js';

/**
 * Widget events a Jump To Dashboard (JTD) navigation starts from, per trigger method: a click on a
 * data point or on the widget itself (text) for `'click'`, a right-click on a data point for
 * `'rightclick'`.
 */
export const JTD_TRIGGER_INTERACTIONS: Readonly<
  Record<TriggerMethod, readonly WidgetInteraction[]>
> = {
  click: ['dataPointClick', 'widgetClick'],
  rightclick: ['dataPointContextMenu'],
};

/**
 * Checks whether Jump To Dashboard (JTD) applies to a widget at run time in a trigger mode, whether
 * its config was loaded from a saved dashboard or given in code (dashboard widget options or
 * `useJtdWidget`).
 *
 * Feature policy (a temporary limit of the feature): no custom widgets yet, so plugins and the
 * tabber never qualify. Ability: the widget emits the trigger of the mode
 * ({@link JTD_TRIGGER_INTERACTIONS}). Click mode admits every built-in chart type except table,
 * plus pivot and text; right-click mode also leaves out indicator, scatter map, area map and text,
 * which emit no context menu. Props without a known widget or chart type have no widget key and no
 * interactions, so they never qualify.
 *
 * Click and right-click navigation, the pointer cursor and the JTD header icon all read this check,
 * so no widget shows the icon without a working handler. Whether the widget's JTD config is enabled
 * and has targets is checked by the caller (`applyJtdToWidget`).
 *
 * @param widgetProps - The widget props.
 * @param navigateType - The trigger method of the widget's JTD config.
 * @returns `true` if JTD applies to the widget in that mode, `false` otherwise.
 */
export function canJumpToDashboard(widgetProps: WidgetProps, navigateType: TriggerMethod): boolean {
  if (
    widgetProps.widgetType === 'custom' ||
    !Object.prototype.hasOwnProperty.call(JTD_TRIGGER_INTERACTIONS, navigateType)
  ) {
    return false;
  }
  const triggers = JTD_TRIGGER_INTERACTIONS[navigateType];
  return abilitiesOf(widgetProps).interactions.some((interaction) =>
    triggers.includes(interaction),
  );
}
