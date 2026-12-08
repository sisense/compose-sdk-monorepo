/**
 * Values of package.json, inlined by the build and the tests (`define` in vite.config.ts and
 * vitest.config.ts, from `build-info.ts` at the package root).
 */
declare const SDK_ASSISTANT_BUILD_INFO: {
  /** Version of `@sisense/sdk-assistant`. */
  version: string;
  /** The pinned version of `@sisense/sdk-assistant-internal`. */
  internalVersion: string;
  /** The minimum Fusion release line, `sisense.minFusionVersion` of package.json. */
  minFusionVersion: string;
};
