import type { ReactNode } from 'react';

import * as DM from '@/__test-helpers__/sample-ecommerce';
import { BUILT_IN_WIDGETS } from '@/domains/widgets/built-in-widgets';
import type { CustomWidgetProps } from '@/domains/widgets/components/custom-widget/types';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';
import { BUILT_IN_WIDGET_DEFINITIONS } from '@/domains/widgets/widget-definitions/built-in-definitions';
import { WidgetDefinitionRegistry } from '@/domains/widgets/widget-definitions/widget-definition-registry';
import {
  WidgetDefinitionRegistryContext,
  WidgetDefinitionRegistryProvider,
  WidgetDefinitionRegistryRootContext,
} from '@/domains/widgets/widget-definitions/widget-definition-registry-context';
import { type BuiltInWidgetKey, type WidgetAbilities } from '@/domains/widgets/widget-identity';
import type { BuiltInWidget } from '@/domains/widgets/widget-metadata/built-in-widget';

import { toWidgetDefinition } from '../widget-plugins/to-widget-definition';
import type { AnyWidgetPlugin } from '../widget-plugins/types';

type CustomWidget = NonNullable<AnyWidgetPlugin['customWidget']>;

/** A plugin whose manifest declares `data: 'none'` (a static widget). */
export const STATIC_PLUGIN = 'static-plugin';
/** A plugin whose manifest declares `drilldown: true`. */
export const DRILLABLE_PLUGIN = 'drillable-plugin';
/** A plugin whose manifest declares auto height and its own default size. */
export const SIZED_PLUGIN = 'sized-plugin';
/** A plugin whose manifest declares `duplicable: false`. */
export const NON_DUPLICABLE_PLUGIN = 'non-duplicable-plugin';
/** A plugin whose manifest declares `editableTitle: false`. */
export const FIXED_TITLE_PLUGIN = 'fixed-title-plugin';
/** A plugin whose manifest declares no abilities: it gets the plugin defaults. */
export const DEFAULT_PLUGIN = 'default-plugin';
/** A plugin whose manifest declares only the `dataPointClick` interaction. */
export const CLICK_ONLY_PLUGIN = 'click-only-plugin';
/** A plugin whose manifest declares no interactions. */
export const NO_INTERACTIONS_PLUGIN = 'no-interactions-plugin';
/** A plugin whose manifest declares `highlights: false`. */
export const NO_HIGHLIGHTS_PLUGIN = 'no-highlights-plugin';
/** A plugin whose manifest declares `data: 'members'`. */
export const MEMBERS_PLUGIN = 'members-plugin';

/** Default size declared by {@link SIZED_PLUGIN}. */
export const SIZED_PLUGIN_SIZE = { width: 300, height: 120 } as const;

/**
 * Builds the `customWidget` entry of a widget plugin, with an empty body: what `toWidgetDefinition`
 * turns into a `'plugin'`-tier definition. It is not a legacy `registerComponent` registration.
 *
 * @param name - The custom widget type.
 * @param abilities - The abilities the plugin declares.
 * @returns The plugin's custom widget entry.
 */
export const customWidgetOf = (
  name: string,
  abilities?: Partial<WidgetAbilities>,
): CustomWidget => ({
  name,
  displayName: name,
  visualization: { Component: () => null },
  ...(abilities && { abilities }),
});

/**
 * Builds a real widget definition registry holding the test plugins: {@link STATIC_PLUGIN},
 * {@link DRILLABLE_PLUGIN}, {@link SIZED_PLUGIN}, {@link NON_DUPLICABLE_PLUGIN},
 * {@link FIXED_TITLE_PLUGIN}, {@link DEFAULT_PLUGIN}, {@link CLICK_ONLY_PLUGIN},
 * {@link NO_INTERACTIONS_PLUGIN}, {@link NO_HIGHLIGHTS_PLUGIN} and {@link MEMBERS_PLUGIN}. The SDK-shipped tabber
 * is always in it, as in every registry.
 *
 * @returns The registry.
 */
export const createTestWidgetRegistry = (): WidgetDefinitionRegistry => {
  const registry = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);
  [
    customWidgetOf(STATIC_PLUGIN, { data: 'none', interactions: [] }),
    customWidgetOf(DRILLABLE_PLUGIN, { drilldown: true }),
    customWidgetOf(SIZED_PLUGIN, {
      layout: { autoHeight: true, defaultSize: SIZED_PLUGIN_SIZE },
    }),
    customWidgetOf(NON_DUPLICABLE_PLUGIN, { duplicable: false }),
    customWidgetOf(FIXED_TITLE_PLUGIN, { editableTitle: false }),
    customWidgetOf(DEFAULT_PLUGIN),
    customWidgetOf(CLICK_ONLY_PLUGIN, { interactions: ['dataPointClick'] }),
    customWidgetOf(NO_INTERACTIONS_PLUGIN, { interactions: [] }),
    customWidgetOf(NO_HIGHLIGHTS_PLUGIN, { highlights: false }),
    customWidgetOf(MEMBERS_PLUGIN, { data: 'members' }),
  ].forEach((customWidget) =>
    registry.register(toWidgetDefinition(customWidget, `${customWidget.name}-manifest`), 'plugin'),
  );
  return registry;
};

/**
 * Builds a `renderHook` / `render` wrapper that provides the given registry through the registry
 * context, and its root through the root context.
 *
 * @param registry - The registry to provide.
 * @returns The wrapper component.
 */
export const withWidgetRegistry = (registry: WidgetDefinitionRegistry) =>
  function WidgetRegistryWrapper({ children }: { children: ReactNode }) {
    return (
      <WidgetDefinitionRegistryRootContext.Provider value={registry.root}>
        <WidgetDefinitionRegistryContext.Provider value={registry}>
          {children}
        </WidgetDefinitionRegistryContext.Provider>
      </WidgetDefinitionRegistryRootContext.Provider>
    );
  };

/**
 * `renderHook` / `render` wrapper that mounts a registry holding only the SDK's built-in definitions,
 * as the mount points do when no plugin is passed.
 *
 * @param props - The child components.
 * @returns The registry provider.
 */
export function BuiltInWidgetRegistryProvider({ children }: { children: ReactNode }) {
  return (
    <WidgetDefinitionRegistryProvider internalDefinitions={BUILT_IN_WIDGET_DEFINITIONS}>
      {children}
    </WidgetDefinitionRegistryProvider>
  );
}

/**
 * Builds the props of a custom widget.
 *
 * @param customWidgetType - The custom widget type.
 * @param overrides - Props to override.
 * @returns The widget props.
 */
export const customWidgetProps = (
  customWidgetType: string,
  overrides: Partial<Omit<CustomWidgetProps, 'customWidgetType'>> = {},
): WidgetProps => {
  const props: WidgetProps = {
    id: customWidgetType,
    widgetType: 'custom',
    customWidgetType,
    dataOptions: {},
    ...overrides,
  };
  return props;
};

/** Custom widget type of the SDK-shipped tabber. */
export const TABBER = 'tabber-buttons';

/** Every built-in widget key. */
export const BUILT_IN_KEYS = Object.keys(BUILT_IN_WIDGETS) as BuiltInWidgetKey[];

const manifestOf = (key: BuiltInWidgetKey): BuiltInWidget => BUILT_IN_WIDGETS[key];

/**
 * Builds minimal props of a built-in widget type from its manifest.
 *
 * @param key - The built-in widget key.
 * @returns The widget props.
 */
export const builtInWidgetProps = (key: BuiltInWidgetKey): WidgetProps => {
  const { widgetType, chartType } = manifestOf(key);
  switch (widgetType) {
    case 'chart':
      return {
        id: key,
        widgetType,
        chartType: chartType ?? 'column',
        dataOptions: { category: [], value: [], breakBy: [] },
      };
    case 'pivot':
      return { id: key, widgetType, dataOptions: {} };
    case 'text':
      return {
        id: key,
        widgetType,
        styleOptions: { html: '<p>text</p>', bgColor: '#fff', vAlign: 'valign-middle' },
      };
    case 'narrative':
      return { id: key, widgetType };
    case 'filter':
      return {
        id: key,
        widgetType,
        attribute: DM.Commerce.AgeRange,
        filterType: 'members',
        isMultiselect: false,
      };
    case 'custom':
      return customWidgetProps(key);
  }
};
