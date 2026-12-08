import { useLayoutEffect, useRef } from 'preact/hooks';

type CustomElementProps = {
  nativeElement: HTMLDivElement;
  onDestroy?: () => void;
};

/**
 * Preact component that shows a native DOM element inside a container filling its parent
 * (100% width and height). Used by `createWrapperElement` to pass content rendered by a
 * framework wrapper to an `sdk-ui` component.
 *
 * The native element is moved (not copied) into the container. If a different element is passed
 * later, it is appended too; the previous one is not removed.
 *
 * @param props - The native element to show (`nativeElement`) and an optional callback
 *   (`onDestroy`) run when the component unmounts, or before a different callback replaces it.
 * @returns The container element.
 * @internal
 */
export const CustomElement = (props: CustomElementProps) => {
  const { nativeElement, onDestroy } = props;
  const contentRef = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    if (contentRef.current) {
      contentRef.current.appendChild(nativeElement);
    }
  }, [nativeElement]);

  useLayoutEffect(() => {
    return () => {
      if (onDestroy) {
        onDestroy();
      }
    };
  }, [onDestroy]);

  return <div ref={contentRef} style="width: 100%; height: 100%"></div>;
};
