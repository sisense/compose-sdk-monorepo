import { type I18NextInstance, initI18next } from '@sisense/sdk-common';

import { PACKAGE_NAMESPACE, resources } from './resources/index.js';

/**
 * Registers this package's English translations under its own i18next namespace.
 *
 * @returns The i18next instance bound to the package namespace and a promise that resolves to it
 *   once initialized; repeated calls return the same result.
 */
export function initializeI18n() {
  return initI18next({
    resource: resources,
    language: 'en',
    namespace: PACKAGE_NAMESPACE,
  });
}

export const i18nextInstance: I18NextInstance = initializeI18n().i18nextInstance;
