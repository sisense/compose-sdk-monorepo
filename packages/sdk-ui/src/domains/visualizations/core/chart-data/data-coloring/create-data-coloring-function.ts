import type { ColoringService } from '../../chart-data-options/coloring';
import { getColoringServiceByColorOptions } from '../../chart-data-options/coloring';
import type { DataColorOptions } from './types.js';

/**
 * Teaches a coloring function how to read the value of a data item and how to apply a color
 * to it.
 *
 * @typeParam DataStructure - The type of the data items to color.
 * @typeParam ColoredDataStructure - The type of a data item once its color is applied.
 */
export type DataStructureOperator<DataStructure extends {}, ColoredDataStructure extends {}> = {
  getValueFromDataStructure: (data: DataStructure) => number;
  applyColorToDataStructure: (data: DataStructure, color?: string) => ColoredDataStructure;
};

/**
 * Colors a list of data items by their values according to color options.
 *
 * @typeParam DataStructure - The type of the data items to color.
 * @typeParam ColoredDataStructure - The type of a data item once its color is applied.
 */
export type ColoringFunction<DataStructure extends {}, ColoredDataStructure extends {}> = (
  dataStructures: DataStructure[],
  colorOpts: DataColorOptions,
) => ColoredDataStructure[];

/**
 * Creates a function that colors a list of data items by their values. Uniform options give
 * every item the same color, conditional options color each value on its own, and range options
 * color each value relative to the other values in the list (their minimum and maximum, unless
 * the options set those bounds).
 *
 * @typeParam DataStructure - The type of the data items to color.
 * @typeParam ColoredDataStructure - The type of a data item once its color is applied.
 * @param dsOperator - How to read an item's value and how to apply a color to it.
 * @returns The coloring function. It returns what `applyColorToDataStructure` makes of each
 *   item, in input order; the color passed to it is `undefined` when conditional options match
 *   no condition and set no default color.
 */
export const createDataColoringFunction = <
  DataStructure extends {},
  ColoredDataStructure extends {},
>(
  dsOperator: DataStructureOperator<DataStructure, ColoredDataStructure>,
): ColoringFunction<DataStructure, ColoredDataStructure> => {
  const { getValueFromDataStructure, applyColorToDataStructure } = dsOperator;

  return (dataStructures, colorOpts) => {
    const coloringService = getColoringServiceByColorOptions(colorOpts);

    // Define a function that generates color for a single value.
    // It allows us to iterate over 'dataStructures' array only ones.
    let generateColor: (value: number) => string | undefined;

    // create 'generateColor' function based on the type of the coloring service.
    switch (coloringService.type) {
      case 'Static':
        generateColor = () => (coloringService as ColoringService<'Static'>).getColor();
        break;
      case 'Absolute':
        generateColor = (value) => (coloringService as ColoringService<'Absolute'>).getColor(value);
        break;
      case 'Relative': {
        const allValues = dataStructures.map(getValueFromDataStructure);
        const getColorForSingleValue = (coloringService as ColoringService<'Relative'>).getColor(
          allValues,
        );
        generateColor = (value) => getColorForSingleValue(value);
        break;
      }
    }

    return dataStructures.map((item) => {
      const value = getValueFromDataStructure(item);
      const color = generateColor(value);
      return applyColorToDataStructure(item, color);
    });
  };
};
