/**
 * A title written in Title Case as a sentence: the first word keeps its capital, the others go to
 * lower case — except an acronym (a word of capitals, such as `NPV`), which is kept as it is.
 *
 * @param text - The title, such as `Normal Distribution` or `Covariance (Population)`.
 * @returns The same words in sentence case, such as `Normal distribution`.
 */
export function toSentenceCase(text: string): string {
  let first = true;
  return text.replace(/[A-Za-z][A-Za-z']*/g, (word) => {
    if (first) {
      first = false;
      return word;
    }
    const isAcronym = word.length > 1 && word === word.toUpperCase();
    return isAcronym ? word : word.toLowerCase();
  });
}
