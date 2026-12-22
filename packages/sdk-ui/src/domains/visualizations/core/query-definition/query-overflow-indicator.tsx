import {
  type CSSProperties,
  type FunctionComponent,
  type KeyboardEvent,
  type PointerEvent,
  useRef,
  useState,
} from 'react';
import { useTranslation } from 'react-i18next';

import { QUERY_PILL_LABEL_STYLE } from './query-definition-style-constants';
import { QueryPill } from './query-pill';
import { QUERY_BUBBLE_FIT_HEIGHT_VAR, QueryPillBubbleTooltip } from './query-pill-bubble-tooltip';
import type { QueryPillItem } from './types';

/** Row heights of a single-row query definition, matching the pill heights of each size. */
export const QUERY_DEFINITION_ROW_HEIGHT = { default: 24, compact: 18 } as const;

/**
 * Styling shared by the "+N" indicator and its off-screen measuring twin.
 *
 * @param size - Pill density of the row.
 * @returns Inline styles for the count.
 */
export const overflowCountStyle = (size: 'default' | 'compact'): CSSProperties => ({
  ...QUERY_PILL_LABEL_STYLE,
  display: 'inline-flex',
  flex: '0 0 auto',
  alignItems: 'center',
  height: QUERY_DEFINITION_ROW_HEIGHT[size],
  boxSizing: 'border-box',
  padding: '0 4px',
  whiteSpace: 'nowrap',
  color: 'inherit',
});

const BUTTON_STYLE: CSSProperties = {
  border: 0,
  background: 'transparent',
  font: 'inherit',
  fontSize: QUERY_PILL_LABEL_STYLE.fontSize,
  lineHeight: QUERY_PILL_LABEL_STYLE.lineHeight,
  cursor: 'pointer',
};

// The hidden pills as a vertical list, one per line, each as wide as its own label. A long list
// scrolls inside the bubble instead of running off the viewport: it takes at most half the viewport
// and never more than fits above or below the indicator.
const HIDDEN_PILLS_STYLE: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: 4,
  maxHeight: `min(50vh, var(${QUERY_BUBBLE_FIT_HEIGHT_VAR}, 50vh))`,
  overflowY: 'auto',
};

// Keys that scroll the open list while focus stays on the indicator: the list is in a portal at the
// end of the page, so Tab cannot reach it from here.
const SCROLL_KEYS: Readonly<Record<string, (list: HTMLElement) => number>> = {
  ArrowDown: () => 40,
  ArrowUp: () => -40,
  PageDown: (list) => list.clientHeight,
  PageUp: (list) => -list.clientHeight,
  Home: (list) => -list.scrollHeight,
  End: (list) => list.scrollHeight,
};

/**
 * Props for {@link QueryOverflowIndicator}.
 */
export interface QueryOverflowIndicatorProps {
  /** Pills that did not fit on the row; listed in the tooltip. */
  hidden: readonly QueryPillItem[];
  /** Pill density of the row. */
  size: 'default' | 'compact';
  /** Optional box to clamp the tooltip in. */
  tooltipBoundaryElement?: HTMLElement | null;
}

/**
 * "+N" indicator for the pills a single-row query definition had to hide. Hovering or focusing it
 * (it is a button, so it is in the tab order) lists the hidden pills in a tooltip. A tap opens it and
 * the next tap closes it; a mouse click keeps it open; Enter or Space toggles it. While it is open,
 * the arrow keys, Page Up, Page Down, Home and End scroll a long list. A click does not reach the
 * host, such as a selectable card.
 *
 * @param props - The hidden pills and the row's density.
 * @returns The indicator button with its tooltip.
 */
export const QueryOverflowIndicator: FunctionComponent<QueryOverflowIndicatorProps> = (props) => {
  const { hidden, size, tooltipBoundaryElement } = props;
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  // How the last press began and whether the tooltip was open then. A tap focuses the button, and
  // focus opens the tooltip before the click arrives, so the click must not read the state it sees.
  const pressRef = useRef<{ pointerType: string; wasOpen: boolean } | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    if (event.key === 'Escape') {
      setOpen(false);
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      // A press that ended outside the button left no click behind; this activation is the keyboard's.
      pressRef.current = null;
      return;
    }
    const scrollBy = SCROLL_KEYS[event.key];
    const list = listRef.current;
    if (open && scrollBy && list) {
      event.preventDefault();
      list.scrollTop += scrollBy(list);
    }
  };

  return (
    <QueryPillBubbleTooltip
      open={open}
      onOpenChange={setOpen}
      // Above the pill, as the pills' own tooltips open; below only where there is no room above.
      boundaryElement={tooltipBoundaryElement}
      content={
        <div ref={listRef} style={HIDDEN_PILLS_STYLE}>
          {hidden.map((item, index) => (
            <QueryPill
              key={item.id ?? `hidden-${index}`}
              item={item}
              showTooltip={false}
              size={size}
            />
          ))}
        </div>
      }
    >
      <button
        type="button"
        aria-label={t('queryDefinition.showMorePills', { count: hidden.length })}
        style={{ ...overflowCountStyle(size), ...BUTTON_STYLE }}
        onPointerDown={(event: PointerEvent<HTMLButtonElement>) => {
          pressRef.current = { pointerType: event.pointerType, wasOpen: open };
        }}
        onPointerCancel={() => {
          pressRef.current = null;
        }}
        onClick={(event) => {
          event.stopPropagation();
          const press = pressRef.current;
          pressRef.current = null;
          if (!press) {
            // Enter or Space: a plain toggle.
            setOpen((current) => !current);
          } else if (press.pointerType === 'mouse') {
            // Hovering already opened it; a click keeps it open rather than closing what was just shown.
            setOpen(true);
          } else {
            // Touch or pen: the first tap opens, the next one closes.
            setOpen(!press.wasOpen);
          }
        }}
        onKeyDown={handleKeyDown}
      >
        {`+${hidden.length}`}
      </button>
    </QueryPillBubbleTooltip>
  );
};
