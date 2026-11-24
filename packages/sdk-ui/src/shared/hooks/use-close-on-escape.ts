import { useEffect, useLayoutEffect, useRef } from 'react';
import { unstable_batchedUpdates } from 'react-dom';

/**
 * The layers open on the page that close on Escape, oldest first. Only the newest takes the key:
 * of two open at once, one press closes one, and a layer on its way out — a menu waiting out its
 * card's close delay — does not close with the one just opened.
 */
const escapeLayers: object[] = [];

/**
 * Closes a layer — a menu, a popover, a dropdown — on Escape, before anything under it sees the
 * key: neither the field with the focus nor a dialog the layer opened in, which would take the same
 * press as its own close. Of several layers open at once, only the newest closes. A press an input
 * method takes to cancel what it is composing, or one something already handled, is left alone.
 *
 * @param onClose - Closes the layer. The latest one is called, so it may be a new function on every
 *   render.
 * @param enabled - Whether the layer is open; a closed one takes no key.
 */
export function useCloseOnEscape(onClose: () => void, enabled = true): void {
  // The latest handler, for a listener that subscribes once per opening. Written after each commit,
  // never during render, so it is current before any key can reach the listener.
  const onCloseRef = useRef(onClose);
  useLayoutEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!enabled) return;
    const layer = {};
    escapeLayers.push(layer);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.isComposing || event.defaultPrevented) return;
      if (escapeLayers[escapeLayers.length - 1] !== layer) return;
      event.preventDefault();
      event.stopPropagation();
      // A document listener is outside React's events, which a legacy root batches only inside.
      unstable_batchedUpdates(() => onCloseRef.current());
    };
    // The capture phase on the document comes before every other listener for the key.
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      escapeLayers.splice(escapeLayers.indexOf(layer), 1);
    };
  }, [enabled]);
}
