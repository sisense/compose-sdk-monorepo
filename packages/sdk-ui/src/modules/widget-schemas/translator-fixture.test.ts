import { createAttribute, measureFactory } from '@sisense/sdk-data';
import Ajv from 'ajv';

import { getWidgetMetadata } from '@/domains/widgets/built-in-widgets/get-widget-metadata';
import type { WidgetMetadata } from '@/domains/widgets/widget-metadata/types';
import { translateChartToJSON } from '@/modules/analytics-composer/nlq-v3-translator/chart/translate-chart-to-json';
import { translatePivotTableToJSON } from '@/modules/analytics-composer/nlq-v3-translator/pivot-table/translate-pivot-table-to-json';

import { getDataOptionsJsonSchema } from './data-options-schema';
import { KEYS_WITH_DATA_OPTIONS } from './data-options-types';
import type { DataOptionsOf } from './data-options-types';

/**
 * Runs a fixture of every built-in widget type that has data slots through the SDK translator
 * (`*DataOptions` → chart JSON) and validates the result against the type's composed data options
 * schema. The schema therefore describes what the translator really writes, not what it is meant
 * to write.
 */

/** The metadata of one built-in widget type; throws naming the key when there is none. */
const metadataOf = (key: string): WidgetMetadata => {
  const metadata = getWidgetMetadata().find((widget) => widget.key === key);
  if (!metadata) throw new Error(`no built-in widget metadata for '${key}'`);
  return metadata;
};

const dimension = (table: string, column: string, type = 'text') =>
  createAttribute({
    name: column,
    type: type === 'numeric' ? 'numeric-attribute' : 'text-attribute',
    expression: `[${table}.${column}]`,
  });

const category = dimension('Commerce', 'Gender');
const date = dimension('Commerce', 'Date');
const numericColumn = dimension('Commerce', 'Cost', 'numeric');
const country = dimension('Country', 'Country');
const revenue = measureFactory.sum(dimension('Commerce', 'Revenue', 'numeric'), 'Total Revenue');
const cost = measureFactory.sum(numericColumn, 'Total Cost');

/** One minimal-but-valid data options fixture per type, filling every required slot. */
const FIXTURES: { [K in keyof DataOptionsOf]: DataOptionsOf[K] } = {
  line: { category: [date], value: [revenue], breakBy: [category] },
  area: { category: [date], value: [revenue], breakBy: [] },
  bar: { category: [category], value: [revenue], breakBy: [] },
  column: { category: [category], value: [revenue], breakBy: [] },
  polar: { category: [category], value: [revenue], breakBy: [] },
  streamgraph: { category: [date], value: [revenue], breakBy: [category] },
  pie: { category: [category], value: [revenue] },
  funnel: { category: [category], value: [revenue] },
  treemap: { category: [category], value: [revenue] },
  sunburst: { category: [category], value: [revenue] },
  sankey: { category: [category, date], value: revenue },
  scatter: { x: category, y: revenue, breakByPoint: date, breakByColor: category, size: cost },
  indicator: { value: [revenue], secondary: [cost], min: [], max: [] },
  kpi: { value: revenue, category: date, comparison: { type: 'delta', value: cost } },
  boxplot: { category: [category], value: [numericColumn], boxType: 'iqr' },
  scattermap: { geo: [country], colorBy: revenue, size: cost, details: category },
  areamap: { geo: [country], color: [revenue] },
  'calendar-heatmap': { date, value: revenue },
  // A plain measure, which the range chart also accepts: a range measure column (an upper and a
  // lower bound per point) has no item JSON today, which the test below records.
  arearange: { category: [date], value: [{ column: revenue }], breakBy: [] },
  table: { columns: [category, revenue] },
  pivot: { rows: [category], columns: [date], values: [revenue], grandTotals: { rows: true } },
};

/** The chart JSON the translator writes for one type's fixture. */
const toChartJson = (key: keyof DataOptionsOf): unknown => {
  const dataOptions = FIXTURES[key];
  const result =
    key === 'pivot'
      ? translatePivotTableToJSON({ dataOptions: FIXTURES.pivot })
      : translateChartToJSON({
          chartType: metadataOf(key).chartType,
          dataOptions,
        } as Parameters<typeof translateChartToJSON>[0]);
  if (!result.success) {
    throw new Error(`translating the ${key} fixture: ${JSON.stringify(result.errors)}`);
  }
  return result.data.dataOptions;
};

const ajv = new Ajv({ strict: false, allErrors: true });

const validateAgainstSchema = (key: keyof DataOptionsOf, dataOptions: unknown): string[] => {
  const validate = ajv.compile(getDataOptionsJsonSchema(metadataOf(key)));
  return validate(dataOptions)
    ? []
    : (validate.errors ?? []).map((error) => `${error.instancePath} ${error.message}`);
};

describe('the data options schema accepts what the translator writes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it.each(KEYS_WITH_DATA_OPTIONS)('%s', (key) => {
    expect(validateAgainstSchema(key, toChartJson(key))).toEqual([]);
  });

  it('records that a range measure column has no chart JSON today', () => {
    const result = translateChartToJSON({
      chartType: 'arearange',
      dataOptions: {
        category: [date],
        value: [{ title: 'Range', upperBound: revenue, lowerBound: cost }],
        breakBy: [],
      },
    });
    // The translator's measure item JSON has no shape for a lower and an upper bound, so the
    // area range chart's own measure column cannot be written. When that changes, this test
    // fails and the fixture above takes a range column instead.
    expect(result.success).toBe(false);
  });

  it('rejects chart JSON the type does not accept, so the check is not vacuous', () => {
    const dataOptions = toChartJson('line') as Record<string, unknown>;
    // A measure where the line chart's `category` takes dimensions.
    expect(
      validateAgainstSchema('line', { ...dataOptions, category: [{ invented: true }] }).length,
    ).toBeGreaterThan(0);
    // A required slot left out.
    const { value, ...withoutValue } = dataOptions;
    expect(validateAgainstSchema('line', withoutValue).length).toBeGreaterThan(0);
    expect(value).toBeDefined();
  });
});
