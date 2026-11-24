import { useMemo } from 'react';

import type { WidgetProps } from '@/domains/widgets/components/widget/types.js';
import { useWidgetDefinitionRegistry } from '@/domains/widgets/widget-definitions';
import { abilitiesOf } from '@/domains/widgets/widget-identity';

/** Options for the widget renaming middleware hook. */
export type UseWidgetRenamingParams = {
  /** Current widgets. */
  widgets: WidgetProps[];
  /** When false, returns widgets unchanged (no config.header.title.editing.enabled). */
  enabled?: boolean;
};

/** Output of the widget renaming middleware. */
export type WidgetRenamingOutput = {
  widgets: WidgetProps[];
};

/**
 * Middleware hook that enables widget-level rename UI by setting
 * `config.header.title.editing.enabled` on each widget whose abilities declare `editableTitle`
 * (plugins resolve theirs through the widget definition registry). A rename reaches the dashboard
 * through the widget's `title/changed` event: change detection applies it, and the dashboard store
 * persists it when the dashboard has persistence.
 *
 * @param params - Options containing widgets and the enabled flag.
 * @returns Widgets with `config.header.title.editing.enabled` when enabled.
 *
 * @example
 * ```ts
 * const { widgets: widgetsWithRename } = useWidgetRenaming({
 *   widgets: widgetsWithDuplicate,
 *   enabled: true,
 * });
 * ```
 */
export function useWidgetRenaming(params: UseWidgetRenamingParams): WidgetRenamingOutput {
  const { widgets, enabled = false } = params;
  const widgetRegistry = useWidgetDefinitionRegistry();

  const widgetsWithRenaming = useMemo(() => {
    if (!enabled) return [...widgets];
    return widgets.map((widget) => {
      if (!abilitiesOf(widget, widgetRegistry).editableTitle) {
        return widget;
      }
      return {
        ...widget,
        config: {
          ...widget.config,
          header: {
            ...widget.config?.header,
            title: {
              ...widget.config?.header?.title,
              editing: { enabled: true },
            },
          },
        },
      };
    });
  }, [widgets, enabled, widgetRegistry]);

  return { widgets: widgetsWithRenaming };
}
