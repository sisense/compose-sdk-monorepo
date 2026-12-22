import type { CSSProperties, ReactNode } from 'react';
import { useCallback, useEffect, useMemo, useRef } from 'react';

import styled from '@emotion/styled';
import throttle from 'lodash-es/throttle';

/** Scroll event data reported by the scroll wrapper. */
export type ScrollWrapperOnScrollEvent = {
  top: number;
  direction: 'down' | 'up';
};

const ON_SCROLL_THROTTLE_MS = 300;

const Wrapper = styled.div`
  max-height: 100%;
  overflow: auto;
`;

type ScrollWrapperProps = {
  onScroll?: (event: ScrollWrapperOnScrollEvent) => void;
  style?: CSSProperties;
  children: ReactNode;
};

/**
 * Scrollable container that reports scroll position and direction.
 *
 * @param props - The children, an optional style, and an `onScroll` callback, throttled to one
 *   call per 300 ms, that gets the scroll direction and the position as a fraction (0 to 1)
 *   of the scrollable distance; when the content does not overflow, that distance is zero and
 *   the position is not a number.
 * @returns The scrollable container.
 */
export const ScrollWrapper = (props: ScrollWrapperProps) => {
  const { onScroll, style, children } = props;
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const prevScrollTop = useRef(0);

  const throttledOnScroll = useMemo(
    () => (onScroll ? throttle(onScroll, ON_SCROLL_THROTTLE_MS) : undefined),
    [onScroll],
  );

  const scrollHandler = useCallback(
    (event: Event) => {
      const target = event.target as HTMLElement;
      const top = target.scrollTop / (target.scrollHeight - target.clientHeight);
      const direction = target.scrollTop > prevScrollTop.current ? 'down' : 'up';

      prevScrollTop.current = target.scrollTop;
      throttledOnScroll?.({ top, direction });
    },
    [throttledOnScroll],
  );

  useEffect(() => {
    const target = wrapperRef.current;
    target?.addEventListener('scroll', scrollHandler);
    return () => {
      target?.removeEventListener('scroll', scrollHandler);
    };
  }, [scrollHandler]);

  return (
    <Wrapper ref={wrapperRef} style={style}>
      {children}
    </Wrapper>
  );
};
