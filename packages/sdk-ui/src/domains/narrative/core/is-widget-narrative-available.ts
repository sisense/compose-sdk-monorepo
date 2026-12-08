import type { AppSettings } from '@/infra/app/settings/settings.js';

/**
 * Whether chart and pivot widgets may show and request a widget narrative on this connection.
 *
 * All of these must hold:
 * - the host has not turned widget narratives off (`narrativeConfig.enabled`);
 * - narration is switched on in the server AI settings (`narrative.isEnabled`);
 * - the current user has not been denied the Narrative feature (`narrative.hasUserAccess`);
 * - the license and AI settings allow AI generation (`narrative.canGenerateNarrativeViaAI`).
 *
 * The widget's own `narrative.enabled` is checked separately by the caller.
 *
 * @param settings - Application settings, if loaded.
 * @returns `true` when widget narratives are available.
 */
export function isWidgetNarrativeAvailable(
  settings: Pick<AppSettings, 'narrativeConfig' | 'narrative'> | undefined,
): boolean {
  const narrative = settings?.narrative;
  return (
    !!settings?.narrativeConfig?.enabled &&
    narrative?.isEnabled === true &&
    narrative.hasUserAccess !== false &&
    narrative.canGenerateNarrativeViaAI === true
  );
}
