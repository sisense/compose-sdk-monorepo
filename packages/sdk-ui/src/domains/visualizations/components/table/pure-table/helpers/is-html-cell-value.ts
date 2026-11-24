const htmlExp = new RegExp('<\\/?[\\w\\s="/.\':;#-\\/\\?]+>');

/**
 * Decides whether a table cell value renders as HTML.
 *
 * An explicit `isHtml` flag wins. Without one, the value is sniffed for HTML tags, but only when the
 * application allows HTML content in tables.
 *
 * @param displayValue - The value the cell renders.
 * @param isHtml - Explicit per-column flag, if any.
 * @param allowHtml - Whether the application allows HTML content in tables.
 * @returns `true` when the value renders as HTML.
 */
export const isHtmlCellValue = (
  displayValue: string,
  isHtml: boolean | undefined,
  allowHtml: boolean | undefined,
): boolean => {
  if (isHtml !== undefined) {
    return isHtml;
  }
  return !!allowHtml && htmlExp.test(displayValue);
};
