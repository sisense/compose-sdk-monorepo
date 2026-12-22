import { getWidgetMetadata } from '@/domains/widgets/built-in-widgets/get-widget-metadata';

import { dataOptionsKeysOf } from './data-options-keys';
import type { DataPanelInput, WidgetMetadata } from './types';

const BUILT_INS: readonly WidgetMetadata[] = getWidgetMetadata();

/** The slots of one widget type, or an empty list when it has no data panel. */
const slotsOf = (widget: WidgetMetadata): readonly DataPanelInput[] =>
  widget.dataPanel?.config?.inputs ?? [];

/** The only keys of the built-in catalogue whose slot restricts the data types it accepts. */
const RESTRICTED_KEYS = new Set(['boxplot.value', 'calendar-heatmap.date']);

describe('dataOptionsKeysOf data types', () => {
  it('carries a slot restriction on exactly the slots that declare one', () => {
    const restricted = BUILT_INS.flatMap((widget) =>
      dataOptionsKeysOf(widget)
        .filter((key) => key.dataTypes !== undefined)
        .map((key) => [`${widget.key}.${key.key}`, key.dataTypes] as const),
    );
    expect(Object.fromEntries(restricted)).toEqual({
      'boxplot.value': ['numeric'],
      'calendar-heatmap.date': ['datetime'],
    });
  });

  it('leaves the key of an unrestricted slot without the property at all', () => {
    // Not `dataTypes === undefined`: writing the property with an undefined value would satisfy
    // the test above and still change every key the projection has ever produced.
    const unrestricted = BUILT_INS.flatMap((widget) =>
      dataOptionsKeysOf(widget)
        .filter((key) => !RESTRICTED_KEYS.has(`${widget.key}.${key.key}`))
        .map((key) => `${widget.key}.${key.key}: ${'dataTypes' in key}`),
    );
    expect(unrestricted.filter((entry) => entry.endsWith(': true'))).toEqual([]);
  });

  it('copies each restricted slot the data types its manifest declares', () => {
    BUILT_INS.forEach((widget) => {
      const keys = dataOptionsKeysOf(widget);
      slotsOf(widget).forEach((slot) => {
        const key = keys.find(({ slotName }) => slotName === slot.name);
        // The KPI maps two slots elsewhere, so they fill no key of their own.
        if (!key) return;
        expect([widget.key, slot.name, key.dataTypes]).toEqual([
          widget.key,
          slot.name,
          slot.dataTypes,
        ]);
      });
    });
  });
});

/**
 * One slot name means one kind of item across the catalogue, so a host that learns what `value`
 * holds on one widget type is not surprised by another. A new type that reuses a common name for
 * the opposite kind fails here until the exception is recorded on purpose.
 */
describe('slot name to kind survey', () => {
  /** The widget types that declare a slot of this name with this type, by `name:type`. */
  const kindsByName = BUILT_INS.reduce<Map<string, Map<string, string[]>>>((acc, widget) => {
    slotsOf(widget).forEach((slot) => {
      const byKind = acc.get(slot.name) ?? new Map<string, string[]>();
      byKind.set(slot.type, [...(byKind.get(slot.type) ?? []), widget.key]);
      acc.set(slot.name, byKind);
    });
    return acc;
  }, new Map());

  /** The slot names whose kind is not the same everywhere. */
  const ambiguousNames = [...kindsByName]
    .filter(([, byKind]) => byKind.size > 1)
    .map(([name]) => name);

  it('gives every slot name one kind, with the named exceptions', () => {
    expect(ambiguousNames).toEqual(['value']);
  });

  it('declares the exception on the box plot alone', () => {
    // The box plot computes its box metrics from the raw values of a numeric attribute; every
    // other type aggregates a measure into its `value`.
    const byKind = kindsByName.get('value') ?? new Map<string, string[]>();
    expect(byKind.get('dimension')).toEqual(['boxplot']);
    expect(byKind.get('measure') ?? []).not.toHaveLength(0);
  });
});
