import {
  clearExecuteQueryCache,
  clearRowCountQueryCache,
} from '@/domains/query-execution/core/execute-query';
import { queryClient } from '@/infra/contexts/sisense-context/sisense-query-client-provider';

const moduleCacheClearers = new Set<() => void>();

/**
 * Registers a module-level cache that may hold data of the signed-in user, so that it is cleared
 * together with the other client caches.
 *
 * @param clear - Clears the cache.
 * @returns A function that removes the registration.
 */
export const registerClientCache = (clear: () => void): (() => void) => {
  moduleCacheClearers.add(clear);
  return () => {
    moduleCacheClearers.delete(clear);
  };
};

/**
 * Clears every module-level cache that may hold data of the signed-in user.
 *
 * The caches belong to this copy of the package: all its providers share them, and they are not
 * keyed by the user. So each provider that receives a client registers this function with it, and
 * the client calls it whenever its user may change. A cache that fails to clear doesn't stop the
 * others.
 *
 * @throws The first error of a cache that failed to clear, after every cache was tried.
 */
export const clearClientCaches = (): void => {
  const clearers: readonly (() => void)[] = [
    () => clearExecuteQueryCache(),
    () => clearRowCountQueryCache(),
    () => queryClient.clear(),
    ...moduleCacheClearers,
  ];
  const errors = clearers.flatMap((clear) => {
    try {
      clear();
      return [];
    } catch (error) {
      return [error];
    }
  });
  if (errors.length > 0) {
    throw errors[0];
  }
};
