import isEqual from 'lodash-es/isEqual.js';

import { guidFast } from '../../utils.js';
import type {
  BaseFilterConfig,
  CompleteBaseFilterConfig,
  CompleteMembersFilterConfig,
  MembersFilterConfig,
} from '../interfaces.js';

/**
 * Returns a default configuration for a base filter.
 *
 * @returns A config with a newly generated 13-character GUID, not disabled and not locked.
 * @internal
 */
export const getDefaultBaseFilterConfig = (): CompleteBaseFilterConfig => ({
  guid: guidFast(13),
  disabled: false,
  locked: false,
});

/**
 * Returns a default configuration for a members filter.
 *
 * @returns The default base filter config (with a new GUID) plus including (not excluding)
 *   members, multi-selection enabled and no deactivated members.
 * @internal
 */
export const getDefaultMembersFilterConfig = (): CompleteMembersFilterConfig => ({
  ...getDefaultBaseFilterConfig(),
  excludeMembers: false,
  enableMultiSelection: true,
  deactivatedMembers: [],
});

/**
 * Checks whether the given configuration is a members filter configuration.
 *
 * @param config - The filter configuration.
 * @returns Whether the configuration is a members filter configuration.
 * @internal
 */
export function isMembersFilterConfig(
  config: BaseFilterConfig | MembersFilterConfig,
): config is MembersFilterConfig {
  return 'excludeMembers' in config;
}

/**
 * Simplifies the filter configuration by removing default values.
 *
 * @param config - The filter configuration.
 * @returns The simplified filter configuration.
 * @internal
 */
export const simplifyFilterConfig = (
  config: BaseFilterConfig | MembersFilterConfig,
): BaseFilterConfig | MembersFilterConfig => {
  const defaultConfig = isMembersFilterConfig(config)
    ? getDefaultMembersFilterConfig()
    : getDefaultBaseFilterConfig();

  // Filter out properties that match their default values
  return Object.fromEntries(
    Object.entries(config).filter(
      ([key, value]) => !isEqual(value, (defaultConfig as Record<string, unknown>)[key]),
    ),
  );
};
