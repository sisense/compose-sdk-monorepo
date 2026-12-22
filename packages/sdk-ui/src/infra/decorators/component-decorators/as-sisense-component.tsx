import type { FunctionComponent } from 'react';

import flow from 'lodash-es/flow';

import type { VisualizationSkeletonVariant } from '@/domains/widgets/widget-metadata/types';

import { withDefaultTranslations } from './with-default-translations';
import { withErrorBoundary } from './with-error-boundary';
import { withMenu } from './with-menu';
import { withModal } from './with-modal';
import { withSisenseContextValidation } from './with-sisense-context-validation';
import { withTracking } from './with-tracking';

/**
 * Configuration for the {@link asSisenseComponent} decorator.
 *
 * @typeParam P - Props the skeleton function reads; the decorated component's props extend them.
 */
export type SisenseComponentConfig<P = unknown> = {
  /** The name of the component to be used in the tracking events and error messages. */
  componentName: string;
  /** If set to true (or function returns true), the component will not wait for the Sisense context to be initialized. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- every chart passes one shared callback; typing it needs a wider refactor
  shouldSkipSisenseContextWaiting?: boolean | ((props: any) => boolean);
  /**
   * If set, the component shows this widget skeleton instead of the loading overlay while waiting
   * for the Sisense context. A function picks the skeleton from the decorated component's props.
   */
  loadingSkeleton?: VisualizationSkeletonVariant | ((props: P) => VisualizationSkeletonVariant);
  trackingConfig?: {
    /** If set to true (or function returns true), the component will not be tracked. */
    skip?: boolean | ((props: P) => boolean);
    /** If set to true, children will be tracked too. */
    transparent?: boolean;
  };
  /** If set, the error message for wrong SisenseContext will be overridden with the provided key. */
  customContextErrorMessageKey?: string;
  /** If set, the component will have a standalone menu root, allowing the menu to be opened even when the component is used outside of the SisenseContextProvider. */
  shouldHaveOwnMenuRoot?: boolean;
  /** If set, the component will have a standalone modal root, allowing modals to be opened even when the component is used outside of a ModalProvider. */
  shouldHaveOwnModalRoot?: boolean;
};

/** Props of any component a decorator wraps. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- published API type; typing it is a breaking change
export type DecoratedProps = Record<string, any>;

/**
 * A decorator factory: takes a configuration and returns a function that wraps a component.
 *
 * @typeParam DecoratorConfig - Configuration of the decorator.
 */
export type ComponentDecorator<DecoratorConfig> = (
  decoratorConfig: DecoratorConfig,
) => <ComponentProps extends DecoratedProps>(
  Component: FunctionComponent<ComponentProps>,
) => FunctionComponent<ComponentProps>;

/**
 * Adds display name to component.
 *
 * @param componentName - The display name.
 * @returns Component with display name.
 */
const withComponentName: ComponentDecorator<string> = (componentName) => (Component) => {
  Component.displayName = componentName;
  return Component;
};

/**
 * Decorator that adds sisense-specific functionality to a component.
 *
 * @param componentConfig - Component configuration.
 * @returns A component with sisense-specific functionality.
 */
export const asSisenseComponent = <P,>(componentConfig: SisenseComponentConfig<P>) => {
  const {
    componentName,
    shouldSkipSisenseContextWaiting,
    loadingSkeleton,
    trackingConfig = {},
    customContextErrorMessageKey,
    shouldHaveOwnMenuRoot,
    shouldHaveOwnModalRoot,
  } = componentConfig;
  return <C extends P & DecoratedProps>(Component: FunctionComponent<C>): FunctionComponent<C> =>
    flow(
      withComponentName(componentName),
      withSisenseContextValidation({
        shouldSkipSisenseContextWaiting,
        loadingSkeleton,
        customContextErrorMessageKey: customContextErrorMessageKey,
      }),
      withTracking({ componentName, config: trackingConfig }),
      withErrorBoundary({ componentName }),
      withDefaultTranslations(),
      withMenu({ shouldHaveOwnMenuRoot }),
      withModal({ shouldHaveOwnModalRoot }),
    )(Component);
};
