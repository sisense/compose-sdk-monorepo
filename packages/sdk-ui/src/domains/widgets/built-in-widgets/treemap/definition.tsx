import { TreemapChart } from '@/domains/visualizations/components/treemap-chart/treemap-chart';
import type { TreemapChartProps } from '@/props';

import type { WidgetDefinition } from '../../widget-definitions/types';
import { defineBuiltInDefinition } from '../define-built-in-definition';
import { treemap } from './manifest';

/**
 * Widget definition of the built-in treemap chart: its manifest plus the chrome-less `TreemapChart` body.
 */
export const treemapDefinition = defineBuiltInDefinition(treemap, {
  visualization: { Component: TreemapChart },
}) satisfies WidgetDefinition<TreemapChartProps>;
