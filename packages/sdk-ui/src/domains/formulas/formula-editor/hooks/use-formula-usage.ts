import { useEffect, useState } from 'react';

import { useSisenseContext } from '@/infra/contexts/sisense-context/sisense-context';

import { type FormulaUsage, normalizeUsage, UNKNOWN_USAGE } from '../core/formula-usage';

/** Loading state and usage result returned by the formula usage hook. */
export interface FormulaUsageState {
  usage: FormulaUsage;
  isLoading: boolean;
}

/**
 * Loads what references a shared formula (`GET api/v1/formulas/usage?oids=…`), for Manage's Used
 * in list, the delete dialog's note and the reach of an edit. Pass `undefined` to stand down.
 *
 * A failed or unrecognized response resolves to `UNKNOWN_USAGE`, which reads as "might be in use" —
 * never as "not used" (see `core/formula-usage`).
 *
 * @param oid - The shared formula's server id, or `undefined` when no formula needs its usage.
 * @returns The formula's usage (`UNKNOWN_USAGE` until it has loaded) and whether it is loading.
 */
export function useFormulaUsage(oid: string | undefined): FormulaUsageState {
  const { app, isInitialized } = useSisenseContext();
  // A provider still making its app asks once it has one, so the usage is loading until then, not
  // unknown; with no provider there is nothing to ask.
  // shortcut: a provider that failed to make its app but renders on, as it does when the host passes
  // onError, reads as loading for good (as in use-data-sources); tell it apart once the context
  // carries the provider's error.
  const pending = !!oid && (!!app || isInitialized);
  const [state, setState] = useState<FormulaUsageState>({
    usage: UNKNOWN_USAGE,
    isLoading: pending,
  });

  // A new formula (or instance) starts over. The reset happens here, during render, rather than in
  // the effect that loads the usage: React's "adjust state when a prop changes" pattern, which
  // saves the extra committed render a reset from the effect would cost.
  const [requested, setRequested] = useState({ app, oid });
  if (requested.app !== app || requested.oid !== oid) {
    setRequested({ app, oid });
    setState({ usage: UNKNOWN_USAGE, isLoading: pending });
  }

  useEffect(() => {
    if (!app || !oid) return;
    // An answer for a formula the hook has moved on from must not overwrite the newer one's state.
    let current = true;
    // Settles the state once the request does; the reset to loading already happened in render.
    const load = async () => {
      try {
        const raw = await app.httpClient.get<unknown>(
          `api/v1/formulas/usage?oids=${encodeURIComponent(oid)}`,
          undefined,
          { skipTrackingParam: true },
        );
        if (current) setState({ usage: normalizeUsage(raw, oid), isLoading: false });
      } catch {
        if (current) setState({ usage: UNKNOWN_USAGE, isLoading: false });
      }
    };
    void load();
    return () => {
      current = false;
    };
  }, [app, oid]);

  return state;
}
