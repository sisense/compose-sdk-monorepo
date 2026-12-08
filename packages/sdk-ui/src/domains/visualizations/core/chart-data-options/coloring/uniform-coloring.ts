import type { StaticColoringFunction } from '.';
import type { UniformDataColorOptions } from '../../../../../types';

/**
 * Wraps a plain color string as uniform data color options.
 *
 * @param color - Any CSS color.
 * @returns Uniform color options with that color.
 */
export const getUniformColorOptionsFromString = (color: string): UniformDataColorOptions => ({
  type: 'uniform',
  color,
});

/**
 * Builds the coloring function of uniform color options.
 *
 * @param colorOpts - Uniform color options.
 * @returns A function that always gives `colorOpts.color`.
 */
export function getUniformColoringFunction(
  colorOpts: UniformDataColorOptions,
): StaticColoringFunction {
  return () => colorOpts.color;
}
