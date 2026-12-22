import {
  cartesianDataOptions,
  getCartesianAttributes,
  getCartesianMeasures,
  isCartesianChartDataOptions,
  isCartesianChartDataOptionsInternal,
  translateCartesianChartDataOptions,
} from '../../helpers/data-options.js';
import { dataOptionsTranslators } from './index.js';

describe('polar-chart data-options', () => {
  describe('dataOptionsTranslators', () => {
    // Polar charts read the same data options as every other cartesian chart type, so they share
    // the one constant rather than a copy of it: `CHART_DATA_OPTIONS` files that same object under
    // `polar`, and the polar builder hands it to the chart body through its widget definition.
    it('is the shared cartesian data-options translation itself', () => {
      expect(dataOptionsTranslators).toBe(cartesianDataOptions);
    });

    it('should use cartesian data options translators for polar charts', () => {
      expect(dataOptionsTranslators.translateDataOptionsToInternal).toBe(
        translateCartesianChartDataOptions,
      );
      expect(dataOptionsTranslators.getAttributes).toBe(getCartesianAttributes);
      expect(dataOptionsTranslators.getMeasures).toBe(getCartesianMeasures);
      expect(dataOptionsTranslators.isCorrectDataOptions).toBe(isCartesianChartDataOptions);
      expect(dataOptionsTranslators.isCorrectDataOptionsInternal).toBe(
        isCartesianChartDataOptionsInternal,
      );
    });
  });
});
