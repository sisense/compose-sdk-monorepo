import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import {
  EVENT_PIVOT_ELEMENT_CHANGE,
  type PivotBuilder,
  type PivotHeaderFilterOptions,
  type PivotTreeNode,
} from '@sisense/sdk-pivot-ui';

import type {
  PivotTableDataOptionsInternal,
  StyledColumn,
} from '@/domains/visualizations/core/chart-data-options/types';
import type { PivotTableDataPointEventHandler } from '@/props';
import type { ContainerSize } from '@/shared/components/dynamic-size-container/dynamic-size-container';
import { AlertIcon } from '@/shared/icons/alert-icon';
import type { CompleteThemeSettingsInternal, PivotTableStyleOptions } from '@/types';

import { preparePivotStylingProps } from '../helpers/prepare-pivot-styling-props';
import { toPixelBorderWidth } from '../helpers/to-pixel-border-width';
import type { PivotScriptCellEventHandler, PivotScripts } from '../pivot-scripts';
import { useApplyPivotTableCellEvents } from './use-apply-pivot-table-cell-events';

/** The width of the cell borders, in px, that the pivot draws by default. */
const DEFAULT_BORDER_WIDTH = 1;

type PivotRenderOptions = {
  /** The pivot builder instance. */
  pivotBuilder: PivotBuilder;
  /** The pivot table data options. */
  dataOptions: PivotTableDataOptionsInternal;
  /** The pivot table style options. */
  styleOptions: PivotTableStyleOptions;
  /** The theme settings. */
  themeSettings: CompleteThemeSettingsInternal;
  /** The size of the pivot table container. */
  size: ContainerSize | null;
  /** Allow html in pivot table cells. */
  allowHtml?: boolean;
  /** Sanitize html in pivot table cells. */
  sanitizeHtml?: boolean;
  /** The host's sanitizer for the HTML of pivot cells, used in place of `sanitizeHtml`. */
  htmlSanitizer?: (html: string) => string;
  /** Whether the pivot table should take the full width of its container. */
  isFullWidth?: boolean;
  /** Callback to handle total height change. */
  onTotalHeightChange?: (totalHeight: number) => void;
  /** Callback to handle data point click. */
  onDataPointClick?: PivotTableDataPointEventHandler;
  /** Callback to handle data point context menu. */
  onDataPointContextMenu?: PivotTableDataPointEventHandler;
  /** Header filtering: the filter buttons of the Rows and Columns headers; none when unset. */
  headerFilter?: PivotHeaderFilterOptions;
  /** The styles of every cell the host's scripts set; only the borders are read here. */
  globalStyles?: PivotScripts['globalStyles'];
  /** Callback to handle a click or right-click on any cell, before the data point callbacks. */
  onPivotCellClick?: PivotScriptCellEventHandler;
  /** Callback to handle the pointer resting on a cell. */
  onPivotCellEnter?: PivotScriptCellEventHandler;
  /** Callback to handle the pointer leaving a cell it was reported to enter. */
  onPivotCellLeave?: PivotScriptCellEventHandler;
  /** The page size. */
  pageSize: number;
  /** Callback to handle page size. */
  onPageSizeChange: (newPageSize: number) => void;
  /** The list of image columns. */
  imageColumns?: number[];
  /** Boolean flag whether to always show the results per page select. */
  alwaysShowResultsPerPage?: boolean;
};

/**
 * A hook that renders the pivot table.
 *
 * @param options - The pivot builder, data and style options, theme, container size, HTML,
 *   paging and image-column settings, and the height-change, data point and cell event handlers; see
 *   `PivotRenderOptions`. Nothing renders while `size` is `null`.
 * @returns The pivot element the builder produced, or `null` until it has rendered.
 */
export function useRenderPivot(options: PivotRenderOptions): {
  pivotElement: JSX.Element | null;
} {
  const {
    pivotBuilder,
    dataOptions,
    styleOptions,
    themeSettings,
    size,
    allowHtml,
    sanitizeHtml,
    htmlSanitizer,
    onTotalHeightChange,
    onDataPointClick,
    onDataPointContextMenu,
    headerFilter,
    globalStyles,
    onPivotCellClick,
    onPivotCellEnter,
    onPivotCellLeave,
    pageSize,
    onPageSizeChange,
    isFullWidth,
    imageColumns,
    alwaysShowResultsPerPage,
  } = options;
  const { t } = useTranslation();
  const [pivotElement, setPivotElement] = useState<React.ReactElement | null>(null);

  const { handlePivotTableCellClick } = useApplyPivotTableCellEvents({
    dataOptions,
    onDataPointClick,
    onDataPointContextMenu,
    onPivotCellClick,
  });
  const onUpdatePredefinedColumnWidth = useCallback(
    (horizontalLastLevelsNodes: Array<PivotTreeNode>, resizedColumnWidth?: Array<number>) => {
      const dataOptionsFlatten = [
        ...(dataOptions.rows ? dataOptions.rows : []),
        ...(dataOptions.columns ? dataOptions.columns : []),
        ...(dataOptions.values ? dataOptions.values : []),
      ];

      const dataOptionsWidths = dataOptionsFlatten.map((i) => (i as StyledColumn)?.width);

      if (resizedColumnWidth) {
        const [nodeIndex, newWidth] = resizedColumnWidth;
        const node = horizontalLastLevelsNodes[nodeIndex];
        if (node && typeof node.jaqlIndex !== 'undefined') {
          dataOptionsWidths[node.jaqlIndex] = newWidth;
        }
      }

      const predefinedColumnWidth: Array<Array<number | undefined>> = [];
      horizontalLastLevelsNodes.forEach((columnNode, columnIndex) => {
        if (
          typeof columnNode.jaqlIndex !== 'undefined' &&
          typeof dataOptionsWidths[columnNode.jaqlIndex] !== 'undefined'
        ) {
          predefinedColumnWidth.push([columnIndex, dataOptionsWidths[columnNode.jaqlIndex]]);
        }
      });

      return predefinedColumnWidth;
    },
    [dataOptions],
  );

  const pivotStylingProps = useMemo(
    () => preparePivotStylingProps(styleOptions, themeSettings),
    [styleOptions, themeSettings],
  );

  // the pivot measures its cells with a number of pixels; scripts may give a CSS length
  const borderWidth = toPixelBorderWidth(globalStyles?.borderWidth, DEFAULT_BORDER_WIDTH);
  const borderColor = globalStyles?.borderColor ?? pivotStylingProps.borderColor;

  const paginationOptions = useMemo(() => {
    return {
      alertIcon: React.createElement(AlertIcon, {
        fill: themeSettings.general.brandColor,
        style: { marginLeft: 7 },
      }),
      notifyLimitsBaseNote: t('pivotTable.limits.baseNote'),
      notifyRowsLimitLabel: t('pivotTable.limits.rowsLimit'),
      notifyColumnsLimitLabel: t('pivotTable.limits.columnsLimit'),
      notifyRowsAndColumnsLimitLabel: t('pivotTable.limits.columnsAndRowsLimit'),
      notifyTooltipStyle: {
        fontFamily: themeSettings.typography.fontFamily,
        color: themeSettings.typography.secondaryTextColor,
        backgroundColor: themeSettings.chart.backgroundColor,
        fontSize: 13,
      },
    };
  }, [themeSettings, t]);

  const props = useMemo(() => {
    if (size) {
      return {
        width: size.width,
        height: size.height,
        isPaginated: true,
        itemsPerPage: pageSize,
        alwaysShowItemsPerPageSelect: alwaysShowResultsPerPage,
        isSelectedMode: true,
        allowHtml,
        isFullWidth,
        sanitizeHtml,
        htmlSanitizer,
        imageColumns,
        onUpdatePredefinedColumnWidth,
        onItemsPerPageChange: onPageSizeChange,
        onTotalHeightChange,
        onCellClick: handlePivotTableCellClick,
        onCellEnter: onPivotCellEnter,
        onCellLeave: onPivotCellLeave,
        paginationOptions,
        isSelectable: styleOptions.highlightClickableCells,
        headerFilter,
        ...pivotStylingProps,
        borderWidth,
        borderColor,
      };
    }
    return null;
  }, [
    size,
    pageSize,
    allowHtml,
    isFullWidth,
    sanitizeHtml,
    htmlSanitizer,
    onUpdatePredefinedColumnWidth,
    pivotStylingProps,
    borderWidth,
    borderColor,
    onTotalHeightChange,
    onPageSizeChange,
    handlePivotTableCellClick,
    onPivotCellEnter,
    onPivotCellLeave,
    paginationOptions,
    imageColumns,
    alwaysShowResultsPerPage,
    styleOptions.highlightClickableCells,
    headerFilter,
  ]);

  useEffect(() => {
    pivotBuilder.on(EVENT_PIVOT_ELEMENT_CHANGE, setPivotElement);
    return () => {
      pivotBuilder.off(EVENT_PIVOT_ELEMENT_CHANGE, setPivotElement);
    };
  }, [pivotBuilder]);

  useEffect(() => {
    if (props) {
      pivotBuilder.render(props);
    }
  }, [pivotBuilder, props]);

  return {
    pivotElement,
  };
}
