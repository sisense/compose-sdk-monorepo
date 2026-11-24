/**
 * Narrowing helpers for the custom widget translator tests: they assert the variant the test is
 * about instead of casting it, so a wrong variant fails where it is read rather than later, inside
 * an assertion about its payload.
 */
import type { WidgetProps } from '@/domains/widgets/components/widget/types.js';

import type { WidgetJSON } from '../types.js';

/** The custom variant of the widget JSON. */
export type CustomWidgetJSON = Extract<WidgetJSON, { widgetType: 'custom' }>;

/** The custom variant of the widget props. */
export type CustomWidgetProps = Extract<WidgetProps, { widgetType: 'custom' }>;

/**
 * Narrows a translated widget JSON to the custom variant.
 *
 * @param json - The translated widget JSON.
 * @returns The same JSON, as the custom variant.
 */
export const asCustomWidgetJSON = (json: WidgetJSON): CustomWidgetJSON => {
  if (json.widgetType !== 'custom') {
    throw new Error(`Expected a custom widget JSON, got '${json.widgetType}'.`);
  }
  return json;
};

/**
 * Narrows translated widget props to the custom variant.
 *
 * @param props - The translated widget props.
 * @returns The same props, as the custom variant.
 */
export const asCustomWidgetProps = (props: WidgetProps): CustomWidgetProps => {
  if (props.widgetType !== 'custom') {
    throw new Error(`Expected custom widget props, got '${props.widgetType}'.`);
  }
  return props;
};
