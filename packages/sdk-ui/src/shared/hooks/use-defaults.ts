import { useMemo } from 'react';

import { merge as deepMerge } from 'ts-deepmerge';

import type { AnyObject } from '@/shared/utils/utility-types';

/**
 * Merges the provided configuration with the default configuration.
 *
 * @param config - The configuration to merge with the default configuration.
 * @param defaults - The default configuration.
 * @returns The merged configuration.
 */
export const useDefaults = <Config extends AnyObject>(
  config: Config | undefined,
  defaults: Config,
): Config => {
  return useMemo(
    () => deepMerge.withOptions({ mergeArrays: false }, defaults, config || {}) as Config,
    [config, defaults],
  );
};
