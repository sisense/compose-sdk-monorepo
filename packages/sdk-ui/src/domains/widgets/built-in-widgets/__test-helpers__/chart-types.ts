import type { ChartType } from '@/types';

import type { BuiltInWidget } from '../../widget-metadata/built-in-widget';
import { BUILT_IN_WIDGETS } from '../index';

/** Every built-in chart type, in `BUILT_IN_WIDGETS` key order. */
export const BUILT_IN_CHART_TYPES: readonly ChartType[] = Object.values<BuiltInWidget>(
  BUILT_IN_WIDGETS,
).flatMap(({ chartType }) => (chartType === undefined ? [] : [chartType]));
