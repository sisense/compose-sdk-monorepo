import { AbstractTranslatableError } from '@sisense/sdk-common';

import { i18nextInstance } from './initialize-i18n.js';
import { PACKAGE_NAMESPACE } from './resources/index.js';

/**
 * Error whose message is looked up by translation key in the sdk-data translation namespace.
 * The message is always resolved in English when the error is created; the key and
 * interpolation options are kept on the error so it can be translated again later.
 */
export class TranslatableError extends AbstractTranslatableError<typeof PACKAGE_NAMESPACE> {
  constructor(translationKey: string, interpolationOptions?: Record<string, string>) {
    super(
      PACKAGE_NAMESPACE,
      {
        key: translationKey,
        interpolationOptions: interpolationOptions,
      },
      i18nextInstance.t,
    );
  }
}
