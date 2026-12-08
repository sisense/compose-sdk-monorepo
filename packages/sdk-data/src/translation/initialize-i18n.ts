import { type I18NextInstance, initI18next } from '@sisense/sdk-common';

import { PACKAGE_NAMESPACE, resources } from './resources/index.js';

/**
 * Registers the sdk-data translation resources (English and Ukrainian) under the sdk-data
 * namespace and creates the package's i18next instance, defaulting to English.
 *
 * Repeated calls return the same result, since the namespace is registered only once.
 *
 * @returns The package's i18next instance and a promise that resolves to it once initialized.
 */
export function initializeI18n() {
  return initI18next({
    resource: resources,
    language: 'en',
    namespace: PACKAGE_NAMESPACE,
  });
}

export const i18nextInstance: I18NextInstance = initializeI18n().i18nextInstance;
