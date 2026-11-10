import { css, keyframes } from '@emotion/react';

/**
 * One turn, for spinners.
 */
export const spin = keyframes`
  to {
    transform: rotate(360deg);
  }
`;

/**
 * A highlight crossing its track left to right, for a bar that shows work in progress.
 */
export const sweep = keyframes`
  0% {
    transform: translateX(-100%);
  }
  100% {
    transform: translateX(300%);
  }
`;

/**
 * A slim scrollbar that only appears while the pointer is over the list it belongs to.
 */
export const scrollArea = css`
  scrollbar-width: thin;
  scrollbar-color: transparent transparent;
  &:hover {
    scrollbar-color: rgba(19, 29, 36, 0.22) transparent;
  }
  &::-webkit-scrollbar {
    width: 6px;
    height: 6px;
  }
  &::-webkit-scrollbar-track {
    background: transparent;
  }
  &::-webkit-scrollbar-thumb {
    background: transparent;
    border-radius: 3px;
  }
  &:hover::-webkit-scrollbar-thumb {
    background: rgba(19, 29, 36, 0.22);
  }
  &::-webkit-scrollbar-thumb:hover {
    background: rgba(19, 29, 36, 0.38);
  }
`;
