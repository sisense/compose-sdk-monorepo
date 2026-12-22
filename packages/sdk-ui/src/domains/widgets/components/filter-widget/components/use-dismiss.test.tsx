import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useDismiss } from './use-dismiss';

type OverlayProps = {
  name: string;
  active: boolean;
  onDismiss: () => void;
};

/** One overlay: an anchor and a panel, each tagged so a test can press inside it. */
function Overlay({ name, active, onDismiss }: OverlayProps) {
  const { anchorRef, overlayRef } = useDismiss<HTMLButtonElement>(active, onDismiss);
  return (
    <>
      <button ref={anchorRef} data-testid={`${name}-anchor`}>
        {name}
      </button>
      <div ref={overlayRef} data-testid={`${name}-panel`} />
    </>
  );
}

const pressEscape = () => fireEvent.keyDown(document, { key: 'Escape' });

describe('useDismiss', () => {
  it('dismisses on a pointer-down outside both the anchor and the panel', () => {
    const onDismiss = vi.fn();
    const { getByTestId } = render(<Overlay name="a" active onDismiss={onDismiss} />);

    fireEvent.pointerDown(getByTestId('a-anchor'));
    fireEvent.pointerDown(getByTestId('a-panel'));
    expect(onDismiss).not.toHaveBeenCalled();

    fireEvent.pointerDown(document.body);
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('dismisses on Escape, and ignores other keys', () => {
    const onDismiss = vi.fn();
    render(<Overlay name="a" active onDismiss={onDismiss} />);

    fireEvent.keyDown(document, { key: 'Enter' });
    expect(onDismiss).not.toHaveBeenCalled();

    pressEscape();
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('does not listen while inactive', () => {
    const onDismiss = vi.fn();
    render(<Overlay name="a" active={false} onDismiss={onDismiss} />);

    pressEscape();
    fireEvent.pointerDown(document.body);

    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('stops listening once it turns inactive', () => {
    const onDismiss = vi.fn();
    const { rerender } = render(<Overlay name="a" active onDismiss={onDismiss} />);
    rerender(<Overlay name="a" active={false} onDismiss={onDismiss} />);

    pressEscape();
    fireEvent.pointerDown(document.body);

    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('hands Escape to the innermost overlay only, then to the next one out', () => {
    const outer = vi.fn();
    const inner = vi.fn();
    const { rerender } = render(
      <>
        <Overlay name="outer" active onDismiss={outer} />
        <Overlay name="inner" active={false} onDismiss={inner} />
      </>,
    );
    // The inner overlay opens after the outer one, so it is on top of the stack.
    rerender(
      <>
        <Overlay name="outer" active onDismiss={outer} />
        <Overlay name="inner" active onDismiss={inner} />
      </>,
    );

    pressEscape();
    expect(inner).toHaveBeenCalledTimes(1);
    expect(outer).not.toHaveBeenCalled();

    rerender(
      <>
        <Overlay name="outer" active onDismiss={outer} />
        <Overlay name="inner" active={false} onDismiss={inner} />
      </>,
    );

    pressEscape();
    expect(outer).toHaveBeenCalledTimes(1);
    expect(inner).toHaveBeenCalledTimes(1);
  });

  /* A caller passing a fresh closure each render must neither move its overlay up the
     stack nor keep calling a stale closure. */
  it('keeps its stack place across a new callback, and calls the latest one', () => {
    const outerFirst = vi.fn();
    const outerLatest = vi.fn();
    const inner = vi.fn();
    const { rerender } = render(
      <>
        <Overlay name="outer" active onDismiss={outerFirst} />
        <Overlay name="inner" active={false} onDismiss={inner} />
      </>,
    );
    rerender(
      <>
        <Overlay name="outer" active onDismiss={outerFirst} />
        <Overlay name="inner" active onDismiss={inner} />
      </>,
    );
    // The outer overlay re-renders with a new callback while the inner one is open.
    rerender(
      <>
        <Overlay name="outer" active onDismiss={outerLatest} />
        <Overlay name="inner" active onDismiss={inner} />
      </>,
    );

    pressEscape();
    expect(inner).toHaveBeenCalledTimes(1);
    expect(outerFirst).not.toHaveBeenCalled();
    expect(outerLatest).not.toHaveBeenCalled();

    fireEvent.pointerDown(document.body);
    expect(outerLatest).toHaveBeenCalledTimes(1);
    expect(outerFirst).not.toHaveBeenCalled();
  });
});
