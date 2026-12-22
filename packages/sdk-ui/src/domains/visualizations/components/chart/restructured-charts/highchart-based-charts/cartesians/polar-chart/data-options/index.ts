import { cartesianDataOptions } from '../../helpers/data-options.js';

/**
 * Data options translators for polar charts.
 * Polar charts use the same data structure as cartesian charts, so this is the very same object
 * the other cartesian chart types use — `CHART_DATA_OPTIONS` files it under `polar` too.
 */
export const dataOptionsTranslators = cartesianDataOptions;
