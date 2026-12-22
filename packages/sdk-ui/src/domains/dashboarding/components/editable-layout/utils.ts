import type { Data, DragStartEvent } from '@dnd-kit/core';

import type {
  EditableLayoutDragData,
  EditableLayoutDropData,
} from '@/domains/dashboarding/components/editable-layout/types';

/**
 * Whether dnd-kit drag data belongs to a widget dragged in the editable layout.
 *
 * @param data - The `data.current` of a dnd-kit draggable.
 * @returns `true` when the data has `widgetId`, `columnIndex` and `rowIndex`.
 */
export const isEditableLayoutDragData = (
  data: Data | undefined,
): data is EditableLayoutDragData => {
  return data !== undefined && 'widgetId' in data && 'columnIndex' in data && 'rowIndex' in data;
};

/**
 * Whether dnd-kit drop data belongs to a drop zone of the editable layout.
 *
 * @param data - The `data.current` of a dnd-kit droppable.
 * @returns A truthy value when the data has `type` and `columnIndex`.
 */
export const isEditableLayoutDropData = (
  data: Data | undefined,
): data is EditableLayoutDropData => {
  return data !== undefined && 'type' in data && 'columnIndex' in data;
};

/**
 * Returns the id of the widget a drag started on.
 *
 * @param event - The dnd-kit drag start event.
 * @returns The dragged widget's id, or `null` when the drag is not an editable layout widget drag.
 */
export const getDraggingWidgetId = (event: DragStartEvent): string | null => {
  if (isEditableLayoutDragData(event.active.data.current)) {
    return event.active.data.current.widgetId;
  }
  return null;
};
