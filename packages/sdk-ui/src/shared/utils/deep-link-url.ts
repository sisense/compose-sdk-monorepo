/** The query params that make up a shared demo deep link: `?page=<id>&tab=<id>`. */
export const DEEP_LINK_PARAMS = ['page', 'tab'] as const;

/**
 * Builds the URL a consumed deep link leaves behind: the same path, query and hash minus the
 * deep-link params. Other params stay, since pages read their own from the URL after the deep
 * link is applied (e.g. Test Suite Dashboards' `jtdTargetOid`).
 *
 * @param location - The current location (path, query and hash).
 * @returns The relative URL to replace the current one with.
 */
export function withoutDeepLinkParams(
  location: Pick<Location, 'pathname' | 'search' | 'hash'>,
): string {
  const params = new URLSearchParams(location.search);
  DEEP_LINK_PARAMS.forEach((name) => params.delete(name));
  const query = params.toString();
  const search = query ? '?' + query : '';
  return location.pathname + search + location.hash;
}
