import type { JSONSchema7 } from 'json-schema';

import { allFieldsOf } from '@/shared/utils/all-fields-of';
import type { ChartType } from '@/types';

import type { FusionWidgetType } from '../components/widget-by-id/types';
import type { WidgetType } from '../components/widget/types';
import type { WidgetAbilities } from '../widget-identity/types';
import type { WidgetKey } from '../widget-identity/widget-key';
import type { Condition } from './condition';

/**
 * A coloring mode a data panel input offers for its items:
 *
 * - `'single'` — one color for the item.
 * - `'range'` — a color gradient over the item's values.
 * - `'condition'` — colors chosen by conditional rules on the item's values.
 *
 * New values may be added in later versions; existing values keep their meaning.
 *
 * @group Plugin System
 * @example
 * ```ts
 * import type { DataPanelInput } from '@sisense/sdk-ui';
 * import type { DataPanelColoringMode } from '@sisense/sdk-ui/sisense-internal';
 *
 * const coloringModes: DataPanelColoringMode[] = ['single', 'range'];
 * const value: DataPanelInput = { name: 'value', type: 'measure', canColor: true, coloringModes };
 * ```
 * @sisenseInternal
 */
export type DataPanelColoringMode = 'single' | 'range' | 'condition';

/**
 * An option the editor offers in the menu of an item of a data panel input:
 *
 * - `'y2Axis'` — show the item on the secondary Y axis.
 * - `'seriesType'` — choose the series type (for example line or column) of the item.
 * - `'dataBars'` — show data bars for the item's values.
 * - `'continuous'` — treat a date item as a continuous axis. For date items only.
 * - `'nullAsZero'` — treat missing values of the item as zero.
 *
 * The SDK editor offers `'seriesType'` and `'nullAsZero'` for built-in chart types only; hosts may
 * not offer them for plugins.
 *
 * This is a closed list: new values may be added in later versions; existing values keep their
 * meaning.
 *
 * @group Plugin System
 * @example
 * ```ts
 * import type { DataPanelInput } from '@sisense/sdk-ui';
 * import type { DataPanelItemCapability } from '@sisense/sdk-ui/sisense-internal';
 *
 * const itemCapabilities: DataPanelItemCapability[] = ['y2Axis', 'dataBars'];
 * const value: DataPanelInput = { name: 'value', type: 'measure', itemCapabilities };
 * ```
 * @sisenseInternal
 */
export type DataPanelItemCapability =
  | 'y2Axis'
  | 'seriesType'
  | 'dataBars'
  | 'continuous'
  | 'nullAsZero';

/**
 * Describes one data slot (input) of a custom widget's data panel.
 *
 * Each input declares which kind of data item it accepts and how many items can be dropped into it.
 * The custom visualization receives the selected items in `dataOptions`, keyed by the input name.
 *
 * The list of inputs also determines how saved widgets are read back. A saved widget stores only
 * the name and the items of each input. When a host loads the widget, it may restore the other
 * properties of an input, such as `type`, from the input at the same position in the list. As a
 * result, renaming, removing or reordering inputs breaks widgets that were already saved: their
 * items are no longer found, or they are shown with the properties of another input. Changing the
 * `type` of an input breaks them too: its saved items are still found, but they were chosen for
 * the old type and may not fit the new one.
 *
 * These changes keep saved widgets working:
 *
 * - Adding an input at the end of the list, because the existing inputs keep their positions.
 * - Raising `maxItems`, because the items of every saved widget stay within the limit.
 * - Turning on `canColor`, because widgets saved without item colors stay valid. Item colors are
 *   saved with the widget, so turning `canColor` off leaves saved colors that the data panel no
 *   longer offers to edit.
 *
 * @group Plugin System
 * @example
 * ```ts
 * import { DataPanelInput } from '@sisense/sdk-ui';
 *
 * const inputs: DataPanelInput[] = [
 *   { name: 'category', displayName: 'Category', type: 'dimension', maxItems: 1 },
 *   { name: 'value', displayName: 'Value', type: 'measure', minItems: 1 },
 * ];
 * ```
 * @beta
 */
export interface DataPanelInput {
  /**
   * The name of the input, used as the key of the input's items in `dataOptions`.
   *
   * A saved widget stores the input's items under this name, and loading the widget reads them back
   * into `dataOptions` under `camelCase(name)`. A camelCase name, for which
   * `camelCase(name) === name` (for example `breakBy` rather than `break-by`), stays the same after
   * a save and load; any other name is replaced by its camelCase form.
   *
   * Input names are unique within a widget plugin, compared by their camelCase form — the key the
   * items are saved under. Two inputs whose names share that form, such as `break by` and
   * `break-by`, share one key, and their items cannot be told apart; such a configuration is not
   * supported.
   *
   * Hosts reserve the names `filters` and `color` for their own use, so an input whose name has
   * either of them as its camelCase form (for example `Filters`) is not supported.
   *
   * Registering a plugin logs a warning for each input name that is not camelCase, is reserved, or
   * has the same camelCase form as the name of an earlier input. The warnings do not stop the
   * plugin from registering.
   *
   * @example 'category'
   */
  name: string;
  /**
   * The display name of the input, shown in the data panel.
   *
   * Do not give an input a display name equal to the `name` of another input: a host may apply
   * that input's color settings to the wrong input. Registering a plugin logs a warning for it.
   *
   * @example 'Category'
   */
  displayName?: string;
  /**
   * The type of data item the input accepts: a dimension (attribute) or a measure.
   */
  type: 'dimension' | 'measure';
  /**
   * Whether the input also accepts items of the other type than `type`.
   *
   * - `{ mixed: false }` — the items can be dimensions or measures, but all items are of one type.
   * - `{ mixed: true }` — dimensions and measures can be combined in the input.
   *
   * Hosts that do not support it accept only items of `type`.
   *
   * @example
   * ```ts
   * { mixed: true }
   * ```
   * @sisenseInternal
   */
  acceptsBoth?: { readonly mixed: boolean };
  /**
   * The minimum number of items that must be selected.
   *
   * @example 1
   */
  minItems?: number;
  /**
   * The maximum number of items that can be selected: a whole number of at least 1. Omit for no
   * limit.
   *
   * @example 5
   */
  maxItems?: number;
  /**
   * The shape of the data options key the input fills:
   *
   * - `'array'` (the default) — a list of items. For a fixed number of items, use it with
   *   `minItems` and `maxItems`, as a tuple whose element is optional (`[T?]`, the box plot's
   *   `category`), which is an empty list while the input has no items.
   * - `'single'` — at most one item, and `undefined` while the input has none.
   * - `'optional-tuple'` — an optional key holding a one-item tuple (`[T]?`, the area map's
   *   `color`): `undefined` while the input has no items, a one-item list otherwise. Declare it
   *   with `maxItems: 1`.
   *
   * @sisenseInternal
   * @example 'single'
   */
  cardinality?: 'array' | 'single' | 'optional-tuple';
  /**
   * Whether the input accepts range measures (a lower and an upper value per data point).
   *
   * @sisenseInternal
   */
  allowRange?: boolean;
  /**
   * Whether the input also accepts a fixed number instead of a measure.
   *
   * @internal
   */
  acceptsConstant?: boolean;
  /**
   * The data types of the dimension items the input accepts. Omit to accept every data type.
   *
   * @sisenseInternal
   * @example ['datetime']
   */
  dataTypes?: readonly ('datetime' | 'text' | 'numeric')[];
  /**
   * Whether the items can be sorted.
   */
  canSort?: boolean;
  /**
   * How many items of the input can be sorted at once. Omit for no limit.
   *
   * @sisenseInternal
   */
  maxSortedItems?: number;
  /**
   * Whether the items can be formatted.
   */
  canFormat?: boolean;
  /**
   * Whether the items can be colored.
   */
  canColor?: boolean;
  /**
   * The coloring modes offered for the items when `canColor` is `true`. Defaults to `['single']`.
   *
   * @sisenseInternal
   * @example ['single', 'range']
   */
  coloringModes?: readonly DataPanelColoringMode[];
  /**
   * Whether dimension items of the input can carry a color.
   *
   * Dimension colors are saved with the widget, so turning this option on keeps saved widgets
   * working, while turning it off leaves saved colors that the data panel no longer offers to edit.
   *
   * @sisenseInternal
   */
  allowDimensionColor?: boolean;
  /**
   * Whether each member of a dimension item gets its own color, listed and edited under the item
   * in the data panel (for example the categories of a pie chart).
   *
   * Hosts that do not support it do not offer member colors; the input stays a dimension input.
   *
   * Member colors are saved with the widget, so turning this option on keeps saved widgets working,
   * while turning it off leaves saved colors that the data panel no longer offers to edit.
   *
   * @sisenseInternal
   */
  canColorMembers?: boolean;
  /**
   * The options the editor offers in the menu of each item of the input.
   *
   * @sisenseInternal
   * @example ['y2Axis', 'dataBars']
   */
  itemCapabilities?: readonly DataPanelItemCapability[];
  /**
   * When the input is shown in the data panel. Omit to always show it.
   *
   * A condition the SDK cannot read (malformed, or written for a newer SDK version) never hides the
   * input: it is shown, and registering the plugin logs a warning naming the plugin and the input.
   *
   * @example
   * ```ts
   * { path: 'styleOptions.mode', equals: 'advanced' }
   * ```
   * @sisenseInternal
   */
  visibleWhen?: Condition;
  /**
   * Whether the input is filled by the host rather than by the user. The editor shows it with a
   * masked title and its items cannot be dragged.
   *
   * @sisenseInternal
   */
  autoPopulated?: boolean;
  /**
   * A description of the input, for example for an editor tooltip.
   *
   * @sisenseInternal
   */
  description?: string;
}

/**
 * A JSON Schema (draft 7) object, as plain data.
 *
 * Identical to `JSONSchema7`, so a schema the SDK returns is accepted anywhere that type is
 * expected. The SDK names the type itself because the draft version is a detail of it.
 *
 * @sisenseInternal
 */
export type JsonSchema = JSONSchema7;

/**
 * Configuration of a widget type's data panel.
 *
 * @sisenseInternal
 */
export interface DataPanelConfig {
  /** Data slots, in display order. */
  readonly inputs?: readonly DataPanelInput[];
  /**
   * Cross-slot rules: for each rule, at least one of the named inputs must have items.
   *
   * @example
   * ```ts
   * [{ anyOf: ['x', 'y'] }]
   * ```
   */
  readonly constraints?: readonly { readonly anyOf: readonly string[] }[];
  /**
   * JSON Schema of the data options that are not slots (for example a mode selector). A setting
   * can show or hide slots through their `visibleWhen`.
   *
   * Every setting a `required` array names declares a `default`: the value a new widget of the
   * type starts with. An optional setting may declare one too.
   */
  readonly settings?: JsonSchema;
  /**
   * Names of the inputs whose items drive cross-filter selection, in the order a clicked point's
   * entries are read. Names only existing inputs that can hold a dimension: an input of
   * `type: 'dimension'`, or any input with `acceptsBoth`. Measure items of a named input never
   * select. Default: every data options key whose items include a non-measure column.
   */
  readonly selection?: readonly string[];
  /**
   * How a clicked point's entries in the selection inputs become selections. Default: `'items'`,
   * every non-measure entry of every selection input.
   *
   * `'hierarchyLevel'`: the selection input holds the levels of one hierarchy, so the clicked
   * level selects and every other level is cleared. `'identifyingPath'`: a point is identified by
   * the full path of its selection inputs when it carries a measure entry, and by the deepest
   * entry of each of them when it does not. A click whose identifying entries include a
   * calculated dimension selects nothing.
   *
   * A host ignores a value it does not know and reads the widget type as `'items'`, so a later
   * version can add a mode without breaking it.
   */
  readonly selectionMode?: 'items' | 'hierarchyLevel' | 'identifyingPath';
}

/**
 * The items of each data slot of a widget, keyed by slot name, as an editor holds them before
 * they become data options. An item is whatever the slot accepts: a column, a measure column, or a
 * number for a slot with `acceptsConstant`.
 */
export type WidgetSlotItems = Readonly<Record<string, readonly unknown[]>>;

/**
 * Maps a widget type's slot items and settings to its data options and back.
 *
 * A mapping owns only its own keys: the data options keys its slots map to and the settings its
 * `settings` schema declares. `toDataOptions` returns every owned key (a cleared slot gives an
 * empty or `undefined` key, never a missing one); while the slots or settings of a draft are
 * incomplete, the values can be incomplete too. `fromDataOptions` reads only owned keys. Every other data options key (for example
 * `seriesToColorMap`) belongs to its own feature: the editor keeps it by overlaying the output of
 * `toDataOptions` on the previous data options.
 *
 * Pure functions, so they are part of the {@link WidgetBehavior}, never of the metadata.
 */
export interface WidgetDataOptionsMapping {
  /** Builds the owned data options keys from the slot items and the settings. */
  toDataOptions(input: { readonly slots: WidgetSlotItems; readonly settings: object }): object;
  /** Reads the slot items and the settings back from the owned data options keys. */
  fromDataOptions(dataOptions: object): {
    readonly slots: WidgetSlotItems;
    readonly settings: object;
  };
}

/**
 * The description of one widget type, for built-in types and plugins alike: its identity, name,
 * description, data panel, style defaults and abilities.
 *
 * Plain data without functions, so it survives `JSON.stringify`, `structuredClone` and
 * `postMessage` unchanged. Fields may be added in later versions; readers ignore fields they do not
 * know. A plugin's entry holds what its manifest declares, made plain when the plugin registers:
 * anything in its data panel configuration that is not plain data is dropped there, with a console
 * warning naming it.
 *
 * @typeParam K - Key of the widget type. Built-in types use `BuiltInWidgetKey`.
 * @example
 * ```ts
 * import { getWidgetMetadata } from '@sisense/sdk-ui/sisense-internal';
 * import type { BuiltInWidgetKey, WidgetMetadata } from '@sisense/sdk-ui/sisense-internal';
 *
 * const kpi: WidgetMetadata<BuiltInWidgetKey> | undefined = getWidgetMetadata().find(
 *   ({ fusionType }) => fusionType === 'kpi',
 * );
 * ```
 * @sisenseInternal
 */
export interface WidgetMetadata<K extends WidgetKey = WidgetKey> {
  /**
   * Key of the widget type: a built-in widget key, or `custom:<customWidgetType>` for a custom
   * widget. It identifies the type and is passed back as it is; it is not parsed. The family is
   * {@link WidgetMetadata.widgetType} and a custom type's name {@link
   * WidgetMetadata.customWidgetType}.
   */
  readonly key: K;
  /** English name of the widget type, in Title Case (for example `'Line Chart'`). */
  readonly displayName: string;
  /**
   * What the widget type shows and which data it fits, in English: plain text, one or two
   * sentences, at most 160 characters. Set for every built-in type.
   */
  readonly description?: string;
  /**
   * Widget type family, the `widgetType` of the widget's props: set for every type, `'custom'` for
   * a plugin, a `useCustomWidgets` type and the SDK's tabber.
   */
  readonly widgetType?: WidgetType;
  /** Chart type, set only when `widgetType` is `'chart'`. */
  readonly chartType?: ChartType;
  /**
   * Name of a custom widget type, the `customWidgetType` of the widget's props, without the
   * registry prefix. Set exactly when `widgetType` is `'custom'`.
   */
  readonly customWidgetType?: string;
  /** Canonical `type` of the widget in a dashboard. Absent for types that have none. */
  readonly fusionType?: FusionWidgetType;
  /** Other dashboard widget `type` values read as this widget type. */
  readonly fusionTypeAliases?: readonly FusionWidgetType[];
  /** Data slots the widget type accepts. Absent for types without a data panel. */
  readonly dataPanel?: {
    /** Configuration of the data panel. */
    readonly config?: DataPanelConfig;
  };
  /** Style options of the widget type. */
  readonly styleOptions?: {
    /**
     * Style options a new widget of the type starts with, also applied when a widget switches to
     * the type. Holds only the type's own defaults, not a complete style.
     */
    readonly defaults?: object;
  };
  /** Abilities of the widget type, always complete. */
  readonly abilities: WidgetAbilities;
  /**
   * The shape the loading skeleton sketches while a widget of the type loads. Omitted means
   * `'generic'`: types that draw their own loader (the filter widget) or never load data (the text
   * widget) leave it out, as plugins do.
   */
  readonly loadingSkeleton?: VisualizationSkeletonVariant;
}

/**
 * The pure behaviour of a widget type, React-free and declared in its manifest. It holds functions,
 * so it is part of the definition, never of the {@link WidgetMetadata}.
 */
export interface WidgetBehavior {
  /**
   * How the slot items and settings become data options and back. Omit for the default: the
   * items of slot `name` go to `dataOptions[camelCase(name)]` and each declared setting to the key
   * of the same name (see `slotDataOptionsMapping`). Read only by consumers that turn panels into
   * props, such as an editor.
   */
  readonly dataOptionsMapping?: WidgetDataOptionsMapping;
}

/** Every field of {@link WidgetMetadata}, checked complete. */
export const METADATA_FIELDS = allFieldsOf<WidgetMetadata>()([
  'key',
  'displayName',
  'description',
  'widgetType',
  'chartType',
  'customWidgetType',
  'fusionType',
  'fusionTypeAliases',
  'dataPanel',
  'styleOptions',
  'abilities',
  'loadingSkeleton',
]);

/** Fields getWidgetMetadata drops; derived from WidgetBehavior. */
export const BEHAVIOR_FIELDS = allFieldsOf<WidgetBehavior>()(['dataOptionsMapping']);

/**
 * The shape the loading skeleton of a visualization sketches. Matches the widget loading skeletons
 * of Sisense dashboards, names included, so a visualization looks the same while it loads in both.
 * @sisenseInternal
 */
export type VisualizationSkeletonVariant =
  | 'kpi'
  | 'kpicard'
  | 'columns'
  | 'bars'
  | 'line'
  | 'area'
  | 'scatter'
  | 'boxplot'
  | 'pie'
  | 'polar'
  | 'sunburst'
  | 'funnel'
  | 'sankey'
  | 'treemap'
  | 'calendar'
  | 'table'
  | 'pivot'
  | 'areamap'
  | 'scattermap'
  | 'narrative'
  | 'generic';
