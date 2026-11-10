import type { BuiltInWidgetKey } from '../../widget-identity/types';
import type { DataPanelInput } from '../../widget-metadata/types';

/**
 * Append-only record of every built-in widget type's data slots: `[name, type]` in slot order.
 *
 * A built-in type lists its slots in the order of its Fusion data panel, which is also the
 * editor's display order. The list is kept stable: each type's current slot list must start with
 * this list, so a slot is never renamed, removed, inserted or reordered, and its `type` never
 * changes. To add a slot, append it here and to the manifest.
 * Never edit or delete an entry; `vitest -u` does not touch this file.
 */
export const SLOT_HISTORY: Readonly<
  Record<BuiltInWidgetKey, readonly (readonly [string, DataPanelInput['type']])[]>
> = {
  line: [
    ['category', 'dimension'],
    ['value', 'measure'],
    ['breakBy', 'dimension'],
  ],
  area: [
    ['category', 'dimension'],
    ['value', 'measure'],
    ['breakBy', 'dimension'],
  ],
  bar: [
    ['category', 'dimension'],
    ['value', 'measure'],
    ['breakBy', 'dimension'],
  ],
  column: [
    ['category', 'dimension'],
    ['value', 'measure'],
    ['breakBy', 'dimension'],
  ],
  polar: [
    ['category', 'dimension'],
    ['value', 'measure'],
    ['breakBy', 'dimension'],
  ],
  streamgraph: [
    ['category', 'dimension'],
    ['value', 'measure'],
    ['breakBy', 'dimension'],
  ],
  pie: [
    ['category', 'dimension'],
    ['value', 'measure'],
  ],
  funnel: [
    ['category', 'dimension'],
    ['value', 'measure'],
  ],
  treemap: [
    ['category', 'dimension'],
    ['value', 'measure'],
  ],
  sunburst: [
    ['category', 'dimension'],
    ['value', 'measure'],
  ],
  sankey: [
    ['category', 'dimension'],
    ['value', 'measure'],
  ],
  scatter: [
    ['x', 'dimension'],
    ['y', 'measure'],
    ['breakByPoint', 'dimension'],
    ['breakByColor', 'dimension'],
    ['size', 'measure'],
  ],
  indicator: [
    ['value', 'measure'],
    ['secondary', 'measure'],
    ['min', 'measure'],
    ['max', 'measure'],
  ],
  kpi: [
    ['value', 'measure'],
    ['category', 'dimension'],
    ['target', 'measure'],
    ['comparisonValue', 'measure'],
  ],
  boxplot: [
    ['category', 'dimension'],
    ['value', 'dimension'],
  ],
  scattermap: [
    ['geo', 'dimension'],
    ['colorBy', 'measure'],
    ['size', 'measure'],
    ['details', 'dimension'],
  ],
  areamap: [
    ['geo', 'dimension'],
    ['color', 'measure'],
  ],
  'calendar-heatmap': [
    ['date', 'dimension'],
    ['value', 'measure'],
  ],
  arearange: [
    ['category', 'dimension'],
    ['value', 'measure'],
    ['breakBy', 'dimension'],
  ],
  table: [['columns', 'dimension']],
  pivot: [
    ['rows', 'dimension'],
    ['values', 'measure'],
    ['columns', 'dimension'],
  ],
  text: [],
  narrative: [],
  filter: [],
};
