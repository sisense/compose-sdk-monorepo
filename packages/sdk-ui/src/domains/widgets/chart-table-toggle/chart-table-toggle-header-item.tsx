import type { WidgetHeaderItem } from '@/domains/widgets/shared/widget-header/widget-header-config';
import type { WidgetHeaderTargets } from '@/domains/widgets/shared/widget-header/widget-header-targets';

import { ChartTableToggleButton, type ChartTableToggleLabels } from './chart-table-toggle-button';

/**
 * Id of the chart↔table toggle's header item.
 *
 * An ordinary item id, not a {@link WidgetHeaderTargets} one: the toggle is an opt-in feature a
 * consumer wires on, not something a widget header has by default.
 */
export const CHART_TABLE_TOGGLE_ITEM_ID = 'chart-table-toggle';

/** Options of {@link createChartTableToggleItem}. */
type ChartTableToggleItemOptions = {
  pressed: boolean;
  onPressedChange: (pressed: boolean) => void;
  disabled?: boolean;
  disabledTitle?: string;
  labels?: ChartTableToggleLabels;
};

/**
 * Builds the chart↔table toggle's header item, which switches a chart between its own type and a
 * table.
 *
 * Placed with `{ type: 'auto' }` at the start of the trailing action group (after the spacer).
 *
 * @param options - The toggle's current state and how to flip it: whether the widget currently
 *   shows the table view (`pressed`), the callback the button calls with the new state, whether
 *   the toggle is shown but not operable (`disabled`), the native `title` explaining why, and the
 *   accessible labels for the control.
 * @returns The header item to contribute through `config.header.items`.
 */
export const createChartTableToggleItem = (
  options: ChartTableToggleItemOptions,
): WidgetHeaderItem => {
  const { pressed, onPressedChange, disabled, disabledTitle, labels } = options;
  return {
    id: CHART_TABLE_TOGGLE_ITEM_ID,
    position: { type: 'auto' },
    component: () => (
      <ChartTableToggleButton
        pressed={pressed}
        onPressedChange={onPressedChange}
        disabled={disabled}
        disabledTitle={disabledTitle}
        labels={labels}
      />
    ),
  };
};
