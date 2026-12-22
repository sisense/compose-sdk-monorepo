import type { CommonFiltersOptions } from '@/domains/dashboarding/common-filters/types';
import type {
  JumpToDashboardConfig,
  JumpToDashboardConfigForPivot,
} from '@/domains/dashboarding/hooks/jtd/jtd-types';
import type { UnsupportedStyleOptions } from '@/domains/widgets/components/widget-by-id/translate-widget-style-options/extract-unsupported-style-options.js';
import type { Panel, PanelItem, WidgetDto } from '@/domains/widgets/components/widget-by-id/types';
import type { ColorPaletteTheme } from '@/types';

export type {
  CommonFiltersOptions,
  CommonFiltersApplyMode,
  FiltersIgnoringRules,
} from '@/domains/dashboarding/common-filters/types';

/**
 * Part of Dashboard layout, which describes how widgets are arranged in a cell.
 *
 * @public
 */
export interface WidgetsPanelCell {
  /**
   * Flag that indicates if the cell is hidden.
   *
   * @internal
   */
  hidden?: boolean;
  widthPercentage: number;
  /**
   * @privateRemarks
   * This value appears to be overwritten by the widget's height property.
   * Marking as optional and internal for now.
   * @internal
   */
  height?: number | string;
  /**
   * @internal
   */
  minHeight?: number;
  /**
   * @internal
   */
  maxHeight?: number;
  /**
   * @internal
   */
  minWidth?: number;
  /**
   * @internal
   */
  maxWidth?: number;
  widgetId: string;
}

/**
 * Part of Dashboard layout, which describes how widgets are arranged in a row.
 *
 * @public
 */
export interface WidgetsPanelRow {
  cells: WidgetsPanelCell[];
}

/**
 * Part of Dashboard layout, which describes how widgets are arranged in a column.
 *
 * @public
 */
export interface WidgetsPanelColumn {
  widthPercentage: number;
  rows: WidgetsPanelRow[];
}

/**
 * Dashboard layout, which describes how widgets are arranged in the dashboard.
 *
 * @public
 */
export interface WidgetsPanelColumnLayout {
  columns: WidgetsPanelColumn[];
}

/**
 * Layout of dashboard widgets panel, which is a union of different layout algorithms.
 *
 * @public
 */
export type WidgetsPanelLayout = WidgetsPanelColumnLayout;

/**
 * Widget ID.
 *
 * @public
 */
export type WidgetId = string;

/**
 * Dashboard ID.
 */
export type DashboardId = string;
/**
 * Options for widgets in a dashboard.
 *
 * For example, how common filters defined at the dashboard level should be applied to widgets.
 *
 * @public
 */
export type WidgetsOptions = Record<WidgetId, SpecificWidgetOptions>;

/**
 * Dashboard-level options for a specific widget.
 *
 * @public
 */
export type SpecificWidgetOptions = {
  /**
   * Options for common filters defined at the dashboard level to be applied to certain widgets.
   */
  filtersOptions?: CommonFiltersOptions;
  /**
   * Jump To Dashboard config for widgets.
   */
  jtdConfig?: JumpToDashboardConfig | JumpToDashboardConfigForPivot;
  /**
   * Partial snapshot of raw DTO fields preserved from the server response.
   * Required to include all existing options/style when PATCHing a single field (e.g. previousScrollerLocation),
   * because the server replaces the entire object rather than merging.
   *
   * `style` carries only the unsupported style fields not yet first-class translated by the
   * CSDK widget model (extracted via `extractUnsupportedStyleOptions`); they are re-attached
   * to the DTO during serialization over the rebuilt output, replacing its defaults for them.
   *
   * `panels` holds the saved `metadata.panels` without `filters`. They are overlaid on the
   * rebuilt panels (`withSavedPanels`), so a rebuilt widget keeps what the model does not hold:
   * disabled items, Fusion item keys, the drill chain, member colour flags and custom panel names.
   * `type` is the DTO type they were saved with; they are overlaid only on a DTO of that type.
   *
   * `metadata` holds the other saved `metadata` keys the model does not rebuild (such as
   * `drillHistory` and `usedFormulasMapping`), everything but `panels` and `ignore`. They go
   * under the rebuilt metadata on a DTO of the same `type`, because the server replaces the
   * whole `metadata` of a widget it updates.
   *
   * `filters` holds the saved items of the `filters` panel. They are overlaid on the written
   * filter items (`withSavedFilters`), so a widget whose filters are written keeps the filters
   * the model does not hold (disabled ones) and the saved form of those it holds unchanged.
   *
   * @internal
   */
  partialDtoOptions?: {
    options?: WidgetDto['options'];
    style?: UnsupportedStyleOptions;
    panels?: Panel[];
    type?: WidgetDto['type'];
    metadata?: Omit<WidgetDto['metadata'], 'panels' | 'ignore'>;
    filters?: PanelItem[];
  };
  /**
   * Dashboard-level link between a filter widget and its backing dashboard filter.
   * Only present for widgets with `widgetType: 'filter'`.
   *
   * @internal
   */
  filterWidgetOptions?: {
    /** `config.guid` of the backing filter in the dashboard filters array — the first dimension's. */
    filterId: string;
    /**
     * Per dimension of a multi-dimension filter widget, in its order: `config.guid` of each
     * dimension's backing filter; `null` where a dimension has none linked yet.
     */
    filterIds?: Array<string | null>;
  };
};

/**
 * Style options for the dashboard.
 *
 * @public
 */
export type DashboardStyleOptions = {
  /** Collection of colors used to color various elements. */
  palette?: ColorPaletteTheme;
  /** Background color. */
  backgroundColor?: string;
  /** Width of the divider line between widgets. */
  dividerLineWidth?: number;
  /** Divider line color. */
  dividerLineColor?: string;
};
