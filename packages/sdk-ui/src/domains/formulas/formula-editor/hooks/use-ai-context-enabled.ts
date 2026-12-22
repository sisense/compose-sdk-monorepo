import { useSisenseContext } from '@/infra/contexts/sisense-context/sisense-context';

/**
 * Whether to offer a shared formula's AI context. The connected instance's AI context setting
 * decides — `ai.featureFlags.aiContextEnabled` of the app settings, read from the `aiAssistant`
 * feature of `api/globals` — as Fusion's own Save as Shared Formula dialog reads it. With no
 * Sisense app there is no setting to read, and the field is offered, as it always was.
 *
 * @returns Whether the AI context field is shown.
 */
export function useAiContextEnabled(): boolean {
  const { app } = useSisenseContext();
  if (!app) return true;
  return app.settings.ai?.featureFlags?.aiContextEnabled === true;
}
