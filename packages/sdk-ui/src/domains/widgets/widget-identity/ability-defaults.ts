import { DEFAULT_CHART_SIZE } from '@/shared/components/dynamic-size-container/default-sizes';

import type { WidgetAbilities, WidgetInteraction } from './types';

/**
 * Every value of {@link WidgetAbilities.data}, for validating untrusted input.
 */
export const WIDGET_DATA_KINDS = Object.freeze([
  'none',
  'members',
  'query',
] as const satisfies readonly WidgetAbilities['data'][]);

/**
 * Every {@link WidgetInteraction}, for validating untrusted input.
 */
export const WIDGET_INTERACTIONS = Object.freeze([
  'widgetClick',
  'dataPointClick',
  'dataPointContextMenu',
  'dataPointsSelect',
] as const satisfies readonly WidgetInteraction[]);

/**
 * Overrides of a base {@link WidgetAbilities} value. `layout` is merged field by field.
 */
export type WidgetAbilityOverrides = Partial<Omit<WidgetAbilities, 'layout'>> & {
  readonly layout?: Partial<WidgetAbilities['layout']>;
};

/**
 * Returns a deep-frozen copy of an abilities value.
 *
 * @param abilities - The abilities to freeze.
 * @returns The frozen copy.
 */
export const freezeAbilities = (abilities: WidgetAbilities): WidgetAbilities =>
  Object.freeze({
    ...abilities,
    interactions: Object.freeze([...abilities.interactions]),
    layout: Object.freeze({
      ...abilities.layout,
      defaultSize: Object.freeze({ ...abilities.layout.defaultSize }),
    }),
  });

/**
 * Applies overrides to a base abilities value. Pure: returns a new, frozen value.
 *
 * @param base - The abilities to start from.
 * @param overrides - The fields that differ from `base`.
 * @returns The merged abilities.
 */
export const withAbilityOverrides = (
  base: WidgetAbilities,
  overrides: WidgetAbilityOverrides,
): WidgetAbilities =>
  freezeAbilities({
    ...base,
    ...overrides,
    layout: { ...base.layout, ...overrides.layout },
  });

/**
 * The data-point events of query-driven visualizations.
 */
export const DATA_POINT_INTERACTIONS = Object.freeze([
  'dataPointClick',
  'dataPointContextMenu',
  'dataPointsSelect',
] as const satisfies readonly WidgetInteraction[]);

/**
 * Family default of the built-in chart types: a query, the data-point events of the shared chart
 * renderers, highlights, duplicable, an editable title, the chart-table toggle, and the default
 * chart size.
 */
export const CHART_ABILITIES: WidgetAbilities = freezeAbilities({
  data: 'query',
  interactions: DATA_POINT_INTERACTIONS,
  highlights: true,
  drilldown: false,
  duplicable: true,
  editableTitle: true,
  tableView: true,
  layout: { autoHeight: false, defaultSize: DEFAULT_CHART_SIZE },
});

/**
 * Family default of the chart types that accept drilled data options: cartesian (including
 * polar), categorical, scatter, boxplot, range and sankey charts, the chart types
 * `isDrilldownApplicableToChart` supports.
 */
export const DRILLABLE_CHART_ABILITIES: WidgetAbilities = withAbilityOverrides(CHART_ABILITIES, {
  drilldown: true,
});

/**
 * The events of chart types whose renderer emits only `dataPointClick` (indicator and the maps).
 */
export const CLICK_ONLY_INTERACTIONS: WidgetAbilities['interactions'] = Object.freeze([
  'dataPointClick',
] as const satisfies readonly WidgetInteraction[]);

/**
 * Family default of the non-chart widget types that run no query: no events, no highlights, and
 * the default chart size (layouts size them as charts).
 */
export const NO_QUERY_ABILITIES: WidgetAbilities = withAbilityOverrides(CHART_ABILITIES, {
  data: 'none',
  interactions: [],
  highlights: false,
  // No query result to show as a table.
  tableView: false,
});

/**
 * Abilities of a widget type the SDK does not know: an unregistered plugin (or one resolved with no
 * registry), or props from untyped callers (JavaScript, Angular, Vue) with no widget type or with a
 * chart type that has no manifest, such as the analytics composer's `'image'`. Such a widget renders
 * only an error, so it offers nothing: every yes/no is false. It
 * keeps `data: 'query'` because it carries its own data options and data source, so the dashboard
 * must not assign its own; and the default chart size.
 */
export const UNKNOWN_WIDGET_ABILITIES: WidgetAbilities = freezeAbilities({
  data: 'query',
  interactions: [],
  highlights: false,
  drilldown: false,
  duplicable: false,
  editableTitle: false,
  tableView: false,
  layout: { autoHeight: false, defaultSize: DEFAULT_CHART_SIZE },
});

/**
 * Abilities every registered widget plugin gets unless its manifest declares otherwise.
 */
export const PLUGIN_ABILITY_DEFAULTS: WidgetAbilities = freezeAbilities({
  data: 'query',
  interactions: DATA_POINT_INTERACTIONS,
  highlights: true,
  drilldown: false,
  duplicable: true,
  editableTitle: true,
  tableView: false,
  layout: { autoHeight: false, defaultSize: DEFAULT_CHART_SIZE },
});
