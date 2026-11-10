import { Table } from '@/domains/visualizations/components/table/table';
import type { TableProps } from '@/props';

import type { WidgetDefinition } from '../../widget-definitions/types';
import { defineBuiltInDefinition } from '../define-built-in-definition';
import { table } from './manifest';

/**
 * Widget definition of the built-in table: its manifest plus the chrome-less `Table` body.
 *
 * `Table` takes `dataSet` (a `DataSource` or inline data), not `dataSource`.
 */
export const tableDefinition = defineBuiltInDefinition(table, {
  visualization: { Component: Table },
}) satisfies WidgetDefinition<TableProps>;
