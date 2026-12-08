import type { TFunction } from 'i18next';

import { basicI18Next } from './i18next.js';

/**
 * Base class for errors whose message comes from i18next translation resources.
 *
 * The message is translated into English when the error is created. The key, namespace and
 * interpolation options are kept on the error so that it can be translated again into the user's
 * language for display.
 *
 * @typeParam Namespace - The i18next namespace that holds the error's translation key.
 */
export abstract class AbstractTranslatableError<Namespace extends string = string> extends Error {
  namespace: string;

  interpolationOptions: Record<string, string>;

  key: string;

  constructor(
    namespace: Namespace,
    errorParams: {
      key: string;
      interpolationOptions?: Record<string, string>;
    },
    defaultTFunction?: TFunction<Namespace>,
  ) {
    const { key, interpolationOptions } = errorParams;
    const tFunction: TFunction = defaultTFunction || basicI18Next.i18nextInstance.t;
    const extendedInterpolationObject = { ...interpolationOptions, ns: namespace };
    const message = tFunction(key, { ...extendedInterpolationObject, lng: 'en' });
    super(message);
    this.key = key;
    this.namespace = namespace;
    this.interpolationOptions = extendedInterpolationObject;
  }
}
