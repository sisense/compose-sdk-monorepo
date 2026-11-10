import type { WidgetBehavior, WidgetMetadata } from '../widget-metadata/types';

/** The fields a manifest holds: its metadata and its behaviour. */
type ManifestField = keyof WidgetMetadata | keyof WidgetBehavior;

/**
 * Builds the definition of an SDK-shipped widget type from its manifest and its React parts
 * (visualization, design panel, icon, config). A metadata or behaviour field among the parts is a
 * compile error, so a definition cannot override what its manifest declares. The caller checks the
 * result with `satisfies WidgetDefinition<Props>`.
 *
 * @param manifest - The manifest of the widget type.
 * @param parts - The React parts of the definition.
 * @returns The manifest with the React parts added.
 */
export const defineBuiltInDefinition = <
  M extends WidgetMetadata & WidgetBehavior,
  P extends object,
>(
  manifest: M,
  parts: P & { readonly [F in ManifestField]?: never },
): M & P => ({ ...manifest, ...parts });
