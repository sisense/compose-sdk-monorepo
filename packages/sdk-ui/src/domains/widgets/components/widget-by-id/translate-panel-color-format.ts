import type { Measure } from '@sisense/sdk-data';
import { createDimensionalElementFromJaql, MetadataTypes, normalizeName } from '@sisense/sdk-data';

import { scaleBrightness, toGray } from '@/shared/utils/color/index.js';

import { DEFAULT_COLOR } from '../../../../domains/visualizations/core/chart-data-options/coloring/consts.js';
import { getUniformColorOptionsFromString } from '../../../../domains/visualizations/core/chart-data-options/coloring/uniform-coloring.js';
import { getPaletteColor } from '../../../../domains/visualizations/core/chart-data-options/coloring/utils.js';
import type {
  DataColorCondition,
  DataColorOptions,
  RangeDataColorOptions,
} from '../../../../domains/visualizations/core/chart-data/data-coloring/index.js';
import type { Color, MultiColumnValueToColorMap, ValueToColorMap } from '../../../../types.js';
import type {
  PanelColorFormat,
  PanelColorFormatCondition,
  PanelColorFormatConditionJaql,
  PanelColorFormatRange,
  PanelItem,
  PanelMembersFormat,
} from './types.js';

/**
 * Infers the range mode based on the provided colors and palette: a color that equals the default
 * or the color derived from the palette counts as automatic.
 *
 * @param options - The range color options to inspect.
 * @param paletteColors - The palette the automatic colors derive from; its first color is the base.
 * @returns `'auto'` when both colors are automatic, `'min'` or `'max'` when only that end is
 *   custom, or `'both'` when both ends are custom.
 */
const inferRangeMode = (
  options: RangeDataColorOptions,
  paletteColors?: Color[],
): PanelColorFormatRange['rangeMode'] => {
  const baseColor = getPaletteColor(paletteColors, 0);
  const autoMinColor = toGray(baseColor);
  const autoMaxColor = scaleBrightness(baseColor, -0.2);

  const isAutoMin = options.minColor === DEFAULT_COLOR || options.minColor === autoMinColor;
  const isAutoMax = options.maxColor === DEFAULT_COLOR || options.maxColor === autoMaxColor;

  if (isAutoMin && isAutoMax) return 'auto';
  if (isAutoMin) return 'max';
  if (isAutoMax) return 'min';
  return 'both';
};

/**
 * Converts a Fusion range color format into range color options. Missing min and max colors
 * derive from the first palette color. Explicit min, mid and max values are kept only when the
 * mode is not `'auto'` and the value parses to a non-zero number.
 *
 * @param format - The Fusion range color format.
 * @param paletteColors - The palette the default colors derive from.
 * @returns The range color options for the data option.
 */
const createRangeDataColorOptions = (
  format: PanelColorFormatRange,
  paletteColors?: Color[],
): RangeDataColorOptions => {
  let options: RangeDataColorOptions = {
    type: 'range',
    steps: format.steps,
  };

  if (format.rangeMode !== 'auto') {
    const minValue = parseFloat(`${format.minvalue}`);
    const midValue = parseFloat(`${format.midvalue}`);
    const maxValue = parseFloat(`${format.maxvalue}`);

    options = {
      ...options,
      ...(minValue && { minValue }),
      ...(midValue && { midValue }),
      ...(maxValue && { maxValue }),
    };
  }

  const baseColor = getPaletteColor(paletteColors, 0);
  const defaultMinColor = scaleBrightness(baseColor, 0.2);
  const defaultMaxColor = scaleBrightness(baseColor, -0.2);

  switch (format.rangeMode) {
    case 'auto':
      return {
        ...options,
        minColor: toGray(baseColor),
        maxColor: defaultMaxColor,
      };
    case 'both':
      return {
        ...options,
        minColor: format.min || defaultMinColor,
        maxColor: format.max || defaultMaxColor,
      };
    case 'min':
      return {
        ...options,
        minColor: format.min || defaultMinColor,
        maxColor: DEFAULT_COLOR,
      };
    case 'max':
      return {
        ...options,
        minColor: DEFAULT_COLOR,
        maxColor: format.max || defaultMaxColor,
      };
  }
};

/**
 * Checks whether a Fusion color condition's threshold is a formula JAQL rather than a literal
 * numeric-string expression.
 *
 * @param condition - The Fusion color condition to check.
 * @returns True if the condition's expression is a formula JAQL.
 */
const isJaqlCondition = (
  condition: PanelColorFormatCondition,
): condition is PanelColorFormatConditionJaql => typeof condition.expression !== 'string';

/**
 * Type-narrowing wrapper around {@link MetadataTypes.isMeasure}, which only returns `boolean`.
 *
 * @param element - The dimensional element to check.
 * @returns True if the element is a {@link Measure}.
 */
const isMeasureElement = (element: unknown): element is Measure => MetadataTypes.isMeasure(element);

/**
 * Converts a single Fusion color condition into a {@link DataColorCondition}.
 *
 * A literal condition keeps its numeric-string `expression`. A formula-driven condition
 * (its threshold is a Fusion formula JAQL rather than a literal number) is translated into
 * a {@link Measure} on `valueMeasure`, whose resolved value is compared against instead.
 *
 * @param condition - The Fusion color condition to convert.
 * @returns The converted {@link DataColorCondition}.
 */
const createValueColorCondition = (condition: PanelColorFormatCondition) => {
  const { color, operator } = condition;
  if (isJaqlCondition(condition)) {
    const element = createDimensionalElementFromJaql(condition.expression.jaql);
    return {
      color,
      operator,
      expression: '',
      valueMeasure: isMeasureElement(element) ? element : undefined,
    };
  }
  return { color, operator, expression: condition.expression };
};

/**
 * Converts a Fusion panel item color format into Compose SDK data color options.
 *
 * @param format - The `format.color` of a panel item, if any.
 * @param customPaletteColors - The palette that `colorIndex` and the default colors resolve
 *   against.
 * @returns The color options, or `undefined` when the item has no color format. An unknown format
 *   type falls back to the first palette color.
 */
export const createValueColorOptions = (
  format?: PanelColorFormat,
  customPaletteColors?: Color[],
): DataColorOptions | undefined => {
  if (format === undefined) {
    return undefined;
  }

  switch (format.type) {
    case 'color':
      return {
        type: 'uniform',
        color: format.color || getPaletteColor(customPaletteColors, format.colorIndex || 0),
        ...(format.colorIndex !== undefined && { colorIndex: format.colorIndex }),
      };
    case 'range':
      return createRangeDataColorOptions(format, customPaletteColors);
    case 'condition':
      return {
        type: 'conditional',
        conditions: format.conditions.map(createValueColorCondition),
        defaultColor: getPaletteColor(customPaletteColors, 0),
      };
    default:
      return getUniformColorOptionsFromString(getPaletteColor(customPaletteColors, 0));
  }
};

/**
 * Decodes a Fusion `format.members` key: Fusion stores `.` as `%46` and `$` as `%36`.
 *
 * @param key - The member key as saved.
 * @returns The member value.
 */
export const decodeMemberKey = (key: string): string =>
  key.replace(/%46/g, '.').replace(/%36/g, '$');

/**
 * Creates a value-to-color map from all panel member colors, hand-picked or not.
 *
 * @param membersFormat - Panel member formatting metadata (`format.members`).
 * @returns A mapping of decoded member values to their colors.
 */
export const createValueToColorMap = (membersFormat: PanelMembersFormat): ValueToColorMap => {
  return Object.entries(membersFormat).reduce<ValueToColorMap>((acc, [member, { color }]) => {
    acc[decodeMemberKey(member)] = color;
    return acc;
  }, {});
};

/**
 * Creates a value-to-color map from hand-picked panel member colors.
 *
 * @param membersFormat - Panel member formatting metadata.
 * @returns A mapping of decoded member values to hand-picked colors.
 */
export const createHandPickedValueToColorMap = (
  membersFormat: PanelMembersFormat,
): ValueToColorMap => {
  return Object.entries(membersFormat).reduce<ValueToColorMap>(
    (acc, [member, { color, isHandPickedColor }]) => {
      if (isHandPickedColor && color) {
        acc[decodeMemberKey(member)] = color;
      }
      return acc;
    },
    {},
  );
};

/**
 * Creates a PanelColorFormat from DataColorOptions.
 *
 * TODO: basic use cases done for the studio assistant, need more testing with real Fusion widgets.
 *
 * @param options - The DataColorOptions to convert.
 * @param paletteColors - The palette used for default colors and to tell automatic range colors
 *   from custom ones.
 * @returns The corresponding PanelColorFormat.
 */
export const createPanelColorFormat = (
  options: DataColorOptions | undefined,
  paletteColors?: Color[],
): PanelColorFormat | undefined => {
  if (options === undefined) {
    return undefined;
  }

  const defaultColor = getPaletteColor(paletteColors, 0);

  if (typeof options === 'string') {
    return {
      type: 'color',
      color: options,
    };
  }

  switch (options.type) {
    case 'uniform':
      return {
        type: 'color',
        color: options.color,
        ...(options.colorIndex !== undefined && { colorIndex: options.colorIndex }),
        isHandPickedColor: options.colorIndex === undefined,
      };
    case 'range': {
      const baseColor = getPaletteColor(paletteColors, 0);
      const autoMinColor = toGray(baseColor);
      const autoMaxColor = scaleBrightness(baseColor, -0.2);
      const rangeMode = inferRangeMode(options, paletteColors);

      const rangeFormat: PanelColorFormatRange = {
        type: 'range',
        steps: options.steps || 5,
        rangeMode,
        min: rangeMode === 'max' ? autoMinColor : options.minColor,
        max: rangeMode === 'min' ? autoMaxColor : options.maxColor,
      };

      if (rangeFormat.rangeMode !== 'auto') {
        if (options.minValue !== undefined) {
          rangeFormat.minvalue = options.minValue.toString();
        }
        if (options.midValue !== undefined) {
          rangeFormat.midvalue = options.midValue.toString();
        }
        if (options.maxValue !== undefined) {
          rangeFormat.maxvalue = options.maxValue.toString();
        }
      }

      return rangeFormat;
    }
    case 'conditional':
      return {
        type: 'condition',
        conditions: (options.conditions || []).map(
          ({ color, expression, operator, valueMeasure }): PanelColorFormatCondition =>
            valueMeasure
              ? { color: color || defaultColor, operator, expression: valueMeasure.jaql() }
              : { color: color || defaultColor, expression, operator },
        ),
      };
    default:
      return {
        type: 'color',
        color: defaultColor,
        colorIndex: 0,
      };
  }
};

/**
 * Creates a value-to-color map per column from the member colors of panel items, keyed by the
 * normalized item title. Items without `format.members` are skipped.
 *
 * @param items - The panel items to read member colors from.
 * @returns A map from normalized column title to that column's value-to-color map.
 */
export const createValueToColorMultiColumnsMap = (
  items: PanelItem[],
): MultiColumnValueToColorMap => {
  return items.reduce((map: MultiColumnValueToColorMap, item: PanelItem) => {
    if (item.format?.members) {
      map[normalizeName(item.jaql.title)] = createValueToColorMap(item.format?.members);
    }
    return map;
  }, {});
};
