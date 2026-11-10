import type { Condition } from './condition';
import type { DataPanelInput } from './types';

/**
 * Declares a list of data slots. Pure: returns its argument. Call it with an `as const` list so
 * the slot names keep their literal types (type tests compare them with the keys of the matching
 * data options type).
 *
 * A slot list is a persistence format: slots are only appended, never renamed, removed or
 * reordered, and a slot's `type` never changes (see `DataPanelInput`).
 *
 * @param slots - The data slots, in display order.
 * @returns The same list.
 */
export const defineSlots = <T extends readonly DataPanelInput[]>(slots: T): T => slots;

/**
 * A `visibleWhen` condition that is never true: `any` of no conditions. For a legacy slot that
 * stays in the list only to keep the positions of the slots after it.
 */
export const NEVER_VISIBLE = { any: [] } as const satisfies Condition;

/**
 * Data slots of the line, area, bar and column charts (`CartesianChartDataOptions`). Limits and
 * colouring follow the Fusion cartesian data panel.
 */
export const CARTESIAN_SLOTS = defineSlots([
  {
    name: 'category',
    type: 'dimension',
    minItems: 1,
    maxItems: 2,
    canSort: true,
    itemCapabilities: ['continuous'],
  },
  {
    name: 'value',
    type: 'measure',
    minItems: 1,
    maxItems: 50,
    canSort: true,
    // Fusion sorts by one value at most.
    maxSortedItems: 1,
    canFormat: true,
    canColor: true,
    coloringModes: ['single', 'range', 'condition'],
    itemCapabilities: ['y2Axis', 'seriesType', 'nullAsZero'],
  },
  { name: 'breakBy', type: 'dimension', maxItems: 1, canColorMembers: true },
] as const);

/** The `value` slot of the pie and funnel charts. */
const PIE_FUNNEL_VALUE = {
  name: 'value',
  type: 'measure',
  minItems: 1,
  canFormat: true,
  canColor: true,
  coloringModes: ['single'],
} as const satisfies DataPanelInput;

/** The `category` slot of the pie and funnel charts, without its visibility. */
const PIE_FUNNEL_CATEGORY = {
  name: 'category',
  type: 'dimension',
  minItems: 1,
  maxItems: 1,
  canSort: true,
  canColorMembers: true,
} as const satisfies DataPanelInput;

/**
 * Data slots of the pie chart (`CategoricalChartDataOptions`). Limits, sorting, colouring and
 * visibility follow the Fusion pie data panel: the category is shown while it has an item or there
 * are fewer than two values.
 */
export const PIE_SLOTS = defineSlots([
  {
    ...PIE_FUNNEL_CATEGORY,
    visibleWhen: {
      any: [{ slot: 'category', minItems: 1 }, { not: { slot: 'value', minItems: 2 } }],
    },
  },
  { ...PIE_FUNNEL_VALUE, canSort: true },
] as const);

/**
 * Data slots of the funnel chart (`CategoricalChartDataOptions`). Limits, colouring and visibility
 * follow the Fusion funnel data panel: the category is shown while there is at most one value.
 */
export const FUNNEL_SLOTS = defineSlots([
  { ...PIE_FUNNEL_CATEGORY, visibleWhen: { not: { slot: 'value', minItems: 2 } } },
  PIE_FUNNEL_VALUE,
] as const);
