import type { WidgetDto } from '@/domains/widgets/components/widget-by-id/types';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';
import {
  fromWidgetDto,
  toWidgetProps,
} from '@/domains/widgets/widget-model/widget-model-translator';

import type { PlannedWidget } from './types';

/**
 * Builds the filter widget a plan describes, as the props the dashboard renders.
 *
 * The plan is written as the widget's stored form and read back through the same translation a
 * saved widget goes through, so the new widget is what a reload would show.
 *
 * The widget is a new filter widget like any other: it has no title of its own, and its
 * `showTitle` is off. The setting is what makes the stored widget a labelled row of one dimension
 * with the title bar hidden in view mode; a widget without it reads as one saved before several
 * dimensions and keeps the single-control layout.
 *
 * @param widget - The widget a plan describes.
 * @param id - The id of the new widget.
 * @returns The props of the filter widget.
 */
export const plannedWidgetToProps = (widget: PlannedWidget, id: string): WidgetProps => {
  const { dimension, dimensionFilter, style } = widget;
  const { datasource } = dimension.jaql;

  // Only the parts of a stored widget that the translation reads are built here. The plan keeps the
  // looser form a dashboard stores (a dimension without `table` or `column`, an open `style`), which
  // `WidgetDto` types more strictly, so the assertion is deliberate and stops at this boundary.
  const dto = {
    oid: id,
    title: '',
    desc: null,
    type: 'filter',
    subtype: 'filter',
    datasource,
    metadata: {
      panels: [
        { name: 'dimension', items: [{ jaql: dimension.jaql }] },
        ...(dimensionFilter ? [{ name: 'filters', items: [dimensionFilter] }] : []),
      ],
    },
    style: { ...style, showTitle: false },
  } as unknown as WidgetDto;

  return toWidgetProps(fromWidgetDto(dto));
};
