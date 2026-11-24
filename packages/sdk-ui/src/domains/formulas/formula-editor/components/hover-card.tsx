/**
 * The catalog's hover card — the read-only panel that appears beside a hovered list row. Shared by
 * the function signature card and the shared-formula details tooltip so the two cannot drift apart
 * in look or placement.
 */
import { type ReactNode, useLayoutEffect, useRef, useState } from 'react';

import styled from '@emotion/styled';

import { placeBeside, type Placement } from '../core/anchor-position';
import { boundsOf, usePopupFrame } from '../hooks/use-popup-frame';
import { tokens as T } from '../tokens';

/**
 * Card width, in px, its border included: a token's card is as wide, and so is the formula's
 * suggestion list, so the cards that open from the formula line up with it.
 */
export const HOVER_CARD_WIDTH = 340;
/** The function card under a call being typed, wider than the hover cards: the call reads whole. */
export const TYPING_CARD_WIDTH = 400;

/** Only used until the card has rendered and its real height can be measured. */
const ASSUMED_HEIGHT = 240;

/**
 * Props for {@link HoverCard}.
 */
export interface HoverCardProps {
  /** The hovered row's viewport rect; a fresh one per hover re-measures the card. */
  anchor: DOMRect;
  /** Extra styles, for `styled(HoverCard)`; the placement always wins. */
  className?: string;
  /**
   * The pointer entered the card. With it the card takes the pointer — a card with controls, which
   * holds itself open while it is used, and reads as a dialog, not a tooltip; without it the pointer
   * passes through to the rows.
   */
  onMouseEnter?: () => void;
  /** What the card is about, which names it for screen readers when it holds controls. */
  label?: string;
  /** The pointer left the card. */
  onMouseLeave?: () => void;
  /** The card's content. */
  children: ReactNode;
}

/**
 * A hover card flush with its row, tops level, inside the editor's frame (`placeBeside`): on the
 * row's left, as the rail sits at the frame's right edge. These cards are not a fixed size, so the
 * card places itself against an assumed height and, once the browser has laid it out, against its
 * real one, pushed up to fit; one taller than the frame runs past it. A card that changes size while
 * it is up — a function's, paged to another form — keeps its top, so what is under the pointer
 * stays there; only the screen's edge moves it.
 *
 * @param props - Component props; see {@link HoverCardProps}.
 * @returns The positioned card.
 */
export function HoverCard(props: HoverCardProps) {
  const { anchor, className, onMouseEnter, onMouseLeave, label, children } = props;
  // A tooltip holds nothing to use; a card with controls is a non-modal dialog, named for screen
  // readers.
  const interactive = Boolean(onMouseEnter);
  const ref = useRef<HTMLDivElement>(null);
  const frame = usePopupFrame();
  const [placement, setPlacement] = useState<Placement>(() =>
    placeBeside(anchor, { width: HOVER_CARD_WIDTH, height: ASSUMED_HEIGHT }, frame.getBounds()),
  );

  // `anchor` is a fresh rect per hover, so this re-measures for every card that opens; a card that
  // changes size while it is up measures again. The content's own height counts, not the box's: a
  // card cut at the screen's edge would otherwise measure short, and grow back.
  useLayoutEffect(() => {
    const card = ref.current;
    if (!card) return undefined;
    let placed: Placement | null = null;
    const place = () => {
      const height = card.scrollHeight + card.offsetHeight - card.clientHeight;
      if (!height) return;
      const screen = boundsOf(null);
      if (!placed) {
        placed = placeBeside(
          anchor,
          { width: HOVER_CARD_WIDTH, height },
          frame.getBounds(),
          screen,
        );
        setPlacement(placed);
        return;
      }
      // Up already: its top stays, unless the screen's bottom edge pushes it up.
      const top = Math.max(screen.top, Math.min(placed.top, screen.bottom - height));
      const room = screen.bottom - top;
      setPlacement({ top, left: placed.left, ...(height > room ? { maxHeight: room } : {}) });
    };
    place();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(place);
    observer.observe(card);
    return () => observer.disconnect();
  }, [anchor, frame]);

  return (
    <CardRoot
      ref={ref}
      role={interactive ? 'dialog' : 'tooltip'}
      aria-label={interactive ? label : undefined}
      className={className}
      style={placement}
      $interactive={interactive}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      {children}
    </CardRoot>
  );
}

const CardRoot = styled.div<{ $interactive: boolean }>`
  position: fixed;
  box-sizing: border-box;
  width: ${HOVER_CARD_WIDTH}px;
  z-index: 1501;
  background: ${T.bgPrimary};
  border: 1px solid ${T.borderDefault};
  border-radius: ${T.radiusModal};
  box-shadow: ${T.shadowMd};
  overflow-x: hidden;
  overflow-y: auto;
  /* Informational cards never intercept the pointer on its way to the row's own controls. */
  pointer-events: ${({ $interactive }) => ($interactive ? 'auto' : 'none')};
`;

/**
 * Section label inside a hover card.
 */
export const HoverCardOverline = styled.div`
  font-family: ${T.fontDisplay};
  font-size: 11px;
  line-height: 15px;
  color: ${T.textSecondary};
`;

/**
 * Title line — a shared formula's name, semibold in the text colour, as the function card's full
 * name is. Two lines at most, then an ellipsis, as Manage's name: give it the whole name as its
 * `title`.
 */
export const HoverCardTitle = styled.div`
  flex: 1;
  min-width: 0;
  font-family: ${T.fontDisplay};
  font-size: 13px;
  font-weight: 600;
  line-height: 18px;
  color: ${T.textPrimary};
  overflow-wrap: anywhere;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
`;

/**
 * Body copy under the title.
 */
export const HoverCardDescription = styled.div`
  margin-top: 6px;
  font-family: ${T.fontUi};
  font-size: 13px;
  line-height: 18px;
  color: ${T.textPrimary};
`;

/**
 * Header block (title + signature, or title + description).
 */
export const HoverCardHeader = styled.div`
  padding: 14px 16px 16px;
  border-bottom: 1px solid ${T.borderSubtle};
`;

/**
 * A middle section.
 */
export const HoverCardSection = styled.div`
  padding: 10px 16px 12px;
  border-bottom: 1px solid ${T.borderSubtle};
`;

/**
 * The closing section, on the sunken background.
 */
export const HoverCardFooter = styled.div`
  padding: 10px 16px 12px;
  background: ${T.bgSubtle};
`;

/**
 * Monospaced value inside a section.
 */
export const HoverCardCode = styled.div`
  margin-top: 4px;
  font-family: ${T.fontCode};
  font-size: 13px;
  line-height: 24px;
  color: ${T.textPrimary};
  word-break: break-word;
`;
