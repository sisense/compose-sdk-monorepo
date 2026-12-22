import { useEffect } from 'react';
import { I18nextProvider } from 'react-i18next';

import type { I18NextInstance } from '@sisense/sdk-common';
import isMatch from 'lodash-es/isMatch';
import merge from 'lodash-es/merge';

import type { CustomTranslationObject } from '../../types';
import { useInitializedI18n } from './use-initialized-i18n';

type I18nProviderProps = {
  children: React.ReactNode;
  userLanguage?: string;
  customTranslations?: (CustomTranslationObject | CustomTranslationObject[])[];
};

const DEFAULT_NAMESPACE = 'sdkUi';

const isBundleRegistered = (
  i18n: I18NextInstance,
  { language, resources, namespace = DEFAULT_NAMESPACE }: CustomTranslationObject,
): boolean => {
  const registered: unknown = i18n.getResourceBundle(language, namespace);
  return !!registered && isMatch(registered, resources);
};

/**
 * Merges the dictionaries of each language and namespace in their order, so a later dictionary
 * overrides the keys of an earlier one, as when they are registered one by one.
 *
 * @param bundles - The custom translations.
 * @returns One dictionary per language and namespace.
 */
const mergeBundles = (
  bundles: readonly CustomTranslationObject[],
): readonly CustomTranslationObject[] => {
  const merged = new Map<string, CustomTranslationObject>();
  for (const { language, namespace = DEFAULT_NAMESPACE, resources } of bundles) {
    const key = JSON.stringify([language, namespace]);
    const previous = merged.get(key)?.resources;
    merged.set(key, { language, namespace, resources: merge({}, previous, resources) });
  }
  return [...merged.values()];
};

/**
 * Provides the initialized `sdkUi` i18next instance to its children, switching it to the user
 * language and adding the custom translations.
 *
 * The language and the dictionaries are shared by every provider of the page, so the dictionaries
 * are added even when another provider has already switched to this language.
 *
 * @param props - Component props.
 * @returns The children inside the i18next provider, or `null` until i18next is initialized.
 */
export const I18nProvider = (props: I18nProviderProps) => {
  const { children, userLanguage, customTranslations = [] } = props;
  const i18n = useInitializedI18n();
  useEffect(() => {
    if (!i18n || !userLanguage) {
      return;
    }
    // Compared merged: a key two dictionaries define is registered with the later value
    const newBundles = mergeBundles(customTranslations.flat()).filter(
      (bundle) => !isBundleRegistered(i18n, bundle),
    );
    for (const { language, resources, namespace = DEFAULT_NAMESPACE } of newBundles) {
      // Merged into a copy: another provider may have added other keys of the same nested group,
      // and languages share dictionary objects (en and en-US), which a deep add would change
      const registered: unknown = i18n.getResourceBundle(language, namespace);
      i18n.addResourceBundle(language, namespace, merge({}, registered, resources));
    }
    // Changing the language re-renders the translated components, also for new dictionaries
    if (i18n.language !== userLanguage || newBundles.length > 0) {
      void i18n.changeLanguage(userLanguage);
    }
  }, [i18n, userLanguage, customTranslations]);
  return i18n && <I18nextProvider i18n={i18n}>{children}</I18nextProvider>;
};
