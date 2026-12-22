import { useCallback, useRef, useState } from 'react';

/**
 * Observes an element's content width with a `ResizeObserver`.
 *
 * @returns A callback ref for the element, and its latest content width in CSS pixels (`0` while no
 * element is attached).
 */
export const useElementWidth = <T extends HTMLElement>(): {
  ref: (node: T | null) => void;
  width: number;
} => {
  const [width, setWidth] = useState(0);
  const observerRef = useRef<ResizeObserver | null>(null);

  // React calls the ref with null when the element goes, and with the new element when it is
  // replaced, so the observer is disconnected there; no effect cleanup is needed.
  const ref = useCallback((node: T | null) => {
    observerRef.current?.disconnect();
    observerRef.current = null;
    if (!node) {
      setWidth(0);
      return;
    }
    setWidth(node.clientWidth);
    // A runtime without ResizeObserver gets the width read once, on attach, rather than a throw.
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) setWidth(entry.contentRect.width);
    });
    observer.observe(node);
    observerRef.current = observer;
  }, []);

  return { ref, width };
};
