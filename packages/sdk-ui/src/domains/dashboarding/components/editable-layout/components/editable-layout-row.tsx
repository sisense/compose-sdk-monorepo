import type { ReactNode } from 'react';

import styled from '@emotion/styled';

import type { WidgetsPanelRow } from '@/domains/dashboarding/dashboard-model';
import { checkForAutoHeight } from '@/domains/dashboarding/utils';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';
import { useWidgetDefinitionRegistry } from '@/domains/widgets/widget-definitions';

import { WIDGET_HEADER_HEIGHT } from '../const';
import { getRowHeight, getRowMaxHeight, getRowMinHeight } from '../helpers';
import { ResizableRow } from './resizable-row';

const SimpleRow = styled.div`
  border-bottom: 4px solid #f2f2f2;
`;

/**
 * Props for the EditableLayoutRow component.
 */
export interface EditableLayoutRowProps {
  /** Renders the row's content, given whether the row sizes itself to its content. */
  children: (isAutoHeight: boolean) => ReactNode;
  /** The unique identifier of the row. */
  id: string;
  /** The layout row to render. */
  row: WidgetsPanelRow;
  /** All widgets of the layout; the row picks the ones its cells reference. */
  widgets: WidgetProps[];
  /** Called with the new height when the user resizes the row. */
  onHeightChange: (height: number) => void;
}

/**
 * Renders a row of the editable layout: a plain row when its widgets size themselves to their
 * content, otherwise a row the user can resize.
 *
 * @param props - {@link EditableLayoutRowProps}.
 * @returns The row element.
 */
export const EditableLayoutRow = (props: EditableLayoutRowProps) => {
  const { children, id, row, widgets, onHeightChange } = props;
  const widgetRegistry = useWidgetDefinitionRegistry();
  const rowWidgets = widgets.filter((w) => row.cells.some((c) => c.widgetId === w.id));

  return checkForAutoHeight(rowWidgets, widgetRegistry) ? (
    <SimpleRow>{children(true)}</SimpleRow>
  ) : (
    <ResizableRow
      id={id}
      height={getRowHeight(row, widgets, widgetRegistry) + WIDGET_HEADER_HEIGHT}
      minHeight={getRowMinHeight(row)}
      maxHeight={getRowMaxHeight(row)}
      onHeightChange={onHeightChange}
    >
      {children(false)}
    </ResizableRow>
  );
};
