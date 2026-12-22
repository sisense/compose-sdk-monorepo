/* eslint-disable @typescript-eslint/naming-convention */
import type { DateFormat } from './apply-date-format.js';

type replacement = string;
type getReplacementFn = (matchForSearchText: string) => replacement;

/**
 * Returns a new date format string.
 *
 * If `searchText` is found in `oldDateFormat`, then
 * all occurrences of `searchText` are replaced. The replacement text
 * will be whatever is returned by the `getReplacement` function.
 * Text quoted in single quotes is left untouched.
 *
 * @param oldDateFormat - The date format to search.
 * @param searchText - Regular expression source to search for, e.g. `yyyy|yy|y`. It is supplied by
 * our own code (constant date-format tokens), never by user input.
 * @param getReplacement - Returns the replacement for each match.
 * @returns The date format with all matches replaced.
 */
export function newDateFormat(
  oldDateFormat: DateFormat,
  searchText: string,
  getReplacement: getReplacementFn,
): DateFormat {
  // eslint-disable-next-line security/detect-non-literal-regexp -- searchText is a constant date-format token alternation supplied by our own replacers.
  const re = new RegExp("'[^']+'|(" + searchText + ')', 'g');

  const newDateFormat: DateFormat = oldDateFormat.replace(
    re,

    // https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/replace#specifying_a_function_as_the_replacement
    function (matchForSearchText: string, matchedTextInFirstCaptureGroup: string | undefined) {
      if (!matchedTextInFirstCaptureGroup) {
        return matchForSearchText;
      }

      return getReplacement(matchForSearchText);
    },
  );

  return newDateFormat;
}
