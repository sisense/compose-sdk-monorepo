import { css } from '@emotion/react';
import styled from '@emotion/styled';

import { OVERLAY_ROWS_PER_PAGE_SELECT } from '../PaginationPanel/classes';
import { TABLEGRID_DATA } from '../PivotTable/classes';
import { PIVOT_SELECTABLE_TABLE, PIVOT_WITH_BOTTOM_PADDING } from './classes';

export type PivotFillOptionsProps = {
  alternatingRows?: boolean;
  alternatingColumns?: boolean;
  columnsHeaders?: boolean;
  rowMembers?: boolean;
  totals?: boolean;
};

const DEFAULT_TEXT_COLOR = '#5B6372';
const DEFAULT_LINE_HEIGHT = 16;
const LINE_HEIGHT_RATIO = 1.2;
const DEFAULT_FILL_COLOR = 'rgba(244, 244, 244, 1)';
const DEFAULT_ADDITIONAL_FILL_COLOR = 'rgba(239, 239, 239, 1)';

/**
 * Line height of a cell's text for a font size, never below the default 16px.
 *
 * @param fontSize - The cell font size in pixels.
 * @returns The line height in pixels.
 */
const toLineHeight = (fontSize: number): number =>
  Math.max(DEFAULT_LINE_HEIGHT, Math.round(fontSize * LINE_HEIGHT_RATIO));

export const PivotStylingWrapper = styled.div<{
  fontFamily?: string;
  fontSize?: number;
  textColor?: string;
  backgroundColor?: string;
  fillColor?: string;
  additionalFillColor?: string;
  alternatingRowsFillColor?: string;
  alternatingColumnsFillColor?: string;
  fillOptions?: PivotFillOptionsProps;
  navigationPrimaryColor?: string;
  navigationSecondaryColor?: string;
  selectionColor?: string;
}>`
  &,
  .table-grid {
    font-family: ${(props) => props.fontFamily};
  }

  .table-grid__row > .table-grid__cell {
    color: ${DEFAULT_TEXT_COLOR};
  }

  ${(props) =>
    props.backgroundColor !== undefined &&
    // A resolved color, the widget's own or the theme's, doubles the class (`&&`): a host
    // stylesheet that colors the grid with the same specificity and loads later would otherwise
    // win over it. Only a color that resolves to nothing keeps the single class, so a host theme
    // decides then.
    css`
      &&,
      && .table-grid {
        background-color: ${props.backgroundColor};
      }
    `}

  ${(props) =>
    props.textColor !== undefined &&
    // Doubled class for the same reason as the background above.
    css`
      && .table-grid__row > .table-grid__cell {
        color: ${props.textColor};
      }
    `}

  ${(props) =>
    props.fontSize !== undefined &&
    // Doubled class (`&&`): the pivot's own stylesheet sets the cell text size with
    // `body .sisense-pivot__multi-grid .table-grid__content`, which a single class would lose to.
    css`
      && .table-grid__content {
        font-size: ${props.fontSize}px;
        line-height: ${toLineHeight(props.fontSize)}px;
      }
    `}

  ${(props) =>
    props.fillOptions?.alternatingRows &&
    css`
      .table-grid__cell--data.table-grid__cell--row-level-last.table-grid__cell--row-sibling-odd:not(
          .table-grid__cell--row-user-type-subTotal
        ):not(.table-grid__cell--row-user-type-grandTotal):not(.table-grid__cell--drilled):not(
          .table-grid__cell--selected
        ) {
        background-color: ${props.alternatingRowsFillColor ||
        props.fillColor ||
        DEFAULT_FILL_COLOR};
        color: ${props.textColor || DEFAULT_TEXT_COLOR};
      }
      .table-grid__cell--rows.table-grid__cell--level-last.table-grid__cell--sibling-odd:not(
          .table-grid__cell--user-type-subTotal
        ):not(.table-grid__cell--user-type-grandTotal):not(.table-grid__cell--drilled):not(
          .table-grid__cell--selected
        ) {
        background-color: ${props.alternatingRowsFillColor ||
        props.fillColor ||
        DEFAULT_FILL_COLOR};
        color: ${props.textColor || DEFAULT_TEXT_COLOR};
      }
      .table-grid--bottom.table-grid--right
        .table-grid__cell--row-level-last.table-grid__cell--row-sibling-odd:not(
          .table-grid__cell--row-user-type-subTotal
        ):not(.table-grid__cell--row-user-type-grandTotal):not(.table-grid__cell--drilled):not(
          .table-grid__cell--selected
        ) {
        background-color: ${props.alternatingRowsFillColor ||
        props.fillColor ||
        DEFAULT_FILL_COLOR};
        color: ${props.textColor || DEFAULT_TEXT_COLOR};
      }
      .table-grid--bottom.table-grid--left
        .table-grid__cell--level-last.table-grid__cell--sibling-odd:not(
          .table-grid__cell--user-type-subTotal
        ):not(.table-grid__cell--user-type-grandTotal):not(.table-grid__cell--drilled):not(
          .table-grid__cell--selected
        ) {
        background-color: ${props.alternatingRowsFillColor ||
        props.fillColor ||
        DEFAULT_FILL_COLOR};
        color: ${props.textColor || DEFAULT_TEXT_COLOR};
      }
    `}

  ${(props) =>
    props.fillOptions?.alternatingColumns &&
    css`
      .table-grid--bottom.table-grid--left .table-grid__column:nth-of-type(even),
      .table-grid--bottom.table-grid--right .table-grid__column:nth-of-type(even) {
        background-color: ${props.alternatingColumnsFillColor ||
        props.fillColor ||
        DEFAULT_FILL_COLOR};
        color: ${props.textColor || DEFAULT_TEXT_COLOR};
      }
    `}

  ${(props) =>
    props.fillOptions?.columnsHeaders &&
    css`
      .table-grid--top.table-grid--left
        .table-grid__cell:not(.table-grid__cell--drilled):not(.table-grid__cell--selected),
      .table-grid--top.table-grid--right
        .table-grid__cell:not(.table-grid__cell--drilled):not(.table-grid__cell--selected) {
        background-color: ${props.fillColor || DEFAULT_FILL_COLOR};
        color: ${props.textColor || DEFAULT_TEXT_COLOR};
      }
      .table-grid__cell--corner.table-grid__cell:not(.table-grid__cell--drilled):not(
          .table-grid__cell--selected
        ),
      .table-grid__cell--columns.table-grid__cell:not(.table-grid__cell--drilled):not(
          .table-grid__cell--selected
        ) {
        background-color: ${props.fillColor || DEFAULT_FILL_COLOR};
        color: ${props.textColor || DEFAULT_TEXT_COLOR};
      }
    `}

  ${(props) =>
    props.fillOptions?.rowMembers &&
    css`
      .table-grid--bottom.table-grid--left
        .table-grid__cell:not(.table-grid__cell--drilled):not(.table-grid__cell--selected):not(
          .table-grid__cell--user-type-subTotal
        ):not(.table-grid__cell--user-type-grandTotal) {
        background-color: ${props.fillColor || DEFAULT_FILL_COLOR};
        color: ${props.textColor || DEFAULT_TEXT_COLOR};
      }
      .table-grid__cell--rows.table-grid__cell:not(.table-grid__cell--drilled):not(
          .table-grid__cell--selected
        ):not(.table-grid__cell--user-type-subTotal):not(.table-grid__cell--user-type-grandTotal) {
        background-color: ${props.fillColor || DEFAULT_FILL_COLOR};
        color: ${props.textColor || DEFAULT_TEXT_COLOR};
      }
    `}

  ${(props) =>
    props.fillOptions?.rowMembers &&
    css`
      .table-grid--bottom.table-grid--left
        .table-grid__cell:not(.table-grid__cell--drilled):not(.table-grid__cell--selected):not(
          .table-grid__cell--user-type-subTotal
        ):not(.table-grid__cell--user-type-grandTotal) {
        background-color: ${props.fillColor || DEFAULT_FILL_COLOR};
        color: ${props.textColor || DEFAULT_TEXT_COLOR};
      }
      .table-grid__cell--rows.table-grid__cell:not(.table-grid__cell--drilled):not(
          .table-grid__cell--selected
        ):not(.table-grid__cell--user-type-subTotal):not(.table-grid__cell--user-type-grandTotal) {
        background-color: ${props.fillColor || DEFAULT_FILL_COLOR};
        color: ${props.textColor || DEFAULT_TEXT_COLOR};
      }
    `}

  ${(props) =>
    props.fillOptions?.totals &&
    css`
      .table-grid--bottom.table-grid--left .table-grid__cell--user-type-subTotal,
      .table-grid--bottom.table-grid--left .table-grid__cell--user-type-grandTotal {
        background-color: ${props.additionalFillColor || DEFAULT_ADDITIONAL_FILL_COLOR};
        color: ${props.textColor || DEFAULT_TEXT_COLOR};
      }
      .table-grid--bottom.table-grid--right {
        .table-grid__cell--row-user-type-subTotal,
        .table-grid__cell--row-user-type-grandTotal,
        .table-grid__cell--col-user-type-subTotal,
        .table-grid__cell--col-user-type-grandTotal {
          background-color: ${props.additionalFillColor || DEFAULT_ADDITIONAL_FILL_COLOR};
          color: ${props.textColor || DEFAULT_TEXT_COLOR};
        }
        .table-grid__cell--row-user-type-subTotal.table-grid__cell.table-grid__cell--row-level-last.table-grid__cell--row-sibling-odd,
        .table-grid__cell--row-user-type-subTotal.table-grid__cell.table-grid__cell--row-level-last.table-grid__cell--row-sibling-even,
        .table-grid__cell--row-user-type-grandTotal.table-grid__cell.table-grid__cell--row-level-last.table-grid__cell--row-sibling-odd,
        .table-grid__cell--row-user-type-grandTotal.table-grid__cell.table-grid__cell--row-level-last.table-grid__cell--row-sibling-even,
        .table-grid__cell--col-user-type-subTotal.table-grid__cell.table-grid__cell--row-level-last.table-grid__cell--row-sibling-odd,
        .table-grid__cell--col-user-type-subTotal.table-grid__cell.table-grid__cell--row-level-last.table-grid__cell--row-sibling-even,
        .table-grid__cell--col-user-type-grandTotal.table-grid__cell.table-grid__cell--row-level-last.table-grid__cell--row-sibling-odd,
        .table-grid__cell--col-user-type-grandTotal.table-grid__cell.table-grid__cell--row-level-last.table-grid__cell--row-sibling-even {
          background-color: ${props.additionalFillColor || DEFAULT_ADDITIONAL_FILL_COLOR};
          color: ${props.textColor || DEFAULT_TEXT_COLOR};
        }
        .table-grid__cell--row-user-type-subTotal.table-grid__cell--col-user-type-subTotal,
        .table-grid__cell--row-user-type-subTotal.table-grid__cell--col-user-type-grandTotal,
        .table-grid__cell--row-user-type-grandTotal.table-grid__cell--col-user-type-subTotal,
        .table-grid__cell--row-user-type-grandTotal.table-grid__cell--col-user-type-grandTotal {
          background-color: ${props.additionalFillColor || DEFAULT_ADDITIONAL_FILL_COLOR};
          color: ${props.textColor || DEFAULT_TEXT_COLOR};
        }
      }
      .table-grid__cell--rows.table-grid__cell--user-type-subTotal,
      .table-grid__cell--rows.table-grid__cell--user-type-grandTotal {
        background-color: ${props.additionalFillColor || DEFAULT_ADDITIONAL_FILL_COLOR};
        color: ${props.textColor || DEFAULT_TEXT_COLOR};
      }
      .table-grid__cell--data.table-grid__cell--row-user-type-subTotal,
      .table-grid__cell--data.table-grid__cell--row-user-type-grandTotal,
      .table-grid__cell--data.table-grid__cell--col-user-type-subTotal,
      .table-grid__cell--data.table-grid__cell--col-user-type-grandTotal {
        background-color: ${props.additionalFillColor || DEFAULT_ADDITIONAL_FILL_COLOR};
        color: ${props.textColor || DEFAULT_TEXT_COLOR};
        &.table-grid__cell {
          &.table-grid__cell--row-level-last.table-grid__cell--row-sibling-odd,
          &.table-grid__cell--row-level-last.table-grid__cell--row-sibling-even {
            background-color: ${props.additionalFillColor || DEFAULT_ADDITIONAL_FILL_COLOR};
            color: ${props.textColor || DEFAULT_TEXT_COLOR};
          }
        }
      }
      .table-grid__cell--data.table-grid__cell--row-user-type-subTotal.table-grid__cell--col-user-type-subTotal,
      .table-grid__cell--data.table-grid__cell--row-user-type-subTotal.table-grid__cell--col-user-type-grandTotal,
      .table-grid__cell--data.table-grid__cell--row-user-type-grandTotal.table-grid__cell--col-user-type-subTotal,
      .table-grid__cell--data.table-grid__cell--row-user-type-grandTotal.table-grid__cell--col-user-type-grandTotal {
        background-color: ${props.additionalFillColor || DEFAULT_ADDITIONAL_FILL_COLOR};
        color: ${props.textColor || DEFAULT_TEXT_COLOR};
      }
    `}

  .MuiTablePagination-root {
    .MuiTypography-root,
    .MuiPaginationItem-root {
      font-family: ${(props) => props.fontFamily};
      color: ${(props) => props.navigationPrimaryColor};
    }
    .Mui-selected {
      border-color: ${(props) => props.navigationSecondaryColor};
    }
    .MuiSvgIcon-root {
      color: ${(props) => props.navigationSecondaryColor};
    }
  }

  .table-grid__cell--selected {
    background-color: ${(props) => props.selectionColor};
  }

  .${OVERLAY_ROWS_PER_PAGE_SELECT} {
    position: absolute;
    bottom: 11px;
    right: 12px;
    height: 30px;
    z-index: 2;
    opacity: 0.3;
    transition: opacity 0.3s ease;

    &:hover {
      opacity: 1;
    }
  }

  .${PIVOT_WITH_BOTTOM_PADDING} .${TABLEGRID_DATA} {
    padding-bottom: 40px;
  }

  .${PIVOT_SELECTABLE_TABLE}
    .table-grid__cell:not(.table-grid__cell--user-type-subTotal):hover:not(
      .table-grid__cell--col-user-type-subTotal
    ):hover:not(.table-grid__cell--user-type-measureTop):hover:not(
      .table-grid__cell--row-user-type-subTotal
    ):hover:not(.table-grid__cell--row-user-type-grandTotal):hover:not(
      .table-grid__cell--col-user-type-grandTotal
    ):hover:not(.table-grid__cell--user-type-grandTotal):hover:not(
      .table-grid__cell--user-type-corner
    ):hover {
    background-color: ${(props) => props.selectionColor};
  }
`;
