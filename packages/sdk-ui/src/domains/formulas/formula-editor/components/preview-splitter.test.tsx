import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { PreviewSplitter } from './preview-splitter';

/** A rect of the given height — jsdom lays nothing out. */
const rect = (height: number): DOMRect => ({
  x: 0,
  y: 0,
  top: 0,
  left: 0,
  right: 0,
  bottom: height,
  width: 0,
  height,
  toJSON: () => ({}),
});

/** The splitter between a 300px formula card (min 190) and a 150px preview (min 80). */
function setup() {
  const onResize = vi.fn();
  render(
    <div>
      <div data-testid="formula" style={{ minHeight: 190 }} />
      <PreviewSplitter onResize={onResize} />
      <div data-testid="preview" style={{ minHeight: 80 }} />
    </div>,
  );
  vi.spyOn(screen.getByTestId('formula'), 'getBoundingClientRect').mockReturnValue(rect(300));
  vi.spyOn(screen.getByTestId('preview'), 'getBoundingClientRect').mockReturnValue(rect(150));
  return { onResize, splitter: screen.getByRole('separator', { name: /results preview/i }) };
}

describe('PreviewSplitter', () => {
  it('grows the preview as it is dragged up, until the formula card reaches its minimum', () => {
    const { onResize, splitter } = setup();

    fireEvent.mouseDown(splitter, { button: 0, clientY: 500 });
    fireEvent.mouseMove(window, { clientY: 460 });
    expect(onResize).toHaveBeenLastCalledWith(190);

    fireEvent.mouseMove(window, { clientY: 0 });
    expect(onResize).toHaveBeenLastCalledWith(150 + (300 - 190));

    // Released: moving the pointer no longer resizes anything.
    fireEvent.mouseUp(window);
    fireEvent.mouseMove(window, { clientY: 700 });
    expect(onResize).toHaveBeenCalledTimes(2);
  });

  it('shrinks the preview as it is dragged down, to the preview’s own minimum', () => {
    const { onResize, splitter } = setup();

    fireEvent.mouseDown(splitter, { button: 0, clientY: 500 });
    fireEvent.mouseMove(window, { clientY: 900 });
    fireEvent.mouseUp(window);

    expect(onResize).toHaveBeenLastCalledWith(80);
  });

  it('steps the preview with the arrow keys', () => {
    const { onResize, splitter } = setup();

    fireEvent.keyDown(splitter, { key: 'ArrowUp' });
    expect(onResize).toHaveBeenLastCalledWith(166);
    fireEvent.keyDown(splitter, { key: 'ArrowDown' });
    expect(onResize).toHaveBeenLastCalledWith(134);
  });
});
