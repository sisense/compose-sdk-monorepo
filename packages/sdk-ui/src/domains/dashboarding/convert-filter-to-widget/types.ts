import type { FilterJaql, JaqlDataSource } from '@sisense/sdk-data';

import type { AnyObject } from '@/shared/utils/utility-types';

/**
 * The JAQL of one dashboard filter. Read loosely because a dashboard stores more than `FilterJaql`
 * models (`last`, `top`, `by`, `isAdvanced`, `custom`, ...).
 *
 * @sisenseInternal
 */
export type DashboardFilterJaql = FilterJaql & AnyObject;

/**
 * The filter widget type a dashboard filter converts to.
 *
 * @sisenseInternal
 */
export type ConversionWidgetType = 'members' | 'condition' | 'range' | 'rank';

/**
 * A feature of the filter that the widget cannot hold, in the order the confirmation lists them.
 * `unsupported` is any other filter the mapping does not cover.
 *
 * @sisenseInternal
 */
export type ConversionReasonCode = 'primary' | 'isWithin' | 'custom' | 'unsupported';

/**
 * The classification of a dashboard filter for conversion to a filter widget.
 */
export type FilterClassification = {
  /** In evaluation order. Empty means no dialog. */
  reasons: ConversionReasonCode[];
  widgetType: ConversionWidgetType;
  /** The widget is created empty and the linked filter is rewritten to include-all. */
  resetsToIncludeAll: boolean;
};

/**
 * The dimension a planned widget is built on.
 *
 * @sisenseInternal
 */
export type PlannedDimensionJaql = {
  dim: string;
  /** Copied when the filter names them; dashboards also store filters with only a `dim`. */
  table?: string;
  column?: string;
  datatype: string;
  /** The filter's own title: the label of the dimension in the widget, which has no title of its own. */
  title: string;
  datasource: JaqlDataSource;
  level?: string;
  bucket?: string;
};

/**
 * The filter type a filter widget dimension takes so that it can show its linked filter.
 *
 * @sisenseInternal
 */
export type FollowedFilterType = {
  filterType: ConversionWidgetType;
  /** The raw ranking measure, set only for a Rank. */
  rankBy?: AnyObject;
};

/**
 * One filter widget to create, with the filter it owns afterwards.
 *
 * @sisenseInternal
 */
export type PlannedWidget = {
  dimension: { jaql: PlannedDimensionJaql };
  style: {
    filterType: ConversionWidgetType;
    /** Written next to `multiSelection`, because some hosts read only this legacy field. */
    allowMultiselect: boolean;
    multiSelection: boolean;
    /** The raw ranking measure, set only for a Rank widget. */
    rankBy?: AnyObject;
  };
  /** The filter's background clause, which becomes the widget's Dimension Filter. */
  dimensionFilter?: { jaql: PlannedDimensionJaql & { filter: AnyObject } };
  /** The filter the widget owns afterwards. */
  linkedFilter: {
    /** The filter's own id, unchanged. */
    instanceid?: string;
    jaql: DashboardFilterJaql;
    /** The filter's own lock, kept: a widget's filter may be locked. */
    locked: boolean;
    isPrimary: false;
  };
};

/**
 * What a host applies to convert a dashboard filter into a filter widget.
 *
 * @sisenseInternal
 */
export type FilterToWidgetPlan = {
  /** In evaluation order. Empty means the host needs no confirmation. */
  reasons: ConversionReasonCode[];
  widget: PlannedWidget;
};

/**
 * Host-supplied inputs the planner cannot derive from the filter.
 *
 * @sisenseInternal
 */
export type FilterConversionOptions = {
  /** Used when the filter's JAQL names no data source. */
  defaultDataSource?: JaqlDataSource;
};
