import Ajv from 'ajv';

import { getWidgetMetadata } from '@/domains/widgets/built-in-widgets/get-widget-metadata';
import type { JsonSchema } from '@/domains/widgets/widget-metadata/types';
import type { AxesMapping } from '@/modules/analytics-composer/types';
import { loadStyleOptionsJsonSchema } from '@/modules/widget-schemas/style-schema-loader';
import type { ChartType } from '@/types';

import { getMinimalChartStyleOptions } from './get-widget-options';

/**
 * Every built-in chart type and the widget key its schema is served under, read from the SDK's own
 * metadata so a chart type added later is covered without touching this list.
 */
const CHART_TYPES: ReadonlyArray<readonly [ChartType, string]> = getWidgetMetadata()
  .filter((widget) => widget.widgetType === 'chart' && widget.chartType)
  .map((widget) => [widget.chartType as ChartType, widget.key] as const);

/** Axes a recommendation may carry, so every branch of the function under test gets its input. */
const AXES: AxesMapping = {
  category: [{ column: { name: 'Product Category', type: 'text' }, enabled: true }],
  value: [{ column: { name: 'Total Sales', type: 'numeric' }, enabled: true }],
  secondary: [{ column: { name: 'Total Revenue', type: 'numeric' }, enabled: true }],
  x: [{ column: { name: 'Height', type: 'numeric' }, enabled: true }],
  y: [{ column: { name: 'Weight', type: 'numeric' }, enabled: true }],
};

/**
 * The schema with `additionalProperties: false` on every object that declares properties, at any
 * depth: a property the type does not have is then a validation error, not a silent pass.
 *
 * @param schema - The generated schema.
 * @returns A copy of it that refuses unknown properties.
 */
const strictly = (schema: JsonSchema): JsonSchema => {
  const walk = (node: unknown): unknown => {
    if (Array.isArray(node)) return node.map(walk);
    if (typeof node !== 'object' || node === null) return node;
    const entries = Object.entries(node as Record<string, unknown>).map(([name, value]) => [
      name,
      walk(value),
    ]);
    const copy = Object.fromEntries(entries) as Record<string, unknown>;
    if ('properties' in copy) copy.additionalProperties = false;
    return copy;
  };
  return walk(schema) as JsonSchema;
};

const ajv = new Ajv({ strict: false, allErrors: true });

describe('getMinimalChartStyleOptions against the generated style schemas', () => {
  it('covers every built-in chart type', () => {
    // No count is pinned: the point is that the list comes from the metadata, not from here.
    expect(CHART_TYPES.length).toBeGreaterThan(10);
    expect(CHART_TYPES.map(([chartType]) => chartType)).toContain('indicator');
  });

  it.each(CHART_TYPES)(
    '%s: minimal style options satisfy the %s schema',
    async (chartType, key) => {
      const schema = await loadStyleOptionsJsonSchema(key);
      if (!schema) throw new Error(`no style schema for '${key}'`);

      const validate = ajv.compile(strictly(schema));
      const styleOptions = getMinimalChartStyleOptions(chartType, AXES);

      expect(
        validate(styleOptions),
        `${chartType}: ${ajv.errorsText(validate.errors)}\n${JSON.stringify(styleOptions)}`,
      ).toBe(true);
    },
  );

  it('gives the indicator the discriminators its type requires', () => {
    expect(getMinimalChartStyleOptions('indicator', AXES)).toMatchObject({
      subtype: 'indicator/numeric',
      numericSubtype: 'numericSimple',
      skin: 'vertical',
    });
  });
});
