import type { ReactNode } from 'react';

import styled from '@emotion/styled';

import { tokens as T } from '../tokens';

/** Props of {@link AggregationGlyph}. */
interface AggregationGlyphProps {
  /** An aggregation option's `glyph`: `Σ`, `#`, `|#|`, `↓`, `↑`, `⌀`, `~`, `σ²` or `σ`; anything else is drawn as text. */
  glyph: string;
  /** Width and height in pixels. */
  size?: number;
  /** Stroke colour; defaults to the text colour around it. */
  color?: string;
}

/** Each math mark as strokes in a 16px box: what the aggregation menu says with a character. */
const MARKS: Readonly<Record<string, ReactNode>> = {
  Σ: <path d="M11.5 3.5h-7L8 8l-3.5 4.5h7" />,
  '#': <path d="M6.2 3l-1 10M10.8 3l-1 10M3 6.2h10.3M2.7 9.8H13" />,
  '|#|': (
    <>
      <path d="M5.6 3.8l-.8 8.4M10.4 3.8l-.8 8.4M3.6 6.4h8.8M3.4 9.6h8.8" />
      <path d="M1.5 3v10M14.5 3v10" />
    </>
  ),
  '↓': <path d="M8 3v9.5M4.3 8.8L8 12.5l3.7-3.7" />,
  '↑': <path d="M8 13V3.5M4.3 7.2L8 3.5l3.7 3.7" />,
  '⌀': (
    <>
      <circle cx="8" cy="8" r="3.8" />
      <path d="M4 12L12 4" />
    </>
  ),
  '~': <path d="M2.5 9.5c1.4-3.4 3-3.4 5.5-1.2s4.1 2.2 5.5-1.2" />,
  σ: (
    <>
      <circle cx="7.3" cy="9.2" r="3.2" />
      <path d="M7.3 6H13" />
    </>
  ),
  'σ²': (
    <>
      <circle cx="6.6" cy="9.4" r="3" />
      <path d="M6.6 6.4H11" />
      <path d="M11.8 3.4h2.4v1.2l-2.4 1.8v.8h2.6" />
    </>
  ),
};

/**
 * An aggregation's mark: the math symbol the product shows for it — Σ for a sum, # for a count,
 * ⌀ for an average — drawn as a 16px icon in place of the character, so the marks share a stroke
 * and a size. A mark with no drawing here (a date level's `Y`, `Q`, `M`) stays text.
 *
 * @param props - The glyph and how to draw it.
 * @returns The icon, or the glyph as text.
 */
export function AggregationGlyph(props: AggregationGlyphProps) {
  const { glyph, size = 16, color = 'currentColor' } = props;
  const mark = MARKS[glyph];
  if (!mark) return <TextMark>{glyph}</TextMark>;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke={color}
      strokeWidth={1.3}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      data-glyph={glyph}
    >
      {mark}
    </svg>
  );
}

const TextMark = styled.span`
  font-family: ${T.fontCode};
  font-size: 11px;
  line-height: 1;
`;
