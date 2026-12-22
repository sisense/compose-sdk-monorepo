import { useLayoutEffect, useRef, useState } from 'react';

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { QUERY_BUBBLE_FIT_HEIGHT_VAR, QueryPillBubbleTooltip } from './query-pill-bubble-tooltip';

/** A boundary box whose left edge clamps the bubble (jsdom lays nothing out, so all else is 0). */
const createBoundary = (left: number) => {
  const element = document.createElement('div');
  vi.spyOn(element, 'getBoundingClientRect').mockReturnValue({
    left,
    right: left + 200,
    top: 0,
    bottom: 1000,
    width: 200,
    height: 1000,
    x: left,
    y: 0,
    toJSON: () => ({}),
  });
  return element;
};

/** Records the bubble's `left` as first committed, before the tooltip lays itself out. */
function FirstCommittedLeftProbe({ onMount }: { onMount: (left: string) => void }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const bubble = ref.current?.closest<HTMLElement>('[role="tooltip"]');
    onMount(bubble?.style.left ?? '');
  }, [onMount]);
  return <span ref={ref}>Content</span>;
}

/** A tooltip that opens on hover or focus, with a focusable trigger and a button inside the bubble. */
function FocusableTooltip() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <QueryPillBubbleTooltip
        content={<button type="button">Inside</button>}
        open={open}
        onOpenChange={setOpen}
      >
        <button type="button">Trigger</button>
      </QueryPillBubbleTooltip>
      <button type="button">Elsewhere</button>
    </>
  );
}

const waitPastCloseDelay = () => new Promise((resolve) => setTimeout(resolve, 200));

describe('QueryPillBubbleTooltip', () => {
  it('stays open while focus moves into the bubble and closes when focus leaves both', async () => {
    const user = userEvent.setup();
    render(<FocusableTooltip />);
    await user.tab();
    await user.click(await screen.findByRole('button', { name: 'Inside' }));
    await waitPastCloseDelay();
    expect(screen.getByRole('tooltip')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Elsewhere' }));
    await waitFor(() => expect(screen.queryByRole('tooltip')).not.toBeInTheDocument());
  });

  it('does not close on the pointer leaving while focus is inside', async () => {
    const user = userEvent.setup();
    render(<FocusableTooltip />);
    await user.hover(screen.getByRole('button', { name: 'Trigger' }));
    const inside = await screen.findByRole('button', { name: 'Inside' });
    await user.click(inside);
    await user.unhover(inside);
    await waitPastCloseDelay();
    expect(screen.getByRole('tooltip')).toBeInTheDocument();
  });

  it('still closes on the pointer leaving when nothing in it has focus', async () => {
    const user = userEvent.setup();
    render(<FocusableTooltip />);
    const trigger = screen.getByRole('button', { name: 'Trigger' });
    await user.hover(trigger);
    await screen.findByRole('tooltip');
    await user.unhover(trigger);
    await waitFor(() => expect(screen.queryByRole('tooltip')).not.toBeInTheDocument());
  });

  it('never tells its content less than two rows of pills fit', () => {
    const boundary = document.createElement('div');
    vi.spyOn(boundary, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      right: 200,
      top: 0,
      bottom: 40,
      width: 200,
      height: 40,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    render(
      <QueryPillBubbleTooltip
        content="Content"
        open
        onOpenChange={vi.fn()}
        boundaryElement={boundary}
      >
        Pill
      </QueryPillBubbleTooltip>,
    );
    expect(screen.getByRole('tooltip').style.getPropertyValue(QUERY_BUBBLE_FIT_HEIGHT_VAR)).toBe(
      '52px',
    );
  });

  it('tells its content how much height fits beside the pill', () => {
    render(
      <QueryPillBubbleTooltip
        content="Content"
        open
        onOpenChange={vi.fn()}
        boundaryElement={createBoundary(0)}
      >
        Pill
      </QueryPillBubbleTooltip>,
    );
    // jsdom puts the pill at 0, so all the room is below: 768 − 8 (viewport margin) − 8 (gap) − 6
    // (caret) − 16 (padding) = 730.
    expect(screen.getByRole('tooltip').style.getPropertyValue(QUERY_BUBBLE_FIT_HEIGHT_VAR)).toBe(
      '730px',
    );
  });

  it('clamps the bubble into the current boundary element', () => {
    const renderTooltip = (boundaryElement: HTMLElement) => (
      <QueryPillBubbleTooltip
        content="Content"
        open
        onOpenChange={vi.fn()}
        boundaryElement={boundaryElement}
      >
        Pill
      </QueryPillBubbleTooltip>
    );
    const { rerender } = render(renderTooltip(createBoundary(100)));
    expect(screen.getByRole('tooltip')).toHaveStyle({ left: '100px' });

    rerender(renderTooltip(createBoundary(250)));
    expect(screen.getByRole('tooltip')).toHaveStyle({ left: '250px' });
  });

  it('drops the previous position when it closes, so a reopened bubble starts unplaced', () => {
    const firstCommittedLefts: string[] = [];
    const onMount = (left: string) => firstCommittedLefts.push(left);
    const renderTooltip = (open: boolean) => (
      <QueryPillBubbleTooltip
        content={<FirstCommittedLeftProbe onMount={onMount} />}
        open={open}
        onOpenChange={vi.fn()}
      >
        Pill
      </QueryPillBubbleTooltip>
    );

    const { rerender } = render(renderTooltip(true));
    // Laid out against the viewport padding.
    expect(screen.getByRole('tooltip')).toHaveStyle({ left: '8px' });

    rerender(renderTooltip(false));
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    rerender(renderTooltip(true));
    expect(firstCommittedLefts).toEqual(['-9999px', '-9999px']);
    expect(screen.getByRole('tooltip')).toHaveStyle({ left: '8px' });
  });
});
