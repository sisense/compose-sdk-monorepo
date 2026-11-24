import { useTranslation } from 'react-i18next';

import { i18nextInstance } from '@/infra/translation/initialize-i18n';

/**
 * The formula editor's `t`: sdk-ui's own i18next instance, named rather than taken from a provider.
 * Inside a Sisense context provider it is the instance the provider holds, so the user's language
 * and a host's custom translations apply. The editor also renders without that provider (a host that
 * passes its own lists, the unit tests) or under a host's own react-i18next provider, where a plain
 * `useTranslation()` would find no dictionary and show the keys.
 *
 * @returns `t`, and the instance for `<Trans>`.
 */
export function useEditorTranslation() {
  return useTranslation(undefined, { i18n: i18nextInstance, useSuspense: false });
}
