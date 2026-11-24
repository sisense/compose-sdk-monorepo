import { BUILT_IN_WIDGETS, TABBER_WIDGET } from '../built-in-widgets';
import type { FusionWidgetType } from '../components/widget-by-id/types';
import type { BuiltInWidget } from '../widget-metadata/built-in-widget';
import type { BuiltInWidgetKey, OfficialPluginWidgetDescriptor } from './types';
import { customWidgetTypeOfKey } from './widget-key';

/**
 * Fusion plugin widget type of the tabber in {@link OFFICIAL_PLUGIN_WIDGETS}: the tabber's stable
 * identity, read from its manifest.
 */
export const TABBER_FUSION_TYPE = TABBER_WIDGET.fusionType;

/**
 * SDK-shipped widgets that travel as Fusion plugin widget DTOs, projected from their manifests.
 */
export const OFFICIAL_PLUGIN_WIDGETS = [
  { csdkType: customWidgetTypeOfKey(TABBER_WIDGET.key), fusionType: TABBER_FUSION_TYPE },
] as const satisfies readonly OfficialPluginWidgetDescriptor[];

const ALL_MANIFESTS: readonly BuiltInWidget[] = Object.values<BuiltInWidget>(BUILT_IN_WIDGETS);

const fusionTypesOfManifest = (manifest: BuiltInWidget): readonly FusionWidgetType[] => [
  ...(manifest.fusionType === undefined ? [] : [manifest.fusionType]),
  ...(manifest.fusionTypeAliases ?? []),
];

/**
 * Built-in manifest lookup by Fusion DTO `type`, covering every canonical `fusionType` and every
 * alias.
 */
export const manifestByFusionType: ReadonlyMap<string, BuiltInWidget> = new Map(
  ALL_MANIFESTS.flatMap((manifest) =>
    fusionTypesOfManifest(manifest).map((fusionType) => [fusionType, manifest] as const),
  ),
);

/**
 * Resolves a Fusion widget DTO `type` to the type it is read as: the built-in widget key for a
 * canonical type or an alias (`pivot` and `pivot2` both give `pivot`), and the type itself for
 * any other type (plugins, Fusion add-ons, the tabber). Two DTO types are the same widget type
 * when their results are equal.
 *
 * @param fusionWidgetType - The Fusion widget DTO type.
 * @returns The built-in widget key, or the given type when it is not a built-in one.
 */
export const widgetKeyOfFusionType = (fusionWidgetType: string): string =>
  manifestByFusionType.get(fusionWidgetType)?.key ?? fusionWidgetType;

/**
 * Every Fusion DTO `type` that maps to a built-in widget type (canonical types and aliases).
 */
export const SUPPORTED_FUSION_WIDGET_TYPES: readonly FusionWidgetType[] = Object.freeze([
  ...manifestByFusionType.keys(),
]);

/**
 * Returns the Fusion DTO types of a built-in widget type, canonical `fusionType` first, then aliases.
 * The list is empty for types without a Fusion DTO type.
 *
 * @param key - The built-in widget key.
 * @returns The Fusion DTO types read as this widget type.
 */
export function fusionTypesOfKey(key: BuiltInWidgetKey): readonly FusionWidgetType[] {
  // Untyped callers can pass a key with no manifest.
  const manifest: BuiltInWidget | undefined = BUILT_IN_WIDGETS[key];
  return manifest ? fusionTypesOfManifest(manifest) : [];
}

/**
 * Official plugin widget lookup by Compose SDK custom widget type.
 */
export const officialPluginByCsdkType: ReadonlyMap<string, OfficialPluginWidgetDescriptor> =
  new Map(OFFICIAL_PLUGIN_WIDGETS.map((plugin) => [plugin.csdkType, plugin] as const));

/**
 * Official plugin widget lookup by Fusion plugin widget DTO type.
 */
export const officialPluginByFusionType: ReadonlyMap<string, OfficialPluginWidgetDescriptor> =
  new Map(OFFICIAL_PLUGIN_WIDGETS.map((plugin) => [plugin.fusionType, plugin] as const));
