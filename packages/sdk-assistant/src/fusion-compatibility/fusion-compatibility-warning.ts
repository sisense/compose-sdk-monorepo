import type { FusionCompatibility } from './fusion-compatibility';

const README_URL =
  'https://github.com/sisense/compose-sdk-monorepo/tree/master/packages/sdk-assistant#compatibility-with-fusion';

type Packages = {
  /** Version of `@sisense/sdk-assistant`. */
  version: string;
  /** The pinned version of `@sisense/sdk-assistant-internal`. */
  internalVersion: string;
};

/**
 * The developer-facing console message for a `too-old` or `unknown` result; `undefined` for
 * `compatible`. Not translated.
 *
 * @param compatibility - The result of the check.
 * @param packageVersions - The versions of the facade and of the implementation package.
 * @returns The message, or `undefined`.
 */
export const toFusionCompatibilityWarning = (
  compatibility: FusionCompatibility,
  packageVersions: Packages,
): string | undefined => {
  const { status, minimum, current } = compatibility;
  const { version, internalVersion } = packageVersions;
  const packages = `@sisense/sdk-assistant ${version} (@sisense/sdk-assistant-internal ${internalVersion})`;
  const table = `See the compatibility table: ${README_URL}`;
  if (status === 'too-old') {
    return (
      `${packages} needs Sisense ${minimum} or later, and this Sisense is ${current}. ` +
      `The AI Assistant shows that it is not available instead of the chat. ${table}`
    );
  }
  if (status === 'unknown') {
    const value = current === '' ? 'no version' : `the version "${current}"`;
    return (
      `${packages} needs Sisense ${minimum} or later, but the Sisense server reported ${value}, ` +
      `which cannot be compared. The AI Assistant is shown, and it may fail if this Sisense is ` +
      `older. ${table}`
    );
  }
  return undefined;
};

/**
 * Creates a function that writes a warning to the console the first time it is called with a
 * message, and never again.
 *
 * @param warn - Writes the message.
 * @returns The once-only writer.
 */
export const createWarnOnce = (warn: (message: string) => void) => {
  let hasWarned = false;
  return (message: string | undefined): void => {
    if (hasWarned || message === undefined) return;
    hasWarned = true;
    warn(message);
  };
};

/** Once per page load: the module is evaluated once. */
export const warnFusionCompatibilityOnce = createWarnOnce((message) => console.warn(message));
