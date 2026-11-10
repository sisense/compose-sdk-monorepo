import type { FunctionComponent } from 'react';

import isBoolean from 'lodash-es/isBoolean';
import isFunction from 'lodash-es/isFunction';

import { LoadingDotsOverlay } from '@/shared/components/loading-overlay';
import {
  useLoadingIndicatorConfig,
  VisualizationLoadingIndicator,
} from '@/shared/components/visualization-loading-indicator/visualization-loading-indicator';

import { useSisenseContext } from '../../../infra/contexts/sisense-context/sisense-context';
import { TranslatableError } from '../../translation/translatable-error';
import type { DecoratedProps, SisenseComponentConfig } from './as-sisense-component';

type SisenseContextValidationConfig<P> = Pick<
  SisenseComponentConfig<P>,
  'shouldSkipSisenseContextWaiting' | 'loadingSkeleton' | 'customContextErrorMessageKey'
>;

/**
 * Adds waiting for the Sisense context to be initialized.
 *
 * @param config - Decorator configuration.
 * @returns The component decorator.
 */
export const withSisenseContextValidation = <P,>(config: SisenseContextValidationConfig<P>) => {
  const { shouldSkipSisenseContextWaiting, loadingSkeleton, customContextErrorMessageKey } = config;
  return <C extends P & DecoratedProps>(Component: FunctionComponent<C>): FunctionComponent<C> => {
    return function SisenseContextValidation(props: C) {
      const { app, isInitialized } = useSisenseContext();
      const { enabled, delay } = useLoadingIndicatorConfig('initial');
      if (canRenderWithoutSisenseContextWaiting(shouldSkipSisenseContextWaiting, props)) {
        return <Component {...props} />;
      }
      if (!isInitialized) {
        const errorMessageKey = customContextErrorMessageKey || 'errors.noSisenseContext';
        throw new TranslatableError(errorMessageKey);
      }
      if (!app) {
        if (loadingSkeleton) {
          const variant = isFunction(loadingSkeleton) ? loadingSkeleton(props) : loadingSkeleton;
          return <VisualizationLoadingIndicator variant={variant} />;
        }
        // Dots, not a skeleton, since there is no shape to sketch; they follow the first-load settings.
        return <LoadingDotsOverlay isVisible={enabled} delay={delay} />;
      }
      return <Component {...props} />;
    };
  };
};

function canRenderWithoutSisenseContextWaiting(
  shouldSkipSisenseContextWaiting: SisenseComponentConfig['shouldSkipSisenseContextWaiting'],
  props: Record<string, unknown>,
): boolean | undefined {
  return (
    (isBoolean(shouldSkipSisenseContextWaiting) && shouldSkipSisenseContextWaiting) ||
    (isFunction(shouldSkipSisenseContextWaiting) && shouldSkipSisenseContextWaiting(props))
  );
}
