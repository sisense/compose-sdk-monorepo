import { createContext, useContext } from 'react';

import { type Bounds, insetRect } from '../core/anchor-position';

/**
 * The editor's frame, as everything that floats over it needs it: where to stay, and where to render.
 */
export interface PopupFrame {
  /** The viewport area every popup stays inside: the editor's frame, 8px in. Measured per call. */
  getBounds: () => Bounds;
  /** The layer above every section of the editor that popups render into, once it is mounted. */
  getLayer: () => HTMLElement | null;
}

/**
 * The area popups stay inside: `element`'s rectangle, 8px in, or the window's without one.
 *
 * @param element - The editor's frame, once it is mounted.
 * @returns The bounds, in viewport coordinates.
 */
export const boundsOf = (element: HTMLElement | null): Bounds =>
  insetRect(
    element?.getBoundingClientRect() ?? {
      top: 0,
      left: 0,
      right: window.innerWidth,
      bottom: window.innerHeight,
    },
  );

/** Provided by the editor's dialog around everything it renders. Without it: the window, no layer. */
export const PopupFrameContext = createContext<PopupFrame>({
  getBounds: () => boundsOf(null),
  getLayer: () => null,
});

/**
 * The frame of the editor the caller renders in.
 *
 * @returns Its bounds and its popup layer — the window and no layer outside an editor, as for a
 *   component rendered on its own.
 */
export const usePopupFrame = (): PopupFrame => useContext(PopupFrameContext);
