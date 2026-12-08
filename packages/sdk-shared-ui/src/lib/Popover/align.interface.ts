/**
 * Anchor points used to align a popover with its target: a vertical edge (top, center, bottom)
 * combined with a horizontal one (left, center, right).
 */
export enum AlignPoints {
  topLeft = 'tl',
  topCenter = 'tc',
  topRight = 'tr',
  centerLeft = 'cl',
  centerCenter = 'cc',
  centerRight = 'cr',
  bottomLeft = 'bl',
  bottomCenter = 'bc',
  bottomRight = 'br',
}

type OffsetType = number | `${number}%`;

/**
 * Alignment of a popover with its target: the anchor `points` of the popover and the target, an
 * `offset` of the popover and a `targetOffset` of the target (in pixels, or as a percentage of
 * their size), and whether to shift the popover to keep it in view on `overflow`.
 */
export interface PositioningConfig {
  points?: AlignPoints[];
  offset?: OffsetType[];
  targetOffset?: OffsetType[]; // ['30%', '40%'] - the offset targetNode by 30% of targetNode width in x and 40% of targetNode height in y
  overflow?: { adjustX?: boolean; adjustY?: boolean };
}
