import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Observes an HTML element's height via `ResizeObserver` and reports the latest
 * measured height in CSS pixels.
 *
 * Returns a callback ref to attach to the target element and the current height.
 * Height is `0` while no element is attached. The observer is re-bound when the
 * attached node changes and disconnected on unmount.
 *
 * @returns The callback ref to attach and the element's latest height in CSS pixels.
 * @example
 * ```tsx
 * const { ref, height } = useElementHeight<HTMLDivElement>();
 * return <div ref={ref}>{height}px</div>;
 * ```
 */
export function useElementHeight<T extends HTMLElement = HTMLElement>(): {
  ref: (node: T | null) => void;
  height: number;
} {
  const [height, setHeight] = useState(0);
  const observerRef = useRef<ResizeObserver | null>(null);
  const observedNodeRef = useRef<T | null>(null);

  const observe = useCallback((node: T) => {
    // A runtime without ResizeObserver gets the height read once, on attach, rather than a throw.
    if (typeof ResizeObserver === 'undefined') return;

    if (!observerRef.current) {
      observerRef.current = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (!entry) return;
        // Prefer the border-box metric (matches the seed below) so that padded or bordered
        // elements don't visibly "jump" on the first tick. Falls back to `contentRect.height`
        // (content-box) on browsers without `borderBoxSize` support.
        const borderBox = entry.borderBoxSize?.[0];
        const nextHeight = borderBox ? borderBox.blockSize : entry.contentRect.height;
        setHeight(nextHeight);
      });
    }
    observerRef.current.observe(node);
  }, []);

  const ref = useCallback(
    (node: T | null) => {
      // Disconnect from a previously observed node before binding to the new one.
      if (observerRef.current && observedNodeRef.current) {
        observerRef.current.unobserve(observedNodeRef.current);
      }
      observedNodeRef.current = node;

      if (!node) {
        setHeight(0);
        return;
      }

      observe(node);
      // Seed with a synchronous read (border-box, matches the observer's `borderBoxSize`) so the
      // first paint isn't a frame behind.
      setHeight(node.offsetHeight);
    },
    [observe],
  );

  useEffect(() => {
    // StrictMode's simulated remount runs the cleanup and then this effect again, but React 18
    // does not call the ref again: observe the node it already holds, or the height goes stale.
    if (observedNodeRef.current && !observerRef.current) observe(observedNodeRef.current);
    // Disconnect the observer on unmount.
    return () => {
      observerRef.current?.disconnect();
      observerRef.current = null;
    };
  }, [observe]);

  return { ref, height };
}
