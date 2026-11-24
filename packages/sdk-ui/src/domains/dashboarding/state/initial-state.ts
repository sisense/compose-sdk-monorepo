import type { DashboardUserAuth } from '@/domains/dashboarding/dashboard-model';
import type { DashboardProps } from '@/domains/dashboarding/types';
import type { ComposableDashboardProps } from '@/domains/dashboarding/use-composed-dashboard';
import { getDefaultWidgetsPanelLayout } from '@/domains/dashboarding/utils.js';

import type { DashboardDocument, DashboardStoreState } from './types.js';

/**
 * Builds the document from dashboard props.
 *
 * @param props - Dashboard props.
 * @returns The document.
 */
export function documentFromProps(
  props: ComposableDashboardProps | DashboardProps,
): DashboardDocument {
  const { id, title, defaultDataSource } = props as Partial<DashboardProps>;
  return {
    ...(id !== undefined && { id }),
    title: title ?? '',
    ...(defaultDataSource !== undefined && { defaultDataSource }),
    widgets: props.widgets,
    layout: props.layoutOptions?.widgetsPanel ?? getDefaultWidgetsPanelLayout(props.widgets),
    widgetsOptions: props.widgetsOptions ?? {},
    filters: props.filters ?? [],
    tabbers: props.config?.tabbers ?? {},
  };
}

/**
 * Builds the initial store state from dashboard props.
 *
 * @param props - Dashboard props.
 * @param userAuth - The current user's rights, when known.
 * @returns The initial state.
 */
export function initialStateFromProps(
  props: ComposableDashboardProps | DashboardProps,
  userAuth?: DashboardUserAuth,
): DashboardStoreState {
  return {
    document: documentFromProps(props),
    session: {
      ...(userAuth !== undefined && { userAuth }),
      editMode: { isEditing: false, batch: null },
      pendingWrites: new Set(),
      status: 'ready',
    },
  };
}
