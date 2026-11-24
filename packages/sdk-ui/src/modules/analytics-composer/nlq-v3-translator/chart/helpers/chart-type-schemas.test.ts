import { getWidgetMetadata } from '@/domains/widgets/built-in-widgets/get-widget-metadata';

import {
  chartTypeAxesMetadata,
  getChartTypeMetadata,
  isValidDataOptionsKey,
  sharedAxisTypes,
  validDataOptionsKeys,
} from './chart-type-schemas';

const METADATA = getWidgetMetadata();

/**
 * The hand-written table this file replaced, as it stood before the projection (commit of the
 * 2.40.0 release). The tests below pin the projection against it, so a drift between the tables
 * and the real chart types shows up as an explicit, reviewed difference.
 */
const PREVIOUS_CHART_TYPE_AXES_METADATA: Record<
  string,
  { validAxes: string[]; requiredAxes: string[] }
> = {
  line: {
    validAxes: ['category', 'value', 'breakBy', 'seriesToColorMap'],
    requiredAxes: ['category', 'value'],
  },
  area: {
    validAxes: ['category', 'value', 'breakBy', 'seriesToColorMap'],
    requiredAxes: ['category', 'value'],
  },
  bar: {
    validAxes: ['category', 'value', 'breakBy', 'seriesToColorMap'],
    requiredAxes: ['category', 'value'],
  },
  column: {
    validAxes: ['category', 'value', 'breakBy', 'seriesToColorMap'],
    requiredAxes: ['category', 'value'],
  },
  streamgraph: {
    validAxes: ['category', 'value', 'breakBy', 'seriesToColorMap'],
    requiredAxes: ['category', 'value'],
  },
  polar: {
    validAxes: ['category', 'value', 'breakBy', 'seriesToColorMap'],
    requiredAxes: ['category', 'value'],
  },
  pie: {
    validAxes: ['category', 'value', 'seriesToColorMap'],
    requiredAxes: ['category', 'value'],
  },
  funnel: {
    validAxes: ['category', 'value', 'seriesToColorMap'],
    requiredAxes: ['category', 'value'],
  },
  treemap: {
    validAxes: ['category', 'value', 'seriesToColorMap'],
    requiredAxes: ['category', 'value'],
  },
  sunburst: {
    validAxes: ['category', 'value', 'seriesToColorMap'],
    requiredAxes: ['category', 'value'],
  },
  scatter: {
    validAxes: ['x', 'y', 'breakByPoint', 'breakByColor', 'size', 'seriesToColorMap'],
    requiredAxes: [],
  },
  table: { validAxes: ['columns'], requiredAxes: ['columns'] },
  indicator: { validAxes: ['value', 'secondary', 'min', 'max'], requiredAxes: [] },
  boxplot: { validAxes: ['category', 'value', 'boxType', 'outliers'], requiredAxes: ['value'] },
  areamap: { validAxes: ['geo', 'color'], requiredAxes: ['geo'] },
  scattermap: { validAxes: ['geo', 'size', 'colorBy', 'details'], requiredAxes: ['geo'] },
  'calendar-heatmap': { validAxes: ['date', 'value'], requiredAxes: ['date', 'value'] },
  arearange: {
    validAxes: ['category', 'value', 'breakBy', 'seriesToColorMap'],
    requiredAxes: ['category', 'value'],
  },
  kpi: { validAxes: ['value', 'category', 'valueMode', 'comparison'], requiredAxes: ['value'] },
  sankey: {
    validAxes: ['category', 'value', 'seriesToColorMap'],
    requiredAxes: ['category', 'value'],
  },
};

/**
 * The reviewed corrections of the hand-written table: the keys it missed, per chart type. Nothing
 * is dropped from it; every key it listed is still accepted.
 *
 * - `boxplot.outliersEnabled`: the box plot's own setting, which the table left out while it
 *   listed `outliers`, a key of the precomputed box plot data options that has no slot.
 */
const CORRECTIONS: Record<string, readonly string[]> = {
  boxplot: ['outliersEnabled'],
};

const sorted = (keys: Iterable<string>) => [...keys].sort();

describe('chartTypeAxesMetadata', () => {
  const projected = chartTypeAxesMetadata(METADATA);

  it('covers exactly the chart types of the previous hand-written table', () => {
    expect(sorted(Object.keys(projected))).toEqual(
      sorted(Object.keys(PREVIOUS_CHART_TYPE_AXES_METADATA)),
    );
  });

  it.each(Object.keys(PREVIOUS_CHART_TYPE_AXES_METADATA))(
    'projects the valid axes of %s, with the listed corrections',
    (chartType) => {
      const expected = sorted([
        ...PREVIOUS_CHART_TYPE_AXES_METADATA[chartType].validAxes,
        ...(CORRECTIONS[chartType] ?? []),
      ]);
      expect(sorted(projected[chartType].validAxes)).toEqual(expected);
    },
  );

  it.each(Object.keys(PREVIOUS_CHART_TYPE_AXES_METADATA))(
    'projects the required axes of %s unchanged',
    (chartType) => {
      expect(sorted(projected[chartType].requiredAxes)).toEqual(
        sorted(PREVIOUS_CHART_TYPE_AXES_METADATA[chartType].requiredAxes),
      );
    },
  );

  it('projects the single-value axes from the slot cardinality', () => {
    expect(sorted(projected.scatter.singleValueAxes)).toEqual([
      'breakByColor',
      'breakByPoint',
      'size',
      'x',
      'y',
    ]);
    expect(sorted(projected.sankey.singleValueAxes)).toEqual(['value']);
    expect(sorted(projected.kpi.singleValueAxes)).toEqual(['category', 'value']);
    expect(sorted(projected['calendar-heatmap'].singleValueAxes)).toEqual(['date', 'value']);
    // A cartesian chart holds lists only.
    expect(sorted(projected.line.singleValueAxes)).toEqual([]);
  });

  it('projects the optional list axes, without the one-item tuples', () => {
    expect(sorted(projected.line.emptyListAxes)).toEqual(['breakBy']);
    expect(sorted(projected.boxplot.emptyListAxes)).toEqual(['category']);
    expect(sorted(projected.indicator.emptyListAxes)).toEqual(['max', 'min', 'secondary', 'value']);
    // `AreamapChartDataOptions.color` is an `'optional-tuple'` key, so it is never filled.
    expect(sorted(projected.areamap.emptyListAxes)).toEqual([]);
    // Every scatter axis holds one value.
    expect(sorted(projected.scatter.emptyListAxes)).toEqual([]);
  });

  it('derives seriesToColorMap from canColorMembers, for the same chart types as before', () => {
    const accepting = Object.keys(projected).filter((chartType) =>
      projected[chartType].validAxes.has('seriesToColorMap'),
    );

    // Derived, never listed: a slot of the type offers member colors.
    const declaringMemberColors = METADATA.filter(({ dataPanel }) =>
      (dataPanel?.config?.inputs ?? []).some((slot) => slot.canColorMembers),
    ).map(({ chartType }) => chartType as string);
    expect(sorted(accepting)).toEqual(sorted(declaringMemberColors));

    // The same 13 chart types the hand-written table listed it for.
    expect(sorted(accepting)).toEqual(
      sorted(
        Object.keys(PREVIOUS_CHART_TYPE_AXES_METADATA).filter((chartType) =>
          PREVIOUS_CHART_TYPE_AXES_METADATA[chartType].validAxes.includes('seriesToColorMap'),
        ),
      ),
    );
    expect(accepting).toHaveLength(13);
    ['table', 'indicator', 'boxplot', 'areamap', 'scattermap', 'calendar-heatmap', 'kpi'].forEach(
      (chartType) => expect(projected[chartType].validAxes.has('seriesToColorMap')).toBe(false),
    );
  });

  it('returns the same tables for the same metadata view', () => {
    expect(chartTypeAxesMetadata(METADATA)).toBe(projected);
  });

  it('projects only the chart widget types', () => {
    expect(Object.keys(projected)).not.toContain('pivot');
    expect(Object.keys(projected)).not.toContain('text');
  });
});

describe('getChartTypeMetadata', () => {
  it('returns the axes of a chart type the metadata declares', () => {
    expect(getChartTypeMetadata('areamap', METADATA)?.requiredAxes).toEqual(['geo']);
  });

  it('returns undefined for a chart type the metadata does not declare', () => {
    expect(getChartTypeMetadata('unknown-chart', METADATA)).toBeUndefined();
  });

  it('reads only the metadata it is given', () => {
    const onlyAreamap = METADATA.filter(({ chartType }) => chartType === 'areamap');
    expect(getChartTypeMetadata('line', onlyAreamap)).toBeUndefined();
    expect(getChartTypeMetadata('areamap', onlyAreamap)?.requiredAxes).toEqual(['geo']);
  });
});

describe('validDataOptionsKeys', () => {
  it('is the union of the keys of every chart type', () => {
    const keys = validDataOptionsKeys(METADATA);
    const union = new Set(
      Object.values(chartTypeAxesMetadata(METADATA)).flatMap((axes) => [...axes.validAxes]),
    );
    expect(sorted(keys)).toEqual(sorted([...union]));
  });

  it('holds every key the previous hand-written set held, except the pivot-only keys', () => {
    const keys = validDataOptionsKeys(METADATA);
    const previous = [
      'category',
      'value',
      'breakBy',
      'breakByPoint',
      'x',
      'y',
      'breakByColor',
      'size',
      'boxType',
      'outliers',
      'geo',
      'colorBy',
      'details',
      'color',
      'date',
      'columns',
      'secondary',
      'min',
      'max',
      'seriesToColorMap',
      'valueMode',
      'comparison',
    ];
    previous.forEach((key) => expect(keys.has(key)).toBe(true));
    // `rows` and `values` are pivot table keys: no chart type accepts them, and the chart
    // translator rejected them per chart type already.
    expect(keys.has('rows')).toBe(false);
    expect(keys.has('values')).toBe(false);
  });

  it('answers isValidDataOptionsKey from the metadata it is given', () => {
    expect(isValidDataOptionsKey('breakBy', METADATA)).toBe(true);
    expect(isValidDataOptionsKey('nonsense', METADATA)).toBe(false);
    expect(isValidDataOptionsKey('breakBy', [])).toBe(false);
  });
});

/**
 * The hand-written name sets the item types replaced, as they stood before the projection: one
 * pair of sets for every chart type, plus two per-chart-type overrides in the detection itself
 * (`boxplot.value` and `calendar-heatmap.date` were dimensions).
 */
const PREVIOUS_DIMENSION_AXES = [
  'category',
  'breakBy',
  'breakByPoint',
  'rows',
  'geo',
  'details',
  'date',
];
const PREVIOUS_MEASURE_AXES = [
  'value',
  'size',
  'colorBy',
  'boxType',
  'outliers',
  'values',
  'secondary',
  'min',
  'max',
  'color',
];

describe('axis item types', () => {
  const projected = chartTypeAxesMetadata(METADATA);

  it('takes the item type of a key from the slot of the chart type', () => {
    expect(projected.line.axisTypes).toEqual({
      category: 'dimension',
      value: 'measure',
      breakBy: 'dimension',
    });
    expect(projected.areamap.axisTypes).toEqual({ geo: 'dimension', color: 'measure' });
  });

  it('expresses the two per-chart-type overrides through the slots', () => {
    // A numeric attribute, not a measure: the box plot's own slot says so.
    expect(projected.boxplot.axisTypes.value).toBe('dimension');
    expect(projected.indicator.axisTypes.value).toBe('measure');
    expect(projected['calendar-heatmap'].axisTypes.date).toBe('dimension');
  });

  it('leaves out the keys whose slot accepts items of either type', () => {
    ['x', 'y', 'breakByColor'].forEach((key) =>
      expect(projected.scatter.axisTypes[key]).toBeUndefined(),
    );
    expect(projected.table.axisTypes.columns).toBeUndefined();
    expect(projected.scattermap.axisTypes.details).toBeUndefined();
  });

  it('leaves out the settings and the feature state no slot describes', () => {
    expect(projected.boxplot.axisTypes.boxType).toBeUndefined();
    expect(projected.boxplot.axisTypes.outliersEnabled).toBeUndefined();
    expect(projected.kpi.axisTypes.valueMode).toBeUndefined();
    expect(projected.line.axisTypes.seriesToColorMap).toBeUndefined();
  });

  it('keeps the key of the precomputed box plot shape a measure', () => {
    expect(projected.boxplot.axisTypes.outliers).toBe('measure');
  });
});

describe('sharedAxisTypes', () => {
  const shared = sharedAxisTypes(METADATA);

  it('answers every key of the previous dimension set the same way, except the mixed one', () => {
    PREVIOUS_DIMENSION_AXES.filter((key) => key !== 'details').forEach((key) =>
      expect(shared[key]).toBe('dimension'),
    );
    // The scatter map's `details` slot accepts a dimension or a measure, so its content decides.
    expect(shared.details).toBeUndefined();
  });

  it('answers every key of the previous measure set the same way, except the two it should not hold', () => {
    PREVIOUS_MEASURE_AXES.filter((key) => key !== 'value' && key !== 'boxType').forEach((key) =>
      expect(shared[key]).toBe('measure'),
    );
    // `value` is a measure everywhere but the box plot, where it is a numeric attribute, so it
    // has no answer without a chart type; `boxType` is a setting, not an axis.
    expect(shared.value).toBeUndefined();
    expect(shared.boxType).toBeUndefined();
  });

  it('answers the pivot keys, which no chart type holds', () => {
    expect(shared.rows).toBe('dimension');
    expect(shared.values).toBe('measure');
    // The table fills `columns` with items of either type and the pivot with dimensions.
    expect(shared.columns).toBeUndefined();
  });

  it('returns the same table for the same metadata view, and reads only what it is given', () => {
    expect(sharedAxisTypes(METADATA)).toBe(shared);
    expect(sharedAxisTypes(METADATA.filter(({ key }) => key === 'boxplot')).value).toBe(
      'dimension',
    );
  });
});

describe('cross-slot rules', () => {
  const projected = chartTypeAxesMetadata(METADATA);

  it('projects the rules of the chart types that state one, in their data options keys', () => {
    expect(projected.scatter.anyOfAxes).toEqual([['x', 'y']]);
    expect(projected.indicator.anyOfAxes).toEqual([['value', 'secondary', 'min', 'max']]);
  });

  it('leaves the other chart types without a rule', () => {
    Object.entries(projected)
      .filter(([chartType]) => chartType !== 'scatter' && chartType !== 'indicator')
      .forEach(([, axes]) => expect(axes.anyOfAxes).toEqual([]));
  });
});
