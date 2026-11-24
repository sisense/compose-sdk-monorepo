import { useSisenseContext } from '@/infra/contexts/sisense-context/sisense-context';

/**
 * Whether to offer shared formulas. The connected instance's Shared Formulas setting decides — the
 * `sharedFormulas` feature of `api/globals`, on only when it is active, as Fusion reads it — and
 * the host can only narrow it. With no Sisense context there is no setting to read, and the host's
 * own list and callbacks decide, as they always did.
 *
 * @param host - The host's own setting (`config.sharedFormulas`): `false` turns shared formulas off;
 *   `true` cannot turn them on where the instance has them off.
 * @returns Whether shared formulas are offered, or `undefined` while a provider is still making its
 *   app and the setting is not known yet.
 */
export function useSharedFormulasEnabled(host?: boolean): boolean | undefined {
  const { app, isInitialized } = useSisenseContext();
  if (host === false) return false;
  if (app) return app.settings.serverFeatures?.sharedFormulas?.active === true;
  return isInitialized ? undefined : true;
}
