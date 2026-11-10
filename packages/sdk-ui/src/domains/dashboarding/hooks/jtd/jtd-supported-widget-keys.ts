import type { FusionWidgetType } from '@/domains/widgets/components/widget-by-id/types.js';
import {
  type BuiltInWidgetKey,
  fusionTypesOfKey,
} from '@/domains/widgets/widget-identity/index.js';

/**
 * Loading list: built-in widget types whose Jump To Dashboard (JTD) config is restored from a saved
 * Fusion dashboard.
 *
 * It mirrors the widget types the Fusion Jump to Dashboard add-on supports. A saved JTD config on any
 * other widget type is dropped on load ({@link widgetTypeSupportsJtd}), as Fusion ignores it too.
 *
 * It does not limit JTD at run time: a JTD config given in code applies to every widget that
 * `canJumpToDashboard` (`can-jump-to-dashboard.ts`) accepts.
 *
 * Feature policy, not a property of the widget type: whether a widget can be clicked is a fact about
 * the widget, but which clickable types get JTD is decided here, by the JTD feature.
 */
export const JTD_SUPPORTED_WIDGET_KEYS: readonly BuiltInWidgetKey[] = [
  'pie',
  'indicator',
  'text',
  'column',
  'bar',
  'line',
  'area',
  'pivot',
  'scatter',
  'polar',
];

/**
 * Fusion widget DTO types that support Jump To Dashboard (JTD), derived from
 * {@link JTD_SUPPORTED_WIDGET_KEYS}. Each key expands to its canonical type and aliases,
 * so `'pivot'` yields both `'pivot2'` and `'pivot'`.
 */
export const JTD_SUPPORTED_WIDGET_TYPES: readonly FusionWidgetType[] =
  JTD_SUPPORTED_WIDGET_KEYS.flatMap(fusionTypesOfKey);

/**
 * Checks whether a Fusion widget DTO type supports Jump To Dashboard (JTD).
 *
 * @param fusionWidgetType - The Fusion widget DTO type.
 * @returns `true` if the widget type supports JTD, `false` otherwise.
 */
export function widgetTypeSupportsJtd(fusionWidgetType: FusionWidgetType): boolean {
  return JTD_SUPPORTED_WIDGET_TYPES.includes(fusionWidgetType);
}
