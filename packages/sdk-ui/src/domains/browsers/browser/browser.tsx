import type { ReactElement, ReactNode } from 'react';
import { Children, isValidElement, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import styled from '@emotion/styled';

import { BrowserFooter } from './browser-footer';
import { BrowserItem, ITEM_CONTENT_DATA_ATTR } from './browser-item';
import {
  BrowserList,
  type BrowserListColumnWidths,
  type BrowserListSelectAllState,
} from './browser-list';
import { BrowserPager } from './browser-pager';
import { BrowserSearchBox } from './browser-search-box';
import { BROWSER_TOOLBAR_NARROW_ATTR, BROWSER_TOOLBAR_NARROW_WIDTH } from './browser-toolbar';
import { BrowserViewToggle } from './browser-view-toggle';
import {
  deselectIds,
  selectIds,
  toggleSelection,
  useBrowserSelection,
} from './hooks/use-browser-selection';
import { useBrowserTheme } from './hooks/use-browser-theme';
import { useElementWidth } from './hooks/use-element-width';
import { DEFAULT_BROWSER_ITEM_DIMENSIONS } from './layout/browser-item-size-presets';
import { resolveBrowserColumnCount } from './layout/resolve-browser-column-count';
import {
  mergeBrowserStyleOptions,
  resolveBrowserItemMaxHeight,
} from './layout/resolve-browser-item-dimensions';
import { getBrowserPage, sanitizePageSizeOptions } from './paging/browser-paging';
import type {
  BrowserEmptyStateContext,
  BrowserItemProps,
  BrowserPageRange,
  BrowserProps,
  BrowserStyleOptions,
  BrowserView,
} from './types';

const NO_LIST_COLUMNS: NonNullable<BrowserProps['listColumns']> = [];
const NO_IDS: readonly string[] = [];

const DEFAULT_STYLE_OPTIONS: Required<
  Pick<
    BrowserStyleOptions,
    'height' | 'width' | 'orientation' | 'itemMinWidth' | 'itemHeight' | 'itemMaxHeight'
  >
> = {
  height: '100%',
  width: '100%',
  orientation: 'horizontal',
  ...DEFAULT_BROWSER_ITEM_DIMENSIONS,
  itemMaxHeight: resolveBrowserItemMaxHeight(DEFAULT_BROWSER_ITEM_DIMENSIONS.itemHeight),
};

type BrowserItemElement = ReactElement<BrowserItemProps>;

const isBrowserItemElement = (child: unknown): child is BrowserItemElement =>
  isValidElement(child) && child.type === BrowserItem;

/**
 * @param children - Browser children.
 * @returns The children that are `BrowserItem` elements, in order.
 */
const collectItems = (children: ReactNode): readonly BrowserItemElement[] => {
  const items: BrowserItemElement[] = [];
  Children.forEach(children, (child) => {
    if (isBrowserItemElement(child)) {
      items.push(child);
    }
  });
  return items;
};

/**
 * @param item - Browser item element.
 * @param normalizedTerm - Lower-cased search term; empty matches everything.
 * @returns Whether the item's title or search text contains the term.
 */
const itemMatchesSearch = (item: BrowserItemElement, normalizedTerm: string): boolean => {
  if (!normalizedTerm) return true;
  const { title, searchText } = item.props;
  const haystack = `${title ?? ''} ${searchText ?? ''}`.toLowerCase();
  return haystack.includes(normalizedTerm);
};

// Inputs no text is typed into, where "/" is no character and the shortcut still works.
const NON_TEXT_INPUT_TYPES = new Set([
  'button',
  'checkbox',
  'color',
  'file',
  'image',
  'radio',
  'range',
  'reset',
  'submit',
]);

/**
 * @param target - Where a key was pressed.
 * @returns Whether it is a field the user types in, where "/" is text and not a shortcut.
 */
const isTypingTarget = (target: EventTarget | null): boolean => {
  if (target instanceof HTMLInputElement) return !NON_TEXT_INPUT_TYPES.has(target.type);
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ['TEXTAREA', 'SELECT'].includes(target.tagName))
  );
};

/**
 * Generic, presentational browser that renders a list of selectable {@link BrowserItem} children:
 * search, a grid or list view, client-side paging, and a footer with the selection count, Clear
 * selection, and the confirm and cancel buttons.
 *
 * The items to show are the children; filtering beyond the search and sorting belong to the
 * caller, who passes the items in the order to show and its controls through the `filters` and
 * `sort` slots. Selection is kept across pages, searches and changes of the children.
 *
 * @param props - Browser props.
 * @returns The browser.
 */
export const Browser = (props: BrowserProps) => {
  const {
    title,
    isSearchable = true,
    searchQuery: controlledSearchQuery,
    onSearchQueryChange,
    isSelectionCheckboxVisible = true,
    initiallySelectedIds,
    selectedIds: controlledSelectedIds,
    onSelectedIdsChange,
    filters,
    hasActiveFilters = false,
    onClearFilters,
    noFilterMatchesLabel,
    view: controlledView,
    onViewChange,
    listColumns,
    listSort,
    onListSortChange,
    isListColumnResizable = false,
    sort,
    summary,
    renderEmptyState,
    noItemsLabel,
    pageSizeOptions: pageSizeOptionsProp,
    pageRangeLabel,
    selectedCountLabel,
    styleOptions,
    itemSize,
    itemMinWidth,
    itemHeight,
    confirmButtonLabel,
    cancelButtonLabel,
    onItemSelection,
    onConfirmItemsSelection,
    onCancel,
    children,
  } = props;
  const { t } = useTranslation();
  const theme = useBrowserTheme();
  const rootRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const resolvedStyle = useMemo(
    () => ({
      ...DEFAULT_STYLE_OPTIONS,
      ...mergeBrowserStyleOptions(styleOptions, { itemSize, itemMinWidth, itemHeight }),
    }),
    [styleOptions, itemSize, itemMinWidth, itemHeight],
  );

  // With no item size asked for, the cards take the design's columns: 1 to 4 by the grid's own
  // width, each preview 16:9 under its title. An item size keeps the fixed-size grid it asks for.
  const hasItemSize = [
    itemSize,
    itemMinWidth,
    itemHeight,
    styleOptions?.itemSize,
    styleOptions?.itemMinWidth,
    styleOptions?.itemHeight,
  ].some((value) => value !== undefined);
  const { ref: gridRef, width: gridWidth } = useElementWidth<HTMLDivElement>();
  const columnCount =
    resolvedStyle.orientation === 'vertical' ? 1 : resolveBrowserColumnCount(gridWidth);

  const items = useMemo(() => collectItems(children), [children]);

  // Search
  const [internalSearchQuery, setInternalSearchQuery] = useState('');
  const searchQuery = controlledSearchQuery ?? internalSearchQuery;
  const handleSearchQueryChange = useCallback(
    (nextQuery: string) => {
      if (controlledSearchQuery === undefined) {
        setInternalSearchQuery(nextQuery);
      }
      onSearchQueryChange?.(nextQuery);
    },
    [controlledSearchQuery, onSearchQueryChange],
  );
  const clearSearch = useCallback(() => {
    handleSearchQueryChange('');
    searchInputRef.current?.focus();
  }, [handleSearchQueryChange]);
  const clearFilters = useCallback(() => {
    onClearFilters?.();
    // The button goes away with the empty state; focus moves on to where the next search starts.
    (searchInputRef.current ?? rootRef.current)?.focus();
  }, [onClearFilters]);

  // "/" moves the focus to the search from anywhere in the browser, or from the page when nothing
  // has the focus, unless the user is typing in a field, where it is just a character.
  useEffect(() => {
    if (!isSearchable) return undefined;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.defaultPrevented) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const { target } = event;
      if (isTypingTarget(target)) return;
      const isFromPage = target === document.body || target === document.documentElement;
      const isFromBrowser = target instanceof Node && rootRef.current?.contains(target) === true;
      if (!isFromPage && !isFromBrowser) return;
      event.preventDefault();
      searchInputRef.current?.focus();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isSearchable]);

  const normalizedTerm = isSearchable ? searchQuery.trim().toLowerCase() : '';
  const visibleItems = useMemo(
    () => items.filter((item) => itemMatchesSearch(item, normalizedTerm)),
    [items, normalizedTerm],
  );

  // Paging. A list that changes (a search, the caller's filters or sort) keeps the page, or its
  // last page when the page asked for is now past the end; a new page size starts again at page 1.
  const pageSizeOptions = useMemo(
    () => sanitizePageSizeOptions(pageSizeOptionsProp),
    [pageSizeOptionsProp],
  );
  const [requestedPageSize, setRequestedPageSize] = useState<number | undefined>(undefined);
  const pageSize =
    requestedPageSize !== undefined && pageSizeOptions.includes(requestedPageSize)
      ? requestedPageSize
      : pageSizeOptions[0];
  const [requestedPageIndex, setRequestedPageIndex] = useState(0);
  const page = useMemo(
    () => getBrowserPage(visibleItems, requestedPageIndex, pageSize),
    [visibleItems, requestedPageIndex, pageSize],
  );
  const handlePageSizeChange = useCallback((nextPageSize: number) => {
    setRequestedPageSize(nextPageSize);
    setRequestedPageIndex(0);
  }, []);

  // Selection
  const initialIds = useMemo(() => {
    const knownIds = new Set(items.map((item) => item.props.id));
    return (initiallySelectedIds ?? NO_IDS).filter((id) => knownIds.has(id));
  }, [initiallySelectedIds, items]);
  const { selectedIds, setSelectedIds } = useBrowserSelection({
    controlledIds: controlledSelectedIds,
    onControlledIdsChange: onSelectedIdsChange,
    initialIds,
  });
  const selectedIdSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const handleToggle = useCallback(
    (id: string) => {
      const isNowSelected = !selectedIdSet.has(id);
      setSelectedIds(toggleSelection(selectedIds, id));
      onItemSelection?.(id, isNowSelected);
    },
    [onItemSelection, selectedIdSet, selectedIds, setSelectedIds],
  );

  const pageSelectableIds = useMemo(
    () => page.items.filter((item) => !item.props.isDisabled).map((item) => item.props.id),
    [page.items],
  );
  const selectedOnPageCount = pageSelectableIds.filter((id) => selectedIdSet.has(id)).length;
  const selectAllState: BrowserListSelectAllState =
    selectedOnPageCount === 0
      ? 'none'
      : selectedOnPageCount === pageSelectableIds.length
      ? 'all'
      : 'some';

  const handleToggleAll = useCallback(() => {
    if (selectAllState === 'all') {
      setSelectedIds(deselectIds(selectedIds, pageSelectableIds));
      pageSelectableIds.forEach((id) => onItemSelection?.(id, false));
      return;
    }
    const added = pageSelectableIds.filter((id) => !selectedIdSet.has(id));
    setSelectedIds(selectIds(selectedIds, added));
    added.forEach((id) => onItemSelection?.(id, true));
  }, [
    onItemSelection,
    pageSelectableIds,
    selectAllState,
    selectedIdSet,
    selectedIds,
    setSelectedIds,
  ]);

  const handleClearSelection = useCallback(() => {
    setSelectedIds(NO_IDS);
    selectedIds.forEach((id) => onItemSelection?.(id, false));
    // The button goes away with the selection; focus moves on to where the next search starts.
    (searchInputRef.current ?? rootRef.current)?.focus();
  }, [onItemSelection, selectedIds, setSelectedIds]);

  const handleConfirm = useCallback(() => {
    onConfirmItemsSelection?.(selectedIds);
  }, [onConfirmItemsSelection, selectedIds]);

  // View
  const [internalView, setInternalView] = useState<BrowserView>('grid');
  const view = controlledView ?? internalView;
  const isListView = view === 'list';
  const isViewToggleVisible = listColumns !== undefined;
  const handleViewChange = useCallback(
    (nextView: BrowserView) => {
      if (controlledView === undefined) {
        setInternalView(nextView);
      }
      onViewChange?.(nextView);
    },
    [controlledView, onViewChange],
  );

  // Column widths the user set in the list view, kept through view changes.
  const [listColumnWidths, setListColumnWidths] = useState<BrowserListColumnWidths>({});
  const handleListColumnWidthChange = useCallback((columnId: string, width: number) => {
    setListColumnWidths((widths) => ({ ...widths, [columnId]: width }));
  }, []);

  // Texts
  const formatPageRange = useCallback(
    (range: BrowserPageRange) =>
      pageRangeLabel?.(range) ??
      t('browser.pager.range', { from: range.from, to: range.to, count: range.total }),
    [pageRangeLabel, t],
  );
  const formatSelectedCount = useCallback(
    (count: number) => selectedCountLabel?.(count) ?? t('browser.selectedCount', { count }),
    [selectedCountLabel, t],
  );
  const confirmLabel =
    typeof confirmButtonLabel === 'function'
      ? confirmButtonLabel(selectedIds.length)
      : confirmButtonLabel ?? t('browser.confirmButton');
  const cancelLabel = cancelButtonLabel ?? t('browser.cancelButton');
  const isFooterVisible = onConfirmItemsSelection !== undefined || onCancel !== undefined;

  // A narrow toolbar keeps only the glyph of the sort, so the line holds longer before it wraps.
  const { ref: controlsRowRef, width: controlsRowWidth } = useElementWidth<HTMLDivElement>();
  const isToolbarNarrow = controlsRowWidth > 0 && controlsRowWidth < BROWSER_TOOLBAR_NARROW_WIDTH;

  const controlsRow =
    isSearchable || filters || sort || isViewToggleVisible ? (
      <ControlsRow
        ref={controlsRowRef}
        {...{ [BROWSER_TOOLBAR_NARROW_ATTR]: isToolbarNarrow ? '' : undefined }}
      >
        {isSearchable && (
          <BrowserSearchBox
            value={searchQuery}
            onChange={handleSearchQueryChange}
            theme={theme}
            inputRef={searchInputRef}
          />
        )}
        {filters}
        {(sort || isViewToggleVisible) && (
          <ControlsEnd>
            {sort}
            {isViewToggleVisible && <BrowserViewToggle view={view} onChange={handleViewChange} />}
          </ControlsEnd>
        )}
      </ControlsRow>
    ) : null;

  const hasSummary = summary !== undefined && summary !== null;

  const emptyStateContext: BrowserEmptyStateContext = {
    searchQuery,
    clearSearch,
    hasActiveFilters,
    clearFilters,
  };
  const emptyState = (
    <EmptyState textColor={theme.footerInfoTextColor} fontFamily={theme.fontFamily}>
      {renderEmptyState ? (
        <CallerEmptyState render={renderEmptyState} context={emptyStateContext} />
      ) : (
        <DefaultEmptyState
          context={emptyStateContext}
          noItemsLabel={noItemsLabel}
          noFilterMatchesLabel={noFilterMatchesLabel}
          canClearFilters={onClearFilters !== undefined}
          textColor={theme.primaryTextColor}
          focusColor={theme.brandColor}
        />
      )}
    </EmptyState>
  );

  const pageItems = page.items;
  const itemsContent =
    pageItems.length === 0 ? (
      emptyState
    ) : isListView ? (
      <ListContainer>
        <BrowserList
          items={pageItems.map((item) => item.props)}
          columns={listColumns ?? NO_LIST_COLUMNS}
          selectedIds={selectedIdSet}
          isSelectionCheckboxVisible={isSelectionCheckboxVisible}
          onToggle={handleToggle}
          selectAllState={selectAllState}
          onToggleAll={handleToggleAll}
          sort={listSort}
          onSortChange={onListSortChange}
          isResizable={isListColumnResizable}
          columnWidths={listColumnWidths}
          onColumnWidthChange={handleListColumnWidthChange}
        />
      </ListContainer>
    ) : (
      <ItemsContainer
        ref={gridRef}
        orientation={resolvedStyle.orientation}
        columns={hasItemSize ? undefined : columnCount}
        itemMinWidth={resolvedStyle.itemMinWidth}
        itemHeight={resolvedStyle.itemHeight}
        itemMaxHeight={resolvedStyle.itemMaxHeight}
      >
        {pageItems.map((item) => (
          <BrowserItem
            {...item.props}
            key={item.props.id}
            isSelected={selectedIdSet.has(item.props.id)}
            isSelectionCheckboxVisible={isSelectionCheckboxVisible}
            onToggle={handleToggle}
          />
        ))}
      </ItemsContainer>
    );

  return (
    <Root
      ref={rootRef}
      height={resolvedStyle.height}
      width={resolvedStyle.width}
      backgroundColor={theme.backgroundColor}
      role="region"
      aria-label={title}
      // Without a search field, Clear selection hands focus to the browser itself.
      tabIndex={isSearchable ? undefined : -1}
    >
      {title && (
        <TitleRow borderColor={theme.ruleColor}>
          <Title titleColor={theme.primaryTextColor} fontFamily={theme.fontFamily}>
            {title}
          </Title>
        </TitleRow>
      )}

      {/* The toolbar on top and the pager at the bottom stay in place; only the items scroll, in
          their own area. When the browser is too short for both bars and the smallest items area,
          the body scrolls as a whole instead. */}
      <Body>
        <BodyHeader>
          {controlsRow}
          {hasSummary && (
            <Summary textColor={theme.itemTextColor} fontFamily={theme.fontFamily}>
              {summary}
            </Summary>
          )}
        </BodyHeader>
        <ItemsArea data-testid={BROWSER_ITEMS_AREA_TEST_ID}>{itemsContent}</ItemsArea>
        {visibleItems.length > 0 && (
          <PagerBar>
            <BrowserPager
              rangeLabel={formatPageRange({
                from: page.from,
                to: page.to,
                total: visibleItems.length,
              })}
              pageIndex={page.pageIndex}
              pageCount={page.pageCount}
              pageSize={pageSize}
              pageSizeOptions={pageSizeOptions}
              onPageChange={setRequestedPageIndex}
              onPageSizeChange={handlePageSizeChange}
              theme={theme}
            />
          </PagerBar>
        )}
      </Body>

      {isFooterVisible && (
        <BrowserFooter
          selectedCount={selectedIds.length}
          selectedCountLabel={formatSelectedCount}
          confirmLabel={confirmLabel}
          cancelLabel={cancelLabel}
          onClearSelection={handleClearSelection}
          onConfirm={onConfirmItemsSelection ? handleConfirm : undefined}
          onCancel={onCancel}
          theme={theme}
        />
      )}
    </Root>
  );
};

type CallerEmptyStateProps = {
  readonly render: NonNullable<BrowserProps['renderEmptyState']>;
  readonly context: BrowserEmptyStateContext;
};

/**
 * The empty state the caller renders through `renderEmptyState`.
 *
 * @param props - The caller's render function and the search state to hand it.
 * @returns What the caller renders.
 */
const CallerEmptyState = (props: CallerEmptyStateProps) => <>{props.render(props.context)}</>;

type DefaultEmptyStateProps = {
  readonly context: BrowserEmptyStateContext;
  /** Text shown when no search is typed and no filter is on; defaults to "No items to show". */
  readonly noItemsLabel?: string;
  /** Text shown when the filters exclude every item; defaults to "No items fit these filters". */
  readonly noFilterMatchesLabel?: string;
  /** Whether the caller clears its filters; without that, no Clear filters button is offered. */
  readonly canClearFilters: boolean;
  readonly textColor: string;
  readonly focusColor: string;
};

/**
 * The empty state a browser shows when its caller renders none: what the search did not match,
 * or that the filters exclude everything, each with a way out (Clear filters only when the caller
 * clears them), or that there is nothing to show.
 * A typed search speaks for itself, with filters on or not.
 *
 * @param props - The search and filter state, the texts for no items and for no filter matches,
 *   and the colours of the buttons.
 * @returns The default empty state.
 */
const DefaultEmptyState = (props: DefaultEmptyStateProps) => {
  const { context, noItemsLabel, noFilterMatchesLabel, canClearFilters, textColor, focusColor } =
    props;
  const { t } = useTranslation();
  if (context.searchQuery.trim() === '') {
    if (!context.hasActiveFilters) {
      return <>{noItemsLabel ?? t('browser.noItems')}</>;
    }
    return (
      <EmptyStateBody>
        <span>{noFilterMatchesLabel ?? t('browser.noFilterMatches')}</span>
        {canClearFilters && (
          <EmptyStateButton
            type="button"
            textColor={textColor}
            focusColor={focusColor}
            onClick={context.clearFilters}
          >
            {t('browser.clearFilters')}
          </EmptyStateButton>
        )}
      </EmptyStateBody>
    );
  }
  return (
    <EmptyStateBody>
      <span>
        {t('browser.noResults', {
          query: context.searchQuery,
          // React escapes the text it renders; i18next escaping would show entities instead.
          interpolation: { escapeValue: false },
        })}
      </span>
      <EmptyStateButton
        type="button"
        textColor={textColor}
        focusColor={focusColor}
        onClick={context.clearSearch}
      >
        {t('browser.clearSearch')}
      </EmptyStateButton>
    </EmptyStateBody>
  );
};

const Root = styled.div<{
  height: number | string;
  width: number | string;
  backgroundColor: string;
}>`
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  height: ${({ height }) => (typeof height === 'number' ? `${height}px` : height)};
  width: ${({ width }) => (typeof width === 'number' ? `${width}px` : width)};
  min-height: 0;
  background-color: ${({ backgroundColor }) => backgroundColor};
`;

// The dialog: a 16px band round the title and the footer, each set off by a light rule, and 16px
// round the body between them, so the toolbar has as much room over it as under it; everything
// 16px in from the sides.
const TitleRow = styled.div<{ borderColor: string }>`
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  /* 56px with its rule, the dialog's 24px close button centred on it. */
  box-sizing: border-box;
  min-height: 56px;
  padding: 0 16px;
  border-bottom: 1px solid ${({ borderColor }) => borderColor};
`;

/** Smallest height of the items area: below it, the whole body scrolls instead of the items alone. */
export const BROWSER_ITEMS_AREA_MIN_HEIGHT = 240;

/** Test id of the area the items scroll in. */
export const BROWSER_ITEMS_AREA_TEST_ID = 'browser-items-area';

// Between the title and the footer. Its bars keep their height and the items area takes the rest;
// the items area never gets shorter than its minimum, so a browser too short for that overflows
// here and the body scrolls as one (down only, never sideways).
const Body = styled.div`
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
`;

// The toolbar and the summary: 16px over the toolbar and at the sides, 16 to the items.
const BodyHeader = styled.div`
  display: flex;
  flex: 0 0 auto;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
  padding: 16px 16px 0;
  margin-bottom: 16px;
`;

// The items, scrolling on their own between the toolbar and the pager.
const ItemsArea = styled.div`
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  box-sizing: border-box;
  min-width: 0;
  min-height: ${BROWSER_ITEMS_AREA_MIN_HEIGHT}px;
  padding: 0 16px;
  overflow-x: hidden;
  overflow-y: auto;
`;

// The pager under the items: 8px over it, 12 under it, 16 at the sides.
const PagerBar = styled.div`
  flex: 0 0 auto;
  padding: 8px 16px 12px;
`;

// The toolbar: one line, where the search and the filters give way first, down to their smallest;
// where the row is too narrow for every control at its smallest, the rest go on to a next line.
const ControlsRow = styled.div`
  display: flex;
  flex: 0 0 auto;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  min-width: 0;
`;

const ControlsEnd = styled.div`
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 8px;
  margin-left: auto;
`;

const Summary = styled.div<{ textColor: string; fontFamily: string }>`
  flex: 0 0 auto;
  min-width: 0;
  font-family: ${({ fontFamily }) => fontFamily};
  font-size: 13px;
  font-weight: 600;
  color: ${({ textColor }) => textColor};
`;

const ListContainer = styled.div`
  flex: 0 0 auto;
`;

const Title = styled.h2<{ titleColor: string; fontFamily: string }>`
  margin: 0;
  font-family: ${({ fontFamily }) => fontFamily};
  font-size: 15px;
  font-weight: 600;
  line-height: 20px;
  color: ${({ titleColor }) => titleColor};
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

// Two layouts. With `columns`, the design's: that many equal columns, each card as tall as its
// content, its preview 16:9. Without, the fixed-size grid an item size asks for.
const ItemsContainer = styled.div<{
  orientation: 'horizontal' | 'vertical';
  columns: number | undefined;
  itemMinWidth: number;
  itemHeight: number;
  itemMaxHeight: number;
}>`
  display: grid;
  flex: 0 0 auto;
  /* Pack rows at the top at their own size: the default 'normal' stretches auto rows to fill the
     container, so a browser with one row would make its cards as tall as the browser. */
  align-content: start;
  gap: 16px;
  grid-template-columns: ${({ orientation, columns, itemMinWidth }) =>
    columns !== undefined
      ? `repeat(${columns}, minmax(0, 1fr))`
      : orientation === 'vertical'
      ? '1fr'
      : // Never wider than the grid: a minimum the grid cannot hold would be clipped.
        `repeat(auto-fill, minmax(min(${itemMinWidth}px, 100%), 1fr))`};
  ${({ columns, itemHeight, itemMaxHeight }) =>
    columns !== undefined
      ? `
  & [${ITEM_CONTENT_DATA_ATTR}] {
    flex: 0 0 auto;
    aspect-ratio: 16 / 9;
  }`
      : `
  /* A row is as tall as its tallest card needs, between the item height and the item max height. */
  grid-auto-rows: minmax(${itemHeight}px, max-content);

  & > * {
    max-height: ${itemMaxHeight}px;
  }`}
`;

// Fills the items area, its content centred.
const EmptyState = styled.div<{ textColor: string; fontFamily: string }>`
  display: flex;
  flex: 1 0 auto;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  padding: 24px;
  text-align: center;
  color: ${({ textColor }) => textColor};
  font-family: ${({ fontFamily }) => fontFamily};
  font-size: 13px;
`;

const EmptyStateBody = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
`;

const EmptyStateButton = styled.button<{ textColor: string; focusColor: string }>`
  height: 28px;
  padding: 4px 8px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: ${({ textColor }) => textColor};
  font: inherit;
  text-decoration: underline;
  cursor: pointer;

  &:focus-visible {
    outline: 2px solid ${({ focusColor }) => focusColor};
    outline-offset: 1px;
  }
`;
