import { initReactI18next } from 'react-i18next';

import { initI18next } from '@sisense/sdk-common';

import { PACKAGE_NAMESPACE, resources } from './resources/index.js';

/**
 * Initializes i18next with the `sdkUi` namespace and resources (once per namespace).
 *
 * @returns The i18next instance and a promise that resolves to it once it is initialized.
 */
export function initializeI18n() {
  return initI18next({
    resource: resources,
    plugins: [initReactI18next],
    language: 'en-US',
    namespace: PACKAGE_NAMESPACE,
  });
}

export const { i18nextInstance } = initializeI18n();
