import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import {
  convertJaqlDataSource,
  type DataSource,
  type Filter,
  type FilterRelations,
  withReplacedFilter,
} from '@sisense/sdk-data';
import isEqual from 'lodash-es/isEqual';
import { v4 as uuid } from 'uuid';

import { filterToFilterDto } from '@/domains/dashboarding/dashboard-model/translate-dashboard-dto-utils';
import { extractDashboardFilters } from '@/domains/dashboarding/dashboard-model/translate-dashboard-utils';
import type { DashboardStateApi } from '@/domains/dashboarding/dashboard-module/types';
import type { DashboardContainerProps, WidgetsPanelLayout } from '@/domains/dashboarding/types';
import { withWidgetPrependedToPanelLayout } from '@/domains/dashboarding/utils';
import type { FilterDto } from '@/infra/api/types/dashboard-dto';
import { getFiltersArray } from '@/shared/utils/filter-relations';

import type { ConvertToWidgetDialogProps } from './convert-to-widget-dialog';
import { planFilterConversion } from './plan-filter-conversion';
import { plannedWidgetToProps } from './planned-widget-to-props';
import { toRawDashboardFilter } from './to-raw-dashboard-filter';
import type { FilterToWidgetPlan } from './types';

/**
 * The id of the item that converts a filter, in a filter tile menu.
 */
export const CONVERT_TO_WIDGET_MENU_ITEM_ID = 'convert-to-widget';

/**
 * Inputs of {@link useConvertFilterToWidget}.
 */
export type UseConvertFilterToWidgetParams = {
  /** Whether the action is on. Read again when the item is clicked. */
  enabled: boolean;
  /** The dashboard filters. */
  filters: Filter[] | FilterRelations;
  /** Guids of the filters a filter widget already owns; their tiles are read-only. */
  linkedFilterIds: readonly string[];
  /** The layout the new widget goes into, at the top. */
  widgetsLayout: WidgetsPanelLayout;
  /** Used by a filter that names no data source. */
  defaultDataSource?: DataSource;
  /** Replaces the dashboard filters; failures are the caller's to report. */
  setFilters: (...args: Parameters<DashboardStateApi['setFilters']>) => void;
  /** Adds the new widget; failures are the caller's to report. */
  addWidget: (...args: Parameters<DashboardStateApi['addWidget']>) => void;
};

/**
 * What {@link useConvertFilterToWidget} hands to the dashboard.
 */
export type UseConvertFilterToWidgetResult = {
  /** The tile entries that carry the action, by filter guid; `undefined` while the action is off. */
  filterTilePropsMap: DashboardContainerProps['filterTilePropsMap'];
  /** The confirmation dialog, closed unless a conversion waits for an answer. */
  dialogProps: ConvertToWidgetDialogProps;
};

type Pending = { guid: string; plan: FilterToWidgetPlan };

/** The widget ignores the dashboard filters, so that its own list never narrows by them. */
const NEW_WIDGET_OPTIONS = { filtersOptions: { ignoreFilters: { all: true, ids: [] } } };

/**
 * The size of the new widget's row: a filter widget is a label over a single control, so its row is
 * as tall as the two (and may grow up to 512). Without it the row takes the generic widget sizes
 * and the widget comes out several times too tall.
 */
export const FILTER_WIDGET_CELL_SIZE = {
  height: 88,
  minHeight: 64,
  maxHeight: 512,
  minWidth: 200,
  maxWidth: 2048,
} as const;

type PlanningContext = Pick<
  UseConvertFilterToWidgetParams,
  'linkedFilterIds' | 'defaultDataSource'
>;

/**
 * Plans the conversion of a filter.
 *
 * @param filter - A dashboard filter.
 * @param context - What the dashboard knows besides the filter.
 * @returns The plan, or `null` when the tile must not offer the action.
 */
const planFor = (filter: Filter, context: PlanningContext): FilterToWidgetPlan | null => {
  const { linkedFilterIds, defaultDataSource } = context;
  if (filter.config.disabled || linkedFilterIds.includes(filter.config.guid)) return null;

  const raw = toRawDashboardFilter(filter);
  return raw
    ? planFilterConversion(raw, {
        defaultDataSource: defaultDataSource ? convertJaqlDataSource(defaultDataSource) : undefined,
      })
    : null;
};

/**
 * Converts a dashboard filter into a filter widget: the convert action of a filter tile.
 *
 * The conversion is optimistic. Everything it needs is prepared first; if that fails nothing is
 * applied and the failure is logged. Otherwise the filter is rewritten in place and then the widget
 * is added, and neither write is awaited or undone: the host persists them the way it persists
 * every change, and a failed write is reported there.
 *
 * @param params - The dashboard state the conversion reads and writes.
 * @returns The tile entries that carry the action, and the confirmation dialog.
 */
export const useConvertFilterToWidget = (
  params: UseConvertFilterToWidgetParams,
): UseConvertFilterToWidgetResult => {
  const { t } = useTranslation();
  const [pending, setPending] = useState<Pending | null>(null);

  // The item stays in the tile for as long as the map does, so a click reads the state of the
  // moment, not the state the item was built with.
  const latest = useRef(params);
  useEffect(() => {
    latest.current = params;
  }, [params]);

  const convert = useCallback((guid: string, plan: FilterToWidgetPlan) => {
    const { filters, widgetsLayout, setFilters, addWidget } = latest.current;

    let prepared;
    try {
      const original = getFiltersArray(filters).find((filter) => filter.config.guid === guid);
      if (!original) return;

      const { linkedFilter } = plan.widget;
      const [rewritten] = extractDashboardFilters([
        { instanceid: guid, jaql: linkedFilter.jaql, locked: linkedFilter.locked, disabled: false },
      ] satisfies FilterDto[]) as Filter[];
      const widget = plannedWidgetToProps(plan.widget, uuid());

      // A filter that comes out as it went in needs no write. The stored form never holds the
      // primary flag, so a filter that only stops being primary reads the same and is written anyway.
      const isUnchanged =
        !plan.reasons.includes('primary') &&
        isEqual(filterToFilterDto(rewritten), filterToFilterDto(original));

      prepared = {
        filters: isUnchanged ? undefined : withReplacedFilter(original, rewritten)(filters),
        widget,
        layout: withWidgetPrependedToPanelLayout(widget.id, FILTER_WIDGET_CELL_SIZE)(widgetsLayout),
      };
    } catch (error) {
      console.error('[useConvertFilterToWidget] Failed to convert the filter to a widget:', {
        guid,
        error,
      });
      return;
    }

    // The filter is rewritten before the widget exists, so that the widget finds a filter it
    // can show.
    if (prepared.filters) setFilters(prepared.filters);
    addWidget(prepared.widget, {
      widgetOptions: NEW_WIDGET_OPTIONS,
      widgetsPanelLayout: prepared.layout,
    });
  }, []);

  // The plan for a filter as the dashboard is right now; `null` when the action is off or the
  // filter is gone, no longer eligible, or cannot be converted.
  const planLatest = useCallback((guid: string): FilterToWidgetPlan | null => {
    if (!latest.current.enabled) return null;

    const filter = getFiltersArray(latest.current.filters).find(
      (candidate) => candidate.config.guid === guid,
    );
    return filter ? planFor(filter, latest.current) : null;
  }, []);

  const requestConversion = useCallback(
    (guid: string) => {
      const plan = planLatest(guid);
      if (!plan) return;

      if (plan.reasons.length > 0) setPending({ guid, plan });
      else convert(guid, plan);
    },
    [planLatest, convert],
  );

  // The dialog can stay open while the dashboard changes (a host update, a switched-off action), so
  // the answer applies to the filter as it is now. If that changes what the user was told, ask again.
  const confirmPending = () => {
    if (!pending) return;

    const plan = planLatest(pending.guid);
    if (plan && plan.reasons.length > 0 && !isEqual(plan.reasons, pending.plan.reasons)) {
      setPending({ guid: pending.guid, plan });
      return;
    }

    setPending(null);
    if (plan) convert(pending.guid, plan);
  };

  const caption = t('filterTile.convertToWidget.menuItem');
  const { enabled, filters, linkedFilterIds, defaultDataSource } = params;
  const filterTilePropsMap = useMemo<UseConvertFilterToWidgetResult['filterTilePropsMap']>(
    () =>
      enabled
        ? Object.fromEntries(
            getFiltersArray(filters)
              .filter((filter) => planFor(filter, { linkedFilterIds, defaultDataSource }))
              .map(({ config: { guid } }) => [
                guid,
                {
                  config: {
                    header: {
                      menu: {
                        items: [
                          {
                            type: 'action' as const,
                            id: CONVERT_TO_WIDGET_MENU_ITEM_ID,
                            caption,
                            onClick: () => requestConversion(guid),
                          },
                        ],
                      },
                    },
                  },
                },
              ]),
          )
        : undefined,
    [enabled, filters, linkedFilterIds, defaultDataSource, caption, requestConversion],
  );

  const dialogProps: ConvertToWidgetDialogProps = {
    open: pending !== null,
    reasons: pending?.plan.reasons ?? [],
    onConfirm: confirmPending,
    onCancel: () => setPending(null),
  };

  return { filterTilePropsMap, dialogProps };
};
