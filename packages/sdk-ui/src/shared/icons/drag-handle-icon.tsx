import type { SVGProps } from 'react';

/**
 * Drag handle icon: a 2x3 grid of squares (20x20).
 *
 * @param props - SVG attributes spread onto the root `svg` element; `color` sets the fill and
 *   defaults to `'#131f29'`.
 * @returns The SVG element.
 */
export const DragHandleIcon = (props: SVGProps<SVGSVGElement>) => {
  const { color = '#131f29', ...rest } = props;
  return (
    <svg
      width="20"
      height="20"
      xmlns="http://www.w3.org/2000/svg"
      fill={color}
      version="1.1"
      viewBox="0 0 32 32"
      {...rest}
    >
      <rect x="10" y="6" width="4" height="4" />
      <rect x="18" y="6" width="4" height="4" />
      <rect x="10" y="14" width="4" height="4" />
      <rect x="18" y="14" width="4" height="4" />
      <rect x="10" y="22" width="4" height="4" />
      <rect x="18" y="22" width="4" height="4" />
    </svg>
  );
};
