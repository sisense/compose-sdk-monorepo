import type { DisplayNameConfig } from '@sisense/sdk-query-client/dispatcher';

import type { AppConfig, SystemSettings } from './types';

/**
 * Raw JSON shape of `GET api/v1/settings/system` (Fusion wire key is `displayName`).
 */
export type SystemSettingsWire = {
  tracking?: SystemSettings['tracking'];
  displayName?: DisplayNameConfig;
  /** Already-normalized payloads are accepted for convenience. */
  displayNameConfig?: DisplayNameConfig;
};

/**
 * Maps Fusion system-settings JSON to {@link SystemSettings}.
 * Wire key `displayName` becomes CSDK `displayNameConfig`.
 *
 * @param wire - Raw API response (or already-normalized settings).
 * @returns Normalized system settings.
 */
export function normalizeSystemSettings(
  wire: SystemSettingsWire | null | undefined,
): SystemSettings | undefined {
  if (wire == null) {
    return undefined;
  }
  return {
    ...(wire.tracking !== undefined ? { tracking: wire.tracking } : {}),
    ...(wire.displayNameConfig !== undefined || wire.displayName !== undefined
      ? { displayNameConfig: wire.displayNameConfig ?? wire.displayName }
      : {}),
  };
}

/**
 * Checks if the API Telemetry feature is enabled.
 *
 * @param systemSettings - System settings from `api/v1/settings/system`.
 * @returns True if the API Telemetry feature is enabled, false otherwise.
 */
export function isApiTelemetryEnabled(systemSettings?: Pick<SystemSettings, 'tracking'>) {
  return systemSettings?.tracking?.apiTelemetry ?? false;
}

/** Prefix every API Telemetry header must start with. */
const API_TELEMETRY_HEADER_PREFIX = 'x-sisense-';

/**
 * Keeps only the headers allowed as API Telemetry headers: those whose key starts with
 * `x-sisense-`. HTTP header names are case-insensitive, so the prefix is matched ignoring case;
 * every kept key keeps its original spelling. Two keys that differ only in case are the same
 * header, so only the last of them is kept.
 *
 * @param headers - Headers to filter.
 * @returns A new object with the allowed headers only; empty when `headers` is undefined.
 */
export function pickApiTelemetryHeaders(headers?: Record<string, string>): Record<string, string> {
  return Object.entries(headers ?? {})
    .filter(([key]) => key.toLowerCase().startsWith(API_TELEMETRY_HEADER_PREFIX))
    .reduce<Record<string, string>>(
      (picked, [key, value]) => withOverridingHeaders(picked, { [key]: value }),
      {},
    );
}

/**
 * Merges headers the way HTTP header names compare: an override replaces a base header of the
 * same name whatever its case, and keeps its own spelling.
 *
 * @param baseHeaders - Headers to start from.
 * @param overrideHeaders - Headers that win over the base ones.
 * @returns A new object with the merged headers.
 */
export function withOverridingHeaders(
  baseHeaders: Record<string, string>,
  overrideHeaders: Record<string, string>,
): Record<string, string> {
  const overridden = new Set(Object.keys(overrideHeaders).map((key) => key.toLowerCase()));
  const keptBaseHeaders = Object.entries(baseHeaders).filter(
    ([key]) => !overridden.has(key.toLowerCase()),
  );
  return { ...Object.fromEntries(keptBaseHeaders), ...overrideHeaders };
}

/**
 * Prepares the API Telemetry headers.
 *
 * @param packageName - Name of the SDK package, sent in the `x-sisense-sdk` header.
 * @param appConfig - App config.
 * @param isFusionAuth - Whether the application is using Fusion authentication.
 * @returns The API Telemetry headers.
 */
export function prepareApiTelemetryHeaders(
  packageName: string,
  appConfig?: AppConfig,
  isFusionAuth = false,
) {
  const headers: Record<string, string> = {
    'x-sisense-sdk': `csdk-${packageName}`,
  };
  if (isFusionAuth) {
    headers['x-sisense-origin'] = 'fusion-ui';
  } else {
    headers['x-sisense-embed'] = 'compose-sdk';
  }

  return withOverridingHeaders(headers, pickApiTelemetryHeaders(appConfig?.apiTelemetryHeaders));
}
