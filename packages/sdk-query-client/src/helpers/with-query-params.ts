/**
 * Appends query parameters to a path. Values are URL-encoded and `undefined` values are skipped.
 *
 * @param path - Path without a query string.
 * @param params - Query parameters by name.
 * @returns The path followed by `?` and the parameters, or the path unchanged when none are set.
 */
export const withQueryParams = (
  path: string,
  params: Record<string, string | number | boolean | undefined>,
): string => {
  const query = Object.entries(params)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => `${key}=${encodeURIComponent(String(value))}`)
    .join('&');
  return query ? `${path}?${query}` : path;
};
