import type {
  DashboardByIdProps as DashboardByIdPropsPreact,
  DashboardHeaderConfig as DashboardHeaderConfigPreact,
  DashboardHeaderItemComponent as DashboardHeaderItemComponentPreact,
  DashboardHeaderItemsTransform as DashboardHeaderItemsTransformPreact,
  DashboardProps as DashboardPropsPreact,
} from '@sisense/sdk-ui-preact';

import type { DashboardByIdProps, DashboardProps } from '../components/dashboard';
import type {
  DashboardHeaderConfig,
  DashboardHeaderItemComponent,
  DashboardHeaderItemsTransform,
} from '../components/dashboard/dashboard-header-config';
import type { ComponentTranslator } from '../services/component-translator.service';
import { toPreactWidgetProps, toWidgetProps } from './widget-props-preact-translator';

/** A header item in either flavor, with its `component` swapped for `C`. */
type WithComponent<I, C> = Omit<I, 'component'> & { component: C };

/**
 * Converts the `component` of every header item to its preact counterpart. Without a component
 * translator the items are only re-typed — their components are carried through as they are.
 *
 * @param items - The header items whose `component` holds an Angular component class.
 * @param componentTranslator - Converts each Angular component into a preact component. When
 *   omitted, the components are not converted.
 * @returns A new array of the same items, each with its `component` replaced by the preact
 *   counterpart, or the input array itself (re-typed) when no translator is given.
 */
function toPreactHeaderItems<I extends { component: DashboardHeaderItemComponent }>(
  items: ReadonlyArray<I>,
  componentTranslator?: ComponentTranslator,
): WithComponent<I, DashboardHeaderItemComponentPreact>[] {
  if (!componentTranslator) {
    // structure-only mode: the item shapes match, only the component flavor differs
    return items as unknown as WithComponent<I, DashboardHeaderItemComponentPreact>[];
  }
  return items.map((item) => ({
    ...item,
    component: componentTranslator.toPreactComponent(item.component),
  }));
}

/**
 * Mirror of {@link toPreactHeaderItems} for the preact-to-Angular direction.
 *
 * @param items - The header items whose `component` holds a preact component.
 * @param componentTranslator - Resolves each preact component back to the Angular component class
 *   it wraps. When omitted, the components are not converted.
 * @returns A new array of the same items, each with its `component` replaced by the Angular
 *   counterpart, or the input array itself (re-typed) when no translator is given.
 */
function toHeaderItems<I extends { component: DashboardHeaderItemComponentPreact }>(
  items: ReadonlyArray<I>,
  componentTranslator?: ComponentTranslator,
): WithComponent<I, DashboardHeaderItemComponent>[] {
  if (!componentTranslator) {
    // structure-only mode: the item shapes match, only the component flavor differs
    return items as unknown as WithComponent<I, DashboardHeaderItemComponent>[];
  }
  return items.map((item) => ({
    ...item,
    component: componentTranslator.fromPreactComponent(item.component),
  }));
}

/**
 * Wraps the consumer's `beforeRender` so the renderer can call it with preact items.
 *
 * With a component translator the wrapper is two-way: the resolved list is converted to Angular
 * components on the way in, and the list the consumer returns is converted back to preact
 * components on the way out — so consumers only ever see Angular components. Without a translator
 * the items pass through untouched.
 *
 * @param beforeRender - The consumer's transform, which receives and returns Angular header items.
 * @param componentTranslator - Converts the item components in both directions. When omitted, the
 *   items are passed through without converting their components.
 * @returns A transform that takes and returns preact header items, ready for the renderer.
 */
function toPreactHeaderItemsTransform(
  beforeRender: DashboardHeaderItemsTransform,
  componentTranslator?: ComponentTranslator,
): DashboardHeaderItemsTransformPreact {
  return (resolvedItems) =>
    toPreactHeaderItems(
      beforeRender(toHeaderItems(resolvedItems, componentTranslator)),
      componentTranslator,
    );
}

/**
 * Mirror of {@link toPreactHeaderItemsTransform} for the preact-to-Angular direction.
 *
 * @param onBeforeRender - The preact transform, which receives and returns preact header items.
 * @param componentTranslator - Converts the item components in both directions. When omitted, the
 *   items are passed through without converting their components.
 * @returns A transform that takes and returns Angular header items.
 */
function toHeaderItemsTransform(
  onBeforeRender: DashboardHeaderItemsTransformPreact,
  componentTranslator?: ComponentTranslator,
): DashboardHeaderItemsTransform {
  return (resolvedItems) =>
    toHeaderItems(
      onBeforeRender(toPreactHeaderItems(resolvedItems, componentTranslator)),
      componentTranslator,
    );
}

function toPreactHeaderConfig(
  header: DashboardHeaderConfig,
  componentTranslator?: ComponentTranslator,
): DashboardHeaderConfigPreact {
  const { items, beforeRender, ...rest } = header;
  return {
    ...rest,
    ...(items && { items: toPreactHeaderItems(items, componentTranslator) }),
    // omitted entirely when the consumer provided no transform, so the renderer can skip it
    ...(beforeRender && {
      onBeforeRender: toPreactHeaderItemsTransform(beforeRender, componentTranslator),
    }),
  };
}

function toHeaderConfig(
  header: DashboardHeaderConfigPreact,
  componentTranslator?: ComponentTranslator,
): DashboardHeaderConfig {
  const { items, onBeforeRender, ...rest } = header;
  return {
    ...rest,
    ...(items && { items: toHeaderItems(items, componentTranslator) }),
    ...(onBeforeRender && {
      beforeRender: toHeaderItemsTransform(onBeforeRender, componentTranslator),
    }),
  };
}

/**
 * Translates the header section of a dashboard config, leaving every sibling section untouched.
 * Generic over the input `C` so the output type tracks it, rather than being cast to an
 * unconstrained free type parameter supplied by the caller.
 *
 * @param config - The Angular dashboard config, possibly with a `header` section.
 * @param componentTranslator - Converts the components of the custom header items into preact
 *   components. When omitted, the components are not converted.
 * @returns A shallow copy of `config` whose `header`, when present, is in the preact shape.
 */
function toPreactConfig<C extends { header?: DashboardHeaderConfig }>(
  config: C,
  componentTranslator?: ComponentTranslator,
): Omit<C, 'header'> & { header?: DashboardHeaderConfigPreact } {
  const { header, ...rest } = config;
  return {
    ...rest,
    ...(header && { header: toPreactHeaderConfig(header, componentTranslator) }),
    // sibling sections are shared with preact verbatim; only `header` carries Angular components
  };
}

/**
 * Mirror of {@link toPreactConfig} for the preact-to-Angular direction.
 *
 * @param config - The preact dashboard config, possibly with a `header` section.
 * @param componentTranslator - Resolves the components of the custom header items back to the
 *   Angular component classes they wrap. When omitted, the components are not converted.
 * @returns A shallow copy of `config` whose `header`, when present, is in the Angular shape.
 */
function toConfig<C extends { header?: DashboardHeaderConfigPreact }>(
  config: C,
  componentTranslator?: ComponentTranslator,
): Omit<C, 'header'> & { header?: DashboardHeaderConfig } {
  const { header, ...rest } = config;
  return {
    ...rest,
    ...(header && { header: toHeaderConfig(header, componentTranslator) }),
  };
}

/**
 * Converts Angular `Dashboard` props into the preact props rendered by the underlying component.
 *
 * The object structure is always translated: widget props, and the renaming of
 * `header.beforeRender` to `header.onBeforeRender`.
 *
 * `componentTranslator` additionally converts the components carried in the props (today the custom
 * `config.header` items) into preact components. Pass it whenever the result will be **rendered**.
 * Omit it for pure props manipulation — filter helpers, dashboard model translation, prop
 * composition — where the components are never rendered and are carried through as they are.
 *
 * @param angularProps - The props of the Angular `Dashboard` component.
 * @param componentTranslator - Converts the Angular components in the props into preact
 *   components. Required when the result will be rendered.
 * @returns The equivalent props for the preact `Dashboard` component.
 */
export function toPreactDashboardProps(
  angularProps: DashboardProps,
  componentTranslator?: ComponentTranslator,
): DashboardPropsPreact {
  const { widgets, config, ...rest } = angularProps;
  return {
    ...rest,
    widgets: widgets.map(toPreactWidgetProps),
    ...(config && { config: toPreactConfig(config, componentTranslator) }),
  };
}

/**
 * Converts preact `Dashboard` props into Angular props.
 *
 * The object structure is always translated: widget props, and the renaming of
 * `header.onBeforeRender` to `header.beforeRender`.
 *
 * `componentTranslator` additionally resolves the components carried in the props back to the
 * Angular component classes they wrap. Omit it for pure props manipulation, where the components
 * are carried through as they are.
 *
 * @param preactProps - The props of the preact `Dashboard` component.
 * @param componentTranslator - Resolves the preact components in the props back to Angular
 *   component classes. When omitted, the components are not converted.
 * @returns The equivalent props for the Angular `Dashboard` component.
 */
export function toDashboardProps(
  preactProps: DashboardPropsPreact,
  componentTranslator?: ComponentTranslator,
): DashboardProps {
  const { widgets, config, ...rest } = preactProps;
  return {
    ...rest,
    widgets: widgets.map(toWidgetProps),
    ...(config && { config: toConfig(config, componentTranslator) }),
  };
}

/**
 * Converts Angular `DashboardById` props into the preact props rendered by the underlying
 * component.
 *
 * Behaves like {@link toPreactDashboardProps}: the structure is always translated, and
 * `componentTranslator` additionally converts the components carried in `config.header`.
 *
 * @param angularProps - The props of the Angular `DashboardById` component.
 * @param componentTranslator - Converts the Angular components in `config.header` into preact
 *   components. Required when the result will be rendered.
 * @returns The equivalent props for the preact `DashboardById` component.
 */
export function toPreactDashboardByIdProps(
  angularProps: DashboardByIdProps,
  componentTranslator?: ComponentTranslator,
): DashboardByIdPropsPreact {
  const { config, ...rest } = angularProps;
  return {
    ...rest,
    ...(config && {
      config: toPreactConfig(config, componentTranslator),
    }),
  };
}
