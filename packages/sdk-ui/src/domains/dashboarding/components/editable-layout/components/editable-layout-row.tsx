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

export interface EditableLayoutRowProps {
  children: (isAutoHeight: boolean) => ReactNode;
  id: string;
  row: WidgetsPanelRow;
  widgets: WidgetProps[];
  onHeightChange: (height: number) => void;
}

export const EditableLayoutRow = ({
  children,
  id,
  row,
  widgets,
  onHeightChange,
}: EditableLayoutRowProps) => {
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
