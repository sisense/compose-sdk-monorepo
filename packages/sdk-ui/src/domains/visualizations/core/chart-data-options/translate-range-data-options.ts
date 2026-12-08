import type {
  AreaRangeMeasureColumn,
  RangeChartDataOptions,
  RangeChartDataOptionsInternal,
  StyledMeasureColumn,
  ValueStyle,
} from './types.js';
import { normalizeColumn, normalizeMeasureColumn, safeMerge } from './utils.js';

/**
 * Translates area-range data options to the internal shape. A value with `lowerBound` / `upperBound`
 * becomes two measure columns (lower, then upper) that share its title and style; a value with its own
 * `chartType` stays a single series.
 *
 * @param areaRange - Area-range data options as the user passed them.
 * @returns Internal options: every measure column in `y`, the bound pairs in `rangeValues` and the
 *   single series in `seriesValues`.
 */
export function translateRangeChartDataOptions(
  areaRange: RangeChartDataOptions,
): RangeChartDataOptionsInternal {
  const y = areaRange.value.map((v) => {
    // if chart type specified
    if ((v as ValueStyle)?.chartType) {
      return [normalizeMeasureColumn(v as StyledMeasureColumn)];
    }

    const { lowerBound, upperBound, title, ...styles } = v as AreaRangeMeasureColumn;

    return [
      normalizeMeasureColumn({
        column: safeMerge(lowerBound, { title }),
        ...styles,
      }),
      normalizeMeasureColumn({
        column: safeMerge(upperBound, { title }),
        ...styles,
      }),
    ];
  });

  const cartesianValues = y.flat();
  const rangeValues = y.filter((v) => v.length === 2);
  const seriesValues = y.filter((v) => v.length === 1).flat();

  return {
    x: areaRange.category.map((c) => normalizeColumn(c)),
    breakBy: areaRange.breakBy?.map((c) => normalizeColumn(c)) || [],
    y: cartesianValues,
    rangeValues: rangeValues,
    seriesValues: seriesValues,
    seriesToColorMap: areaRange.seriesToColorMap,
  };
}
