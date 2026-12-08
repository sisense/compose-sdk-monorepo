import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const INTERNAL_PACKAGE = '@sisense/sdk-assistant-internal';

/**
 * Values of `package.json` that the build inlines into the facade as
 * `SDK_ASSISTANT_BUILD_INFO` (see `src/build-info.ts`). The tests inline the same values.
 */
export type BuildInfo = {
  /** Version of `@sisense/sdk-assistant`. */
  version: string;
  /** The pinned version of the implementation package. */
  internalVersion: string;
  /** The minimum Fusion release line, `sisense.minFusionVersion`. */
  minFusionVersion: string;
};

const readString = (value: unknown, name: string): string => {
  if (typeof value !== 'string' || value === '') {
    throw new Error(`packages/sdk-assistant/package.json: ${name} must be a non-empty string`);
  }
  return value;
};

const readRecord = (value: unknown): Record<string, unknown> =>
  typeof value === 'object' && value !== null ? Object.fromEntries(Object.entries(value)) : {};

/** Reads the build info from the package's `package.json`; throws when a value is missing. */
export const readBuildInfo = (): BuildInfo => {
  const manifest = readRecord(JSON.parse(readFileSync(resolve(__dirname, 'package.json'), 'utf8')));
  return {
    version: readString(manifest.version, 'version'),
    internalVersion: readString(
      readRecord(manifest.dependencies)[INTERNAL_PACKAGE],
      `dependencies["${INTERNAL_PACKAGE}"]`,
    ),
    minFusionVersion: readString(
      readRecord(manifest.sisense).minFusionVersion,
      'sisense.minFusionVersion',
    ),
  };
};

/** The `define` entry of the Vite and Vitest configs. */
export const buildInfoDefine = (): Record<string, string> => ({
  SDK_ASSISTANT_BUILD_INFO: JSON.stringify(readBuildInfo()),
});
