/**
 * The catalog's hover card — the read-only panel that appears beside a hovered list row. Shared by
 * the function signature card and the shared-formula details tooltip so the two cannot drift apart
 * in look or placement.
 */
import { type ReactNode, useLayoutEffect, useRef, useState } from 'react';

import styled from '@emotion/styled';

import { type AnchorRect, placeBesideRow } from '../core/anchor-position';
import { tokens as T } from '../tokens';

/** Card width, in px. `placeHoverCard` positions against it. */
export const HOVER_CARD_WIDTH = 308;

/** Flush with the row: the card reads as part of the item it describes. */
const GAP = 0;
const EDGE = 8;
/** Only used until the card has rendered and its real height can be measured. */
const ASSUMED_HEIGHT = 240;

/**
 * Where a hover card sits, and the most it may occupy.
 */
export interface HoverCardPlacement {
  top: number;
  left: number;
  maxHeight: number;
}

/**
 * Places the card flush with a hovered row: to its RIGHT when the card fits before the viewport's
 * right edge — outside a small dialog with room beside it — otherwise to its LEFT, over the dialog's
 * work column, as always in the large dialog. Clamped into the viewport.
 *
 * `height` is the card's measured height. These cards are not a fixed size — a function with three
 * forms is twice a function with one — so a card placed against a guess runs off the bottom of the
 * page. Pass the real height and the card is pushed up to fit; a card taller than the viewport
 * itself gets a `maxHeight` rather than escaping it.
 *
 * @param rect - The hovered row's viewport rect.
 * @param height - The card's measured height in px; an assumed height stands in until it has
 *   rendered.
 * @returns The card's viewport position, and the most height it may take.
 */
export function placeHoverCard(rect: DOMRect, height = ASSUMED_HEIGHT): HoverCardPlacement {
  const onRight = rect.right + GAP;
  const fitsRight = onRight + HOVER_CARD_WIDTH <= window.innerWidth - EDGE;
  const left = fitsRight ? onRight : rect.left - GAP - HOVER_CARD_WIDTH;
  const maxHeight = Math.max(0, window.innerHeight - 2 * EDGE);
  const lowestTop = window.innerHeight - EDGE - Math.min(height, maxHeight);
  return {
    top: Math.max(EDGE, Math.min(rect.top, lowestTop)),
    left: Math.max(EDGE, left),
    maxHeight,
  };
}

/**
 * Where a card goes: beside its row by the hover-card rule, or — opened from a row menu — where that
 * menu was.
 *
 * @param anchor - The row's (or token's) viewport rect.
 * @param button - The ⋯ button of the row menu it was opened from, if any.
 * @param height - The card's measured height in px.
 * @returns The card's viewport position, and the most height it may take.
 */
function placeCard(
  anchor: DOMRect,
  button: AnchorRect | undefined,
  height = ASSUMED_HEIGHT,
): HoverCardPlacement {
  if (!button) return placeHoverCard(anchor, height);
  const maxHeight = Math.max(0, window.innerHeight - 2 * EDGE);
  const { left, top } = placeBesideRow(
    anchor,
    button,
    { width: HOVER_CARD_WIDTH, height: Math.min(height, maxHeight) },
    { width: window.innerWidth, height: window.innerHeight },
  );
  return { left, top, maxHeight };
}

/**
 * Props for {@link HoverCard}.
 */
export interface HoverCardProps {
  /** The hovered row's viewport rect; a fresh one per hover re-measures the card. */
  anchor: DOMRect;
  /** Extra styles, for `styled(HoverCard)`; the placement always wins. */
  className?: string;
  /**
   * The ⋯ button of the row menu the card was opened from. The card then takes the menu's spot —
   * right of the button when that fits, else below it — instead of the hover-card rule.
   */
  button?: AnchorRect;
  /** `tooltip` for a card read in passing; a popover the user acts in is a `dialog`. */
  role?: 'tooltip' | 'dialog' | 'alertdialog';
  /** Accessible name, for a card that is a dialog. */
  label?: string;
  /** The card's content. */
  children: ReactNode;
}

/**
 * A hover card that places itself against `anchor` and then, once the browser has laid it out and
 * its real height is known, places itself again so it cannot hang off the page.
 *
 * @param props - Component props; see {@link HoverCardProps}.
 * @returns The positioned card.
 */
export function HoverCard(props: HoverCardProps) {
  const { anchor, button, className, role = 'tooltip', label, children } = props;
  const ref = useRef<HTMLDivElement>(null);
  const [placement, setPlacement] = useState<HoverCardPlacement>(() => placeCard(anchor, button));

  // `anchor` is a fresh rect per hover, so this re-measures for every card that opens — which is
  // exactly when the height can have changed. It deliberately does not re-run on every render: the
  // effect sets state, and without a dependency list that is a loop.
  useLayoutEffect(() => {
    const height = ref.current?.offsetHeight;
    if (height) setPlacement(placeCard(anchor, button, height));
  }, [anchor, button]);

  return (
    <CardRoot ref={ref} role={role} aria-label={label} className={className} style={placement}>
      {children}
    </CardRoot>
  );
}

const CardRoot = styled.div`
  position: fixed;
  width: ${HOVER_CARD_WIDTH}px;
  z-index: 1501;
  background: ${T.bgPrimary};
  border: 1px solid ${T.borderDefault};
  border-radius: ${T.radiusModal};
  box-shadow: ${T.shadowMd};
  overflow: hidden;
  /* Informational only: never intercept the pointer on its way to the row's own controls. */
  pointer-events: none;
`;

/**
 * Section label inside a hover card.
 */
export const HoverCardOverline = styled.div`
  font-family: ${T.fontUi};
  font-size: 11px;
  letter-spacing: 1.5px;
  text-transform: uppercase;
  color: ${T.textTertiary};
`;

/**
 * Title line — the function's keyword, or a shared formula's name. Blue, the same as the card the
 * editor shows when you hover a function inside the formula itself: one thing, one colour, wherever
 * you meet it.
 */
export const HoverCardTitle = styled.div`
  flex: 1;
  font-family: ${T.fontCode};
  font-size: 13px;
  font-weight: 600;
  color: ${T.syntaxFunction};
`;

/**
 * Body copy under the title.
 */
export const HoverCardDescription = styled.div`
  margin-top: 6px;
  font-family: ${T.fontUi};
  font-size: 12px;
  line-height: 18px;
  color: ${T.textSecondary};
`;

/**
 * Header block (title + signature, or title + description).
 */
export const HoverCardHeader = styled.div`
  padding: 10px 12px;
  border-bottom: 1px solid ${T.borderSubtle};
`;

/**
 * A middle section.
 */
export const HoverCardSection = styled.div`
  padding: 10px 14px;
  border-bottom: 1px solid ${T.borderSubtle};
`;

/**
 * The closing section, on the sunken background.
 */
export const HoverCardFooter = styled.div`
  padding: 10px 14px;
  background: ${T.bgSubtle};
`;

/**
 * Monospaced value inside a section.
 */
export const HoverCardCode = styled.div`
  margin-top: 8px;
  font-family: ${T.fontCode};
  font-size: 12px;
  line-height: 17px;
  color: ${T.textPrimary};
  word-break: break-word;
`;
