import {
  type RefCallback,
  type RefObject,
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import {
  fitQueryDefinitionToRow,
  QUERY_DEFINITION_ROW_GAP,
  type QueryDefinitionFit,
} from './query-definition-overflow';
import type { QueryDefinitionViewModel } from './types';

type Measurements = {
  readonly itemWidths: readonly number[];
  readonly overflowWidth: number;
};

const sameWidths = (a: readonly number[], b: readonly number[]): boolean =>
  a.length === b.length && a.every((width, index) => width === b[index]);

/**
 * Observes an element's size and calls `onResize` once now and on every change.
 * Does nothing where `ResizeObserver` is unavailable.
 *
 * @param element - The element to observe.
 * @param onResize - Called now and whenever the element is resized.
 * @returns A function that stops observing.
 */
const observeSize = (element: Element, onResize: () => void): (() => void) => {
  onResize();
  if (typeof ResizeObserver === 'undefined') {
    return () => undefined;
  }
  const observer = new ResizeObserver(onResize);
  observer.observe(element);
  return () => observer.disconnect();
};

/**
 * Result of {@link useQueryDefinitionOverflow}.
 */
export type UseQueryDefinitionOverflowResult = {
  /** Attach to the single-row container whose width bounds the items. */
  readonly rowRef: RefCallback<HTMLDivElement>;
  /**
   * Attach to an off-screen layer that renders every view model item followed by one "+N"
   * indicator, each as a direct child, at natural width.
   */
  readonly measureRef: RefObject<HTMLDivElement | null>;
  /** What fits on the row; `undefined` until measured, when everything should be shown. */
  readonly fit: QueryDefinitionFit | undefined;
};

/**
 * Measures a query definition row and decides which pills fit on it.
 * Side effects (layout reads and resize observation) live here; the decision itself is the pure
 * {@link fitQueryDefinitionToRow}.
 *
 * @param viewModel - Ordered pills and connectors that are rendered in the measure layer.
 * @param enabled - When `false`, nothing is measured and `fit` stays `undefined`.
 * @returns Refs to attach and the current fit.
 */
export function useQueryDefinitionOverflow(
  viewModel: QueryDefinitionViewModel,
  enabled: boolean,
): UseQueryDefinitionOverflowResult {
  const measureRef = useRef<HTMLDivElement>(null);
  const [rowElement, setRowElement] = useState<HTMLDivElement | null>(null);
  const [availableWidth, setAvailableWidth] = useState<number | undefined>(undefined);
  const [measurements, setMeasurements] = useState<Measurements | undefined>(undefined);

  // The row is absent while the query is empty. Assigning `ref.current` does not rerun an effect,
  // so the callback records mount and unmount and the effect below follows that element.
  const rowRef = useCallback((node: HTMLDivElement | null) => {
    setRowElement(node);
  }, []);

  useLayoutEffect(() => {
    return enabled && rowElement
      ? observeSize(rowElement, () => setAvailableWidth(rowElement.getBoundingClientRect().width))
      : undefined;
  }, [enabled, rowElement]);

  const measure = useCallback((layer: HTMLElement) => {
    const widths = Array.from(layer.children, (child) => child.getBoundingClientRect().width);
    const itemWidths = widths.slice(0, -1);
    const overflowWidth = widths[widths.length - 1] ?? 0;
    setMeasurements((previous) =>
      previous &&
      previous.overflowWidth === overflowWidth &&
      sameWidths(previous.itemWidths, itemWidths)
        ? previous
        : { itemWidths, overflowWidth },
    );
  }, []);

  // Re-measure whenever the items change, and when the layer resizes (web fonts loading, theme).
  useLayoutEffect(() => {
    const layer = measureRef.current;
    return enabled && layer ? observeSize(layer, () => measure(layer)) : undefined;
  }, [enabled, viewModel, measure]);

  const fit = useMemo(
    () =>
      enabled && availableWidth !== undefined && measurements !== undefined
        ? fitQueryDefinitionToRow(viewModel, {
            ...measurements,
            availableWidth,
            gap: QUERY_DEFINITION_ROW_GAP,
          })
        : undefined,
    [enabled, viewModel, availableWidth, measurements],
  );

  return { rowRef, measureRef, fit };
}
