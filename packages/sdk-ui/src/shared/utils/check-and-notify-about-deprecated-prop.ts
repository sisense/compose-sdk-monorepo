import has from 'lodash-es/has';

/**
 * Logs a console warning for each deprecated prop path that is set on the props.
 *
 * @param props - Component props to check.
 * @param deprecatedProps - Deprecated prop paths, in lodash `has` dot notation.
 */
export function checkAndNotifyAboutDeprecatedProp(props: unknown, deprecatedProps: string[]): void {
  for (const deprecatedProp of deprecatedProps) {
    if (has(props, deprecatedProp)) {
      console.warn(
        `Prop '${deprecatedProp}' has been deprecated. Please refer to the documentation at https://developer.sisense.com/guides/sdk/ for the updated prop and use that instead.`,
      );
    }
  }
}
