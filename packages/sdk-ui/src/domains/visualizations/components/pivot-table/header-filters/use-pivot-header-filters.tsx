import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { DataSource, Filter, FilterRelations } from '@sisense/sdk-data';
import { isMembersFilter } from '@sisense/sdk-data';
import { type PivotHeaderFilterColors, type PivotHeaderFilterOptions } from '@sisense/sdk-pivot-ui';

import { FilterEditorPopover } from '@/domains/filters/components/filter-editor-popover/filter-editor-popover';
import type { FilterEditorConfig } from '@/domains/filters/components/filter-editor-popover/types';
import type { PivotTableDataOptionsInternal } from '@/domains/visualizations/core/chart-data-options/types';

import {
  createHeaderFilterToEdit,
  findFieldFilter,
  findSavedBackgroundFilter,
  getMembersQueryParentFilters,
  getPivotHeaderFields,
  isClearingFilter,
  isFilterOnFieldColumn,
  overridesLockedFilter,
  type PivotHeaderField,
  withBackgroundFilter,
  withFieldFilter,
  withFieldFilterOnBackground,
  withGuid,
  withoutFieldFilter,
} from './header-filters-utils';

const EMPTY_FILTERS: Filter[] = [];

/** Field titles go into labels React renders as text, which escapes them itself. */
const UNESCAPED = { interpolation: { escapeValue: false } } as const;

/** The editor offers what the filters panel's editor offers by default. */
const EDITOR_CONFIG: FilterEditorConfig = {
  multiSelect: { visible: true },
  ranking: { visible: true },
};

/**
 * A members filter with a background filter can only change its members, as in the filters panel
 * and in the Fusion widget editor: one set in code, or a widget filter saved with one (see
 * `findSavedBackgroundFilter`).
 */
const MEMBERS_ONLY_EDITOR_CONFIG: FilterEditorConfig = { ...EDITOR_CONFIG, membersOnlyMode: true };

/**
 * The editor opens below its filter button, left-aligned to it; the popover shifts it back inside
 * the viewport. The editor's default, to the left of its anchor, suits a filter tile at the right
 * of a dashboard, not a button inside the table, where it ends up at the page's left edge.
 */
const EDITOR_ANCHOR_ORIGIN = { vertical: 'bottom', horizontal: 'left' } as const;
const EDITOR_CONTENT_ORIGIN = { vertical: 'top', horizontal: 'left' } as const;

/** Params of {@link usePivotHeaderFilters}. */
export type UsePivotHeaderFiltersParams = {
  /** The pivot's internal data options. */
  dataOptions: PivotTableDataOptionsInternal;
  /** The filters of the pivot query (the merged filters). */
  queryFilters: Filter[] | FilterRelations | undefined;
  /** The widget's own filters, which header filtering edits. */
  widgetFilters: Filter[] | undefined;
  /** Whether header filtering is allowed. */
  allowHeaderFilters: boolean | undefined;
  /** Called with the widget's full new filter list after an apply. */
  onFiltersChange: ((filters: Filter[]) => void) | undefined;
  /** Filters the user cannot override: the editor of a field one of them filters is read-only. */
  lockedFilters?: Filter[];
  /** The data source of the editor's member lists. */
  dataSource: DataSource | undefined;
  /** The colors of the filter buttons, from the theme (see `getHeaderFilterColors`). */
  colors?: PivotHeaderFilterColors;
};

/** What {@link usePivotHeaderFilters} returns. */
export type UsePivotHeaderFiltersResult = {
  /** The pivot's header filter buttons, or `undefined` when header filtering is off. */
  headerFilterOptions: PivotHeaderFilterOptions | undefined;
  /** The open filter editor popover, or `null`. */
  editor: JSX.Element | null;
};

type OpenEditor = {
  readonly field: PivotHeaderField;
  readonly trigger: HTMLElement;
};

/**
 * Header filtering of a pivot: the filter buttons on the Rows and Columns headers, and the filter
 * editor popover a button opens for its field. Apply reports the widget's full new filter list
 * through `onFiltersChange`, one filter per field; applying "Include all" clears the field.
 *
 * @param params - See {@link UsePivotHeaderFiltersParams}.
 * @returns See {@link UsePivotHeaderFiltersResult}.
 */
export function usePivotHeaderFilters(
  params: UsePivotHeaderFiltersParams,
): UsePivotHeaderFiltersResult {
  const { dataOptions, queryFilters, allowHeaderFilters, onFiltersChange, dataSource, colors } =
    params;
  const widgetFilters = params.widgetFilters ?? EMPTY_FILTERS;
  const lockedFilters = params.lockedFilters ?? EMPTY_FILTERS;
  const { t } = useTranslation();
  const isEnabled = !!allowHeaderFilters && !!onFiltersChange;
  const [openedEditor, setOpenEditor] = useState<OpenEditor | null>(null);

  const fields = useMemo(() => getPivotHeaderFields(dataOptions), [dataOptions]);

  // the open field as the pivot shows it now: its index changes when the fields are reordered
  const openField =
    openedEditor && isEnabled
      ? fields.find((field) => field.compareId === openedEditor.field.compareId)
      : undefined;
  const openEditor = useMemo<OpenEditor | null>(
    () => (openedEditor && openField ? { field: openField, trigger: openedEditor.trigger } : null),
    [openedEditor, openField],
  );

  // an editor open on a field that the pivot no longer shows, or with filtering turned off, is
  // closed for good: it does not come back when the field or the permission does
  if (openedEditor && !openEditor) {
    setOpenEditor(null);
  }

  const openFieldIndex = openEditor?.field.jaqlIndex;
  const headerFilterOptions = useMemo<PivotHeaderFilterOptions | undefined>(() => {
    if (!isEnabled) {
      return undefined;
    }
    return {
      getState: (jaqlIndex) => {
        const field = fields.find((item) => item.jaqlIndex === jaqlIndex);
        if (!field) {
          return null;
        }
        const isFiltered = !!findFieldFilter(widgetFilters, field);
        return {
          label: t(
            isFiltered
              ? 'pivotTable.headerFilter.openFilteredFilter'
              : 'pivotTable.headerFilter.openFilter',
            { field: field.title, ...UNESCAPED },
          ),
          isFiltered,
          isOpen: openFieldIndex === jaqlIndex,
        };
      },
      onOpen: (jaqlIndex, trigger) => {
        const field = fields.find((item) => item.jaqlIndex === jaqlIndex);
        if (field) {
          setOpenEditor({ field, trigger });
        }
      },
      colors,
    };
  }, [isEnabled, fields, widgetFilters, openFieldIndex, t, colors]);

  const closeEditor = useCallback(() => {
    setOpenEditor(null);
  }, []);

  const currentFilter = openEditor ? findFieldFilter(widgetFilters, openEditor.field) : undefined;
  const savedBackgroundFilter = currentFilter
    ? findSavedBackgroundFilter(widgetFilters, currentFilter)
    : undefined;
  // a locked filter on any date level of the field's column: a widget filter the editor moved to
  // that level would replace it
  const isOpenFieldLocked =
    !!openEditor && lockedFilters.some((filter) => isFilterOnFieldColumn(filter, openEditor.field));

  const applyFilter = useCallback(
    (editedFilter: Filter) => {
      if (
        !openEditor ||
        !onFiltersChange ||
        isOpenFieldLocked ||
        overridesLockedFilter(lockedFilters, editedFilter)
      ) {
        return;
      }
      const { field } = openEditor;
      // the filter it replaces keeps its id; a disabled filter on the field's column is replaced too
      const replacedFilter =
        currentFilter ?? widgetFilters.find((item) => isFilterOnFieldColumn(item, field));
      if (isClearingFilter(editedFilter)) {
        if (replacedFilter) {
          onFiltersChange(withoutFieldFilter(widgetFilters, replacedFilter));
        }
      } else {
        const filter = replacedFilter
          ? withGuid(replacedFilter.config.guid)(editedFilter)
          : editedFilter;
        onFiltersChange(
          // the saved background filter stays a widget filter of its own, as loading reads it
          replacedFilter && savedBackgroundFilter
            ? withFieldFilterOnBackground(
                widgetFilters,
                withBackgroundFilter(undefined)(filter),
                replacedFilter,
                savedBackgroundFilter,
              )
            : withFieldFilter(widgetFilters, filter, replacedFilter),
        );
      }
      closeEditor();
    },
    [
      openEditor,
      onFiltersChange,
      isOpenFieldLocked,
      lockedFilters,
      currentFilter,
      savedBackgroundFilter,
      widgetFilters,
      closeEditor,
    ],
  );

  const parentFilters = useMemo(
    () => (openEditor ? getMembersQueryParentFilters(queryFilters, openEditor.field) : []),
    [openEditor, queryFilters],
  );

  const filterToEdit = useMemo(() => {
    if (!openEditor) {
      return null;
    }
    // the editor lists and keeps the members of the saved background filter
    const filter =
      currentFilter && savedBackgroundFilter && isMembersFilter(currentFilter)
        ? withBackgroundFilter(savedBackgroundFilter)(currentFilter)
        : currentFilter;
    return createHeaderFilterToEdit(openEditor.field, filter);
  }, [openEditor, currentFilter, savedBackgroundFilter]);

  const editor =
    openEditor && filterToEdit ? (
      <FilterEditorPopover
        key={openEditor.field.compareId}
        filter={filterToEdit}
        parentFilters={parentFilters}
        position={{
          anchorEl: openEditor.trigger,
          anchorOrigin: EDITOR_ANCHOR_ORIGIN,
          contentOrigin: EDITOR_CONTENT_ORIGIN,
        }}
        onChange={applyFilter}
        onClose={closeEditor}
        defaultDataSource={dataSource}
        config={
          isMembersFilter(filterToEdit) && filterToEdit.config.backgroundFilter
            ? MEMBERS_ONLY_EDITOR_CONFIG
            : EDITOR_CONFIG
        }
        emptyMembersIncludeAll
        readOnlyNote={isOpenFieldLocked ? t('pivotTable.headerFilter.lockedNote') : undefined}
      />
    ) : null;

  return { headerFilterOptions, editor };
}
