/**
 * The shape of each data options key: which values a key can hold, and what the translator says
 * about a value it cannot.
 *
 * One `describe` per key kind, one test per input shape, so the table of behaviour is executable
 * rather than prose. The five keys cover every cardinality a slot declares, each in its required
 * and optional form where the two differ:
 *
 * `'single'` and `'optional-tuple'` both hold ONE ITEM and answer alike; an empty list clears such
 * a key, and a cleared key is absent from the result.
 *
 * | Value       | `single` optional | `single` required | `optional-tuple` | `array` required | `array` optional |
 * | ----------- | ----------------- | ----------------- | ---------------- | ---------------- | ---------------- |
 * | `item`      | one item          | one item          | one-item list    | ERROR            | ERROR            |
 * | `[item]`    | one item          | one item          | one-item list    | one-item list    | one-item list    |
 * | `[]`        | key absent        | ERROR             | key absent       | empty list       | empty list       |
 * | `[a, b]`    | ERROR             | ERROR             | ERROR            | two-item list    | two-item list    |
 */
import {
  MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
  MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
} from '../../__mocks__/mock-data-sources.js';
import { getErrors, getSuccessData } from '../shared/utils/translation-helpers.js';
import type { ChartJSON } from '../types.js';
import { translateChartFromJSON } from './translate-chart-from-json.js';

const TOTAL_REVENUE = {
  function: 'measureFactory.sum',
  args: ['DM.Commerce.Revenue', 'Total Revenue'],
};
const TOTAL_COST = { function: 'measureFactory.sum', args: ['DM.Commerce.Cost', 'Total Cost'] };

/**
 * Translates a chart JSON against the mocked e-commerce data model.
 *
 * The parameter is `unknown` and cast at the call because most of these cases are chart JSON a
 * caller should NOT send, which is exactly what the check under test is about, and `DataOptionsJSON`
 * already declares the shapes the translator accepts: `breakBy?: DimensionItemJSON[]` rejects the
 * bare item at compile time and `x?: DimensionItemJSON | MeasureItemJSON` rejects the list, so
 * without the cast the input could not be written down, let alone run.
 */
const translate = (data: unknown) =>
  translateChartFromJSON({
    data: data as ChartJSON,
    context: {
      dataSource: MOCK_DATA_SOURCE_SAMPLE_ECOMMERCE,
      tables: MOCK_NORMALIZED_TABLES_SAMPLE_ECOMMERCE,
    },
  });

/** The translated data options of a chart JSON that translates. */
const translatedDataOptions = (data: unknown): Record<string, unknown> =>
  getSuccessData(translate(data)).dataOptions as Record<string, unknown>;

/** The translated value of one data options key, for a chart JSON that translates. */
const dataOptionValue = (data: unknown, key: string): unknown => {
  const dataOptions = translatedDataOptions(data);
  expect(key in dataOptions).toBe(true);
  return dataOptions[key];
};

// `x` of a scatter: `cardinality: 'single'`, optional.
const scatterX = (x: unknown) => ({ chartType: 'scatter', dataOptions: { x, y: TOTAL_REVENUE } });
// `value` of a calendar heatmap: `cardinality: 'single'`, required.
const heatmapValue = (value: unknown) => ({
  chartType: 'calendar-heatmap',
  dataOptions: { date: 'DM.Commerce.Date.Days', value },
});
// `color` of an areamap: `cardinality: 'optional-tuple'`.
const areamapColor = (color: unknown) => ({
  chartType: 'areamap',
  dataOptions: { geo: ['DM.Country.Country'], color },
});
// `category` of a line chart: `cardinality: 'array'`, required.
const lineCategory = (category: unknown) => ({
  chartType: 'line',
  dataOptions: { category, value: [TOTAL_REVENUE] },
});
// `breakBy` of a line chart: `cardinality: 'array'`, optional.
const lineBreakBy = (breakBy: unknown) => ({
  chartType: 'line',
  dataOptions: { category: ['DM.Commerce.Date.Years'], value: [TOTAL_REVENUE], breakBy },
});

describe('dataOptions key shape', () => {
  describe("a key that holds one item, optional (scatter 'x')", () => {
    it('takes a bare item and holds it as one item', () => {
      expect(dataOptionValue(scatterX('DM.Commerce.Gender'), 'x')).toMatchObject({
        name: 'Gender',
      });
    });

    it('takes a one-item list and holds it as one item', () => {
      // Softer than the composed data options JSON Schema, which gives a `'single'` key the item
      // schema itself and so takes a bare item and no list at all. The chart JSON this translator
      // is given describes such a key in two shapes, a bare item and a one-item list, so a
      // one-item list is live input and rejecting it would break callers that send it.
      expect(dataOptionValue(scatterX(['DM.Commerce.Gender']), 'x')).toMatchObject({
        name: 'Gender',
      });
    });

    it('takes an empty list as the cleared key, which is absent from the result', () => {
      // An empty list clears a key that holds one item, and a cleared OPTIONAL key is no error.
      // The key is absent rather than present with the value `undefined`: a declared key holding
      // nothing is a shape the data options types do not describe.
      const dataOptions = translatedDataOptions(scatterX([]));
      expect('x' in dataOptions).toBe(false);
      expect(dataOptions.y).toBeDefined();
    });

    it('rejects a list of several items instead of dropping all but the first', () => {
      const result = translate(scatterX(['DM.Commerce.Gender', 'DM.Category.Category']));
      expect(result.success).toBe(false);
      expect(getErrors(result)).toEqual([
        "Axis 'x' of chart type 'scatter' holds one item, but a list of 2 items was sent.",
      ]);
      expect(result.success === false && result.errors.map((error) => error.path)).toEqual([
        'dataOptions.x',
      ]);
    });
  });

  describe("a key that holds one item, required (calendar heatmap 'value')", () => {
    it('takes a bare item and holds it as one item', () => {
      expect(dataOptionValue(heatmapValue(TOTAL_REVENUE), 'value')).toMatchObject({
        name: 'Total Revenue',
      });
    });

    it('takes a one-item list and holds it as one item', () => {
      expect(dataOptionValue(heatmapValue([TOTAL_REVENUE]), 'value')).toMatchObject({
        name: 'Total Revenue',
      });
    });

    it('rejects an empty list, which clears a key the chart type requires', () => {
      // An empty list clears a key that holds one item, and this one is required. The
      // missing-required check reads presence by design and an empty list is present, so it says
      // nothing: exactly one error comes out, and it is this one.
      const result = translate(heatmapValue([]));
      expect(result.success).toBe(false);
      expect(getErrors(result)).toEqual([
        "Axis 'value' of chart type 'calendar-heatmap' is required, but an empty list clears it.",
      ]);
      expect(result.success === false && result.errors.map((error) => error.path)).toEqual([
        'dataOptions.value',
      ]);
    });

    it('rejects a list of several items instead of dropping all but the first', () => {
      const result = translate(heatmapValue([TOTAL_REVENUE, TOTAL_COST]));
      expect(result.success).toBe(false);
      expect(getErrors(result)).toEqual([
        "Axis 'value' of chart type 'calendar-heatmap' holds one item, but a list of 2 items was sent.",
      ]);
    });
  });

  describe("a key that holds an optional one-item tuple (areamap 'color')", () => {
    it('takes a bare item and holds it as a one-item list', () => {
      // Softer than the composed data options JSON Schema the other way round: it gives an
      // `'optional-tuple'` key `{ minItems: 1, maxItems: 1 }`, so the bare item is what it rejects
      // and the one-item list below is the one shape of the three on which the two agree.
      expect(dataOptionValue(areamapColor(TOTAL_REVENUE), 'color')).toMatchObject([
        { name: 'Total Revenue' },
      ]);
    });

    it('takes a one-item list and holds it as a one-item list', () => {
      expect(dataOptionValue(areamapColor([TOTAL_REVENUE]), 'color')).toMatchObject([
        { name: 'Total Revenue' },
      ]);
    });

    it('takes an empty list as the cleared key, which is absent from the result', () => {
      // The same answer as a `'single'` key: an optional tuple admits no empty array, and a
      // cleared key is absent rather than present with the value `undefined`.
      const dataOptions = translatedDataOptions(areamapColor([]));
      expect('color' in dataOptions).toBe(false);
      expect(dataOptions.geo).toBeDefined();
    });

    it('rejects a list of several items, which its one-item tuple cannot hold', () => {
      const result = translate(areamapColor([TOTAL_REVENUE, TOTAL_COST]));
      expect(result.success).toBe(false);
      expect(getErrors(result)).toEqual([
        "Axis 'color' of chart type 'areamap' holds one item, but a list of 2 items was sent.",
      ]);
    });
  });

  describe("a key that holds a list of at most one item (areamap 'geo')", () => {
    it('rejects a bare item, which the areamap body would not recognise as its data options', () => {
      // `geo` holds a list (`maxItems: 1`), and a bare item used to pass through as that item.
      // Such a widget never rendered as an areamap: `isCorrectDataOptions` asks for
      // `isArray(dataOptions.geo)`. The breakage is now reported instead of being silent.
      const result = translate({
        chartType: 'areamap',
        dataOptions: { geo: 'DM.Country.Country' },
      });
      expect(result.success).toBe(false);
      expect(getErrors(result)).toEqual([
        "Axis 'geo' of chart type 'areamap' holds a list of items, but a single item was sent.",
      ]);
      expect(result.success === false && result.errors.map((error) => error.path)).toEqual([
        'dataOptions.geo',
      ]);
    });

    it('takes a one-item list', () => {
      expect(
        dataOptionValue(
          { chartType: 'areamap', dataOptions: { geo: ['DM.Country.Country'] } },
          'geo',
        ),
      ).toMatchObject([{ name: 'Country' }]);
    });
  });

  describe("a key that holds a list, required (line 'category')", () => {
    it('rejects a bare item instead of holding a value that is not a list', () => {
      const result = translate(lineCategory('DM.Commerce.Gender'));
      expect(result.success).toBe(false);
      expect(getErrors(result)).toEqual([
        "Axis 'category' of chart type 'line' holds a list of items, but a single item was sent.",
      ]);
      expect(result.success === false && result.errors.map((error) => error.path)).toEqual([
        'dataOptions.category',
      ]);
    });

    it('takes a one-item list', () => {
      expect(dataOptionValue(lineCategory(['DM.Commerce.Gender']), 'category')).toMatchObject([
        { name: 'Gender' },
      ]);
    });

    it('takes an empty list, which is how a caller asks for one series per measure', () => {
      // Softer than the composed data options JSON Schema, which states the slot's `minItems` on
      // such a key and so rejects the empty list for a required one: it stays accepted here, as it
      // always has been. Callers build such a chart JSON today — `{ category: [], value: [<a
      // measure>] }` renders one bar per measure. Every difference is closed together with the
      // others, never on its own; `shapeErrorOf` lists them.
      expect(dataOptionValue(lineCategory([]), 'category')).toEqual([]);
    });

    it('takes a list of several items and keeps every one', () => {
      expect(
        dataOptionValue(lineCategory(['DM.Commerce.Gender', 'DM.Category.Category']), 'category'),
      ).toMatchObject([{ name: 'Gender' }, { name: 'Category' }]);
    });
  });

  describe("a key that holds a list, optional (line 'breakBy')", () => {
    it('rejects a bare item instead of holding a value that is not a list', () => {
      const result = translate(lineBreakBy('DM.Commerce.Gender'));
      expect(result.success).toBe(false);
      expect(getErrors(result)).toEqual([
        "Axis 'breakBy' of chart type 'line' holds a list of items, but a single item was sent.",
      ]);
    });

    it('takes a one-item list', () => {
      expect(dataOptionValue(lineBreakBy(['DM.Commerce.Gender']), 'breakBy')).toMatchObject([
        { name: 'Gender' },
      ]);
    });

    it('takes an empty list', () => {
      expect(dataOptionValue(lineBreakBy([]), 'breakBy')).toEqual([]);
    });

    it('takes a list of several items and keeps every one', () => {
      expect(
        dataOptionValue(lineBreakBy(['DM.Commerce.Gender', 'DM.Category.Category']), 'breakBy'),
      ).toMatchObject([{ name: 'Gender' }, { name: 'Category' }]);
    });
  });

  describe('keys the shape check leaves alone', () => {
    it('leaves a setting alone: a declared flag is plain data, not a list of items', () => {
      const chartJSON = {
        chartType: 'boxplot',
        dataOptions: {
          category: ['DM.Commerce.Gender'],
          value: ['DM.Commerce.Revenue'],
          outliersEnabled: false,
        },
      };
      expect(translatedDataOptions(chartJSON).outliersEnabled).toBe(false);
    });

    it('leaves the member colors alone: they fill no slot, so no slot fixes their shape', () => {
      const chartJSON = {
        chartType: 'column',
        dataOptions: {
          category: ['DM.Commerce.Gender'],
          value: [TOTAL_REVENUE],
          seriesToColorMap: { 'Total Revenue': '#ff0000' },
        },
      };
      expect(translatedDataOptions(chartJSON).seriesToColorMap).toEqual({
        'Total Revenue': '#ff0000',
      });
    });

    it('leaves an absent required key to the missing-required check, which reports it once', () => {
      const result = translate({ chartType: 'line', dataOptions: { value: [TOTAL_REVENUE] } });
      expect(result.success).toBe(false);
      expect(getErrors(result)).toEqual([
        "Chart type 'line' requires 'category' and 'value'. Missing: category.",
      ]);
    });

    it('leaves a key sent as null to the missing-required check, so it is reported once', () => {
      // `null` is neither an item nor a list, so both checks could speak for the key. The shape
      // check leaves a value that is absent or null alone, and exactly one error comes out.
      const result = translate({
        chartType: 'line',
        dataOptions: { category: null, value: [TOTAL_REVENUE] },
      });
      expect(result.success).toBe(false);
      expect(getErrors(result)).toEqual([
        "Chart type 'line' requires 'category' and 'value'. Missing: category.",
      ]);
    });
  });
});
