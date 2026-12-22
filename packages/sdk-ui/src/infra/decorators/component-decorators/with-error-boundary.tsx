import { useSisenseContext } from '@/infra/contexts/sisense-context/sisense-context';

import { ErrorBoundary } from '../../error-boundary/error-boundary';
import type { ComponentDecorator } from './as-sisense-component';

/** Configuration of {@link withErrorBoundary}. */
type ErrorBoundaryConfig = {
  /** Name of the component, passed to the `onError` callback of the Sisense context. */
  componentName: string;
};

/**
 * Adds error boundary to the component.
 *
 * @param config - The name of the component.
 * @returns A function that wraps a component in an error boundary.
 */
export const withErrorBoundary: ComponentDecorator<ErrorBoundaryConfig> = (config) => {
  const { componentName } = config;
  return (Component) => {
    return function ErrorBoundaryContainer(props) {
      const context = useSisenseContext();
      const extendedOnError = (error: Error) =>
        context.errorBoundary.onError?.(error, {
          componentName,
          componentProps: props,
        });
      return (
        <ErrorBoundary
          resetKeys={Object.values(props)}
          showErrorBox={context.errorBoundary.showErrorBox}
          onError={extendedOnError}
          isContainerComponent={!!props?.children}
        >
          <Component {...props} />
        </ErrorBoundary>
      );
    };
  };
};
