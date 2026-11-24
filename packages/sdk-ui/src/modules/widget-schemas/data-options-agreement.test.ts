import { getWidgetMetadata } from '@/domains/widgets/built-in-widgets/get-widget-metadata';
import type { DataOptionsKey } from '@/domains/widgets/widget-metadata/data-options-keys';
import { dataOptionsKeysOf } from '@/domains/widgets/widget-metadata/data-options-keys';
import type { JsonSchema, WidgetMetadata } from '@/domains/widgets/widget-metadata/types';

import type { DataOptionsKeyReference, DataOptionsReference } from './data-options-reference-types';
import { DATA_OPTIONS_REFERENCE } from './data-options-reference.generated';
import { KEYS_WITH_DATA_OPTIONS } from './data-options-types';

/**
 * This suite compares two sources that are built independently of each other:
 *
 * - the generated reference, read from the `*DataOptions` types by the schema generator;
 * - the hand-written manifests, through the same projection the translator and the data options
 *   schema use.
 *
 * Neither is derived from the other, so a new data options key, a removed slot or a changed
 * settings enum shows up here as a disagreement.
 */

/** The keys of a data options type that no host writes as data, each with the reason. */
const NOT_WRITTEN_AS_DATA: Readonly<Record<string, string>> = {
  // Member colors belong to their own feature, not to a slot: the editor keeps them across a
  // data options mapping round trip.
  seriesToColorMap: 'member colors are feature state, not a slot',
  // The precomputed box plot is a different data model, not a slot shape (it keeps hand-written
  // code), so the title it carries is not a slot either.
  valueTitle: 'part of the precomputed box plot data model, which is not a slot shape',
};

/** The metadata of one built-in widget type; throws naming the key when there is none. */
const metadataOf = (key: string): WidgetMetadata => {
  const metadata = getWidgetMetadata().find((widget) => widget.key === key);
  if (!metadata) throw new Error(`no built-in widget metadata for '${key}'`);
  return metadata;
};

/**
 * The keys of a data options type that neither the type's manifest nor the named list above
 * explains. The production check and the case that guards it share this one predicate.
 *
 * @param reference - The generated reference entries of the type.
 * @param manifestKeys - The data options keys its manifest projects.
 * @returns The unexplained key names.
 */
const unexplainedKeysOf = (
  reference: readonly DataOptionsKeyReference[],
  manifestKeys: ReadonlySet<string>,
): readonly string[] =>
  reference
    .map(({ key: name }) => name)
    .filter(
      (name) =>
        !manifestKeys.has(name) && !Object.prototype.hasOwnProperty.call(NOT_WRITTEN_AS_DATA, name),
    );

const referenceOf = (key: string): readonly DataOptionsKeyReference[] =>
  DATA_OPTIONS_REFERENCE[key] ?? [];

/** The item kind the manifest declares for a key: a slot that accepts both takes either. */
const manifestKindOf = (key: DataOptionsKey): string => (key.acceptsBoth ? 'either' : key.kind);

/** The enum a `settings` schema declares for one of its own top-level keys. */
const settingValuesOf = (
  settings: JsonSchema | undefined,
  key: string,
): readonly unknown[] | undefined => {
  const property = settings?.properties?.[key];
  return typeof property === 'object' && Array.isArray(property.enum) ? property.enum : undefined;
};

describe('data options reference and manifests agree', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('describes exactly the types that have data slots', () => {
    expect(Object.keys(DATA_OPTIONS_REFERENCE).sort()).toEqual([...KEYS_WITH_DATA_OPTIONS].sort());
  });

  it.each(KEYS_WITH_DATA_OPTIONS)(
    '%s: every data options key is a slot, a setting or a named non-data key',
    (key) => {
      const manifestKeys = new Set(dataOptionsKeysOf(metadataOf(key)).map(({ key: name }) => name));
      expect(unexplainedKeysOf(referenceOf(key), manifestKeys)).toEqual([]);
    },
  );

  it.each(KEYS_WITH_DATA_OPTIONS)(
    '%s: every slot and setting is a key of the data options type',
    (key) => {
      const referenceKeys = new Set(referenceOf(key).map(({ key: name }) => name));
      const missing = dataOptionsKeysOf(metadataOf(key))
        .map(({ key: name }) => name)
        .filter((name) => !referenceKeys.has(name));
      expect(missing).toEqual([]);
    },
  );

  it.each(KEYS_WITH_DATA_OPTIONS)('%s: each slot takes the items its data options hold', (key) => {
    const reference = new Map(referenceOf(key).map((entry) => [entry.key, entry]));
    const disagreements = dataOptionsKeysOf(metadataOf(key))
      .filter(({ slotName }) => slotName !== undefined)
      .flatMap((slot) => {
        const entry = reference.get(slot.key);
        if (!entry) return [];
        const kind = manifestKindOf(slot);
        const holdsList = slot.cardinality !== 'single';
        return [
          ...(entry.kind === kind ? [] : [`${slot.key}: ${kind} slot holds ${entry.kind} items`]),
          ...(entry.list === holdsList
            ? []
            : [
                `${slot.key}: slot holds ${holdsList ? 'a list' : 'one item'}, data options do not`,
              ]),
        ];
      });
    expect(disagreements).toEqual([]);
  });

  it.each(KEYS_WITH_DATA_OPTIONS)(
    '%s: each declared setting offers the values its type has',
    (key) => {
      const settings = metadataOf(key).dataPanel?.config?.settings;
      const disagreements = referenceOf(key).flatMap((entry) => {
        const declared = settingValuesOf(settings, entry.key);
        if (declared === undefined || entry.values === undefined) return [];
        return [...declared].sort().join() === [...entry.values].sort().join()
          ? []
          : [
              `${entry.key}: settings offer ${declared.join('|')}, the type has ${entry.values.join(
                '|',
              )}`,
            ];
      });
      expect(disagreements).toEqual([]);
    },
  );

  it('checks the settings enums it claims to check', () => {
    // Guards the check above: the types that declare an enum really reach it.
    const withEnums = KEYS_WITH_DATA_OPTIONS.filter((key) =>
      referenceOf(key).some((entry) => entry.values !== undefined),
    );
    expect(withEnums).toEqual(['kpi', 'boxplot']);
    expect(settingValuesOf(metadataOf('boxplot').dataPanel?.config?.settings, 'boxType')).toEqual([
      'iqr',
      'extremums',
      'standardDeviation',
    ]);
  });

  it('fails when a data options key is neither a slot, a setting nor a named key', () => {
    const reference: DataOptionsReference = {
      line: [{ key: 'invented', kind: 'measure', list: true, optional: false }],
    };
    const manifestKeys = new Set(dataOptionsKeysOf(metadataOf('line')).map(({ key }) => key));
    expect(unexplainedKeysOf(reference.line ?? [], manifestKeys)).toEqual(['invented']);
  });
});
