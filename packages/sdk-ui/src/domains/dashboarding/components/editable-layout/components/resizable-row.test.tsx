import type { DndContextProps, DragMoveEvent } from '@dnd-kit/core';
import { act, render } from '@testing-library/react';

import { RESIZE_LINE_SIZE } from '../const.js';
import { ResizableRow } from './resizable-row.js';

// dnd-kit calls the handlers of the latest render, so the tests read them from the props the
// row's drag context received last.
const { dndContextProps } = vi.hoisted(() => ({
  dndContextProps: [] as DndContextProps[],
}));

vi.mock('@dnd-kit/core', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@dnd-kit/core')>();
  return {
    ...actual,
    DndContext: (props: DndContextProps) => {
      dndContextProps.push(props);
      return <>{props.children}</>;
    },
  };
});

vi.mock('./draggable-line', () => ({
  DraggableLine: () => <div data-testid="line" />,
}));

const latest = () => {
  const props = dndContextProps.at(-1);
  if (!props) throw new Error('the row rendered no drag context');
  return props;
};

const moveEvent = (y: number) => ({ delta: { x: 0, y } } as DragMoveEvent);

describe('ResizableRow', () => {
  beforeEach(() => {
    dndContextProps.length = 0;
  });

  const renderRow = (onHeightChange: (height: number) => void) =>
    render(
      <ResizableRow
        id="row"
        height={200}
        minHeight={100}
        maxHeight={400}
        onHeightChange={onHeightChange}
      >
        <div>content</div>
      </ResizableRow>,
    );

  it('reports the height the drag left once the drag ends, not while it moves', () => {
    const onHeightChange = vi.fn();
    const { getByTestId } = renderRow(onHeightChange);

    act(() => latest().onDragStart?.({} as never));
    act(() => latest().onDragMove?.(moveEvent(30)));
    act(() => latest().onDragMove?.(moveEvent(50)));

    expect(onHeightChange).not.toHaveBeenCalled();
    expect(getByTestId('resizable-row-row')).toHaveStyle({
      height: `${250 + RESIZE_LINE_SIZE}px`,
    });

    act(() => latest().onDragEnd?.({} as never));

    expect(onHeightChange).toHaveBeenCalledTimes(1);
    expect(onHeightChange).toHaveBeenCalledWith(250);
  });

  it('reports the unchanged height for a drag that did not move', () => {
    const onHeightChange = vi.fn();
    renderRow(onHeightChange);

    act(() => latest().onDragStart?.({} as never));
    act(() => latest().onDragEnd?.({} as never));

    expect(onHeightChange).toHaveBeenCalledTimes(1);
    expect(onHeightChange).toHaveBeenCalledWith(200);
  });
});
