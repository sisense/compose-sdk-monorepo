import { PivotTable } from '@/domains/visualizations/components/pivot-table/pivot-table';
import type { PivotTableProps } from '@/props';

import type { WidgetDefinition } from '../../widget-definitions/types';
import { defineBuiltInDefinition } from '../define-built-in-definition';
import { pivot } from './manifest';

/**
 * Widget definition of the built-in pivot table: its manifest plus the chrome-less `PivotTable` body.
 *
 * `PivotTable` takes its data only as a `DataSource` (`PivotTableProps.dataSet`), never as inline
 * data, so a preview of a pivot always runs a query.
 */
export const pivotDefinition = defineBuiltInDefinition(pivot, {
  visualization: { Component: PivotTable },
}) satisfies WidgetDefinition<PivotTableProps>;
