import type { DndContextProps, DragMoveEvent } from '@dnd-kit/core';
import { act, render } from '@testing-library/react';

import { ResizableColumns } from './resizable-columns.js';

// dnd-kit calls the handlers of the latest render, so the tests read them from the props the
// columns' drag contexts received last.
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

vi.mock('./draggable-line.js', () => ({
  DraggableLine: ({ id }: { id: string }) => <div data-testid={`line-${id}`} />,
}));

const CONTAINER_WIDTH = 1000;

const moveEvent = (x: number) => ({ delta: { x, y: 0 } } as DragMoveEvent);

describe('ResizableColumns', () => {
  beforeEach(() => {
    dndContextProps.length = 0;
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      width: CONTAINER_WIDTH,
    } as DOMRect);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const renderColumns = (onWidthsChange: (widths: number[]) => void) => {
    const result = render(
      <ResizableColumns widths={[50, 50]} onWidthsChange={onWidthsChange}>
        {[<div key="a">a</div>, <div key="b">b</div>]}
      </ResizableColumns>,
    );
    // Every render registers both columns' contexts again, in column order
    const latest = () => dndContextProps.slice(-2);
    return { ...result, latest };
  };

  it('reports the widths the drag left once the drag ends, not while it moves', () => {
    const onWidthsChange = vi.fn();
    const { latest } = renderColumns(onWidthsChange);

    act(() => latest()[0].onDragStart?.({} as never));
    act(() => latest()[0].onDragMove?.(moveEvent(100)));
    act(() => latest()[0].onDragMove?.(moveEvent(150)));

    expect(onWidthsChange).not.toHaveBeenCalled();

    act(() => latest()[0].onDragEnd?.({} as never));

    expect(onWidthsChange).toHaveBeenCalledTimes(1);
    expect(onWidthsChange).toHaveBeenCalledWith([65, 35]);
  });

  it('reports the unchanged widths for a drag that did not move', () => {
    const onWidthsChange = vi.fn();
    const { latest } = renderColumns(onWidthsChange);

    act(() => latest()[0].onDragStart?.({} as never));
    act(() => latest()[0].onDragEnd?.({} as never));

    expect(onWidthsChange).toHaveBeenCalledTimes(1);
    expect(onWidthsChange).toHaveBeenCalledWith([50, 50]);
  });

  it('reports again on every drag end', () => {
    const onWidthsChange = vi.fn();
    const { latest } = renderColumns(onWidthsChange);

    act(() => latest()[0].onDragStart?.({} as never));
    act(() => latest()[0].onDragMove?.(moveEvent(-100)));
    act(() => latest()[0].onDragEnd?.({} as never));
    act(() => latest()[0].onDragStart?.({} as never));
    act(() => latest()[0].onDragEnd?.({} as never));

    expect(onWidthsChange).toHaveBeenCalledTimes(2);
    expect(onWidthsChange).toHaveBeenNthCalledWith(1, [40, 60]);
    // The widths prop did not change, so the second drag starts from the widths the first left
    expect(onWidthsChange).toHaveBeenNthCalledWith(2, [40, 60]);
  });
});
