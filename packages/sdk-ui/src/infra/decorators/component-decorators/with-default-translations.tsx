import React from 'react';

import { useSisenseContext } from '../../../infra/contexts/sisense-context/sisense-context';
import { I18nProvider } from '../../translation/i18n-provider';
import type { ComponentDecorator } from './as-sisense-component';

/**
 * Adds default translations provider to the component
 * if it is not wrapped in Sisense context.
 *
 * @returns A function that wraps a component in the default translations provider when needed.
 */
export const withDefaultTranslations: ComponentDecorator<void> = () => {
  return (Component) => {
    return function DefaultTranslations(props) {
      const { isInitialized } = useSisenseContext();
      if (!isInitialized) {
        return (
          <I18nProvider>
            <Component {...props} />
          </I18nProvider>
        );
      }

      return <Component {...props} />;
    };
  };
};
