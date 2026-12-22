import { useDroppable } from '@dnd-kit/core';
import styled from '@emotion/styled';

import type { EditableLayoutDropData } from '@/domains/dashboarding/components/editable-layout/types';

const Zone = styled.div<{ highlighted: boolean }>`
  position: absolute;
  z-index: 10;
  width: 100%;
  height: 100%;
  top: 0;
  left: 0;
  background: #9b9bd7;
  transition: opacity 0.3s ease;
  opacity: ${({ highlighted }) => (highlighted ? 0.7 : 0)};
`;

/**
 * Props for the DroppableZone component.
 */
type DroppableZoneProps = {
  /**
   * The unique identifier for the droppable zone.
   */
  id: string;
  /**
   * The data for the droppable zone.
   */
  data: EditableLayoutDropData;
};

/**
 * Renders a droppable zone component that allows drop operations.
 *
 * @param props - {@link DroppableZoneProps}.
 * @returns A zone registered as a dnd-kit droppable, highlighted while a draggable is over it.
 */
export const DroppableZone = (props: DroppableZoneProps) => {
  const { id, data } = props;
  const { isOver, setNodeRef } = useDroppable({
    id: `DroppableZone/${id}`,
    data,
  });
  return <Zone highlighted={isOver} ref={setNodeRef} />;
};
