/**
 * Retrieves the nonce value from the `<meta property="csp-nonce">` tag in the document head.
 *
 * @returns The tag's `content`, or `undefined` when there is no such tag.
 */
export function getNonceFromMetaTag(): string | undefined {
  return (
    document.head.querySelector('meta[property="csp-nonce"]')?.getAttribute('content') ?? undefined
  );
}
