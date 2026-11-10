/**
 * Fixtures of the Fusion KPI and sankey data panels as Fusion declares them by hand today (as of
 * 2026-10-07), transcribed for the parity test: the SDK slots of these two types must describe
 * the same panels, so Fusion can build those panels from the SDK metadata instead.
 *
 * Per panel: the panel `type` Fusion's data panel builder emits (the input `type` verbatim), the
 * panel title, `maxItems` (omitted for no limit), the colouring types offered when items can be
 * coloured, `allowDimensionColor`, and the subtypes the panel is visible for.
 */

/** The KPI widget subtypes Fusion stores, in its own order. */
export const FUSION_KPI_SUBTYPES = [
  'kpi/standard',
  'kpi/goal',
  'kpi/trend',
  'kpi/previous-period',
  'kpi/value',
] as const;

export type FusionKpiSubtype = (typeof FUSION_KPI_SUBTYPES)[number];

/**
 * The SDK comparison type each Fusion KPI subtype stands for; `kpi/standard` has none. An oracle
 * independent of the widget translator's own table, which the tests check against it.
 */
export const FUSION_KPI_SUBTYPE_COMPARISON_TYPES: Readonly<
  Record<FusionKpiSubtype, 'previous-period' | 'delta' | 'target' | 'value' | undefined>
> = {
  'kpi/standard': undefined,
  'kpi/goal': 'target',
  'kpi/trend': 'delta',
  'kpi/previous-period': 'previous-period',
  'kpi/value': 'value',
};

export type FusionPanelFixture = {
  readonly name: string;
  readonly type: 'measure' | 'dimension' | 'series';
  readonly title?: string;
  readonly maxItems?: number;
  readonly colorTypes?: readonly ('color' | 'range' | 'condition')[];
  readonly allowDimensionColor?: boolean;
  /** Subtypes the panel is shown for; `'always'` when its visibility does not depend on one. */
  readonly visibleFor: 'always' | readonly FusionKpiSubtype[];
};

/** The Fusion KPI data panel. */
export const FUSION_KPI_PANELS: readonly FusionPanelFixture[] = [
  {
    name: 'value',
    type: 'measure',
    title: 'Value',
    maxItems: 1,
    colorTypes: ['color', 'condition'],
    visibleFor: 'always',
  },
  {
    name: 'category',
    type: 'dimension',
    title: 'Category (Sparkline)',
    maxItems: 1,
    colorTypes: ['color'],
    allowDimensionColor: true,
    visibleFor: 'always',
  },
  { name: 'target', type: 'measure', maxItems: 1, visibleFor: [] },
  {
    name: 'comparisonValue',
    type: 'measure',
    maxItems: 1,
    visibleFor: ['kpi/goal', 'kpi/trend', 'kpi/value'],
  },
];

/** The Fusion sankey data panel. */
export const FUSION_SANKEY_PANELS: readonly FusionPanelFixture[] = [
  { name: 'category', type: 'series', title: 'Nodes', colorTypes: ['color'], visibleFor: 'always' },
  { name: 'value', type: 'measure', title: 'Value', maxItems: 1, visibleFor: 'always' },
];

/**
 * The selection of the Fusion KPI data panel: Fusion's data panel builder defaults to every
 * dimension panel, and the KPI declares none of its own.
 */
export const FUSION_KPI_SELECTION: readonly string[] = ['category'];

/**
 * Deliberate differences of the SDK KPI slots from the Fusion KPI data panel, each with the value
 * the SDK declares instead.
 */
export const SDK_KPI_DELIBERATE_DIFFERENCES: { readonly selection: readonly string[] } = {
  /**
   * The SDK KPI emits no selections, the same fact as its `highlights: false` ability: dashboard
   * selections always filter a KPI.
   */
  selection: [],
};
