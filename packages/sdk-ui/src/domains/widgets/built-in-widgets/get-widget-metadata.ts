import isPlainObject from 'lodash-es/isPlainObject';
import omit from 'lodash-es/omit';
import once from 'lodash-es/once';

import type { BuiltInWidgetKey } from '../widget-identity/types';
import type { BuiltInWidget } from '../widget-metadata/built-in-widget';
import { BEHAVIOR_FIELDS, type WidgetMetadata } from '../widget-metadata/types';
import { BUILT_IN_WIDGETS } from './index';

/**
 * Deep-copies plain data and freezes every copied object and array. Keys set to `undefined` are
 * dropped, so the copy survives a JSON round trip unchanged. Other values are returned as they are.
 *
 * An `undefined` ARRAY ELEMENT is not dropped here and would not survive that round trip —
 * `JSON.stringify` writes it as `null` in place — and none reaches this projection: a built-in
 * manifest is written against the types, and a plugin's data panel is made plain at registration,
 * where `asPlainData` drops such an element by its path (`infra/plugins/as-plain-data.ts`).
 *
 * The one projection that turns a widget type's declaration into the plain, frozen
 * {@link WidgetMetadata} a host holds: used here on each built-in manifest, and by
 * `useWidgetMetadata` on each registered definition. Never write a second one.
 *
 * @param value - The plain data to copy.
 * @returns A deeply frozen copy of the value.
 */
export const toFrozenPlainData = <T>(value: T): T => {
  if (Array.isArray(value)) {
    // A frozen copy of the same array type.
    return Object.freeze(value.map(toFrozenPlainData)) as T;
  }
  if (isPlainObject(value)) {
    // A frozen copy of the same object type, without its `undefined` fields.
    return Object.freeze(
      Object.fromEntries(
        Object.entries(value as object)
          .filter(([, fieldValue]) => fieldValue !== undefined)
          .map(([field, fieldValue]) => [field, toFrozenPlainData(fieldValue)]),
      ),
    ) as T;
  }
  return value;
};

/**
 * The metadata part of a manifest, without its behaviour: a deeply frozen copy, never the manifest
 * itself, whose abilities, slots and style defaults are shared with the renderer.
 *
 * @param manifest - The manifest of a built-in widget type.
 * @returns The metadata of the widget type.
 */
const toWidgetMetadata = (manifest: BuiltInWidget): WidgetMetadata<BuiltInWidgetKey> =>
  toFrozenPlainData<WidgetMetadata<BuiltInWidgetKey>>(omit(manifest, BEHAVIOR_FIELDS));

/** Builds the metadata of every built-in widget type once; later calls return the same array. */
const buildWidgetMetadataOnce = once((): readonly WidgetMetadata<BuiltInWidgetKey>[] =>
  Object.freeze(Object.values<BuiltInWidget>(BUILT_IN_WIDGETS).map(toWidgetMetadata)),
);

/**
 * Returns the metadata of every built-in widget type: one entry per built-in widget key, always in
 * the same order. Each entry gives the type's identity, name, description, abilities, data panel
 * and style defaults.
 *
 * Each entry is the {@link WidgetMetadata} of the type. The entries are plain data without
 * functions, deeply frozen, so a host can keep, serialize or send them as they are. Every call
 * returns the same array. Loads no React or chart code, so it is also available from
 * `@sisense/sdk-ui/analytics-composer/node`.
 *
 * Lists built-in types only, not plugins. A host picks the types it uses, for example by
 * `abilities.data` or `fusionType`.
 *
 * The public types the entries reach, such as the slot type `DataPanelInput`, `ChartType` and
 * `WidgetType`, are imported from `@sisense/sdk-ui`; the others are exported from the same entry
 * as this function.
 *
 * @example
 * ```ts
 * import { getWidgetMetadata } from '@sisense/sdk-ui/sisense-internal';
 *
 * const kpi = getWidgetMetadata().find(({ fusionType }) => fusionType === 'kpi');
 * const inputs = kpi?.dataPanel?.config?.inputs ?? [];
 * ```
 * @returns The metadata of every built-in widget type, frozen.
 * @sisenseInternal
 */
export const getWidgetMetadata = (): readonly WidgetMetadata<BuiltInWidgetKey>[] =>
  buildWidgetMetadataOnce();
