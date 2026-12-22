import { useMemo } from 'react';

import { QueryDefinition } from '@/domains/visualizations/core/query-definition/query-definition';

import { getWidgetQueryDefinitionInput } from '../query/get-widget-query-definition-input';
import type { WidgetBrowserItemProps } from '../types';

type WidgetBrowserQueryCellProps = {
  readonly item: WidgetBrowserItemProps;
  /** Which part of the widget's query the cell shows. */
  readonly part: 'dimensions' | 'measures';
};

/**
 * A Dimensions or Measures cell of the list: that part of the widget's query as small pills on one
 * row, the ones that do not fit counted as "+N".
 *
 * @param props - The widget and the part of its query to show.
 * @returns The pills, or `null` when the widget has none of that part.
 */
export const WidgetBrowserQueryCell = (props: WidgetBrowserQueryCellProps) => {
  const { item, part } = props;
  const query = useMemo(() => {
    const values = getWidgetQueryDefinitionInput(item)?.[part];
    return values && values.length > 0 ? { [part]: values } : undefined;
  }, [item, part]);

  if (!query) return null;
  return <QueryDefinition query={query} pillSize="compact" overflow="collapse" />;
};
