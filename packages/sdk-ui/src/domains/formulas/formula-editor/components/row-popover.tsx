import { type ReactNode, useEffect, useRef } from 'react';

import styled from '@emotion/styled';

import type { AnchorRect } from '../core/anchor-position';
import { useCloseOnEscape } from '../hooks/use-dialog-keys';
import { HoverCard } from './hover-card';

/** Props of {@link RowPopover}. */
interface RowPopoverProps {
  /** Viewport rect of the row, or the token, the popover belongs to. */
  anchor: DOMRect;
  /** The ⋯ button of the row menu it was opened from: it then opens where that menu did. */
  button?: AnchorRect;
  /** Accessible name. */
  label: string;
  /** `alertdialog` for a confirmation. */
  role?: 'dialog' | 'alertdialog';
  /** Called on Escape, or on a press anywhere outside the popover. */
  onClose: () => void;
  /** The popover's content. */
  children: ReactNode;
}

/**
 * A small popover beside a list row — Where used and Delete open in one rather than in a dialog over
 * the editor. Opened from the row's ⋯ menu it takes the menu's spot; otherwise (from a token card) it
 * is placed like a hover card. It takes the pointer, and a press outside it or Escape closes it.
 *
 * @param props - The anchor, the accessible name and role, the close handler and the content.
 * @returns The popover, over a transparent layer that catches presses outside it.
 */
export function RowPopover(props: RowPopoverProps) {
  const { anchor, button, label, role = 'dialog', onClose, children } = props;
  const contentRef = useRef<HTMLDivElement>(null);

  useCloseOnEscape(onClose);

  // Focus moves in, so a keyboard user can act in the popover, and goes back where it was when it
  // closes, when that element is still on the page.
  useEffect(() => {
    const previous = document.activeElement;
    contentRef.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus();
    return () => {
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, []);

  return (
    <>
      {/* A press outside lands here and goes no further, like the row menu's. */}
      <Backdrop
        onMouseDown={(event) => {
          event.preventDefault();
          event.stopPropagation();
          onClose();
        }}
        onClick={(event) => event.stopPropagation()}
      />
      <PopoverCard anchor={anchor} button={button} role={role} label={label}>
        <Content ref={contentRef}>{children}</Content>
      </PopoverCard>
    </>
  );
}

/** What can take the keyboard focus inside the popover. */
const FOCUSABLE = 'button:not([disabled]), [href], input, [tabindex]:not([tabindex="-1"])';

const Backdrop = styled.div`
  position: fixed;
  inset: 0;
  background: transparent;
  /* Just under the card (1501), above the editor and its menus. */
  z-index: 1500;
`;
/** Unlike a hover card, the popover is acted in. */
const PopoverCard = styled(HoverCard)`
  pointer-events: auto;
`;
/** Holds the content for the focus lookup without adding a box of its own. */
const Content = styled.div`
  display: contents;
`;
