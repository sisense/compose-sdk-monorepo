import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Browser } from '../browser/browser';
import { BrowserItem } from '../browser/browser-item';
import { BrowserSortSelect } from '../browser/browser-sort-select';
import type { BrowserListSort, BrowserPageRange } from '../browser/types';
import { WidgetBrowserFilterBar } from './components/widget-browser-filter-bar';
import { WidgetBrowserItemDetails } from './components/widget-browser-item-details';
import { WidgetBrowserItemPreview } from './components/widget-browser-item-preview';
import { extractWidgetBrowserFilterValues } from './filters/extract-widget-browser-filter-values';
import {
  clearWidgetBrowserFilterCriteria,
  filterWidgetBrowserItems,
  getInitialWidgetBrowserFilterCriteria,
  hasClearableWidgetBrowserFilters,
} from './filters/widget-browser-filter-criteria';
import { getChartTypeLabel, getWidgetTypeLabel } from './filters/widget-browser-type-labels';
import {
  buildWidgetBrowserListCells,
  buildWidgetBrowserListColumns,
} from './list/build-widget-browser-list-columns';
import { getItemTitle } from './metadata/widget-browser-item-metadata';
import { buildWidgetBrowserSelectionKey } from './selection/widget-browser-selection-key';
import { sortWidgetBrowserItems } from './sort/sort-widget-browser-items';
import {
  FIRST_SORT_KEY_BY_NAME,
  getWidgetBrowserSortKey,
  isWidgetBrowserSortKey,
  pickWidgetBrowserSort,
  WIDGET_BROWSER_SORT_KEYS,
} from './sort/widget-browser-sort-keys';
import type { WidgetBrowserItemProps, WidgetBrowserViewProps } from './types';

/**
 * The widget browser over the widgets it is given: it loads nothing. Each widget is a card with
 * its preview, its measures by its dimensions, its dashboard and its data source, or a row of the
 * list with Name, Dimensions, Measures, Dashboard, Data Source, Author and Modified, sortable and
 * resizable. One toolbar line holds the search, the filters (Data source, Dashboard, Widget type,
 * Chart type, Author), the sort, which shares its order with the column headers, and the view
 * switch. A click on a card or a row picks it or unpicks it, and nothing else; the picks are kept
 * across pages, searches, filters and sorts.
 *
 * Internal: the public widget browser loads the widgets and hands them to this one.
 *
 * @param props - Widgets to show, and the browser options.
 * @returns The widget browser.
 */
export const WidgetBrowserView = (props: WidgetBrowserViewProps) => {
  const {
    items,
    filterOptions,
    title,
    isSelectionCheckboxVisible,
    searchQuery,
    onSearchQueryChange,
    view,
    onViewChange,
    pageSizeOptions,
    styleOptions,
    itemSize,
    itemMinWidth,
    itemHeight,
    confirmButtonLabel,
    cancelButtonLabel,
    onItemSelection,
    onConfirmItemsSelection,
    onCancel,
  } = props;
  const { t, i18n } = useTranslation();

  const [listSort, setListSort] = useState<BrowserListSort | undefined>(undefined);
  // The host's starting values are read once, when the browser opens; the user changes them after.
  const [filterCriteria, setFilterCriteria] = useState(() =>
    getInitialWidgetBrowserFilterCriteria(filterOptions),
  );

  const itemsByKey = useMemo(
    () => new Map(items.map((item) => [buildWidgetBrowserSelectionKey(item), item])),
    [items],
  );
  const filterValueLabels = useMemo(
    () => ({
      widgetType: (widgetType: string) => getWidgetTypeLabel(t, widgetType),
      chartType: (chartType: string) => getChartTypeLabel(t, chartType),
    }),
    [t],
  );
  // The filters offer the values of the widgets the host's hidden and locked filters let through,
  // so no filter offers a value that can only show nothing.
  const filterValues = useMemo(
    () =>
      extractWidgetBrowserFilterValues(
        filterWidgetBrowserItems(
          items,
          clearWidgetBrowserFilterCriteria(filterCriteria, filterOptions),
        ),
        filterValueLabels,
      ),
    [items, filterCriteria, filterOptions, filterValueLabels],
  );
  // Every widget's values, to name a pick none of the offered widgets has (a dashboard by title).
  const allFilterValues = useMemo(
    () => extractWidgetBrowserFilterValues(items, filterValueLabels),
    [items, filterValueLabels],
  );
  const filteredItems = useMemo(
    () => filterWidgetBrowserItems(items, filterCriteria),
    [items, filterCriteria],
  );
  const sortedItems = useMemo(
    () => sortWidgetBrowserItems(filteredItems, listSort),
    [filteredItems, listSort],
  );
  const hasActiveFilters = hasClearableWidgetBrowserFilters(filterCriteria, filterOptions);
  const handleClearFilters = useCallback(
    () =>
      setFilterCriteria((criteria) => clearWidgetBrowserFilterCriteria(criteria, filterOptions)),
    [filterOptions],
  );
  // Built once per widget list and language, not on every render (a pick re-renders the view).
  const listCellsByKey = useMemo(
    () =>
      new Map(
        items.map((item) => [
          buildWidgetBrowserSelectionKey(item),
          buildWidgetBrowserListCells(item, i18n.language),
        ]),
      ),
    [items, i18n.language],
  );

  const listColumns = useMemo(
    () =>
      buildWidgetBrowserListColumns({
        dimensions: t('browser.widgetBrowser.columns.dimensions'),
        measures: t('browser.widgetBrowser.columns.measures'),
        dashboard: t('browser.widgetBrowser.columns.dashboard'),
        dataSource: t('browser.widgetBrowser.columns.dataSource'),
        author: t('browser.widgetBrowser.columns.author'),
        lastModified: t('browser.widgetBrowser.columns.lastModified'),
      }),
    [t],
  );

  const sortOptions = useMemo(
    () =>
      WIDGET_BROWSER_SORT_KEYS.map((key) => ({
        value: key,
        label: t(`browser.widgetBrowser.sort.${key}`),
        // The orders by time, then the orders by name, as the design groups them.
        isAfterSeparator: key === FIRST_SORT_KEY_BY_NAME,
      })),
    [t],
  );
  const sortKey = getWidgetBrowserSortKey(listSort);
  // A list sorted from a header the sort does not offer reads as that column's name.
  const sortColumnLabel = listColumns.find((column) => column.id === sortKey)?.label;
  // The sort offers only its own keys; anything else is ignored.
  const handleSortChange = useCallback((key: string) => {
    if (isWidgetBrowserSortKey(key)) {
      setListSort((current) => pickWidgetBrowserSort(current, key));
    }
  }, []);

  const formatPageRange = useCallback(
    ({ from, to, total }: BrowserPageRange) =>
      t('browser.widgetBrowser.pageRange', { from, to, count: total }),
    [t],
  );
  const formatSelectedCount = useCallback(
    (count: number) => t('browser.widgetBrowser.selectedCount', { count }),
    [t],
  );

  const handleItemSelection = useCallback(
    (key: string, isSelected: boolean) => {
      const item = itemsByKey.get(key);
      if (item) onItemSelection?.(item, isSelected);
    },
    [itemsByKey, onItemSelection],
  );

  const handleConfirm = useCallback(
    (keys: readonly string[]) => {
      // A widget no longer among the items cannot be handed back.
      const picked = keys
        .map((key) => itemsByKey.get(key))
        .filter((item): item is WidgetBrowserItemProps => item !== undefined);
      onConfirmItemsSelection?.(picked);
    },
    [itemsByKey, onConfirmItemsSelection],
  );

  return (
    <Browser
      title={title}
      isSelectionCheckboxVisible={isSelectionCheckboxVisible}
      searchQuery={searchQuery}
      onSearchQueryChange={onSearchQueryChange}
      filters={
        <WidgetBrowserFilterBar
          values={filterValues}
          knownValues={allFilterValues}
          criteria={filterCriteria}
          onCriteriaChange={setFilterCriteria}
          filterOptions={filterOptions}
        />
      }
      // With no widgets at all the filters are not what leaves the browser empty.
      hasActiveFilters={items.length > 0 && hasActiveFilters}
      onClearFilters={handleClearFilters}
      noFilterMatchesLabel={t('browser.widgetBrowser.noFilterMatches')}
      sort={
        <BrowserSortSelect<string>
          options={sortOptions}
          value={sortKey}
          valueLabel={isWidgetBrowserSortKey(sortKey) ? undefined : sortColumnLabel}
          label={t('browser.sort.label')}
          onChange={handleSortChange}
        />
      }
      view={view}
      onViewChange={onViewChange}
      listColumns={listColumns}
      listSort={listSort}
      onListSortChange={setListSort}
      isListColumnResizable
      noItemsLabel={t('browser.widgetBrowser.noWidgets')}
      pageSizeOptions={pageSizeOptions}
      pageRangeLabel={formatPageRange}
      selectedCountLabel={formatSelectedCount}
      styleOptions={styleOptions}
      // The default size is the design's: 1 to 4 columns by the browser's width, which the browser
      // lays out when no size is asked for.
      itemSize={itemSize === 'default' ? undefined : itemSize}
      itemMinWidth={itemMinWidth}
      itemHeight={itemHeight}
      confirmButtonLabel={confirmButtonLabel}
      cancelButtonLabel={cancelButtonLabel}
      onItemSelection={handleItemSelection}
      onConfirmItemsSelection={onConfirmItemsSelection ? handleConfirm : undefined}
      onCancel={onCancel}
    >
      {sortedItems.map((item) => {
        const key = buildWidgetBrowserSelectionKey(item);
        return (
          <BrowserItem
            key={key}
            id={key}
            title={getItemTitle(item)}
            footer={<WidgetBrowserItemDetails item={item} />}
            listCells={listCellsByKey.get(key)}
          >
            <WidgetBrowserItemPreview item={item} />
          </BrowserItem>
        );
      })}
    </Browser>
  );
};
