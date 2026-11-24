import type { DashboardController } from '@/domains/dashboarding/state/controller.js';
import type { DashboardProps } from '@/domains/dashboarding/types';

/**
 * Dashboard state API: the subset of {@link DashboardController} customizations used before the
 * controller existed. Its methods now return promises.
 *
 * @deprecated Use {@link DashboardController}; customizations receive it as their second argument.
 * @sisenseInternal
 */
export type DashboardStateApi = Pick<
  DashboardController,
  'addWidget' | 'setFilters' | 'setWidgetsLayout'
>;

/**
 * A dashboard customization middleware.
 *
 * Receives the dashboard props and returns a (possibly) modified copy — for example to
 * inject a header item via `config.header.items`. The second argument is the dashboard's
 * {@link DashboardController}, stable for the dashboard's lifetime, for reading and changing its
 * state (for example adding a widget) in response to later user interaction. Customizations must be pure with respect to `dashboard` (return new props rather than
 * mutate the argument) and idempotent, since they are re-applied on every render.
 *
 * @sisenseInternal
 */
export type DashboardCustomization = (
  /**
   * The current dashboard props (read-only). Return a new object with your modifications rather
   * than mutating this value directly.
   *
   * @param dashboard - Current dashboard props.
   * @param controller - The dashboard's controller.
   * @returns Modified dashboard props.
   */
  dashboard: Readonly<DashboardProps>,
  controller: DashboardController,
) => DashboardProps;
