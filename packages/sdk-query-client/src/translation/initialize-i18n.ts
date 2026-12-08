import { type I18NextInstance, initI18next } from '@sisense/sdk-common';

import { PACKAGE_NAMESPACE, resources } from './resources/index.js';

/**
 * Registers this package's translation resources under its namespace with English as the
 * language. Repeated calls return the result of the first call.
 *
 * @returns The i18next instance bound to this package's namespace and its init promise.
 */
export function initializeI18n() {
  return initI18next({
    resource: resources,
    language: 'en',
    namespace: PACKAGE_NAMESPACE,
  });
}

export const i18nextInstance: I18NextInstance = initializeI18n().i18nextInstance;
