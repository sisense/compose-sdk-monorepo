import isBoolean from 'lodash-es/isBoolean';
import isFunction from 'lodash-es/isFunction';

import { useTracking } from '@/shared/hooks/use-tracking';

import type { ComponentDecorator } from '../as-sisense-component';
import { ErrorTracker } from './error-tracker';
import {
  TrackingContextProvider,
  useTrackComponentInit,
  useTrackingContext,
} from './use-track-component-init';

/**
 * Configuration for withTracking decorator.
 */
export type TrackingDecoratorConfig = {
  componentName: string;
  config: {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- published API type; typing it is a breaking change
    skip?: boolean | ((props: any) => boolean);
    transparent?: boolean;
    packageName?: string;
    packageVersion?: string;
  };
};

/**
 * Adds tracking to the component.
 *
 * @param decoratorConfig - The component name and its tracking configuration.
 * @returns A function that wraps a component with init and error tracking.
 * @sisenseInternal
 */
export const withTracking: ComponentDecorator<TrackingDecoratorConfig> = (decoratorConfig) => {
  const { componentName, config } = decoratorConfig;
  const { skip, transparent } = config || {};
  return (Component) => {
    return function Tracking(props) {
      const { trackError } = useTracking();
      const { skipNested: parentSkipNested } = useTrackingContext();

      if ((isBoolean(skip) && skip) || (isFunction(skip) && skip(props))) {
        return <Component {...props} />;
      }
      // eslint-disable-next-line react-hooks/rules-of-hooks
      useTrackComponentInit({ componentName, config }, props);
      // A `transparent` component is invisible to tracking nesting: it must not change whether its
      // descendants are tracked. Propagate the inherited parent context so components nested under an
      // already-tracked ancestor (e.g. widgets under a Dashboard that renders an internal
      // ThemeProvider) stay suppressed, while a normal component suppresses its nested components
      // because it is itself the tracked unit.
      const skipNested = transparent ? parentSkipNested : true;
      return (
        <TrackingContextProvider skipNested={skipNested}>
          <ErrorTracker componentName={componentName} handler={trackError}>
            <Component {...props} />
          </ErrorTracker>
        </TrackingContextProvider>
      );
    };
  };
};
