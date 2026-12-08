import { useCallback, useSyncExternalStore } from 'react';

import { basicI18nextInstance, type I18NextInstance, initI18next } from '@sisense/sdk-common';
import { useAppSettings } from '@sisense/sdk-ui/sisense-internal';

import { PACKAGE_NAMESPACE, resources, type TranslationDictionary } from './resources';

/**
 * The facade's own namespace in the i18next instance of `sdk-common`, as `sdk-data` and
 * `sdk-query-client` have. The language of a translation is passed to every `t()` call (see
 * `useFacadeTranslation`), so this instance only holds the resources.
 *
 * The current language of the instance is passed on, so that loading the facade late never
 * switches the page back to English.
 */
const i18nextInstance: I18NextInstance = initI18next({
  resource: resources,
  language: basicI18nextInstance.language || 'en',
  namespace: PACKAGE_NAMESPACE,
}).i18nextInstance;

type Key = {
  [Group in keyof TranslationDictionary]: `${Group}.${keyof TranslationDictionary[Group] & string}`;
}[keyof TranslationDictionary];

const subscribe = (onChange: () => void) => {
  i18nextInstance.on('languageChanged', onChange);
  i18nextInstance.on('initialized', onChange);
  return () => {
    i18nextInstance.off('languageChanged', onChange);
    i18nextInstance.off('initialized', onChange);
  };
};

const getLanguage = () => i18nextInstance.language ?? '';

/**
 * Translates the facade's text in the language of the app: `translationConfig.language` of the
 * enclosing `SisenseContextProvider`, the same value that provider gives Compose SDK's own
 * components. The facade cannot rely on that provider switching this i18next instance: a built
 * `sdk-ui` bundles its own copy of `sdk-common` and i18next. Without app settings, the language of
 * this instance is used. Re-renders when either changes. Values are interpolated as given: React
 * escapes them.
 *
 * @returns The translate function and the language it translates into.
 */
export const useFacadeTranslation = () => {
  const appLanguage = useAppSettings()?.translationConfig.language;
  const instanceLanguage = useSyncExternalStore(subscribe, getLanguage, getLanguage);
  const language = appLanguage || instanceLanguage;
  const t = useCallback(
    (key: Key, values?: Record<string, string>): string =>
      i18nextInstance.t(key, {
        ...values,
        lng: language || undefined,
        interpolation: { escapeValue: false },
      }),
    [language],
  );
  return { t, language };
};
