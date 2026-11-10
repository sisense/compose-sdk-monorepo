import type { WidgetType } from '../components/widget/types';
import type { BuiltInWidgetKey } from '../widget-identity/types';
import type { WidgetBehavior, WidgetMetadata } from './types';

/**
 * React-free manifest of one built-in widget type, declared in
 * `built-in-widgets/<key>/manifest.ts`: its {@link WidgetMetadata} (identity, name, description,
 * abilities, data slots, style defaults) plus its {@link WidgetBehavior} (data options mapping).
 * `widgetType` and `description` are required; `chartType`, `fusionType` and `fusionTypeAliases`
 * are set where they apply.
 *
 * Fields arrive with their first reader, so further manifest fields are added in the change that
 * reads them. Hosts read a manifest only through `widgetMetadataOfKey`.
 */
export interface BuiltInWidget extends WidgetMetadata<BuiltInWidgetKey>, WidgetBehavior {
  /** Widget type family, the `widgetType` of the widget's props: required for built-in types. */
  readonly widgetType: WidgetType;
  /**
   * What the widget type shows and which data it fits: required for built-in types, which a test
   * pins to plain English, one or two sentences, at most 160 characters, ending with a period.
   * Plugins may omit it on their metadata.
   */
  readonly description: string;
}

/**
 * Declares the manifest of a built-in widget type. Pure: returns its argument unchanged and
 * registers nothing; `BUILT_IN_WIDGETS` collects the manifests statically.
 *
 * A field that `BuiltInWidget` does not declare is a compile error, so a manifest holds only its
 * metadata and its behaviour, and the metadata export cannot copy anything else.
 *
 * @param manifest - The manifest of the widget type.
 * @returns The same manifest, with its literal types kept.
 */
export const defineBuiltInWidget = <M extends BuiltInWidget>(
  manifest: M & Record<Exclude<keyof M, keyof BuiltInWidget>, never>,
): M => manifest;
