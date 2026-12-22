/**
 * Entry point of `@sisense/sdk-ui/widget-schemas`.
 *
 * Machine-readable descriptions of what the SDK's widget types accept: the JSON Schema of each
 * built-in type's style options, and the JSON Schema of the data options a widget type accepts in
 * the SDK's chart JSON. React-free and safe to load in Node.
 *
 * The two differ because their sources do. A style options schema is generated from the SDK's own
 * types at build time, one committed file per built-in type, so `loadStyleOptionsJsonSchema`
 * loads one on demand and a bundler ships only the types a host asks for; there is nothing to
 * generate for a plugin, whose style options are its own. A data options schema is composed at
 * call time from a widget type's metadata — its slots, their limits, its constraints and its
 * declared settings — so `getDataOptionsJsonSchema` is synchronous and describes a plugin as
 * readily as a built-in type.
 *
 * `getDataOptionsItemJsonSchema` serves the third thing a host asks for: the schema of one item of
 * a data options slot — one dimension or one measure — which is the same schema the composed one
 * embeds in every slot, standalone, for a caller that edits or describes a single item.
 *
 * `loadStyleOptionsJsonSchema` takes a widget type key, `getDataOptionsJsonSchema` the widget
 * type's metadata; this entry carries neither. A caller reads the metadata from
 * `getWidgetMetadata` on the analytics-composer entries for the built-in types, or from
 * `useWidgetMetadata` on the in-company entry for every type an app can render, plugins included.
 * The helpers that read a slot's `visibleWhen` — `isValidCondition`, `evaluateCondition` and
 * `isDataPanelInputVisible` — live on those same analytics-composer entries, `analytics-composer`
 * and the React-free `analytics-composer/node`.
 *
 * This entry re-exports neither, and that is deliberate rather than an oversight: it exists so
 * that a host loading one schema loads one schema, not every widget manifest, and not the
 * condition evaluator with its lodash dependencies.
 *
 * APIs tagged `@sisenseInternal`, for in-company host applications only. Not part of the public
 * contract.
 */
export * from './public-api/widget-schemas';
