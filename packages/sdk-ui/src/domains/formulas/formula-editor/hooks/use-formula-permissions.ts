import { useEffect, useState } from 'react';

import { useSisenseContext } from '@/infra/contexts/sisense-context/sisense-context';

/** What the user may do with a shared formula, and whether that is still being asked. */
export interface FormulaPermissionsState {
  canEdit: boolean;
  canDelete: boolean;
  isLoading: boolean;
}

/** What an instance that does not say lets the user do: everything, and the server refuses. */
const ALLOWED: Omit<FormulaPermissionsState, 'isLoading'> = { canEdit: true, canDelete: true };

/**
 * Reads a formula's permissions from the formula's details for the Formulas page. A missing or
 * non-boolean flag allows the action: an instance from before formula permissions does not say.
 *
 * @param raw - The details as the instance sent them.
 * @returns The two permissions.
 */
export function readPermissions(raw: unknown): Omit<FormulaPermissionsState, 'isLoading'> {
  if (typeof raw !== 'object' || raw === null) return ALLOWED;
  const allows = (value: unknown) => (typeof value === 'boolean' ? value : true);
  return {
    canEdit: allows('canEdit' in raw ? raw.canEdit : undefined),
    canDelete: allows('canDelete' in raw ? raw.canDelete : undefined),
  };
}

/**
 * Loads what the user may do with a shared formula (`GET api/v1/formulas/{oid}?view=page`), so
 * Manage offers Edit and Delete only to those who may. Pass `undefined` to stand down.
 *
 * The plain list the editor reads carries no permissions; the formula's details for the Formulas
 * page do. An instance without them — one from before that page, or a failed request — allows both,
 * and the server refuses what the user may not do.
 *
 * @param oid - The shared formula's server id, or `undefined` when no formula is managed.
 * @returns Whether the user may edit and delete it, and whether that is still loading.
 */
export function useFormulaPermissions(oid: string | undefined): FormulaPermissionsState {
  const { app, isInitialized } = useSisenseContext();
  // As in useFormulaUsage: a provider still making its app asks once it has one; with no provider
  // there is nothing to ask, and the host's own handlers decide.
  const pending = !!oid && (!!app || isInitialized);
  const [state, setState] = useState<FormulaPermissionsState>({ ...ALLOWED, isLoading: pending });

  // A new formula (or instance) starts over, during render: React's "adjust state when a prop
  // changes" pattern.
  const [requested, setRequested] = useState({ app, oid });
  if (requested.app !== app || requested.oid !== oid) {
    setRequested({ app, oid });
    setState({ ...ALLOWED, isLoading: pending });
  }

  useEffect(() => {
    if (!app || !oid) return;
    // An answer for a formula the hook has moved on from must not overwrite the newer one's state.
    let current = true;
    const load = async () => {
      try {
        const raw = await app.httpClient.get<unknown>(
          `api/v1/formulas/${encodeURIComponent(oid)}?view=page`,
          undefined,
          { skipTrackingParam: true },
        );
        if (current) setState({ ...readPermissions(raw), isLoading: false });
      } catch {
        if (current) setState({ ...ALLOWED, isLoading: false });
      }
    };
    void load();
    return () => {
      current = false;
    };
  }, [app, oid]);

  return state;
}
