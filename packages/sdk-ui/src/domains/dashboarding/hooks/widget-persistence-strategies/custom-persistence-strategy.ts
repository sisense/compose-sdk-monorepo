import { deepMerge } from '@/domains/dashboarding/persistence/deep-merge';
import type { WidgetPropsUpdate } from '@/domains/dashboarding/persistence/update-types';
import type { CustomWidgetChangeEvent } from '@/domains/widgets/change-events';

import type { WidgetPersistenceStrategy, WidgetPropsOfFamily } from './types';

type CustomWidgetProps = WidgetPropsOfFamily<'custom'>;

/**
 * Persistence of custom widgets (plugins, legacy custom widgets and the tabber).
 *
 * `wire` wraps `onChange`. The `visualizationState/changed` event wraps the plugin's
 * `VisualizationStateUpdate`; it is translated into the internal `WidgetPropsUpdate`, keeping the
 * plugin API decoupled from the persistence type. `customOptions` persists to the opaque DTO
 * `customOptions` bag and `styleOptions` to the opaque DTO `style` (see
 * widget-plugin-persistence.md §4). Every event, `visualizationState/changed` included, is then
 * forwarded to the incoming `onChange` (renaming, change detection, the consumer's own callback).
 *
 * `persistable` keeps the whole `styleOptions` and `customOptions` bags of a delta: a plugin's
 * keys are opaque to the SDK, so no subset of them can be singled out.
 *
 * `apply` deep-merges `styleOptions` (a plugin-owned `navigator` key included) and
 * `customOptions` into the widget.
 */
export const customPersistenceStrategy: WidgetPersistenceStrategy<CustomWidgetProps> = {
  wire: (widget, emit) => {
    const incomingOnChange = widget.onChange;
    return {
      ...widget,
      onChange: (event: CustomWidgetChangeEvent) => {
        if (event.type === 'visualizationState/changed') {
          const update = event.payload;
          if (update.styleOptions !== undefined || update.customOptions !== undefined) {
            emit({
              ...(update.styleOptions !== undefined && { styleOptions: update.styleOptions }),
              ...(update.customOptions !== undefined && { customOptions: update.customOptions }),
            });
          }
        }
        incomingOnChange?.(event);
      },
    };
  },
  persistable: ({ styleOptions, customOptions }) => {
    const update: WidgetPropsUpdate = {
      ...(styleOptions && { styleOptions }),
      ...(customOptions && { customOptions }),
    };
    return Object.keys(update).length ? update : undefined;
  },
  apply: (widget, update) => {
    if (!update.styleOptions && !update.customOptions) return widget;
    return {
      ...widget,
      ...(update.styleOptions && {
        styleOptions: deepMerge(widget.styleOptions ?? {}, update.styleOptions),
      }),
      ...(update.customOptions && {
        customOptions: deepMerge(widget.customOptions ?? {}, update.customOptions),
      }),
    };
  },
};
