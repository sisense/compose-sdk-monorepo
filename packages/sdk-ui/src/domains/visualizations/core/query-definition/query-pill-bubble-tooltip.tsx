import {
  type FunctionComponent,
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';

import { useThemeContext } from '@/infra/contexts/theme-provider';
import { isDarkColor, toRaisedSurface, toRaisedSurfaceLine } from '@/shared/utils/color';
import type { CompleteThemeSettingsInternal } from '@/types';

import { QUERY_DEFINITION_TEXT_STYLE } from './query-definition-style-constants';

const GAP = 8;
const ARROW = 8;
const CARET_EXT = Math.round((ARROW / 2) * Math.sqrt(2));
const MAX_W = 400;
const PAD = 8;
const R = 4;
const VP = 8;
/**
 * Least height the content is told it fits, two rows of 24px pills with a 4px gap: in a host too
 * small for that, the bubble overlaps the pill rather than leave nothing to read.
 */
const MIN_FIT_HEIGHT = 52;
/**
 * CSS variable the bubble sets to the most height its content can take and still fit above or below
 * the pill. Content that may grow long caps itself with it, such as `min(50vh, var(...))`.
 */
export const QUERY_BUBBLE_FIT_HEIGHT_VAR = '--csdk-query-bubble-fit-height';

const LIGHT_BORDER = 'rgba(38, 46, 61, 0.08)';

/**
 * The bubble's surface over the chart: the chart background with a faint line on a light theme;
 * on a dark one 10% white mixed into it and a line in the text colour, as the formula editor's
 * cards, so the bubble stands off the chart under it.
 *
 * @param themeSettings - The theme.
 * @returns The bubble's background, line and shadow.
 */
const resolveBubbleSurface = (themeSettings: CompleteThemeSettingsInternal) => {
  const { backgroundColor, textColor } = themeSettings.chart;
  const dark = isDarkColor(backgroundColor);
  const border = dark ? toRaisedSurfaceLine(textColor) : LIGHT_BORDER;
  return {
    background: toRaisedSurface(backgroundColor),
    border,
    shadow: `0 2px 8px rgba(${dark ? '0, 0, 0, 0.4' : '38, 46, 61, 0.12'}), 0 0 0 1px ${border}`,
  };
};

function Caret({
  dir,
  centerXPx,
  themeSettings,
}: {
  dir: 'up' | 'down';
  centerXPx: number | null;
  themeSettings: CompleteThemeSettingsInternal;
}) {
  const half = ARROW / 2;
  const surface = resolveBubbleSurface(themeSettings);
  const pos =
    centerXPx !== null
      ? { left: centerXPx, marginLeft: 0, transform: 'translateX(-50%) rotate(45deg)' as const }
      : { left: '50%' as const, marginLeft: -half, transform: 'rotate(45deg)' as const };
  const base = {
    position: 'absolute' as const,
    width: ARROW,
    height: ARROW,
    backgroundColor: surface.background,
    boxSizing: 'border-box' as const,
    ...pos,
  };
  if (dir === 'up') {
    return (
      <div
        aria-hidden
        style={{
          ...base,
          bottom: '100%',
          marginBottom: -half,
          borderLeft: `1px solid ${surface.border}`,
          borderTop: `1px solid ${surface.border}`,
          boxShadow: '-1px -1px 0 0 rgba(38, 46, 61, 0.04)',
        }}
      />
    );
  }
  return (
    <div
      aria-hidden
      style={{
        ...base,
        top: '100%',
        marginTop: -half,
        borderRight: `1px solid ${surface.border}`,
        borderBottom: `1px solid ${surface.border}`,
        boxShadow: '1px 1px 0 0 rgba(38, 46, 61, 0.04)',
      }}
    />
  );
}

/**
 * Props of {@link QueryPillBubbleTooltip}.
 */
export interface QueryPillBubbleTooltipProps {
  children: ReactNode;
  content: ReactNode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** When `true`, prefer below the pill (for more than 3 lines of content); default is above. */
  preferBelow?: boolean;
  /** Tooltip stays inside this box (e.g. widget / story panel); intersects with viewport. */
  boundaryElement?: HTMLElement | null;
}

/**
 * Hover tooltip for a query pill: a speech bubble with a caret, rendered in a portal and kept inside
 * `boundaryElement` and the viewport. It asks to open on hover or focus of the trigger and to close
 * 120 ms after the pointer or focus leaves it, so the pointer can move into the bubble; leaving the
 * bubble closes it at once. Focus moving into the bubble keeps it open until focus leaves both, and
 * while focus is in either one the pointer leaving does not close it. The bubble sets
 * {@link QUERY_BUBBLE_FIT_HEIGHT_VAR} to the height its content can take and still fit.
 *
 * @param props - The trigger (`children`), the bubble `content`, the controlled `open` state with its
 *   `onOpenChange` callback, and the placement settings.
 * @returns The trigger, plus the bubble in a portal while open.
 */
export const QueryPillBubbleTooltip: FunctionComponent<QueryPillBubbleTooltipProps> = (props) => {
  const { children, content, open, onOpenChange, preferBelow = false, boundaryElement } = props;
  const { themeSettings } = useThemeContext();
  const surface = resolveBubbleSurface(themeSettings);
  const triggerRef = useRef<HTMLSpanElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const closeT = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [pos, setPos] = useState<{ left: number; top: number; below: boolean } | null>(null);
  const [caretX, setCaretX] = useState<number | null>(null);
  const [fitHeight, setFitHeight] = useState<number | null>(null);
  const [wasOpen, setWasOpen] = useState(open);

  // Closing drops the last position, so a reopened bubble starts unplaced until it is laid out.
  if (wasOpen !== open) {
    setWasOpen(open);
    if (!open) {
      setPos(null);
      setCaretX(null);
      setFitHeight(null);
    }
  }

  const clearT = () => {
    if (closeT.current) {
      clearTimeout(closeT.current);
      closeT.current = undefined;
    }
  };

  // Focus moving between the trigger and the bubble keeps the bubble open.
  const isWithin = (target: EventTarget | null) =>
    target instanceof Node &&
    (triggerRef.current?.contains(target) === true || wrapRef.current?.contains(target) === true);

  // The pointer leaving closes the bubble only when focus is not in it or on the trigger.
  const closeUnlessFocused = () => {
    if (!isWithin(document.activeElement)) {
      onOpenChange(false);
    }
  };

  const layout = useCallback(() => {
    const t = triggerRef.current;
    const w = wrapRef.current;
    if (!t || !w) {
      return;
    }
    const r = t.getBoundingClientRect();
    const { width: bw, height: bh } = w.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const B = boundaryElement?.getBoundingClientRect();
    const bl = B ? Math.max(VP, B.left) : VP;
    const br = B ? Math.min(vw - VP, B.right) : vw - VP;
    const bt = B ? Math.max(VP, B.top) : VP;
    const bb = B ? Math.min(vh - VP, B.bottom) : vh - VP;

    const half = Math.min(bw / 2, MAX_W / 2);
    const left = Math.max(bl + half, Math.min(br - half, cx));

    const block = GAP + CARET_EXT + bh;
    const canPlaceAbove = r.top - bt >= block;
    const canPlaceBelow = bb - r.bottom >= block;
    const noFreeVerticalSpace = !canPlaceAbove && !canPlaceBelow;
    const below =
      canPlaceAbove && canPlaceBelow
        ? preferBelow
        : canPlaceBelow
        ? true
        : canPlaceAbove
        ? false
        : preferBelow;
    const unclampedTop = below ? r.bottom + GAP + CARET_EXT : r.top - GAP - CARET_EXT - bh;
    const top = noFreeVerticalSpace ? unclampedTop : Math.max(bt, Math.min(bb - bh, unclampedTop));

    setPos({ left, top, below });
    // Depends on the pill and the boundary only, so a bubble that shrinks to it is laid out once more
    // and then fits; never less than a readable minimum.
    setFitHeight(
      Math.max(MIN_FIT_HEIGHT, Math.max(r.top - bt, bb - r.bottom) - GAP - CARET_EXT - 2 * PAD),
    );
    setCaretX(cx - left + bw / 2);
  }, [preferBelow, boundaryElement]);

  useLayoutEffect(() => {
    if (!open) {
      return;
    }
    layout();
    const w = wrapRef.current;
    let roW: ResizeObserver | undefined;
    if (w) {
      roW = new ResizeObserver(layout);
      roW.observe(w);
    }
    const b = boundaryElement;
    let roB: ResizeObserver | undefined;
    if (b) {
      roB = new ResizeObserver(layout);
      roB.observe(b);
    }
    return () => {
      roW?.disconnect();
      roB?.disconnect();
    };
  }, [open, content, layout, boundaryElement]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const fn = () => layout();
    window.addEventListener('scroll', fn, true);
    window.addEventListener('resize', fn);
    const b = boundaryElement;
    b?.addEventListener('scroll', fn, true);
    return () => {
      window.removeEventListener('scroll', fn, true);
      window.removeEventListener('resize', fn);
      b?.removeEventListener('scroll', fn, true);
    };
  }, [open, layout, boundaryElement]);

  useEffect(
    () => () => {
      clearT();
    },
    [],
  );

  const p = pos;
  const below = p?.below ?? false;

  const portal =
    open && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={wrapRef}
            role="tooltip"
            onMouseEnter={clearT}
            onMouseLeave={closeUnlessFocused}
            onFocus={clearT}
            onBlur={(event) => {
              if (!isWithin(event.relatedTarget)) {
                onOpenChange(false);
              }
            }}
            style={{
              position: 'fixed',
              left: p?.left ?? -9999,
              top: p?.top ?? 0,
              transform: 'translateX(-50%)',
              zIndex: 2147483647,
              maxWidth: MAX_W,
              pointerEvents: 'auto',
              ...(fitHeight === null ? {} : { [QUERY_BUBBLE_FIT_HEIGHT_VAR]: `${fitHeight}px` }),
            }}
          >
            <div style={{ position: 'relative' }}>
              {below && <Caret dir="up" centerXPx={caretX} themeSettings={themeSettings} />}
              <div
                style={{
                  backgroundColor: surface.background,
                  ...QUERY_DEFINITION_TEXT_STYLE,
                  color: themeSettings.chart.textColor,
                  borderRadius: R,
                  padding: PAD,
                  boxShadow: surface.shadow,
                }}
              >
                {content}
              </div>
              {!below && <Caret dir="down" centerXPx={caretX} themeSettings={themeSettings} />}
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <>
      <span
        ref={triggerRef}
        className="csdk-inline-flex csdk-max-w-full csdk-min-w-0"
        onMouseEnter={() => {
          clearT();
          onOpenChange(true);
        }}
        onMouseLeave={() => {
          closeT.current = setTimeout(closeUnlessFocused, 120);
        }}
        onFocus={() => {
          clearT();
          onOpenChange(true);
        }}
        onBlur={(event) => {
          if (!isWithin(event.relatedTarget)) {
            closeT.current = setTimeout(() => onOpenChange(false), 120);
          }
        }}
      >
        {children}
      </span>
      {portal}
    </>
  );
};
