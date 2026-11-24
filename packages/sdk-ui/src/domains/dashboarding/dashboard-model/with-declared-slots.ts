import omit from 'lodash-es/omit';

import type { WidgetDto } from '@/domains/widgets/components/widget-by-id/types';
import {
  getDataOptionsMapping,
  slotDataOptionsKey,
} from '@/domains/widgets/widget-metadata/data-options-mapping';
import type {
  DataPanelInput,
  WidgetBehavior,
  WidgetMetadata,
} from '@/domains/widgets/widget-metadata/types';
import type { GenericDataOptions } from '@/types.js';

import type { SpecificWidgetOptions } from './types.js';

/**
 * The widget type facts these transformers read: its data panel and its behaviour, exactly what
 * {@link getDataOptionsMapping} needs.
 */
type WidgetTypeWithSlots = Pick<WidgetMetadata, 'dataPanel'> & WidgetBehavior;

/**
 * The value a slot's key is written with: the list loading would read back for it. A key the
 * mapping leaves out of the data options is an empty list, and a key holding one bare item is that
 * item in a list.
 *
 * @param value - The value the mapping gave the slot's key.
 * @returns The slot's items as a list.
 */
const asSlotList = (value: unknown): GenericDataOptions[string] => {
  if (Array.isArray(value)) return value as GenericDataOptions[string];
  return value === undefined ? [] : ([value] as GenericDataOptions[string]);
};

/**
 * Moves each caller key that is an ALIAS of a declared slot onto that slot's data options key, so
 * the slot is held by one key and posts one panel.
 *
 * An alias is any key whose `camelCase` form is the slot's key without being that key — the slot's
 * declared name itself (`break by`), and any other spelling of it (`break-by`, `Break By`). They
 * are aliases rather than keys of their own because the saved key IS the camelCase form: loading
 * reads every saved panel into `camelCase(panel.name)`, so each of them would come back under the
 * slot's key regardless.
 *
 * Precedence, when more than one is given: the slot's own key wins, then the key written exactly
 * as the declared name, then the first remaining alias in the caller's key order. Every other
 * alias is dropped. Keeping them would post one panel per alias, all named alike once the overlay
 * renames the slot's panel to the declared name, and loading cannot tell two same-named panels
 * apart — so the extra items were lost on reload anyway. Dropping them here makes that loss
 * explicit and keeps one slot to one panel.
 *
 * @param dataOptions - The caller's data options.
 * @param inputs - The slots the widget type declares.
 * @returns The data options with one key per declared slot and every other alias of it dropped.
 */
const withSlotNameKeysFolded = (
  dataOptions: GenericDataOptions,
  inputs: readonly DataPanelInput[],
): GenericDataOptions =>
  inputs.reduce<GenericDataOptions>((options, input) => {
    const key = slotDataOptionsKey(input.name);
    const aliases = Object.keys(options).filter(
      (candidate) => candidate !== key && slotDataOptionsKey(candidate) === key,
    );
    if (aliases.length === 0) return options;
    const withoutAliases = omit(options, aliases);
    if (key in options) return withoutAliases;
    const winner = aliases.includes(input.name) ? input.name : aliases[0];
    return { ...withoutAliases, [key]: options[winner] };
  }, dataOptions);

/**
 * Writes every declared slot's key as a list, the shape loading reads a saved panel back as.
 *
 * @param dataOptions - The data options the mapping completed.
 * @param inputs - The slots the widget type declares.
 * @returns The data options whose declared slot keys hold lists.
 */
const withSlotValuesAsLists = (
  dataOptions: GenericDataOptions,
  inputs: readonly DataPanelInput[],
): GenericDataOptions =>
  inputs.reduce<GenericDataOptions>((options, input) => {
    const key = slotDataOptionsKey(input.name);
    if (!(key in options)) return options;
    // The key is typed as a list, but its value is the mapping's, which is a list only for a slot
    // the mapping writes as one.
    const value: unknown = options[key];
    return Array.isArray(value) ? options : { ...options, [key]: asSlotList(value) };
  }, dataOptions);

/**
 * Completes the data options of a custom widget created in the SDK with every slot its type
 * declares: the owned keys first, in the type's mapping's order — the declared order for every
 * type the default mapping serves, which is every plugin — each holding the caller's items as a
 * list (`[]` for a slot the caller left out), then every other key the caller passed, in its own
 * order. The paragraph below states what a type carrying its own mapping gets instead.
 *
 * Loading a custom widget reads each saved panel as a list under `camelCase(panel.name)`
 * (`createDataOptionsFromPanels`, `translate-widget-data-options.ts:344`) — it never goes through
 * the type's mapping. A widget created in the SDK holds only what its caller passed, so it would
 * be written with the caller's keys in the caller's order. Running the caller's data options
 * through the type's mapping and writing every declared slot as a list makes a created widget look
 * like a loaded one before it is written: one key per declared slot, under the key loading would
 * use, holding a list the writer posts as a panel.
 *
 * The keys come from the type's mapping ({@link getDataOptionsMapping}), never from the data panel
 * inputs read by hand, so a type with its own mapping keeps owning its keys; the declared inputs
 * say only which of those keys is a slot, and so is written as a list.
 *
 * Both the key and the order are therefore the mapping's, not the declared inputs'. The default
 * mapping (`slotDataOptionsMapping`, `widget-metadata/data-options-mapping.ts:83`) keys each slot
 * as `camelCase(name)` and emits the slots in declared order, so for every type it serves the
 * result is the declared order under CAMEL-CASED keys — `breakBy` for a slot declared `break by`,
 * not the declared name itself. The declared names come back on the PANELS, not on these keys:
 * the overlay writes each panel under its seeded declared name
 * ({@link withDeclaredSlotPanels}). A type carrying its own `dataOptionsMapping` keeps that mapping's keys and
 * order, and this completion does not reorder or rename them — a slot that mapping stores under
 * another key is written under that key, and the declared name is then seeded as its own empty
 * panel by {@link withDeclaredSlotPanels}. No plugin reaches this today: a plugin definition
 * declares no mapping (`infra/plugins/widget-plugins/to-widget-definition.ts`), and this path runs
 * only for `widgetType === 'custom'`.
 *
 * @param widgetType - The widget type's metadata and behaviour.
 * @returns A function from the data options to the completed data options. Pure.
 */
export function withDeclaredSlots(
  widgetType: WidgetTypeWithSlots,
): (dataOptions?: GenericDataOptions) => GenericDataOptions {
  const mapping = getDataOptionsMapping(widgetType);
  const inputs = widgetType.dataPanel?.config?.inputs ?? [];
  // An untyped caller (JavaScript, Angular, Vue) can leave the data options out; such a widget was
  // posted before this completion existed, so it is completed from no keys at all.
  return (dataOptions = {}) => {
    const folded = withSlotNameKeysFolded(dataOptions, inputs);
    // A mapping is typed to return the keys it owns as a plain `object`, so the completed options
    // are asserted into the shape the writer reads.
    const owned = mapping.toDataOptions(mapping.fromDataOptions(folded)) as GenericDataOptions;
    return {
      ...withSlotValuesAsLists(owned, inputs),
      ...omit(folded, Object.keys(owned)),
    };
  };
}

/**
 * Puts the slots a widget type declares into a widget's options as its saved panels snapshot: one
 * empty panel per declared input, in declared order, under the declared name, belonging to the
 * given DTO type. Other `partialDtoOptions` fields are kept.
 *
 * The overlay (`withSavedPanels`) matches a written panel to a seeded one by exact name or by
 * `camelCase(saved name)`, so a widget created in the SDK is saved with the names its type
 * declares even when a declared name is not a data options key itself (a non-camelCase name such
 * as `break by`). That match holds while the slot's data options key is `camelCase(name)`, which
 * is what the default mapping gives — and so what every plugin gets. A type whose own mapping
 * stores a slot under an unrelated key writes a panel under that key, which matches no seeded
 * name, and the seeded declared-name panel is emitted empty beside it.
 *
 * @param inputs - The data slots the widget type declares, in declared order.
 * @param dtoType - The `type` of the DTO the snapshot belongs to.
 * @returns A function from the widget's options to the options carrying the snapshot. Pure.
 */
export function withDeclaredSlotPanels(
  inputs: readonly DataPanelInput[],
  dtoType: WidgetDto['type'],
): (options?: SpecificWidgetOptions) => SpecificWidgetOptions {
  return (options) => ({
    ...options,
    partialDtoOptions: {
      ...options?.partialDtoOptions,
      panels: inputs.map((input) => ({ name: input.name, items: [] })),
      type: dtoType,
    },
  });
}
