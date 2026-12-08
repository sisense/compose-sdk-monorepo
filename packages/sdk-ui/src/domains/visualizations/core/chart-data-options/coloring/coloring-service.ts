import type { DataColorOptions } from '../../../../../types.js';
import { getConditionalColoringFunction } from './conditional-coloring.js';
import { getRangeColoringFunction } from './range-coloring.js';
import {
  getUniformColoringFunction,
  getUniformColorOptionsFromString,
} from './uniform-coloring.js';

/**
 * Type representing the coloring types.
 * Static - all values have the same color independent of the value.
 * Absolute - each value has a color based on the value.
 * Relative - each value has a color based on the value and the other values.
 */
export type ColoringType = 'Static' | 'Absolute' | 'Relative';
/**
 * Gives the one color used for every value, or `undefined` for none.
 */
export type StaticColoringFunction = () => string | undefined;
/**
 * Gives the color of one value from that value alone, or `undefined` for none.
 */
export type AbsoluteColoringFunction = (value: number) => string | undefined;
/**
 * Takes all values being colored and returns the function that colors one value relative to them,
 * or gives `undefined` for none.
 */
export type RelativeColoringFunction = (
  allValuesForComparison: number[],
) => (value: number) => string | undefined;

/**
 * A coloring strategy built from data color options: its kind, and the matching color function
 * ({@link StaticColoringFunction}, {@link AbsoluteColoringFunction} or
 * {@link RelativeColoringFunction}).
 *
 * @typeParam Type - The coloring kind, which picks the type of `getColor`.
 */
export type ColoringService<Type extends ColoringType = ColoringType> = {
  type: Type;
  getColor: Type extends 'Static'
    ? StaticColoringFunction
    : Type extends 'Absolute'
    ? AbsoluteColoringFunction
    : Type extends 'Relative'
    ? RelativeColoringFunction
    : never;
};

/**
 * Retrieves the coloring service based on the provided color options.
 *
 * @param colorOptions - The color options to determine the coloring service.
 * @returns The coloring service.
 */
export function getColoringServiceByColorOptions(colorOptions: DataColorOptions): ColoringService {
  let colorOpts: Exclude<DataColorOptions, string>;
  if (typeof colorOptions === 'string') {
    colorOpts = getUniformColorOptionsFromString(colorOptions);
  } else {
    colorOpts = colorOptions;
  }

  switch (colorOpts.type) {
    case 'uniform':
      return {
        type: 'Static',
        getColor: getUniformColoringFunction(colorOpts),
      };
    case 'conditional':
      return {
        type: 'Absolute',
        getColor: getConditionalColoringFunction(colorOpts),
      };
    case 'range':
      return {
        type: 'Relative',
        getColor: getRangeColoringFunction(colorOpts),
      };
  }
}
