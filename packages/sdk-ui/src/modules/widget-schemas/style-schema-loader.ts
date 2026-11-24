import type { BuiltInWidgetKey } from '@/domains/widgets/widget-identity/types';
import type { JsonSchema } from '@/domains/widgets/widget-metadata/types';

import { deepFreeze } from './deep-freeze';

/** What one generated style schema module exports. */
type StyleSchemaModule = { readonly styleOptionsSchema: JsonSchema };

/**
 * The generated style schema of each built-in widget type, each behind its own `import()` so a
 * bundler that splits code ships one chunk per type and a host pays only for the types it asks
 * for. Keyed by {@link BuiltInWidgetKey}, so a new built-in type is a compile error until its
 * schema is generated and listed here.
 */
const STYLE_SCHEMA_LOADERS: Readonly<Record<BuiltInWidgetKey, () => Promise<StyleSchemaModule>>> = {
  line: () => import('@/domains/widgets/built-in-widgets/line/style-schema.generated'),
  area: () => import('@/domains/widgets/built-in-widgets/area/style-schema.generated'),
  bar: () => import('@/domains/widgets/built-in-widgets/bar/style-schema.generated'),
  column: () => import('@/domains/widgets/built-in-widgets/column/style-schema.generated'),
  polar: () => import('@/domains/widgets/built-in-widgets/polar/style-schema.generated'),
  streamgraph: () =>
    import('@/domains/widgets/built-in-widgets/streamgraph/style-schema.generated'),
  pie: () => import('@/domains/widgets/built-in-widgets/pie/style-schema.generated'),
  funnel: () => import('@/domains/widgets/built-in-widgets/funnel/style-schema.generated'),
  treemap: () => import('@/domains/widgets/built-in-widgets/treemap/style-schema.generated'),
  sunburst: () => import('@/domains/widgets/built-in-widgets/sunburst/style-schema.generated'),
  sankey: () => import('@/domains/widgets/built-in-widgets/sankey/style-schema.generated'),
  scatter: () => import('@/domains/widgets/built-in-widgets/scatter/style-schema.generated'),
  indicator: () => import('@/domains/widgets/built-in-widgets/indicator/style-schema.generated'),
  kpi: () => import('@/domains/widgets/built-in-widgets/kpi/style-schema.generated'),
  boxplot: () => import('@/domains/widgets/built-in-widgets/boxplot/style-schema.generated'),
  scattermap: () => import('@/domains/widgets/built-in-widgets/scattermap/style-schema.generated'),
  areamap: () => import('@/domains/widgets/built-in-widgets/areamap/style-schema.generated'),
  'calendar-heatmap': () =>
    import('@/domains/widgets/built-in-widgets/calendar-heatmap/style-schema.generated'),
  arearange: () => import('@/domains/widgets/built-in-widgets/arearange/style-schema.generated'),
  table: () => import('@/domains/widgets/built-in-widgets/table/style-schema.generated'),
  pivot: () => import('@/domains/widgets/built-in-widgets/pivot/style-schema.generated'),
  text: () => import('@/domains/widgets/built-in-widgets/text/style-schema.generated'),
  narrative: () => import('@/domains/widgets/built-in-widgets/narrative/style-schema.generated'),
  filter: () => import('@/domains/widgets/built-in-widgets/filter/style-schema.generated'),
};

/**
 * Whether a key is a built-in widget key the SDK generates a style schema for. A `custom:` key and
 * any other string the SDK does not know are not; neither is an inherited member name such as
 * `constructor`, which the map itself does not declare.
 *
 * @param key - The key to check.
 * @returns `true` when the loader map declares a loader of its own for the key.
 */
const hasStyleSchema = (key: string): key is BuiltInWidgetKey =>
  Object.prototype.hasOwnProperty.call(STYLE_SCHEMA_LOADERS, key);

/**
 * Loads the JSON Schema (draft 7) of one built-in widget type's style options.
 *
 * The schemas are generated from the SDK's own style options types during the SDK build, so they
 * describe exactly what the renderer of that SDK version accepts: every property the type offers,
 * its values, and the TSDoc of each property as its `description`. Properties tagged `@internal`
 * or `@deprecated` are left out, as are function-valued ones, which no JSON Schema can describe;
 * `@sisenseInternal` properties are kept, since this entry serves in-company hosts. No property
 * carries a generated `default`: the defaults a new widget of the type starts with are
 * `styleOptions.defaults` of the type's widget metadata.
 *
 * Each type is loaded with its own dynamic import, so a bundler that splits code ships one chunk
 * per widget type. A bundle built as a single file (UMD or IIFE) inlines them and carries all of
 * them; the function behaves the same either way.
 *
 * Every built-in widget key has a schema. An unknown key gives `undefined`, which is also what a
 * custom widget key gives: a plugin's style options are the plugin's own and the SDK does not
 * describe them.
 *
 * The schema is shared and deeply frozen: every caller gets the same object, and a caller that
 * needs a different one — a strict dialect, say — clones it before changing it.
 *
 * @example
 * ```ts
 * import { loadStyleOptionsJsonSchema } from '@sisense/sdk-ui/widget-schemas';
 *
 * const schema = await loadStyleOptionsJsonSchema('line');
 * ```
 * @param key - Key of the widget type, as `WidgetMetadata.key` gives it. Any string is accepted,
 *   since hosts pass runtime data; a key the SDK does not recognize gives `undefined`.
 * @returns The type's style options as JSON Schema, frozen, or `undefined` for a key that has
 *   none.
 * @sisenseInternal
 */
export const loadStyleOptionsJsonSchema = async (key: string): Promise<JsonSchema | undefined> => {
  if (!hasStyleSchema(key)) return undefined;
  const { styleOptionsSchema } = await STYLE_SCHEMA_LOADERS[key]();
  return deepFreeze(styleOptionsSchema);
};
