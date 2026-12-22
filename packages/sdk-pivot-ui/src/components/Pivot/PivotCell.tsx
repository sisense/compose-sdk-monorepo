/* eslint-disable @typescript-eslint/ban-ts-comment */

/* eslint-disable sonarjs/prefer-single-boolean-return */

/* eslint-disable @typescript-eslint/ban-types */
import * as React from 'react';

import {
  Metadata,
  SortingDirection,
  TreeNodeMetadata,
  UserType,
} from '@sisense/sdk-pivot-query-client';
import { Tooltip } from '@sisense/sdk-shared-ui/Tooltip';
import cn from 'classnames';
import DOMPurify from 'dompurify';

import {
  EmbedComponentProps,
  PivotCellEvent,
  PivotDataNode,
  PivotTreeNode,
} from '../../data-handling';
import { EVENT_RANGEMINMAX_CHANGED, TableSize } from '../../sizing/index.js';
import { getDefaultSortDirection } from '../../utils/getDefaultSortDirection.js';
import { Defer, InputStyles, Styles } from '../../utils/types.js';
import { DataBar } from '../DataBar';
import {
  clearCellContentStyles,
  clearCellStyles,
  clearDatabarsStyles,
  getBorders,
  getCellSize,
  getMergeClasses,
  getMergedCellOffset,
  getMetadataClasses,
  getRangeColor,
  getStyleProp,
  getTooltip,
  getUserTypeClasses,
} from '../PivotCell/helpers.js';
import {
  CELL,
  CELL_CORNER,
  CELL_DEFAULT_SORTED_ASC,
  CELL_DEFAULT_SORTED_DESC,
  CELL_DRILLED,
  CELL_FIXED_WIDTH,
  CELL_HEADER_FILTER,
  CELL_HEADER_FILTER_MEMBER,
  CELL_HEADER_FILTER_SHOWN,
  CELL_SELECTED,
  CELL_SORTED,
  CELL_SORTED_ASC,
  CELL_SORTED_DESC,
  CELL_SORTED_INACTIVE,
  CONTENT,
  CONTENT_INNER,
  CONTENT_WRAPPER,
  ICON_SORTING_SETTINGS,
  ICON_SORTING_SETTINGS_PERSISTENT,
} from '../PivotTable/classes.js';
import { tableType as typeOfTable } from '../PivotTable/constants.js';
import { ResizeColumnControl } from '../ResizeColumnControl';
import { EmbedImage } from './EmbedImage.js';
import {
  getHeaderFilterJaqlIndex,
  HeaderFilterButton,
  isHeaderFilterMember,
  type PivotHeaderFilterOptions,
} from './HeaderFilterButton.js';
import { SortingSettingsIcon } from './SortingSettingsIcon.js';

const MIN_RESIZE_WIDTH = 50;

const htmlExp = new RegExp('<\\/?[\\w\\s="/.\':;#-\\/\\?]+>');

const ContentTypes = {
  TEXT: 'text',
  HTML: 'html',
  COMPONENT: 'component',
};

export type PivotCellProps = {
  // common properties
  isDataCell: boolean;
  /** function to notify cell size changed */
  measure: Function;
  /** cell row index */
  rowIndex: number;
  /** cell column index */
  columnIndex: number;
  /** defines in cell column has predefined fixed with or not */
  fixedWidth: boolean;
  /** TD component name td | div */
  tdComponent: string;
  /** table type CORNER | COLUMNS | ROWS | DATA */
  tableType?: string;
  /** border width for virtual borders */
  borderWidth?: number;
  /** border color for borders */
  borderColor?: string;
  /** allow render any html */
  allowHtml?: boolean;
  /** Sanitize html in pivot table cells */
  sanitizeHtml?: boolean;
  /**
   * Sanitizes cell HTML in place of DOMPurify, so the host app owns the policy (and `sanitizeHtml`
   * is not used). Pass the same function on every render: a new one sanitizes every HTML cell
   * on screen again.
   */
  htmlSanitizer?: (html: string) => string;
  /** reference to PivotTable component */
  parent?: Record<any, any>;
  /** on cell click event */
  onCellClick?: (cellData: PivotCellEvent) => void;
  /** on cell mouse enter event */
  onCellEnter?: (cellData: PivotCellEvent) => void;
  /** on cell mouse leave event */
  onCellLeave?: (cellData: PivotCellEvent) => void;
  /** filters highlight mode, not slice or */
  isSelectedMode?: boolean;

  tableSize?: TableSize;
  clone?: boolean;
  zoomRatio?: number;

  // for Header cell
  /** merged row/col count  */
  merge?: { colSpan?: number; rowSpan?: number };

  colSpan?: number;

  rowSpan?: number;

  colWidth?: number;

  /** cell content size  */
  styleObj: InputStyles;
  /** header tree node  */
  treeNode?: PivotTreeNode;
  /** header tree node metadata */
  metadata?: TreeNodeMetadata;
  /** column type header cell */
  onSortingMetadataUpdate?: (node: PivotTreeNode, measureNode?: PivotTreeNode) => any;
  onSortingSettingsChanged: (
    treeNode: PivotTreeNode | undefined,
    metadata: TreeNodeMetadata | undefined,
    cell: PivotCell,
  ) => void;
  getSortingPopupContainer?: () => HTMLElement;
  /** Header filtering: draws a filter button on Rows and Columns field headers when set. */
  headerFilter?: PivotHeaderFilterOptions;
  /**
   * Whether this copy of the header cell draws its filter button (default `true`). A copy that
   * does not still keeps the button's room, so the column is measured with it.
   */
  drawsHeaderFilterButton?: boolean;
  // for Data cell
  /** header tree node  */
  dataNode?: PivotDataNode;
  /** header tree node  */
  cellMetadata?: Metadata;
  /** related row header tree node */
  rowTreeNode?: PivotTreeNode;
  /** related row header tree node metadata */
  rowMetadata?: TreeNodeMetadata;
  /** related column header tree node */
  columnTreeNode?: PivotTreeNode;
  /** related column header tree node metadata */
  columnMetadata?: TreeNodeMetadata;
  /** related measure header tree node */
  measureTreeNode?: PivotTreeNode;
  /** embed image options */
  rowHeight?: number;
  imageColumns?: Array<number>;
  fallbackImageUrl?: string;
  addCellDomReadyPromise?: (defer?: Defer) => void;
  removeCellDomReadyPromise?: (defer?: Defer) => void;
  isMobile?: boolean;
};

type State = {
  isDrilled?: boolean;
  isSelected?: boolean;
  sortIconShouldBeVisible?: boolean;
  sortingPopup: React.JSX.Element | null;
  merge?: { colSpan?: number; rowSpan?: number };
  isEmbedImage?: boolean;
  backgroundColor?: string;
  toolTipText: string;
  cellPadding: number;
};

/**
 * Sanitizes the HTML of a cell: with the host's sanitizer when there is one, else with DOMPurify
 * when `sanitizeHtml` is on.
 *
 * @param html - The cell HTML.
 * @param sanitizeHtml - Whether DOMPurify sanitizes the HTML when the host passes no sanitizer.
 * @param htmlSanitizer - The host's sanitizer, used in place of DOMPurify.
 * @returns The HTML to render.
 * @internal
 */
export const sanitizeCellHtml = (
  html: string,
  sanitizeHtml?: boolean,
  htmlSanitizer?: (html: string) => string,
): string => {
  if (htmlSanitizer) {
    return htmlSanitizer(html);
  }
  return sanitizeHtml ? DOMPurify.sanitize(html) : html;
};

export class PivotCell extends React.PureComponent<PivotCellProps, State> {
  cellEl: HTMLDivElement | undefined;

  contentRef: React.RefObject<HTMLDivElement | null>;

  metadataClassName?: string;

  virtualBorderStyle?: Styles;

  cellStyle?: Styles;

  cellContentStyle?: Styles;

  databarStyle?: Styles;

  cachedHtml?: {
    data: string;
    sanitizeHtml?: boolean;
    htmlSanitizer?: (html: string) => string;
    html: any;
  };

  timeoutId?: ReturnType<typeof setTimeout>;

  isMouseInCell?: boolean;

  static defaultProps = {
    isDataCell: false,
    fixedWidth: false,
    borderWidth: 1,
    onSortingMetadataUpdate: () => {},
  };

  constructor(props: PivotCellProps) {
    super(props);

    this.state = {
      isDrilled: false,
      isSelected: this.getSelectStatus(),
      sortIconShouldBeVisible: false,
      sortingPopup: null,
      merge: props.merge ? props.merge : { colSpan: props.colSpan, rowSpan: props.rowSpan },
      isEmbedImage: this.getIsEmbedImageStatus(props),
      toolTipText: '',
      cellPadding: 0,
    };
    this.contentRef = React.createRef();
  }

  componentDidMount(): void {
    if (this.props.tableSize) {
      this.props.tableSize.notifyChange();

      this.props.tableSize.on(EVENT_RANGEMINMAX_CHANGED, this.onRangeMinMaxChange);

      const data = this.props.tableSize.getRangeMinMax();
      if (data) {
        this.onRangeMinMaxChange(data);
      }
    }
    this.dataBarsCheck();

    this.updateCellPadding();
  }

  UNSAFE_componentWillReceiveProps(nextProps: PivotCellProps): void {
    // const changedProps = getChangedProps(this.props, nextProps);
    // console.log(changedProps);
    if (
      this.props.metadata !== nextProps.metadata ||
      this.props.rowMetadata !== nextProps.rowMetadata ||
      this.props.columnMetadata !== nextProps.columnMetadata ||
      this.props.rowIndex !== nextProps.rowIndex ||
      this.props.columnIndex !== nextProps.columnIndex ||
      this.props.fixedWidth !== nextProps.fixedWidth
    ) {
      this.metadataClassName = undefined;
    }

    if (
      this.props.borderWidth !== nextProps.borderWidth ||
      this.props.borderColor !== nextProps.borderColor ||
      this.props.colWidth !== nextProps.colWidth
    ) {
      this.virtualBorderStyle = undefined;
      this.cellStyle = undefined;
      this.cellContentStyle = undefined;
      this.databarStyle = undefined;
    }

    if (
      this.props.isDataCell !== nextProps.isDataCell ||
      this.props.treeNode !== nextProps.treeNode ||
      this.props.dataNode !== nextProps.dataNode ||
      getStyleProp(this.props) !== getStyleProp(nextProps)
    ) {
      this.cellStyle = undefined;
      this.cellContentStyle = undefined;
      this.databarStyle = undefined;
      this.setState({
        isSelected: false,
        backgroundColor: undefined,
      });
    }

    if (this.props.tableSize !== nextProps.tableSize) {
      if (this.props.tableSize) {
        this.props.tableSize.off(EVENT_RANGEMINMAX_CHANGED, this.onRangeMinMaxChange);
      }
      if (nextProps.tableSize) {
        nextProps.tableSize.on(EVENT_RANGEMINMAX_CHANGED, this.onRangeMinMaxChange);

        const data = nextProps.tableSize.getRangeMinMax();
        if (data) {
          this.onRangeMinMaxChange(data, nextProps);
        }
      }
    }

    if (
      this.props.merge !== nextProps.merge ||
      this.props.colSpan !== nextProps.colSpan ||
      this.props.rowSpan !== nextProps.rowSpan
    ) {
      this.cellStyle = undefined;
      this.cellContentStyle = undefined;
      this.databarStyle = undefined;
      this.setState({
        merge: nextProps.merge
          ? nextProps.merge
          : { colSpan: nextProps.colSpan, rowSpan: nextProps.rowSpan },
      });
    }

    const nextNode = nextProps.isDataCell ? nextProps.dataNode : nextProps.treeNode;
    if (
      this.props.isSelectedMode &&
      nextNode &&
      nextNode.state &&
      // @ts-ignore
      !nextNode.state.sliced
    ) {
      this.select('isSelected');
    }

    if (
      this.props.imageColumns !== nextProps.imageColumns ||
      this.props.treeNode !== nextProps.treeNode
    ) {
      this.setState({
        isEmbedImage: this.getIsEmbedImageStatus(nextProps),
      });
    }
  }

  componentDidUpdate(): void {
    if (this.props.tableSize) {
      this.props.tableSize.notifyChange();
    }
    this.dataBarsCheck();
    this.updateTooltip();
  }

  componentWillUnmount() {
    this.metadataClassName = undefined;
    this.virtualBorderStyle = undefined;
    this.cellStyle = undefined;
    this.cellContentStyle = undefined;
    this.databarStyle = undefined;
    if (this.props.tableSize) {
      this.props.tableSize.off(EVENT_RANGEMINMAX_CHANGED, this.onRangeMinMaxChange);
    }
  }

  dataBarsCheck() {
    const { tableSize, columnIndex, rowIndex } = this.props;

    const hasDataBars = this.hasDataBars();
    if (hasDataBars && this.cellEl && tableSize) {
      let size = 0;
      const inner = this.cellEl.querySelector<HTMLDivElement>(`.${CONTENT_INNER}`);
      if (inner) {
        size = inner.offsetWidth;
      }
      tableSize.updateDataBars(columnIndex, rowIndex, size);
    }
  }

  updateCellPadding() {
    const elementStyles =
      this.contentRef.current?.parentElement &&
      getComputedStyle(this.contentRef?.current?.parentElement);
    this.setState({
      ...this.state,
      cellPadding:
        parseInt(elementStyles?.paddingLeft || '') + parseInt(elementStyles?.paddingRight || '') ||
        0,
    });
  }

  /**
   * add/remove tooltip text for header cell in case text is hidden/visible
   *
   * @private
   */
  updateTooltip() {
    if (this.props.isDataCell) {
      return;
    }

    const { toolTipText, cellPadding } = this.state;
    const toolTipAfterRender = getTooltip(this.cellEl, this.contentRef.current, cellPadding);
    if (toolTipText !== toolTipAfterRender) {
      this.setState({ ...this.state, toolTipText: toolTipAfterRender });
    }
  }

  getSelectStatus(): boolean {
    let node;
    if (this.props.columnTreeNode) {
      node = this.props.dataNode;
    } else if (this.props.treeNode) {
      node = this.props.treeNode;
    }

    return !!(
      this.props.isSelectedMode &&
      node &&
      node.state &&
      // @ts-ignore
      node.state.selected
    );
  }

  getIsEmbedImageStatus(props: PivotCellProps): boolean {
    const { isDataCell, tableType, imageColumns } = props;
    const { columnIndex } = this.props;
    if (!isDataCell) {
      return !!(
        tableType === typeOfTable.ROWS &&
        imageColumns &&
        imageColumns.includes(columnIndex)
      );
    }
    return false;
  }

  /**
   * Mark cell as selected
   *
   * @param {string} key - key of state object
   *
   * @returns {void}
   */
  select(key: keyof State): void {
    const newProp = {
      [key]: true,
    };
    this.setState((prevState) => ({
      ...prevState,
      ...newProp,
    }));
  }

  /**
   * Mark cell as unselected
   *
   * @param {string} key - key of state object
   *
   * @returns {void}
   */
  unselect(key: keyof State): void {
    const newProp = {
      [key]: false,
    };
    this.setState((prevState) => ({
      ...prevState,
      ...newProp,
    }));
  }

  /**
   * Get cell select status
   *
   * @returns {boolean} - return isSelected value
   */
  isDrilled(): boolean | undefined {
    return this.state.isDrilled;
  }

  hasDataBars(): boolean {
    const { tableType, rowTreeNode, columnTreeNode, measureTreeNode } = this.props;

    if (tableType !== typeOfTable.DATA) {
      return false;
    }
    if (!measureTreeNode || !measureTreeNode.databars) {
      return false;
    }
    if (
      rowTreeNode &&
      (rowTreeNode.userType === UserType.SUB_TOTAL || rowTreeNode.userType === UserType.GRAND_TOTAL)
    ) {
      return false;
    }
    if (
      columnTreeNode &&
      (columnTreeNode.userType === UserType.SUB_TOTAL ||
        columnTreeNode.userType === UserType.GRAND_TOTAL)
    ) {
      return false;
    }
    return true;
  }

  /**
   * Calculates new className string for cell or use cached one
   *
   * @returns {string} - class names
   * @private
   */
  getClassName(): string | undefined {
    const {
      isDataCell,
      rowIndex,
      columnIndex,
      metadata,
      rowMetadata,
      columnMetadata,
      treeNode,
      rowTreeNode,
      columnTreeNode,
      fixedWidth,
      tableType = '',
    } = this.props;
    const { merge } = this.state;

    if (this.metadataClassName === undefined) {
      const cellRowClassName = `${CELL}--row-${rowIndex}`;
      const cellColumnClassName = `${CELL}--col-${columnIndex}`;
      let mergeClasses = '';
      let metadataClassName = '';
      let userType = '';
      if (isDataCell) {
        metadataClassName = `
                    ${getMetadataClasses(rowMetadata, CELL, 'row')}
                    ${getMetadataClasses(columnMetadata, CELL, 'col')}
                `.trim();
        userType = `
                    ${getUserTypeClasses(rowTreeNode, CELL, 'row')}
                    ${getUserTypeClasses(columnTreeNode, CELL, 'col')}
                `.trim();
        mergeClasses = `
                    ${getMergeClasses(merge, CELL, 'row')}
                    ${getMergeClasses(merge, CELL, 'col')}
                `.trim();
      } else {
        metadataClassName = getMetadataClasses(metadata, CELL);
        userType = getUserTypeClasses(treeNode, CELL);
        mergeClasses = getMergeClasses(merge, CELL);
      }

      this.metadataClassName = cn(
        CELL,
        `${CELL}--new`,
        `${CELL}--${tableType}`,
        cellRowClassName,
        cellColumnClassName,
        metadataClassName,
        userType,
        mergeClasses,
        fixedWidth ? CELL_FIXED_WIDTH : '',
      );
    }
    return this.metadataClassName;
  }

  /**
   * Calculates new cell style object or use cached one
   *
   * @returns {object | undefined} - style object
   * @private
   */
  getCellStyle(): Styles | undefined {
    if (this.cellStyle === undefined) {
      const {
        treeNode,
        rowTreeNode,
        columnTreeNode,
        metadata,
        rowMetadata,
        columnMetadata,
        tableType = '',
      } = this.props;
      const { merge, backgroundColor } = this.state;
      const borders = getBorders(tableType, {
        metadata,
        rowMetadata,
        columnMetadata,
        treeNode,
        rowTreeNode,
        columnTreeNode,
        merge,
      });
      const nodeStyle = getStyleProp(this.props);
      this.cellStyle = clearCellStyles(nodeStyle);
      this.cellStyle.borderWidth = this.props.borderWidth;
      if (this.cellStyle.borderColor === undefined) {
        delete this.cellStyle.borderColor;
      }
      if (!borders.b) {
        if (this.cellStyle.borderColor) {
          this.cellStyle.borderTopColor = this.cellStyle.borderColor;
          this.cellStyle.borderLeftColor = this.cellStyle.borderColor;
          this.cellStyle.borderRightColor = this.cellStyle.borderColor;
          delete this.cellStyle.borderColor;
        }
        this.cellStyle.borderBottomColor = 'transparent';
      }
      if (backgroundColor && !this.cellStyle.backgroundColor) {
        this.cellStyle.backgroundColor = backgroundColor;
      }
    }

    return this.cellStyle;
  }

  /**
   * Calculates new cell conent style object or use cached one
   *
   * @returns {object} - style object
   * @private
   */
  // eslint-disable-next-line sonarjs/cognitive-complexity
  getCellContentStyle(): Styles | undefined {
    if (this.cellContentStyle === undefined) {
      const { fixedWidth, styleObj, colWidth, rowHeight, tableType } = this.props;
      const nodeStyle = getStyleProp(this.props);
      this.cellContentStyle = clearCellContentStyles(nodeStyle);

      if ((fixedWidth || this.state.isEmbedImage) && (styleObj.width !== undefined || colWidth)) {
        // force set width for fixedWidth cells and for 'embedImages' cells
        this.cellContentStyle = this.cellContentStyle || {};
        this.cellContentStyle.width = getCellSize(
          styleObj.width || colWidth,
          this.props.borderWidth,
        );
      }
      if (rowHeight && (tableType === typeOfTable.ROWS || tableType === typeOfTable.DATA)) {
        this.cellContentStyle = this.cellContentStyle || {};
        this.cellContentStyle.height = rowHeight;
      }
      if (!rowHeight && this.state.isEmbedImage) {
        this.cellContentStyle = this.cellContentStyle || {};
        this.cellContentStyle.lineHeight = 0;
      }
      if (this.state.isEmbedImage) {
        this.cellContentStyle.borderRight = `solid ${this.props.borderWidth || 1}px transparent`;
      }
    }
    return this.cellContentStyle;
  }

  /**
   * Calculates new cell content style object or use cached one
   *
   * @returns {object} - style object
   * @private
   */
  getDatabarsStyle(): Styles | undefined {
    if (this.databarStyle === undefined) {
      const nodeStyle = getStyleProp(this.props);
      this.databarStyle = clearDatabarsStyles(nodeStyle);
    }
    return this.databarStyle;
  }

  getContentNode() {
    const { colWidth, styleObj, isDataCell, dataNode, treeNode, borderWidth } = this.props;
    const node = isDataCell ? dataNode : treeNode;
    const data = node ? node.content || node.value : '';
    const store = (node || {}).store || {};
    const contentType = (node || {}).contentType || ContentTypes.TEXT;

    // contentType is set by plugins, allowHtml is from configuration service
    if (
      typeof data === 'string' &&
      (contentType === ContentTypes.HTML || (this.props.allowHtml && htmlExp.test(data)))
    ) {
      return (
        <div
          className={CONTENT_INNER}
          dangerouslySetInnerHTML={this.createMarkup(data, this.props.sanitizeHtml)}
        />
      );
    }
    // change content to image
    if (this.state.isEmbedImage) {
      const { rowHeight, fallbackImageUrl } = this.props;
      return (
        <EmbedImage
          imageUrl={data}
          fallbackImageUrl={fallbackImageUrl}
          rowHeight={rowHeight}
          addCellDomReadyPromise={this.props.addCellDomReadyPromise}
          removeCellDomReadyPromise={this.props.removeCellDomReadyPromise}
        />
      );
    }

    if (contentType === ContentTypes.COMPONENT) {
      const { domReadyDefer, ...restProps } = store;
      const EmbedComponent: React.ComponentType<EmbedComponentProps> = data;
      return (
        <div className={CONTENT_INNER}>
          <EmbedComponent
            {...restProps}
            width={getCellSize(styleObj.width || colWidth, borderWidth)}
            domReadyDefer={domReadyDefer}
          />
        </div>
      );
    }

    return <div className={CONTENT_INNER}>{data}</div>;
  }

  onCellClick = (event: React.MouseEvent): void => {
    const {
      isDataCell,
      dataNode,
      treeNode,
      columnTreeNode,
      rowTreeNode,
      measureTreeNode,
      cellMetadata,
      onCellClick,
    } = this.props;

    let node;
    if (columnTreeNode) {
      node = dataNode;
    } else if (treeNode) {
      node = treeNode;
    }

    const isDataCellWithinGrandTotalRow =
      !!rowTreeNode &&
      rowTreeNode.metadataType === 'rows' &&
      rowTreeNode.userType === UserType.GRAND_TOTAL;
    // If the cell is an empty data cell within a grand total row, create a dummy node
    if (!node && isDataCellWithinGrandTotalRow) {
      node = {
        value: null,
        content: '',
        contentType: 'text',
      };
    }

    if (onCellClick) {
      const cell: PivotCellEvent = {
        event,
        isDataCell: isDataCell || isDataCellWithinGrandTotalRow,
        dataNode: node,
        rowTreeNode,
        columnTreeNode,
        measureTreeNode,
        cellMetadata,
        cell: this,
      };

      onCellClick(cell);
    }
  };

  onCellEnter = (event: React.MouseEvent): void => {
    const { onCellEnter, cellMetadata } = this.props;
    const cell: any = {
      domEvent: event,
      metadata: cellMetadata,
      cell: cellMetadata ? cellMetadata.cellData : undefined,
    };
    if (this.isMouseInCell) {
      return;
    }

    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
      this.timeoutId = undefined;
    }

    event.persist();
    this.timeoutId = setTimeout(() => {
      if (onCellEnter) {
        onCellEnter(cell);
      }
      this.timeoutId = undefined;
      this.isMouseInCell = true;
    }, 100);
  };

  onCellLeave = (event: React.MouseEvent): void => {
    const { onCellLeave, cellMetadata } = this.props;
    const cell: any = {
      domEvent: event,
      metadata: cellMetadata,
      cell: cellMetadata ? cellMetadata.cellData : undefined,
    };

    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
      this.timeoutId = undefined;
    }

    event.persist();
    // the flag is cleared on every leave, so the next entry is reported with or without a
    // leave handler
    if (this.isMouseInCell) {
      if (onCellLeave) {
        onCellLeave(cell);
      }
      this.isMouseInCell = false;
    }
  };

  onResizeStartHandler = (): number => {
    const { parent } = this.props;
    const { merge } = this.state;

    if (parent && parent.resizeColumnStart) {
      parent.resizeColumnStart();
    }

    const lastColumnIndex = this.props.columnIndex + getMergedCellOffset(merge);
    let widthFromCache = 0;
    if (parent && parent.getColumnWidth) {
      widthFromCache = parent.getColumnWidth(lastColumnIndex);
    }

    return widthFromCache;
  };

  onResizeHandler = (widthAfterResize: number): void => {
    const { parent, columnIndex } = this.props;
    const { merge } = this.state;

    if (parent && parent.resizeColumn) {
      const lastColumnIndex = columnIndex + getMergedCellOffset(merge);
      const finalWidthAfterResize = Math.max(MIN_RESIZE_WIDTH, widthAfterResize);
      const columnsAndWidths = [[lastColumnIndex, finalWidthAfterResize]];
      const cellPosition = { columnIndex: lastColumnIndex };
      const changes = { width: true };

      parent.resizeColumn(columnsAndWidths, cellPosition, changes);
    }
  };

  onResizeEndHandler = (widthAfterResize: number): void => {
    const { parent, columnIndex } = this.props;
    const { merge } = this.state;

    if (parent && parent.resizeColumnEnd) {
      const lastColumnIndex = columnIndex + getMergedCellOffset(merge);
      const finalWidthAfterResize = Math.max(MIN_RESIZE_WIDTH, widthAfterResize);

      parent.resizeColumnEnd(finalWidthAfterResize, lastColumnIndex);
    }
  };

  onRangeMinMaxChange = (data: { rangeMinMax: Array<Array<number>> }, props = this.props): void => {
    const { dataNode, measureTreeNode } = props;
    const backgroundColor = getRangeColor(data.rangeMinMax, dataNode, measureTreeNode);
    if (!backgroundColor) {
      return;
    }
    this.cellStyle = undefined;
    this.setState({ backgroundColor });
  };

  // TODO: use React.ReactComponentElement instead JSX.Element
  setSortingPopup = (sortingPopup: React.JSX.Element | null): void => {
    const sortIconShouldBeVisible = sortingPopup !== null;

    this.setState((prevState) => ({
      ...prevState,
      sortIconShouldBeVisible,
      sortingPopup,
    }));
  };

  handleSortingIconClick = (
    e: React.SyntheticEvent<HTMLSpanElement, MouseEvent | KeyboardEvent>,
  ) => {
    e.preventDefault();
    e.stopPropagation();

    this.props.onSortingSettingsChanged(this.props.treeNode, this.props.metadata, this);
  };

  /**
   * Returns the cell's header filter button and the classes that keep its room in the cell, or
   * `null` when the cell has none. The button is `null` in a copy that does not draw it.
   *
   * @returns The button and the cell classes.
   */
  getHeaderFilter(): { button: React.JSX.Element | null; className: string } | null {
    const { headerFilter, treeNode, isDataCell, drawsHeaderFilterButton = true } = this.props;
    if (!headerFilter || isDataCell) {
      return null;
    }
    const jaqlIndex = getHeaderFilterJaqlIndex(treeNode);
    if (jaqlIndex === undefined) {
      return null;
    }
    const state = headerFilter.getState(jaqlIndex);
    if (!state) {
      return null;
    }
    const isMember = isHeaderFilterMember(treeNode);
    const button = drawsHeaderFilterButton ? (
      <HeaderFilterButton
        jaqlIndex={jaqlIndex}
        state={state}
        onOpen={headerFilter.onOpen}
        colors={headerFilter.colors}
        isMember={isMember}
      />
    ) : null;
    return {
      button,
      className: cn(
        isMember ? CELL_HEADER_FILTER_MEMBER : CELL_HEADER_FILTER,
        (state.isFiltered || state.isOpen) && CELL_HEADER_FILTER_SHOWN,
      ),
    };
  }

  createMarkup = (data: any, sanitizeHtml?: boolean) => {
    const { htmlSanitizer } = this.props;
    // keyed by the raw value and how it is sanitized: a sanitize setting or a sanitizer given
    // later must not reuse markup built without it
    if (
      !this.cachedHtml ||
      data !== this.cachedHtml.data ||
      sanitizeHtml !== this.cachedHtml.sanitizeHtml ||
      htmlSanitizer !== this.cachedHtml.htmlSanitizer
    ) {
      const html = sanitizeCellHtml(data, sanitizeHtml, htmlSanitizer);
      this.cachedHtml = {
        data,
        sanitizeHtml,
        htmlSanitizer,
        html: { __html: html },
      };
    }
    return this.cachedHtml.html;
  };

  onCellRef = (ref: HTMLDivElement | null) => {
    if (ref) {
      this.cellEl = ref;
    }
  };

  // eslint-disable-next-line max-lines-per-function,sonarjs/cognitive-complexity
  render() {
    const { isDataCell, treeNode, tableType, tdComponent, isMobile } = this.props;
    const { merge, toolTipText } = this.state;

    const cellStyle = this.getCellStyle();
    const contentStyle = this.getCellContentStyle();
    const databarStyle = this.getDatabarsStyle();
    let className = this.getClassName() || '';
    let isCellSorted = false;
    if (treeNode) {
      isCellSorted = typeof treeNode.dir !== 'undefined';
      className = isCellSorted ? `${className} ${CELL_SORTED}` : className;

      if (isMobile) {
        className = `${className} ${CELL_SORTED_INACTIVE}`;
      }

      let additionalClassName = '';
      if (treeNode.dir) {
        additionalClassName =
          treeNode.dir === SortingDirection.ASC ? CELL_SORTED_ASC : CELL_SORTED_DESC;
      } else if (isCellSorted && !treeNode.dir) {
        const defaultSortDirection = getDefaultSortDirection(treeNode);
        additionalClassName =
          defaultSortDirection === SortingDirection.ASC
            ? CELL_DEFAULT_SORTED_ASC
            : CELL_DEFAULT_SORTED_DESC;
      }

      className = `${className} ${additionalClassName}`;
      const { sortIconShouldBeVisible } = this.state;
      if (sortIconShouldBeVisible) {
        className = `${className} ${ICON_SORTING_SETTINGS_PERSISTENT}`;
      }
    }

    const isCellResizeable = tableType === typeOfTable.CORNER || tableType === typeOfTable.COLUMNS;

    const hasDataBars = this.hasDataBars();

    const isSelected = this.state.isSelected && !isDataCell ? CELL_SELECTED : '';
    const isDrilled = this.state.isDrilled ? CELL_DRILLED : '';

    const contentNode = this.getContentNode();

    const headerFilter = this.getHeaderFilter();
    if (headerFilter) {
      className = `${className} ${headerFilter.className}`;
    }

    let sortingIcon = null;
    if (isCellSorted) {
      sortingIcon = (
        <SortingSettingsIcon
          onRequestClose={() => this.setSortingPopup(null)}
          onClick={this.handleSortingIconClick}
          onKeyPress={this.handleSortingIconClick}
          sortingPopup={this.state.sortingPopup}
          className={ICON_SORTING_SETTINGS}
          getTooltipContainer={this.props.getSortingPopupContainer}
        />
      );
    }

    return React.createElement(
      tdComponent,
      {
        ref: this.onCellRef,
        onClick: this.onCellClick,
        onContextMenu: this.onCellClick,
        onMouseEnter: this.onCellEnter,
        onMouseLeave: this.onCellLeave,
        className: cn(className, isDrilled, isSelected),
        style: cellStyle,
        colSpan: merge ? merge.colSpan : undefined,
        rowSpan: merge ? merge.rowSpan : undefined,
      },
      [
        <div className={CELL_CORNER} key="corner">
          {sortingIcon}
          {isCellResizeable && (
            <ResizeColumnControl
              onResizeStart={this.onResizeStartHandler}
              onResize={this.onResizeHandler}
              onResizeEnd={this.onResizeEndHandler}
            />
          )}
          {hasDataBars && (
            <DataBar
              columnIndex={this.props.columnIndex}
              tableSize={this.props.tableSize}
              dataNode={this.props.dataNode}
              style={databarStyle}
            />
          )}
        </div>,
        <div className={CONTENT} style={contentStyle} key="content">
          <Tooltip placement="top" title={toolTipText}>
            <div className={CONTENT_WRAPPER} ref={this.contentRef} data-testid="cell-content">
              {contentNode}
            </div>
          </Tooltip>
          {/* after the label, so it reads label then button; laid over the padding kept for it */}
          {headerFilter?.button}
        </div>,
      ],
    );
  }
}

export default PivotCell;
