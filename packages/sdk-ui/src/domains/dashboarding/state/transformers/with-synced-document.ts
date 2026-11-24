import isEqual from 'lodash-es/isEqual';

import type { DocumentSyncPayload } from '../actions/index.js';
import type { DashboardDocument, DashboardStoreState } from '../types.js';

const SYNCED_SLICES = [
  'title',
  'widgets',
  'layout',
  'widgetsOptions',
  'filters',
  'tabbers',
] as const;

/**
 * Applies host props to the document ("props win"): every slice present in the payload replaces
 * the current one unless they are deep-equal; `userAuth` goes to the session.
 *
 * @param payload - The `document/sync` payload.
 * @returns A transformer over the store state; the input reference when no slice changed.
 */
export const withSyncedDocument =
  (payload: DocumentSyncPayload) =>
  (state: DashboardStoreState): DashboardStoreState => {
    const changedSlices = SYNCED_SLICES.filter(
      (key) => key in payload && !isEqual(state.document[key], payload[key]),
    );
    const userAuthChanged =
      'userAuth' in payload && !isEqual(state.session.userAuth, payload.userAuth);
    if (changedSlices.length === 0 && !userAuthChanged) return state;

    const documentPatch: Partial<DashboardDocument> = Object.fromEntries(
      changedSlices.map((key) => [key, payload[key]]),
    );
    return {
      document: changedSlices.length ? { ...state.document, ...documentPatch } : state.document,
      session: userAuthChanged ? { ...state.session, userAuth: payload.userAuth } : state.session,
    };
  };
