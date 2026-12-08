import { useEffect, useMemo } from 'react';

import { useAppSettings } from '@sisense/sdk-ui/sisense-internal';

import { buildInfo } from '../build-info';
import { checkFusionCompatibility, type FusionCompatibility } from './fusion-compatibility';
import {
  toFusionCompatibilityWarning,
  warnFusionCompatibilityOnce,
} from './fusion-compatibility-warning';

/**
 * What the facade does with the Assistant, from the app settings. The checks run in this order:
 * settings loaded, then AI access, then the Fusion version.
 *
 * - `loading`: the app settings are not loaded yet.
 * - `no-access`: the user has no AI Assistant access; the implementation handles it as it always
 *   has. The Fusion version is not checked: an upgrade would leave the user without access.
 * - `too-old`: Fusion is older than the minimum.
 * - `ready`: Fusion is on the minimum line or newer, a develop build, or its version is unknown.
 */
export type FusionGate =
  | { kind: 'loading' }
  | { kind: 'no-access' }
  | { kind: 'too-old'; compatibility: FusionCompatibility }
  | { kind: 'ready'; compatibility: FusionCompatibility };

/**
 * Reads the app settings of the enclosing `SisenseContextProvider` and tells whether the Assistant
 * may be mounted. Writes one console warning per page load when the version is too old or unknown.
 *
 * @returns The gate.
 */
export const useFusionGate = (): FusionGate => {
  const settings = useAppSettings();
  const isLoaded = settings !== undefined;
  const hasAccess = settings?.aiAssistantAccess === true;
  const serverVersion = settings?.serverVersion;

  const gate = useMemo((): FusionGate => {
    if (!isLoaded) return { kind: 'loading' };
    if (!hasAccess) return { kind: 'no-access' };
    const compatibility = checkFusionCompatibility(serverVersion, buildInfo.minFusionVersion);
    return compatibility.status === 'too-old'
      ? { kind: 'too-old', compatibility }
      : { kind: 'ready', compatibility };
  }, [isLoaded, hasAccess, serverVersion]);

  useEffect(() => {
    if (gate.kind === 'too-old' || gate.kind === 'ready') {
      warnFusionCompatibilityOnce(toFusionCompatibilityWarning(gate.compatibility, buildInfo));
    }
  }, [gate]);

  return gate;
};
