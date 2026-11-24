import { createContext, useContext } from 'react';

import MuiPopper from '@mui/material/Popper';

import { useCloseOnEscape } from '@/shared/hooks/use-close-on-escape';

/**
 * Where poppers render and the box they keep inside. A component that floats its own layer over the
 * page — a modal dialog — provides it, so a dropdown inside it opens in that layer, above everything
 * in the dialog, and within the dialog's box. Without it a popper renders on the page and keeps to
 * the window.
 */
export interface PopperFrame {
  /** The element poppers render into. */
  container: () => HTMLElement | null;
  /** The element poppers keep inside, `padding` px in. */
  boundary: () => HTMLElement | null;
  /** How far inside the boundary poppers keep, in px. */
  padding: number;
}

/** The frame of the dialog a popper opens in; none outside one. */
export const PopperFrameContext = createContext<PopperFrame | null>(null);

type PopperProps = {
  children: React.ReactNode;
  open: boolean;
  anchorEl: HTMLElement | null;
  style?: React.CSSProperties;
  /**
   * Closes the popper. While it is open, Escape calls it before anything under it sees the key: a
   * dialog or a popover the popper opens in would otherwise take the same press as its own close.
   * Of several layers open at once (see `useCloseOnEscape`), only the newest closes.
   */
  onClose?: () => void;
  /**
   * If true, the click event will not be propagated to the parent elements outside of the popper.
   * Useful for React to Preact compatibility issues related to different event handling mechanisms - virtual DOM vs real DOM.
   */
  preventClickPropagation?: boolean;
};

/**
 * A themed popper: on the page, or — inside a dialog that provides a {@link PopperFrameContext} —
 * in the dialog's layer and within its box. Given `onClose`, it closes on Escape.
 *
 * @param props - The content, whether it is open, the element it opens from, its style and its close.
 * @returns The popper.
 */
export const Popper = (props: PopperProps) => {
  const { children, open, anchorEl, style, onClose, preventClickPropagation = false } = props;
  const frame = useContext(PopperFrameContext);
  const boundary = open ? frame?.boundary() : null;
  useCloseOnEscape(() => onClose?.(), open && Boolean(onClose));
  const handleClick = (event: React.MouseEvent) => {
    if (preventClickPropagation) {
      event.stopPropagation();
    }
  };

  return (
    <MuiPopper
      anchorEl={anchorEl}
      open={open}
      container={frame?.container}
      modifiers={
        frame && boundary
          ? [
              // One that fits neither below nor above its field slides inside the box, over the
              // field, instead of past the box's edge: a calendar does not scroll.
              {
                name: 'preventOverflow',
                options: { boundary, padding: frame.padding, altAxis: true, tether: false },
              },
              { name: 'flip', options: { boundary, padding: frame.padding } },
            ]
          : undefined
      }
      slotProps={{
        root: {
          style: {
            // should be higher than Popover
            zIndex: 1301,
            display: 'flex',
            boxShadow: '-1px -1px 10px rgba(0, 0, 0, 0.2)',
            borderRadius: 4,
            overflow: 'hidden',
            ...style,
          },
        },
      }}
    >
      <div onClick={handleClick}>{children}</div>
    </MuiPopper>
  );
};
