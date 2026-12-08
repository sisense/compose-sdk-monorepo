import { createFilterMatcher, getJaqlElementCompareId, MetadataTypes } from '@sisense/sdk-data';
import { type JaqlPanel, type JaqlRequest, UserType } from '@sisense/sdk-pivot-query-client';
import { type PivotTreeNode } from '@sisense/sdk-pivot-ui';

import { parseCalculatedDimensionDateText } from '@/shared/formatters/parse-calculated-dimension-date-text';

import type { HeaderCellFormatter } from '../types.js';
import { isLeveledCalculatedDimensionJaql } from '../utils.js';

/**
 * Whether two pivot items show the same element. A calculated dimension has no `dim`, so it is
 * matched by its compare id (formula with resolved context keys, plus level); any other element by
 * its `dim`.
 *
 * @param jaqlA - The JAQL of the first item.
 * @param jaqlB - The JAQL of the second item.
 * @returns `true` when both items show the same element.
 */
const isSameElement = (jaqlA: JaqlPanel['jaql'], jaqlB: JaqlPanel['jaql']): boolean =>
  MetadataTypes.isCalculatedAttribute(jaqlA)
    ? MetadataTypes.isCalculatedAttribute(jaqlB) &&
      getJaqlElementCompareId(jaqlA) === getJaqlElementCompareId(jaqlB)
    : jaqlA.dim === jaqlB.dim;

/**
 * Reads a header cell value the way the highlight filter's members are written. A leveled
 * calculated dimension comes back as the engine's day-first text: it is turned into a zone-less
 * ISO timestamp, like a member, so the matcher reads both the same way.
 *
 * @param cell - The header cell.
 * @param jaqlPanelItem - The pivot item of the cell.
 * @returns The value to match against the highlight filter.
 */
const toMatchableValue = (cell: PivotTreeNode, jaqlPanelItem: JaqlPanel) => {
  const date = isLeveledCalculatedDimensionJaql(jaqlPanelItem.jaql)
    ? parseCalculatedDimensionDateText(cell.value)
    : undefined;
  // `toISOString` gives `2012-01-01T00:00:00.000Z`; members carry no zone and no milliseconds
  return date ? date.toISOString().slice(0, 19) : cell.value;
};

/**
 * Creates the pivot header-cell formatter that marks the members picked by a highlight filter.
 *
 * For a row or column header, the formatter looks in the request metadata for a rows/columns item
 * of the same element, datatype and level that carries a highlight filter (`jaql.in.selected`), and
 * sets `cell.state = { isSelected: true }` when the cell's value matches it. Corner, subtotal and
 * measure headers are skipped.
 *
 * @returns A header-cell formatter, run on the data service's cell-format event; it mutates the
 *   cell it is given.
 */
export const createHeaderCellHighlightFormatter = (): HeaderCellFormatter => {
  return (cell: PivotTreeNode, jaqlPanelItem: JaqlPanel | undefined, jaql: JaqlRequest) => {
    const isCorner = cell.userType === UserType.CORNER;
    const isSubTotal = cell.userType === UserType.SUB_TOTAL;
    // a measure header shows the measure title, never a member of the highlighted dimension, so it
    // is skipped the same way `createHeaderCellValueFormatter` skips it
    const isMeasureHeader = jaqlPanelItem?.panel === 'measures';

    if (!jaqlPanelItem || isCorner || isSubTotal || isMeasureHeader) {
      return;
    }

    const jaqlPanelItemWithHighlightFilter = jaql.metadata.find(({ panel, jaql }) => {
      const isPanelSupportHighlighting = ['rows', 'columns'].includes(panel);
      const hasSameDimension = isSameElement(jaqlPanelItem.jaql, jaql);
      const hasSameDatatype =
        jaqlPanelItem.jaql.datatype === jaql.datatype && jaqlPanelItem.jaql.level === jaql.level;
      const hasHighlightFilter = jaql.in?.selected;
      return (
        isPanelSupportHighlighting && hasSameDimension && hasSameDatatype && hasHighlightFilter
      );
    });

    const highlightFilter = jaqlPanelItemWithHighlightFilter?.jaql?.in?.selected;

    if (!highlightFilter) {
      return;
    }

    const filterMatcher = createFilterMatcher(highlightFilter.jaql);
    const isSelected = filterMatcher(toMatchableValue(cell, jaqlPanelItem));

    if (isSelected) {
      cell.state = {
        isSelected: true,
      };
    }
  };
};
