import type { Filter, FilterRelations } from '@sisense/sdk-data';

import type {
  SpecificWidgetOptions,
  WidgetsPanelLayout,
} from '@/domains/dashboarding/dashboard-model';
import type { TabberConfig } from '@/domains/dashboarding/hooks/use-tabber';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';

/**
 * A change an outside caller may make to a dashboard. Each member matches one named
 * `DashboardController` method. The set is closed: anything else is rejected with
 * `code: 'unsupportedAction'`.
 *
 * @sisenseInternal
 */
export type DashboardAction =
  | {
      type: 'widgets/add';
      payload: {
        widget: WidgetProps;
        layout?: WidgetsPanelLayout;
        widgetOptions?: SpecificWidgetOptions;
        tabberConfig?: TabberConfig;
      };
    }
  | { type: 'widget/update'; payload: { widgetId: string; delta: Partial<WidgetProps> } }
  | { type: 'widgets/remove'; payload: { widgetIds: readonly string[] } }
  | { type: 'layout/set'; payload: { layout: WidgetsPanelLayout } }
  | { type: 'filters/set'; payload: { filters: Filter[] | FilterRelations } };

/**
 * Narrows the {@link DashboardAction} union to the member with the given `type`.
 *
 * @sisenseInternal
 */
export type DashboardActionOf<T extends DashboardAction['type']> = Extract<
  DashboardAction,
  { type: T }
>;

/**
 * The public action types. `satisfies` makes the table list exactly the members of
 * `DashboardAction['type']`: a missing key and an extra key are both compile errors.
 */
const DASHBOARD_ACTION_TYPES = {
  'widgets/add': true,
  'widget/update': true,
  'widgets/remove': true,
  'layout/set': true,
  'filters/set': true,
} as const satisfies Record<DashboardAction['type'], true>;

/**
 * Whether a value is a public dashboard action: an object whose `type` is on the allow-list and
 * whose `payload` is an object. Payload contents are the validators' job.
 *
 * @param value - Any value, for example a plain-JS caller's argument.
 * @returns True when `value` has the shape of a {@link DashboardAction}.
 */
export function isDashboardAction(value: unknown): value is DashboardAction {
  return (
    typeof value === 'object' &&
    value !== null &&
    'type' in value &&
    typeof value.type === 'string' &&
    // Own keys only, so prototype keys such as `toString` never pass.
    Object.prototype.hasOwnProperty.call(DASHBOARD_ACTION_TYPES, value.type) &&
    'payload' in value &&
    typeof value.payload === 'object' &&
    value.payload !== null
  );
}
