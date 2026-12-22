import { type ReactNode, useContext } from 'react';

import {
  WidgetDefinitionRegistryProvider,
  WidgetDefinitionRegistryRootContext,
} from '@/domains/widgets/widget-definitions';
import { BUILT_IN_WIDGET_DEFINITIONS } from '@/domains/widgets/widget-definitions/built-in-definitions';

/** Props for `DefaultWidgetRegistryMount`. */
export interface DefaultWidgetRegistryMountProps {
  /** Child components, rendered under a registry either way. */
  children: ReactNode;
}

/**
 * Mounts the default widget definition registry for a subtree that has none: the built-in
 * definitions with no plugin definitions, which is exactly the registry
 * `SisenseContextProvider` mounts when it is given no `plugins` (`PluginRegistryMount`). Deriving
 * it from that mount's own default is what keeps the two from drifting apart.
 *
 * It exists for the public `Chart`, which renders on explicit data with no
 * `SisenseContextProvider` at all and still has to resolve its body in a registry. Under a
 * provider this renders its children unchanged, so a provider that narrows its registry narrows
 * its charts too, and nothing here shadows a mounted registry.
 *
 * The registry is created per mount and on render, never at module load: the registry context
 * keeps its `null` default, and no module-level registry can leak between consumers or tests.
 * `PluginProvider` is not mounted here — plugins are not part of a default.
 *
 * The output shape follows the root context, so a subtree whose root changed from `null` to a
 * registry would be remounted. That costs nothing in practice, and not because of the shape:
 * inserting an ancestor replaces the parent fiber and React remounts the subtree either way. No
 * mount point hands its children `null` first — `WidgetDefinitionRegistryProvider` creates the
 * registry in its `useState` initializer and provides `registry.root` from the first render, and
 * both mount points render it unconditionally around their children. `default-registry-mount.test.tsx`
 * pins that premise, so making a mount point lazy fails there rather than silently remounting
 * every chart under it.
 *
 * @param props - The child components.
 * @returns The children, wrapped in the default registry provider only when there is no registry.
 */
export const DefaultWidgetRegistryMount = (props: DefaultWidgetRegistryMountProps) => {
  const { children } = props;
  const registry = useContext(WidgetDefinitionRegistryRootContext);
  if (registry !== null) {
    return <>{children}</>;
  }
  return (
    <WidgetDefinitionRegistryProvider internalDefinitions={BUILT_IN_WIDGET_DEFINITIONS}>
      {children}
    </WidgetDefinitionRegistryProvider>
  );
};
