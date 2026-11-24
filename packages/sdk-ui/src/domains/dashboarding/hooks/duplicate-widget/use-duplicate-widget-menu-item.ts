import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import { v4 as uuid } from 'uuid';

import type {
  SpecificWidgetOptions,
  WidgetsOptions,
  WidgetsPanelLayout,
} from '@/domains/dashboarding/dashboard-model/types.js';
import type { TabberConfig, TabbersConfig } from '@/domains/dashboarding/hooks/use-tabber.js';
import { type WidgetProps } from '@/domains/widgets/components/widget/types.js';
import { withHeaderMenuItem } from '@/domains/widgets/helpers/header-menu-utils.js';
import { WidgetHeaderMenuTargets } from '@/domains/widgets/shared/widget-header/widget-header-menu-targets.js';
import { useWidgetDefinitionRegistry } from '@/domains/widgets/widget-definitions';
import { abilitiesOf } from '@/domains/widgets/widget-identity';

import {
  getWidgetCellLocation,
  withNewCellInsertedToTheSameRow,
} from './duplicate-widget-utils.js';

/** Adds a widget to the dashboard; resolves with the id it was stored under. */
export type AddDuplicatedWidget = (
  widget: WidgetProps,
  options: {
    widgetsPanelLayout: WidgetsPanelLayout;
    widgetOptions?: SpecificWidgetOptions;
    tabberConfig?: TabberConfig;
  },
) => Promise<{ widgetId: string }>;

/** Options for the duplicate widget middleware hook. */
export type UseDuplicateWidgetMenuItemParams = {
  /** Current widgets. */
  widgets: WidgetProps[];
  /** Current widgets panel layout. */
  widgetsLayout: WidgetsPanelLayout;

  /** When false, returns widgets unchanged (no menu item added). */
  enabled?: boolean;

  /** Dashboard-level widget options (copied to the cloned widget). */
  widgetsOptions?: WidgetsOptions;

  /** Dashboard-level tabbers config (copied to the cloned widget so its tab show/hide mapping survives). */
  tabbersConfig?: TabbersConfig;

  /** Adds the clone to the dashboard (and persists it when the dashboard persists changes). */
  addWidget: AddDuplicatedWidget;
};

/** Output of the duplicate widget middleware. */
export type DuplicateWidgetMiddlewareOutput = {
  widgets: WidgetProps[];
};

/**
 * Middleware hook that adds a "Duplicate widget" header menu item to each widget.
 * On click, clones the widget, inserts a new cell for it in the same row and adds it through
 * `addWidget`, carrying the original's widget options and tabber config.
 *
 * @param params - Widgets, layout, options, tabbers config, the enabled flag and `addWidget`.
 * @returns Updated props with widgets augmented with the duplicate menu item (or unchanged when disabled).
 *
 * @example
 * ```ts
 * const { widgets: widgetsWithDuplicate } = useDuplicateWidgetMenuItem({
 *   widgets,
 *   widgetsLayout,
 *   widgetsOptions,
 *   tabbersConfig,
 *   enabled: true,
 *   addWidget,
 * });
 * ```
 */
export function useDuplicateWidgetMenuItem(
  params: UseDuplicateWidgetMenuItemParams,
): DuplicateWidgetMiddlewareOutput {
  const {
    widgets,
    widgetsLayout,
    enabled = false,
    widgetsOptions,
    tabbersConfig,
    addWidget,
  } = params;

  const { t } = useTranslation();
  const widgetRegistry = useWidgetDefinitionRegistry();

  const duplicateWidget = useCallback(
    (widgetId: string) => {
      const location = getWidgetCellLocation(widgetsLayout, widgetId);
      if (!location) {
        return;
      }
      const original = widgets.find((w) => w.id === widgetId);
      if (!original) return;

      const tempWidgetId = `${widgetId}-copy-${uuid()}`;
      const clonedWidget: WidgetProps = { ...original, id: tempWidgetId };
      const newLayout = withNewCellInsertedToTheSameRow(location, tempWidgetId)(widgetsLayout);

      const widgetOptions: SpecificWidgetOptions | undefined = widgetsOptions?.[widgetId];
      // Tabber show/hide mapping lives at the dashboard level (config.tabbers), keyed by the
      // tabber widget's id — carry it so the duplicated tabber keeps controlling its widgets.
      const tabberConfig: TabberConfig | undefined = tabbersConfig?.[widgetId];

      // With persistence the clone is stored first and committed under its persisted id.
      addWidget(clonedWidget, { widgetsPanelLayout: newLayout, widgetOptions, tabberConfig }).catch(
        (error: unknown) => {
          console.error('[useDuplicateWidgetMenuItem] Failed to duplicate widget:', error);
        },
      );
    },
    [widgets, widgetsLayout, widgetsOptions, tabbersConfig, addWidget],
  );

  const widgetsWithDuplicateMenuItem = useMemo(
    () =>
      enabled
        ? widgets.map((widget) =>
            // The widget's abilities say whether a copy is meaningful (filter and narrative
            // declare it is not); plugins resolve theirs through the registry.
            !abilitiesOf(widget, widgetRegistry).duplicable
              ? widget
              : withHeaderMenuItem({
                  type: 'action',
                  id: WidgetHeaderMenuTargets.DuplicateWidget,
                  caption: t('widgetHeader.menu.duplicateWidget'),
                  onClick: () => duplicateWidget(widget.id),
                })(widget),
          )
        : [...widgets],
    [widgets, duplicateWidget, enabled, t, widgetRegistry],
  );

  return { widgets: widgetsWithDuplicateMenuItem };
}
