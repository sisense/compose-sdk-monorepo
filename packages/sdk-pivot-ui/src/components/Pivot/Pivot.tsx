import * as React from 'react';

import { Metadata, SortDetails, TreeServiceI } from '@sisense/sdk-pivot-query-client';
import cn from 'classnames';
import debounce from 'lodash-es/debounce.js';

import { PivotCellEvent, PivotTreeNode } from '../../data-handling';
import { EmotionCacheProvider } from '../../emotion-cache-provider.js';
import { getDefaultSortDirection } from '../../utils/getDefaultSortDirection.js';
import { createCallbackMemoizer, debug, getChangedProps } from '../../utils/index.js';
import { Defer, LoggerI } from '../../utils/types.js';
import { PaginationOptions, PaginationPanel } from '../PaginationPanel';
import { OVERLAY_ROWS_PER_PAGE_SELECT } from '../PaginationPanel/classes';
import { defaultPaginationOptions } from '../PaginationPanel/PaginationPanel';
import { DimensionsProps, PivotTable } from '../PivotTable/PivotTable.js';
import SelectWithLabel from '../SelectWithLabel.tsx/SelectWithLabel';
import {
  PIVOT,
  PIVOT_MULTIGRID,
  PIVOT_OVERLAY,
  PIVOT_SELECTABLE_TABLE,
  PIVOT_WITH_BOTTOM_PADDING,
} from './classes.js';
import { PivotFillOptionsProps, PivotStylingWrapper } from './PivotStylingWrapper';
import { PivotI } from './types.js';

type Props = {
  // global
  className?: string;
  isPaginated: boolean;
  overlay?: boolean;
  width: number;
  height: number;
  onTotalHeightChange?: (totalHeight: number) => void;

  // PivotTable
  borderWidth?: number;
  borderColor?: string;
  fontFamily?: string;
  /** Font size of the cell text, in pixels; the stylesheet default when not set. */
  fontSize?: number;
  textColor?: string;
  backgroundColor?: string;
  fillColor?: string;
  additionalFillColor?: string;
  /** Fill of alternate rows; `fillColor` when not set. */
  alternatingRowsFillColor?: string;
  /** Fill of alternate columns; `fillColor` when not set. */
  alternatingColumnsFillColor?: string;
  fillOptions?: PivotFillOptionsProps;
  scrollBarsMargin?: number;
  isAutoHeight: boolean;
  isFullWidth: boolean;
  isFixedEnabled: boolean;
  dataBars?: Array<[string, string]>;
  rangeMinMax?: Array<[string, string]>;
  isMobile?: boolean;
  // If true, clickable cells will be highlighted with selectionColor
  isSelectable?: boolean;
  getSortingPopupContainer?: () => HTMLElement;
  onGetInitialData?: () => void;
  onGetMoreData?: () => void;
  onInitLoadingFinish?: () => void;
  onMoreLoadingFinish?: () => void;
  onSortingMetadataUpdate?: (sortDetails: SortDetails) => any;
  onSortingSettingsChanged: InstanceType<typeof PivotTable>['props']['onSortingSettingsChanged'];
  onEmptyChange?: (isEmpty: boolean) => void;
  onGridUpdated?: () => void;
  onDomReady?: () => void;
  onUpdatePredefinedColumnWidth?: (
    horizontalLastLevelsNodes: Array<PivotTreeNode>,
    resizedColumnWidth?: Array<number>,
  ) => Array<Array<number>>;
  onCellClick?: (cellData: PivotCellEvent) => void;
  onCellEnter?: (cellData: PivotCellEvent) => void;
  onCellLeave?: (cellData: PivotCellEvent) => void;

  // PaginationPanel
  navigationPrimaryColor?: string;
  navigationSecondaryColor?: string;
  selectionColor?: string;
  itemsCount: number;
  totalItemsCount: number;
  totalRecordsCount: number;
  limitReached: boolean;
  columnsCount: number;
  totalColumnsCount: number;
  itemsPerPage: number;
  itemsPerPageOptions: number[];
  alwaysShowItemsPerPageSelect?: boolean;
  activePage: number;
  isAllDataLoaded?: boolean;
  allowHtml?: boolean;
  /** Sanitize cell HTML before it is rendered (see PivotCell). */
  sanitizeHtml?: boolean;
  paginationOptions?: PaginationOptions;
  onPageChange?: (change: { selected: number }) => void;
  isSelectedMode?: boolean;
  rowHeight?: number;
  imageColumns?: Array<number>;
  fallbackImageUrl?: string;
  /** Sanitizes cell HTML in place of DOMPurify (see PivotCell). */
  htmlSanitizer?: (html: string) => string;
  addCellDomReadyPromise?: (defer?: Defer) => void;
  removeCellDomReadyPromise?: (defer?: Defer) => void;
  onItemsPerPageChange?: (itemsPerPage: number) => void;
};

type State = {
  pivotHeight: number;
  pivotTableHeight?: number;
  paginationPanelHeight?: number;
  /** The user picked a rows-per-page value, so the selector stays to let them pick another */
  isItemsPerPageChanged: boolean;
};

/**
 * Tells whether the pagination panel is shown.
 *
 * The panel is hidden when all rows fit on one page. After the user picks a rows-per-page value
 * that leaves one page, the panel stays (only the rows-per-page selector, no page buttons) while a
 * smaller option would still split the rows, so the user can pick a smaller value again. When the
 * rows-per-page select is always shown on its own for one page, that select is used instead.
 *
 * @param props - pagination related props of the pivot
 * @param isItemsPerPageChanged - whether the user picked a rows-per-page value
 * @returns `true` if the pagination panel is shown
 * @internal
 */
export const isPaginationPanelShown = (
  props: Pick<
    Props,
    | 'isPaginated'
    | 'itemsCount'
    | 'itemsPerPage'
    | 'itemsPerPageOptions'
    | 'alwaysShowItemsPerPageSelect'
  >,
  isItemsPerPageChanged: boolean,
): boolean => {
  const { isPaginated, itemsCount, itemsPerPage, itemsPerPageOptions = [] } = props;
  if (!isPaginated) {
    return false;
  }
  const isSinglePage = itemsCount <= itemsPerPage;
  if (!isSinglePage) {
    return true;
  }
  const canChangeItemsPerPage =
    isItemsPerPageChanged &&
    itemsPerPageOptions.length > 0 &&
    itemsCount > Math.min(...itemsPerPageOptions);
  return canChangeItemsPerPage && !props.alwaysShowItemsPerPageSelect;
};

export class Pivot extends React.PureComponent<Props, State> implements PivotI {
  logger: LoggerI;

  pivotTable?: PivotTable;

  paginationPanel?: PaginationPanel;

  onEmptyChangeMemoizer = createCallbackMemoizer();

  totalHeight: number = 0;

  pivotContainer?: HTMLElement;

  childrenReadyStateInitial = {
    pivotDomReady: false,
    paginationDomReady: false,
    isDebouncing: false,
  };

  childrenReadyState = this.childrenReadyStateInitial;

  private domReadyEvent = debounce(() => this.onDomReadyEvent(), 500);

  static defaultProps = {
    isAutoHeight: false,
    isFullWidth: false,
    isFixedEnabled: true,
    isPaginated: false,
    overlay: false,
    itemsCount: 0,
    totalItemsCount: 0,
    totalRecordsCount: 0,
    limitReached: false,
    totalColumnsCount: 0,
    columnsCount: 0,
    itemsPerPage: 0,
    borderWidth: 1,
    scrollBarsMargin: 9,
    isSelectable: false,
  };

  constructor(props: Props) {
    super(props);

    this.logger = debug.create('Pivot');

    this.state = {
      pivotHeight: props.height,
      isItemsPerPageChanged: false,
    };
  }

  componentDidMount(): void {
    const { onEmptyChange } = this.props;
    if (onEmptyChange) {
      this.onEmptyChangeMemoizer({
        callback: ({ isEmpty }: { isEmpty: boolean }) => {
          onEmptyChange(isEmpty);
        },
        indices: {
          isEmpty: !(this.pivotTable && this.pivotTable.hasContent()),
        },
      });
    }
  }

  UNSAFE_componentWillReceiveProps(nextProps: Props): void {
    const changedProps = getChangedProps(this.props, nextProps);
    if (
      typeof changedProps.width !== 'undefined' ||
      typeof changedProps.height !== 'undefined' ||
      typeof changedProps.isAutoHeight !== 'undefined' ||
      typeof changedProps.isPaginated !== 'undefined' ||
      typeof changedProps.itemsCount !== 'undefined' ||
      typeof changedProps.itemsPerPage !== 'undefined' ||
      typeof changedProps.itemsPerPageOptions !== 'undefined' ||
      typeof changedProps.alwaysShowItemsPerPageSelect !== 'undefined'
    ) {
      this.setState({
        pivotHeight: this.calculatePivotHeight(
          {
            isAutoHeight: nextProps.isAutoHeight,
            holderHeight: nextProps.height,
          },
          nextProps,
        ),
      });
    }
  }

  componentDidUpdate(_prevProps: Props, prevState: State): void {
    const { onEmptyChange, onTotalHeightChange, scrollBarsMargin = 0 } = this.props;

    // a rows-per-page pick reaches the state in the same render as the new page size, after
    // the height was calculated for the new props: calculate it again with the pick
    if (prevState.isItemsPerPageChanged !== this.state.isItemsPerPageChanged) {
      const pivotHeight = this.calculatePivotHeight({});
      if (pivotHeight !== this.state.pivotHeight) {
        this.setState({ pivotHeight });
      }
    }

    if (onEmptyChange) {
      this.onEmptyChangeMemoizer({
        callback: ({ isEmpty }: { isEmpty: boolean }) => {
          onEmptyChange(isEmpty);
        },
        indices: {
          isEmpty: !(this.pivotTable && this.pivotTable.hasContent()),
          // eslint-disable-next-line max-lines
        },
      });
    }

    if (onTotalHeightChange) {
      const { pivotTableHeight, isItemsPerPageChanged } = this.state;
      // the panel does not report a height when it unmounts: its last height counts only while shown
      const paginationPanelHeight = isPaginationPanelShown(this.props, isItemsPerPageChanged)
        ? this.state.paginationPanelHeight || 0
        : 0;
      // Don't emit until the inner PivotTable has actually reported a height. Otherwise
      // unrelated state changes (e.g. pagination height set, or props re-computed) would
      // cause `componentDidUpdate` to emit `0 + 0 + scrollBarsMargin` as the total.
      if (typeof pivotTableHeight === 'number') {
        const total = pivotTableHeight + paginationPanelHeight + scrollBarsMargin;
        if (this.totalHeight !== total) {
          this.totalHeight = total;
          onTotalHeightChange(total);
        }
      }
    }
  }

  componentWillUnmount(): void {
    this.pivotTable = undefined;
    this.paginationPanel = undefined;
  }

  initialize(
    newRowsTreeService?: TreeServiceI,
    newColumnsTreeService?: TreeServiceI,
    newCornerTreeService?: TreeServiceI,
    options?: { isLastPage?: boolean; cellsMetadata?: Map<string, Metadata> },
  ): void {
    if (this.pivotTable) {
      this.pivotTable.initialize(
        newRowsTreeService,
        newColumnsTreeService,
        newCornerTreeService,
        options,
      );
    }
  }

  addMore(newRowsTreeService?: TreeServiceI, isLastPage = false): void {
    if (this.pivotTable && newRowsTreeService) {
      this.pivotTable.addMore(newRowsTreeService, isLastPage);
    }
  }

  getDimensions(): DimensionsProps {
    if (this.pivotTable) {
      return this.pivotTable.getDimensions();
    }
    return { width: [], height: [] };
  }

  /**
   * Defines if pagination panel is already rendered and we know his size
   *
   * @returns {boolean} - true - ready, rendered
   */
  isPaginationReady(): boolean {
    const { paginationPanelHeight } = this.state;
    const hasPaginationHeight =
      typeof paginationPanelHeight === 'number' && paginationPanelHeight >= 0;
    const paginationReady = this.props.isPaginated ? hasPaginationHeight : true;

    this.childrenReadyState = {
      ...this.childrenReadyState,
      paginationDomReady: paginationReady,
      isDebouncing: true,
    };

    this.domReadyEvent();

    return paginationReady;
  }

  /**
   * Calculates PivotTable height according to isAutoHeight and isPaginated rules and so on
   *
   * @param {boolean} options - partial props and state
   * @param {boolean} options.isAutoHeight - isAutoHeight condition
   * @param {number} options.holderHeight - holder height
   * @param {number|null} options.pivotTableHeight - real pivot height
   * @param {number|null} options.paginationPanelHeight - pivot navigator height
   * @param {Props} props - the props to calculate for: the next props while they are received
   * @returns {number} - final height
   * @private
   */
  calculatePivotHeight(
    {
      isAutoHeight = this.props.isAutoHeight,
      holderHeight = this.props.height,
      pivotTableHeight = this.state.pivotTableHeight || 0,
      paginationPanelHeight = this.state.paginationPanelHeight || 0,
    }: {
      isAutoHeight?: boolean;
      holderHeight?: number;
      pivotTableHeight?: number;
      paginationPanelHeight?: number;
    },
    props: Props = this.props,
  ): number {
    const { scrollBarsMargin = 0, itemsPerPage, itemsCount } = props;
    const isSinglePage = itemsCount <= itemsPerPage;
    // the panel can stay on one page after the user picked a rows-per-page value
    const reservesPanelHeight =
      !isSinglePage || isPaginationPanelShown(props, this.state.isItemsPerPageChanged);
    const initialHeight = reservesPanelHeight ? holderHeight - paginationPanelHeight : holderHeight;
    const initialAutoHeight = initialHeight ? initialHeight - scrollBarsMargin : 1;
    return isAutoHeight ? pivotTableHeight || initialAutoHeight : initialHeight;
  }

  /**
   * Triggers onDomReady event when Pivot and Pagination are both rendered
   *
   * @returns {void}
   */
  onDomReadyEvent() {
    if (
      this.childrenReadyState.pivotDomReady &&
      this.childrenReadyState.paginationDomReady &&
      this.childrenReadyState.isDebouncing
    ) {
      // stop the debounce function
      this.domReadyEvent.cancel();
      // reset state
      this.childrenReadyState = { ...this.childrenReadyStateInitial };
      // both child components are ready, trigger onDomReady
      const { onDomReady } = this.props;
      if (onDomReady) {
        onDomReady();
      }
    }
  }

  onPivotDomReady = () => {
    this.childrenReadyState = {
      ...this.childrenReadyState,
      pivotDomReady: true,
      isDebouncing: true,
    };
    this.domReadyEvent();
  };

  pivotTableRef = (ref: PivotTable | null): void => {
    if (ref) {
      this.pivotTable = ref;
    }
  };

  paginationPanelRef = (ref: PaginationPanel | null): void => {
    if (ref) {
      this.paginationPanel = ref;
    }
  };

  onPaginationHeightChange = (paginationPanelHeight: number): void => {
    this.setState({
      paginationPanelHeight,
      pivotHeight: this.calculatePivotHeight({ paginationPanelHeight }),
    });
  };

  onItemsPerPageChange = (itemsPerPage: number): void => {
    this.setState({ isItemsPerPageChanged: true });
    const { onItemsPerPageChange } = this.props;
    if (onItemsPerPageChange) {
      onItemsPerPageChange(itemsPerPage);
    }
  };

  onTableTotalSizeChange = (pivotTableHeight: number): void => {
    this.setState({
      pivotTableHeight,
      pivotHeight: this.calculatePivotHeight({ pivotTableHeight }),
    });
  };

  onSortingMetadataUpdate = (treeNode: PivotTreeNode, measureNode?: PivotTreeNode): void => {
    const { measurePath, dir } = treeNode;
    const sortDetails = {
      measurePath,
      dir: dir || getDefaultSortDirection(treeNode),
      field: measureNode ? measureNode.jaqlIndex : treeNode.jaqlIndex,
    };
    if (this.props.onSortingMetadataUpdate) {
      this.props.onSortingMetadataUpdate(sortDetails);
    }
  };

  setPivotContainerRef = (ref: HTMLElement | null): void => {
    if (ref && this.pivotContainer !== ref) {
      this.pivotContainer = ref;
      this.forceUpdate();
    }
  };

  render(): React.ReactElement {
    const {
      className,
      fontFamily,
      fontSize,
      textColor,
      backgroundColor,
      fillColor,
      additionalFillColor,
      alternatingRowsFillColor,
      alternatingColumnsFillColor,
      fillOptions,
      navigationPrimaryColor,
      navigationSecondaryColor,
      selectionColor,
      isPaginated,
      overlay,
      itemsCount,
      itemsPerPage,
      itemsPerPageOptions,
      alwaysShowItemsPerPageSelect,
      paginationOptions,
      totalItemsCount,
      totalRecordsCount,
      limitReached,
      totalColumnsCount,
      columnsCount,
      scrollBarsMargin = 0,
      rowHeight,
      imageColumns,
      fallbackImageUrl,
      dataBars,
      rangeMinMax,
      isMobile,
      isSelectable,
      addCellDomReadyPromise,
      removeCellDomReadyPromise,
      onItemsPerPageChange,
      ...rest
    } = this.props;
    const { pivotHeight, isItemsPerPageChanged } = this.state;
    const isSinglePage = itemsCount <= itemsPerPage;
    const showOverlayItemsPerPageSelect = isSinglePage && alwaysShowItemsPerPageSelect;
    const showPaginationPanel = isPaginationPanelShown(this.props, isItemsPerPageChanged);

    return (
      <EmotionCacheProvider>
        <PivotStylingWrapper
          fontFamily={fontFamily}
          fontSize={fontSize}
          textColor={textColor}
          backgroundColor={backgroundColor}
          fillColor={fillColor}
          additionalFillColor={additionalFillColor}
          alternatingRowsFillColor={alternatingRowsFillColor}
          alternatingColumnsFillColor={alternatingColumnsFillColor}
          fillOptions={fillOptions}
          navigationPrimaryColor={navigationPrimaryColor}
          navigationSecondaryColor={navigationSecondaryColor}
          selectionColor={selectionColor}
        >
          <div
            className={cn(
              PIVOT,
              `${PIVOT}--new`,
              className,
              isSelectable ? PIVOT_SELECTABLE_TABLE : '',
            )}
            ref={this.setPivotContainerRef}
          >
            {this.pivotContainer && (
              <PivotTable
                {...rest}
                className={cn(
                  PIVOT_MULTIGRID,
                  showOverlayItemsPerPageSelect ? PIVOT_WITH_BOTTOM_PADDING : '',
                )}
                rowHeight={rowHeight}
                imageColumns={imageColumns}
                fallbackImageUrl={fallbackImageUrl}
                addCellDomReadyPromise={addCellDomReadyPromise}
                removeCellDomReadyPromise={removeCellDomReadyPromise}
                onSortingMetadataUpdate={this.onSortingMetadataUpdate}
                onSortingSettingsChanged={this.props.onSortingSettingsChanged}
                ref={this.pivotTableRef}
                height={pivotHeight}
                onTotalSizeChange={this.onTableTotalSizeChange}
                scrollBarsMargin={scrollBarsMargin}
                dataBars={dataBars}
                rangeMinMax={rangeMinMax}
                isMobile={isMobile}
                onDomReady={this.onPivotDomReady}
              />
            )}

            {showOverlayItemsPerPageSelect && (
              <SelectWithLabel
                dataTestId="overlay-rows-per-page-select"
                className={OVERLAY_ROWS_PER_PAGE_SELECT}
                label={
                  paginationOptions?.rowsPerPageLabel ?? defaultPaginationOptions.rowsPerPageLabel
                }
                value={itemsPerPage}
                options={itemsPerPageOptions}
                onChange={onItemsPerPageChange}
                theme={{
                  primaryColor: textColor,
                  backgroundColor: backgroundColor,
                }}
              />
            )}

            {showPaginationPanel && (
              <PaginationPanel
                {...rest}
                ref={this.paginationPanelRef}
                itemsCount={itemsCount}
                itemsPerPage={itemsPerPage}
                itemsPerPageOptions={itemsPerPageOptions}
                onItemsPerPageChange={this.onItemsPerPageChange}
                options={paginationOptions}
                totalItemsCount={totalItemsCount}
                limitReached={limitReached}
                limitCount={totalRecordsCount}
                totalColumnsCount={totalColumnsCount}
                columnsCount={columnsCount}
                onHeightChange={this.onPaginationHeightChange}
                style={{
                  fontFamily,
                }}
              />
            )}

            {overlay ? <div className={PIVOT_OVERLAY} /> : null}
          </div>
        </PivotStylingWrapper>
      </EmotionCacheProvider>
    );
  }
}

export default Pivot;
