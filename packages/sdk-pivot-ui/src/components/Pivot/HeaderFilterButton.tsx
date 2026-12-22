import React, { useCallback } from 'react';

import { PanelType, UserType } from '@sisense/sdk-pivot-query-client';
import cn from 'classnames';

import type { PivotTreeNode } from '../../data-handling';
import {
  ICON_HEADER_FILTER,
  ICON_HEADER_FILTER_ACTIVE,
  ICON_HEADER_FILTER_MEMBER,
} from '../PivotTable/classes.js';

/**
 * How the pivot draws the filter button of one Rows or Columns field.
 */
export type PivotHeaderFilterState = {
  /**
   * The button's accessible name, such as "Filter Region". It says when the field is filtered,
   * such as "Filter Region, filtered": the button opens a dialog, so its state is in its name,
   * not in `aria-pressed`.
   */
  label: string;
  /** Whether the field has a filter: the button is drawn filled, and always shown. */
  isFiltered: boolean;
  /** Whether the field's filter editor is open. */
  isOpen: boolean;
};

/**
 * The colors of the filter buttons. Each must have a contrast of at least 3:1 with the header
 * background (WCAG 1.4.11); when one is not given, the button takes the header's text color.
 */
export type PivotHeaderFilterColors = {
  /** The outline of the button of a field that has no filter. */
  icon?: string;
  /** The fill of the button of a filtered field. */
  activeFill?: string;
  /** The outline of the button of a filtered field. */
  activeStroke?: string;
};

/**
 * Header filtering: which Rows and Columns fields show a filter button, and what a click does.
 *
 * The pivot only draws the buttons; the filter editor belongs to the host.
 */
export type PivotHeaderFilterOptions = {
  /**
   * Returns how to draw the filter button of a field, or `null` to draw none.
   *
   * @param jaqlIndex - The field's index in the pivot query (`field.index`).
   */
  getState: (jaqlIndex: number) => PivotHeaderFilterState | null;
  /**
   * Called when the user activates a field's filter button.
   *
   * @param jaqlIndex - The field's index in the pivot query (`field.index`).
   * @param trigger - The button, to anchor the editor to.
   */
  onOpen: (jaqlIndex: number, trigger: HTMLElement) => void;
  /** The colors of the buttons, from the host's theme. */
  colors?: PivotHeaderFilterColors;
};

type TreeNodeLike = { jaqlIndex?: number; metadataType?: string; userType?: string };

const isColumnsMemberNode = (treeNode: TreeNodeLike): boolean =>
  treeNode.metadataType === PanelType.COLUMNS &&
  treeNode.userType !== UserType.CORNER &&
  treeNode.userType !== UserType.SUB_TOTAL &&
  treeNode.userType !== UserType.GRAND_TOTAL &&
  typeof treeNode.jaqlIndex === 'number';

/**
 * Returns the field index a header cell filters, when the cell is a field header that can show a
 * filter button: a Rows dimension's title in the corner, or a member of a Columns dimension.
 *
 * @param treeNode - The header cell's tree node.
 * @returns The field's index in the pivot query, or `undefined` for any other cell.
 */
export const getHeaderFilterJaqlIndex = (treeNode?: PivotTreeNode): number | undefined => {
  if (!treeNode || typeof treeNode.jaqlIndex !== 'number') {
    return undefined;
  }
  if (!Number.isFinite(treeNode.jaqlIndex)) {
    return undefined;
  }
  const isRowsTitle =
    treeNode.userType === UserType.CORNER && treeNode.metadataType === PanelType.ROWS;
  return isRowsTitle || isColumnsMemberNode(treeNode) ? treeNode.jaqlIndex : undefined;
};

/**
 * Returns whether a header cell is a Columns member rather than a Rows title. Either button shows
 * on hover of its header row, on keyboard focus, and while the field is filtered.
 *
 * @param treeNode - The header cell's tree node.
 * @returns `true` for a Columns member.
 */
export const isHeaderFilterMember = (treeNode?: PivotTreeNode): boolean =>
  !!treeNode && isColumnsMemberNode(treeNode);

const toColorVariables = (colors?: PivotHeaderFilterColors): React.CSSProperties | undefined => {
  if (!colors) {
    return undefined;
  }
  const variables: Record<string, string> = {};
  if (colors.icon) variables['--pivot-header-filter-color'] = colors.icon;
  if (colors.activeFill) variables['--pivot-header-filter-active-fill'] = colors.activeFill;
  if (colors.activeStroke) variables['--pivot-header-filter-active-stroke'] = colors.activeStroke;
  return variables;
};

type Props = {
  jaqlIndex: number;
  state: PivotHeaderFilterState;
  onOpen: PivotHeaderFilterOptions['onOpen'];
  colors?: PivotHeaderFilterColors;
  /** A Columns member rather than a Rows title. */
  isMember?: boolean;
};

const stopPropagation = (event: React.SyntheticEvent) => {
  event.stopPropagation();
};

/**
 * The filter button of a field header cell: a thin funnel, filled while the field is filtered.
 *
 * @param props - The field index, how to draw the button, and the open handler.
 * @returns The button.
 */
export const HeaderFilterButton = (props: Props) => {
  const { jaqlIndex, state, onOpen, colors, isMember = false } = props;

  const handleClick = useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      event.preventDefault();
      event.stopPropagation();
      onOpen(jaqlIndex, event.currentTarget);
    },
    [jaqlIndex, onOpen],
  );

  return (
    <button
      type="button"
      className={cn(
        ICON_HEADER_FILTER,
        state.isFiltered && ICON_HEADER_FILTER_ACTIVE,
        isMember && ICON_HEADER_FILTER_MEMBER,
      )}
      style={toColorVariables(colors)}
      aria-label={state.label}
      aria-haspopup="dialog"
      aria-expanded={state.isOpen}
      onClick={handleClick}
      // the cell selects or drills on mouse down and context menu; the button must not
      onMouseDown={stopPropagation}
      onContextMenu={stopPropagation}
      onKeyDown={stopPropagation}
    >
      <svg width="13" height="13" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path
          d="M3 4h18l-7 8v7l-4-2v-5L3 4z"
          strokeWidth="1.25"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </button>
  );
};
