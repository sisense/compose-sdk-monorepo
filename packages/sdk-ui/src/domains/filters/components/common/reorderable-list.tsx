import React, { useCallback, useEffect, useRef, useState } from 'react';

import type { DragEndEvent, DragStartEvent, UniqueIdentifier } from '@dnd-kit/core';
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useDndContext,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  restrictToFirstScrollableAncestor,
  restrictToVerticalAxis,
  restrictToWindowEdges,
} from '@dnd-kit/modifiers';
import type { AnimateLayoutChanges } from '@dnd-kit/sortable';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import type { Transform } from '@dnd-kit/utilities';
import { isKeyboardEvent } from '@dnd-kit/utilities';
import styled from '@emotion/styled';

import { MIN_TOUCH_TARGET_SIZE } from '@/shared/const';

/**
 * Arguments passed to {@link ReorderableListProps.renderItem} for each list item.
 */
export interface RenderItemProps {
  index: number;
  /**
   * Wraps the given element in the item's drag handle, which carries the drag listeners and,
   * while the item is draggable, the sortable button semantics. Wrap non-interactive content only.
   */
  withDragHandle: (element: React.ReactNode) => React.ReactNode;
  isDragging: boolean;
  isSorting: boolean;
  id: UniqueIdentifier;
}

/**
 * Props of {@link ReorderableList}.
 */
export interface ReorderableListProps {
  disabled?: boolean;
  items: UniqueIdentifier[];
  renderItem: (args: RenderItemProps) => React.ReactNode;
  onReorder: (fromIndex: number, toIndex: number) => void;
}

/**
 * Sortable list component.
 * Render list of items that could be reordered by drag and drop (vertically).
 *
 * @param props - Items, item renderer, reorder handler and the disabled flag.
 * @returns The sortable list.
 */
export const ReorderableList = (props: ReorderableListProps) => {
  const { disabled = false, items, renderItem, onReorder } = props;
  const [activeId, setActiveId] = useState<UniqueIdentifier | null>(null);
  const sensors = useSensors(
    useSensor(MouseSensor),
    useSensor(TouchSensor),
    useSensor(KeyboardSensor),
  );
  const getIndex = useCallback((id: UniqueIdentifier) => items.indexOf(id), [items]);
  const activeIndex = activeId != null ? getIndex(activeId) : -1;

  const handleDragStart = useCallback(({ active }: DragStartEvent) => {
    if (!active) {
      return;
    }

    setActiveId(active.id);
  }, []);

  const handleDragEnd = useCallback(
    ({ over }: DragEndEvent) => {
      setActiveId(null);

      if (over) {
        const overIndex = getIndex(over.id);
        if (activeIndex !== overIndex) {
          onReorder?.(activeIndex, overIndex);
        }
      }
    },
    [activeIndex, getIndex, onReorder],
  );

  const handleDragCancel = useCallback(() => {
    setActiveId(null);
  }, []);

  return (
    <DndContext
      modifiers={[restrictToVerticalAxis, restrictToWindowEdges, restrictToFirstScrollableAncestor]}
      collisionDetection={closestCenter}
      sensors={sensors}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <SortableContext items={items} strategy={verticalListSortingStrategy}>
        {items.map((value, index) => (
          <ReorderableItem
            disabled={disabled}
            key={value}
            id={value}
            index={index}
            renderItem={renderItem}
          />
        ))}
      </SortableContext>
    </DndContext>
  );
};

interface ReorderableItemProps {
  animateLayoutChanges?: AnimateLayoutChanges;
  disabled?: boolean;
  id: UniqueIdentifier;
  index: number;
  renderItem: (args: RenderItemProps) => React.ReactNode;
}

const ReorderableItemWrapper = styled.div<{
  isDragging: boolean;
  transform: Transform | null;
  transition?: string;
}>`
  transition: ${({ transition }) => transition || 'all 0.02s ease'};
  position: relative;
  z-index: ${({ isDragging }) => (isDragging ? 101 : 100)};
  transform: ${({ transform }) =>
    transform ? `translate(${transform.x}px, ${transform.y}px)` : 'none'};
`;

const SortableItemHandleWrapper = styled.div<{
  draggable: boolean;
  isDragging: boolean;
}>`
  cursor: ${({ draggable, isDragging }) =>
    draggable ? (isDragging ? 'grabbing' : 'grab') : 'auto'};
  min-width: ${MIN_TOUCH_TARGET_SIZE.minWidth};
  min-height: ${MIN_TOUCH_TARGET_SIZE.minHeight};
`;

/**
 * Single sortable item of {@link ReorderableList}.
 *
 * @param props - Item id and position, item renderer and the disabled flag.
 * @returns The sortable item.
 */
export const ReorderableItem = (props: ReorderableItemProps) => {
  const { disabled, id, index, renderItem } = props;
  const {
    attributes,
    isDragging,
    isSorting,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
  } = useSortable({
    id,
    disabled,
  });
  const { activatorEvent } = useDndContext();
  const handleRef = useRef<HTMLElement | null>(null);

  const setHandleRef = useCallback(
    (element: HTMLElement | null) => {
      handleRef.current = element;
      setActivatorNodeRef(element);
    },
    [setActivatorNodeRef],
  );

  // `renderItem` may swap the item content (and with it the focused handle) once dragging starts,
  // so a keyboard drag moves focus onto the newly rendered handle to keep it the active control.
  useEffect(() => {
    if (isDragging && isKeyboardEvent(activatorEvent)) {
      handleRef.current?.focus({ preventScroll: true });
    }
  }, [isDragging, activatorEvent]);

  // The sortable a11y attributes (focusable `role="button"`) belong on the drag handle only, so they
  // never wrap the item's own interactive controls; a non-draggable item gets none of them.
  const withDragHandle = useCallback(
    (element: React.ReactNode) => (
      <SortableItemHandleWrapper
        draggable={!disabled}
        isDragging={isDragging}
        ref={setHandleRef}
        {...(disabled ? {} : attributes)}
        {...listeners}
      >
        {element}
      </SortableItemHandleWrapper>
    ),
    [attributes, listeners, setHandleRef, isDragging, disabled],
  );

  return (
    <ReorderableItemWrapper
      ref={setNodeRef}
      isDragging={isDragging}
      transform={transform}
      transition={transition}
    >
      {renderItem({ index, withDragHandle, isDragging, isSorting, id })}
    </ReorderableItemWrapper>
  );
};
