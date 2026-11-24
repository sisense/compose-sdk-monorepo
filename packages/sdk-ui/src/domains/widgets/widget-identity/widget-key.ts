import type { ChartType } from '@/types';

import { BUILT_IN_WIDGETS } from '../built-in-widgets';
import type { WidgetProps, WidgetType } from '../components/widget/types';
import type { BuiltInWidgetKey } from './types';

/**
 * Key of a custom widget type: `custom:` followed by its `customWidgetType`.
 *
 * @sisenseInternal
 */
export type CustomWidgetKey = `custom:${string}`;

/**
 * Key of a widget type: a {@link BuiltInWidgetKey}, or a {@link CustomWidgetKey}
 * (`custom:<customWidgetType>`) for a custom widget. The `custom:` prefix keeps custom types apart
 * from built-in ones, so a plugin named `line` does not collide with the built-in `line`. Widget
 * DTOs do not store this key.
 *
 * @sisenseInternal
 */
export type WidgetKey = BuiltInWidgetKey | CustomWidgetKey;

/**
 * Builds the registry key of a custom widget type.
 *
 * @param customWidgetType - The custom widget type name (`customWidgetType`), without prefix.
 * @returns The `custom:`-prefixed registry key.
 */
export const customWidgetKey = (customWidgetType: string): CustomWidgetKey =>
  `custom:${customWidgetType}`;

/**
 * The custom widget type name a {@link CustomWidgetKey} carries: the key without its `custom:`
 * prefix.
 *
 * @typeParam Key - The custom widget key.
 */
export type CustomWidgetTypeOfKey<Key extends CustomWidgetKey> = Key extends `custom:${infer Type}`
  ? Type
  : never;

/**
 * Reads the custom widget type name out of a custom widget key: the inverse of
 * {@link customWidgetKey}.
 *
 * @param key - The `custom:`-prefixed registry key.
 * @returns The custom widget type name (`customWidgetType`).
 */
export const customWidgetTypeOfKey = <Key extends CustomWidgetKey>(
  key: Key,
): CustomWidgetTypeOfKey<Key> =>
  // `slice` cannot express on the type level that it drops exactly the prefix the type matches.
  key.slice('custom:'.length) as CustomWidgetTypeOfKey<Key>;

/**
 * Checks whether a value is a built-in widget key: one of the keys of
 * `BUILT_IN_WIDGETS`. Use it to validate a widget or chart type from untyped callers.
 *
 * @param value - The value to check.
 * @returns `true` when the value is a built-in widget key.
 */
export const isBuiltInWidgetKey = (value: unknown): value is BuiltInWidgetKey =>
  typeof value === 'string' && Object.prototype.hasOwnProperty.call(BUILT_IN_WIDGETS, value);

/**
 * Checks whether a registry key, or any type string, belongs to a custom widget type.
 *
 * @param key - The registry key or type string to check.
 * @returns `true` when the key is `custom:`-prefixed.
 */
export const isCustomWidgetKey = (key: string): key is CustomWidgetKey => key.startsWith('custom:');

/**
 * Resolves the widget type family of a registry key: the manifest's `widgetType` for built-in
 * keys and `'custom'` for custom keys.
 *
 * @param key - The registry key.
 * @returns The widget type family.
 */
export const familyOfKey = (key: WidgetKey): WidgetType =>
  isCustomWidgetKey(key) ? 'custom' : BUILT_IN_WIDGETS[key].widgetType;

/**
 * Checks whether a value names a built-in chart: a built-in widget key whose family is `'chart'`.
 *
 * This is the question every reader of a `chartType` from an untyped caller (JavaScript, Angular,
 * Vue) has to ask before treating it as a chart — the chart host before it looks its body up, and
 * the download hooks before they translate the data options. A built-in key of another family
 * (`'pivot'`, `'text'`) is as wrong there as a string that is no key at all: it names something,
 * but not a chart.
 *
 * @param value - The chart type to check, possibly unknown or missing.
 * @returns `true` when the value is the key of a built-in chart widget type.
 */
export const isBuiltInChartKey = (value: unknown): value is ChartType =>
  isBuiltInWidgetKey(value) && familyOfKey(value) === 'chart';

/**
 * Resolves the registry key of a widget from its props: the chart type for chart widgets,
 * `custom:<customWidgetType>` for custom widgets, and the widget type otherwise.
 *
 * @param widgetProps - The widget props.
 * @returns The registry key of the widget's type.
 */
export const widgetKeyOf = (widgetProps: WidgetProps): WidgetKey => {
  switch (widgetProps.widgetType) {
    case 'chart':
      return widgetProps.chartType;
    case 'custom':
      return customWidgetKey(widgetProps.customWidgetType);
    default:
      return widgetProps.widgetType;
  }
};
