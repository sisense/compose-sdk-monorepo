import { expectTypeOf } from 'vitest';

import type {
  DataOptionsJSON,
  DimensionItemJSON,
  FunctionCall,
  MeasureItemJSON,
  StyledColumnJSON,
  StyledMeasureColumnJSON,
} from '../../types.js';
import { isDimensionAxisType } from './axis-type-detection.js';

/** The real consumer shape: a chart's `dataOptions.value`, already known to be present. */
type ValueAxis = NonNullable<DataOptionsJSON['value']>;

const COST: FunctionCall = { function: 'measureFactory.sum', args: ['DM.Commerce.Cost'] };
const STYLED_COST: StyledMeasureColumnJSON = { column: COST, color: '#dd0000' };
const GENDER: StyledColumnJSON = { column: 'DM.Commerce.Gender' };

/**
 * Hands a fixture back at the axis type a chart's `value` holds, so the tests below work on the
 * real consumer type without asserting one.
 */
const asValueAxis = (value: ValueAxis): ValueAxis => value;

describe('isDimensionAxisType', () => {
  describe('narrowing', () => {
    it('narrows a LIST to exactly one item type', () => {
      const value = asValueAxis([STYLED_COST]);

      if (Array.isArray(value)) {
        if (isDimensionAxisType('value', value, 'boxplot')) {
          // Exact, not `toMatchTypeOf`: the soundness of the whole shape rests on
          // `MeasureItemJSON[]` NOT being assignable to `DimensionItemJSON[]`. If that ever
          // changes, the subtraction in the `else` branch stops being sound - and these
          // assertions must break loudly rather than quietly widen.
          expectTypeOf(value).toEqualTypeOf<DimensionItemJSON[]>();
        } else {
          expectTypeOf(value).toEqualTypeOf<MeasureItemJSON[]>();
        }
      }

      expect(isDimensionAxisType('value', [STYLED_COST], 'boxplot')).toBe(true);
    });

    it('leaves a SINGLE item unnarrowed in both branches', () => {
      const value = asValueAxis(COST);

      if (!Array.isArray(value)) {
        // `FunctionCall` is a member of both item types and only the factory prefix separates
        // them at runtime, so a single item answers `boolean` and the type stays as it was.
        if (isDimensionAxisType('value', value)) {
          expectTypeOf(value).toEqualTypeOf<DimensionItemJSON | MeasureItemJSON>();
          expectTypeOf(value).not.toEqualTypeOf<DimensionItemJSON>();
        } else {
          expectTypeOf(value).toEqualTypeOf<DimensionItemJSON | MeasureItemJSON>();
          expectTypeOf(value).not.toEqualTypeOf<MeasureItemJSON>();
        }
      }

      expect(isDimensionAxisType('value', COST)).toBe(false);
    });
  });

  describe('behaviour', () => {
    it('answers from the slot of the chart type', () => {
      // The box plot's `value` is a numeric attribute, the indicator's is a measure.
      expect(isDimensionAxisType('value', [COST], 'boxplot')).toBe(true);
      expect(isDimensionAxisType('value', [COST], 'indicator')).toBe(false);
      expect(isDimensionAxisType('date', 'DM.Commerce.Date.Days', 'calendar-heatmap')).toBe(true);
      // Without the chart type, a key two chart types fill differently follows its content.
      expect(isDimensionAxisType('value', [COST])).toBe(false);
      expect(isDimensionAxisType('value', ['DM.Commerce.Cost'])).toBe(true);
    });

    it('answers a key every widget type fills the same way without a chart type', () => {
      expect(isDimensionAxisType('category', ['DM.Commerce.Gender'])).toBe(true);
      expect(isDimensionAxisType('category', [STYLED_COST])).toBe(true);
      expect(isDimensionAxisType('size', COST)).toBe(false);
      expect(isDimensionAxisType('size', 'DM.Commerce.Cost')).toBe(false);
    });

    it('answers from the first item for the mixed keys, and dimensions for an empty list', () => {
      expect(isDimensionAxisType('x', COST)).toBe(false);
      expect(isDimensionAxisType('x', GENDER)).toBe(true);
      expect(isDimensionAxisType('breakByColor', [STYLED_COST])).toBe(false);
      expect(isDimensionAxisType('columns', [])).toBe(true);
      // The scatter map's `details` accepts either type too.
      expect(isDimensionAxisType('details', [STYLED_COST], 'scattermap')).toBe(false);
      expect(isDimensionAxisType('details', ['DM.Commerce.Gender'], 'scattermap')).toBe(true);
    });
  });
});
