import { useEffect, useRef, useState } from 'react';

import styled from '@emotion/styled';

import { useEditorTranslation } from '../hooks/use-editor-translation';
import { tokens as T } from '../tokens';

/** How far ArrowUp / ArrowDown move the splitter, in px. */
const KEY_STEP = 16;

/**
 * Props for {@link PreviewSplitter}.
 */
export interface PreviewSplitterProps {
  /** Called with the preview's new height, in px. */
  onResize: (height: number) => void;
}

const heightOf = (el: Element | null) => el?.getBoundingClientRect().height ?? 0;
const minHeightOf = (el: Element | null) =>
  el ? Number.parseFloat(getComputedStyle(el).minHeight) || 0 : 0;

/**
 * The strip between the formula card (the element before it) and the results preview (the element
 * after it): drag it — or focus it and press ArrowUp / ArrowDown — to give the preview more or less
 * of the column, between the two cards' own `minHeight`s. It sits in the column's gap, so it adds
 * no space of its own.
 *
 * @param props - The resize callback.
 * @returns The splitter.
 */
export function PreviewSplitter(props: PreviewSplitterProps) {
  const { onResize } = props;
  const { t } = useEditorTranslation();
  const [dragging, setDragging] = useState(false);
  // Ends a drag in progress; also run on unmount, so no window listener outlives the splitter.
  const stopDrag = useRef<(() => void) | null>(null);
  useEffect(() => () => stopDrag.current?.(), []);

  // The preview's height now, and the range it may take: down to its own minimum, up to everything
  // the formula card has above its minimum.
  const measure = (strip: HTMLElement) => {
    const formula = strip.previousElementSibling;
    const preview = strip.nextElementSibling;
    const min = minHeightOf(preview);
    const now = heightOf(preview);
    return { now, min, max: Math.max(min, now + heightOf(formula) - minHeightOf(formula)) };
  };
  const clampHeight = (height: number, min: number, max: number) =>
    Math.round(Math.min(Math.max(height, min), max));

  return (
    <Strip
      role="separator"
      aria-orientation="horizontal"
      aria-label={t('formulaEditor.editor.resizePreview')}
      tabIndex={0}
      onMouseDown={(event) => {
        if (event.button !== 0) return;
        // No text selection while the pointer drags across the cards.
        event.preventDefault();
        const startY = event.clientY;
        const { now, min, max } = measure(event.currentTarget);
        const onMove = (move: MouseEvent) =>
          onResize(clampHeight(now - (move.clientY - startY), min, max));
        const onUp = () => stopDrag.current?.();
        window.addEventListener('mousemove', onMove);
        window.addEventListener('mouseup', onUp);
        stopDrag.current = () => {
          window.removeEventListener('mousemove', onMove);
          window.removeEventListener('mouseup', onUp);
          stopDrag.current = null;
          setDragging(false);
        };
        setDragging(true);
      }}
      onKeyDown={(event) => {
        if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
        event.preventDefault();
        const { now, min, max } = measure(event.currentTarget);
        onResize(clampHeight(now + (event.key === 'ArrowUp' ? KEY_STEP : -KEY_STEP), min, max));
      }}
    >
      <Grip $dragging={dragging} />
    </Strip>
  );
}

const Strip = styled.div`
  flex: none;
  height: 10px;
  /* The column's 10px gap, taken rather than added to: the cards keep their spacing. */
  margin: -10px 0;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: row-resize;
  /* The grip darkens under the pointer, as it does while dragging. */
  &:hover > * {
    background: ${T.borderStrong};
  }
`;
// Quiet on purpose: a hint that the strip moves, not a control competing with the cards.
const Grip = styled.div<{ $dragging: boolean }>`
  width: 28px;
  height: 3px;
  border-radius: 4px;
  background: ${({ $dragging }) => ($dragging ? T.borderStrong : T.borderDefault)};
`;
