import type { SVGProps } from 'react';

/**
 * Equals sign icon.
 *
 * @param props - SVG props passed through to the root `svg`; `color` sets the sign color.
 * @returns The icon element.
 */
export const EqualIcon = (props: Pick<SVGProps<SVGElement>, 'width' | 'height' | 'color'>) => (
  <svg width="24" height="24" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" {...props}>
    <path fill={props.color ?? '#5B6372'} d="M9 11h7v1H9v-1zm0 2h7v1H9v-1z"></path>
  </svg>
);
