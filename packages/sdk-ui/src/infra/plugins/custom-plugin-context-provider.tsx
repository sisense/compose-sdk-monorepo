import { type PropsWithChildren } from 'react';

import type { CustomContextProviderProps } from '../../types';
import { PluginRegistryMount } from './plugin-registry-mount.js';
import type { Plugin } from './types.js';
import { EMPTY_PLUGINS } from './use-validated-plugins.js';

/** @internal */
export type CustomPluginContextProviderContext = {
  plugins: Plugin[];
};

/** @internal */
export type CustomPluginContextProviderProps =
  CustomContextProviderProps<CustomPluginContextProviderContext>;

/**
 * Custom Plugin Context Provider component that allows passing external plugin context.
 *
 * Specifically designed to serve as a bridge for passing plugin context between an
 * external framework wrapper and child React components.
 *
 * @param props - Component props.
 * @returns The children with the plugins of the context registered; throws `error` if one is
 *   provided.
 * @internal
 */
export const CustomPluginContextProvider: React.FC<
  PropsWithChildren<CustomPluginContextProviderProps>
> = (props) => {
  const { context, error, children } = props;
  if (error) {
    throw error;
  }
  return (
    <PluginRegistryMount plugins={context?.plugins ?? EMPTY_PLUGINS}>
      {children}
    </PluginRegistryMount>
  );
};
