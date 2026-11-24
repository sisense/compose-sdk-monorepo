import { useEffect, useState } from 'react';

import type { FeatureCollection as GeoJsonFeatureCollection } from 'geojson';
import cloneDeep from 'lodash-es/cloneDeep';

import { type RestApi, useRestApi } from '@/infra/api/rest-api.js';
import { useSisenseContext } from '@/infra/contexts/sisense-context/sisense-context.js';
import { TranslatableError } from '@/infra/translation/translatable-error';
import type { AreamapType } from '@/types.js';

/**
 * GeoJSON per cache key for this session, checked before LocalStorage: one request per key
 * even when several maps mount at once, and no refetch on remount when LocalStorage is blocked.
 * A failed load is dropped, so the next mount retries.
 */
const geoJsonByCacheKey = new Map<string, Promise<GeoJsonFeatureCollection>>();

/** Clears the in-memory GeoJSON cache. */
export function clearGeoJsonMemoryCache(): void {
  geoJsonByCacheKey.clear();
}

/**
 * Hook to get geoJson from API or cache (memory, then LocalStorage).
 *
 * @param mapType - The map whose GeoJSON to load.
 * @returns The GeoJSON once loaded, or the error that stopped it.
 */
export const useGeoJson = (
  mapType: AreamapType,
): { geoJson: GeoJsonFeatureCollection | undefined; error: Error | undefined } => {
  const { isReady: apiIsReady, restApi: api } = useRestApi();
  const [geoJson, setGeoJson] = useState<GeoJsonFeatureCollection | undefined>();
  const [error, setError] = useState<Error | undefined>();
  const sisenseVersion = useSisenseVersion();

  // retrieve geoJson from API or cache (memory, then LocalStorage)
  useEffect(() => {
    if (!sisenseVersion || !apiIsReady || !api) {
      return;
    }
    const getGeoJsonData = async () => {
      try {
        const getGeoJsonFromServer = getServerLoader(api, mapType);
        const cacheKey = getGeoJsonCacheKey(mapType, sisenseVersion);
        setGeoJson(await loadGeoJson(cacheKey, mapType, getGeoJsonFromServer));
      } catch (err) {
        setError(err as Error);
      }
    };
    getGeoJsonData();
  }, [api, apiIsReady, mapType, sisenseVersion]);

  return { geoJson, error };
};

type GeoJsonServerLoader = RestApi['getCountriesGeoJson'];

/**
 * Returns the API call for the map type; throws for an unsupported map type.
 *
 * @param api - The REST API client.
 * @param mapType - The map type.
 * @returns The API call that loads the map type's GeoJSON.
 */
function getServerLoader(api: RestApi, mapType: AreamapType): GeoJsonServerLoader {
  switch (mapType) {
    case 'world':
      return api.getCountriesGeoJson;
    case 'usa':
      return api.getUsaStatesGeoJson;
    default:
      throw new TranslatableError('errors.unsupportedMapType', { mapType });
  }
}

/**
 * Returns the session's in-memory load for the cache key, starting one if there is none.
 *
 * @param cacheKey - Cache key of the map type and Sisense version.
 * @param mapType - The map type.
 * @param getGeoJsonFromServer - The API call to use on a cache miss.
 * @returns The GeoJSON.
 */
function loadGeoJson(
  cacheKey: string,
  mapType: AreamapType,
  getGeoJsonFromServer: GeoJsonServerLoader,
): Promise<GeoJsonFeatureCollection> {
  const pending = geoJsonByCacheKey.get(cacheKey);
  if (pending) {
    return pending;
  }
  const loading = loadGeoJsonFromLocalStorageOrServer(cacheKey, mapType, getGeoJsonFromServer);
  geoJsonByCacheKey.set(cacheKey, loading);
  loading.catch(() => geoJsonByCacheKey.delete(cacheKey));
  return loading;
}

/**
 * Loads the GeoJSON from LocalStorage, or from the server on a cache miss.
 *
 * @param cacheKey - Cache key of the map type and Sisense version.
 * @param mapType - The map type.
 * @param getGeoJsonFromServer - The API call to use on a cache miss.
 * @returns The GeoJSON.
 */
async function loadGeoJsonFromLocalStorageOrServer(
  cacheKey: string,
  mapType: AreamapType,
  getGeoJsonFromServer: GeoJsonServerLoader,
): Promise<GeoJsonFeatureCollection> {
  const cachedGeoJson = getGeoJsonFromLocalStorage(cacheKey);
  if (cachedGeoJson) {
    return cachedGeoJson;
  }
  cleanupLocalStorageFromOutdatedGeoJsonCaches(mapType);
  const geoJsonFromServer = await getGeoJsonFromServer();
  if (!geoJsonFromServer) {
    throw new TranslatableError('errors.mapLoadingFailed');
  }
  const fixedGeoJsonFromServer =
    mapType === 'world' ? fixFeatureIdsForUnrecognizedStates(geoJsonFromServer) : geoJsonFromServer;
  setGeoJsonToLocalStorage(fixedGeoJsonFromServer, cacheKey);
  return fixedGeoJsonFromServer;
}

/**
 * Logs a failed GeoJSON cache operation; the map still renders.
 *
 * @param action - The operation that failed.
 * @param cacheKey - The cache key it used.
 * @param error - The error it threw.
 */
function warnLocalStorageFailure(action: string, cacheKey: string, error: unknown): void {
  console.warn(
    `Area map: failed to ${action} the GeoJSON cache "${cacheKey}" in localStorage.`,
    error,
  );
}

/**
 * Function to get data from LocalStorage; blocked storage or a corrupt entry counts as a cache miss.
 *
 * @param cacheKey - Cache key of the map type and Sisense version.
 * @returns The cached GeoJSON, or `undefined` on a cache miss.
 */
function getGeoJsonFromLocalStorage(cacheKey: string): GeoJsonFeatureCollection | undefined {
  let cachedData: string | null;
  try {
    cachedData = localStorage.getItem(cacheKey);
  } catch (error) {
    // Storage is blocked, e.g. in an iframe sandboxed without `allow-same-origin`.
    warnLocalStorageFailure('read', cacheKey, error);
    return;
  }
  if (!cachedData) {
    return;
  }
  try {
    return JSON.parse(cachedData) as GeoJsonFeatureCollection;
  } catch (error) {
    warnLocalStorageFailure('parse', cacheKey, error);
    removeGeoJsonFromLocalStorage(cacheKey);
    return;
  }
}

/**
 * Function to set data to LocalStorage.
 *
 * @param data - The GeoJSON to cache.
 * @param cacheKey - Cache key of the map type and Sisense version.
 */
function setGeoJsonToLocalStorage(data: GeoJsonFeatureCollection, cacheKey: string) {
  try {
    localStorage.setItem(cacheKey, JSON.stringify(data));
  } catch (error) {
    // Blocked storage or quota — the map still renders, cached in memory only.
    warnLocalStorageFailure('write', cacheKey, error);
  }
}

/**
 * Removes a cache entry from LocalStorage.
 *
 * @param cacheKey - Cache key of the map type and Sisense version.
 */
function removeGeoJsonFromLocalStorage(cacheKey: string): void {
  try {
    localStorage.removeItem(cacheKey);
  } catch (error) {
    warnLocalStorageFailure('remove', cacheKey, error);
  }
}

/**
 * Fixes feature ids for unrecognized states in geoJson.
 * Some unrecognized states (like Somaliland or Northern Cyprus) have the same id = '-99'
 * in geoJson, but they should have some unique ids.
 *
 * @param geoJson - The world GeoJSON from the server.
 * @returns A copy with unique feature ids.
 */
function fixFeatureIdsForUnrecognizedStates(
  geoJson: GeoJsonFeatureCollection,
): GeoJsonFeatureCollection {
  const fixedGeoJson = cloneDeep(geoJson);

  fixedGeoJson.features.forEach((feature) => {
    if (feature.id === '-99') {
      feature.id = feature.properties?.name;
    }
  });

  return fixedGeoJson;
}

/**
 * Function to get Sisense version from SisenseContext.
 *
 * @returns The Sisense server version, once the app is ready.
 */
function useSisenseVersion(): string | undefined {
  const { app } = useSisenseContext();
  return app?.settings.serverVersion;
}

// Function to build cache key for geoJson (depends mapType and Sisense version )
function getGeoJsonCacheKey(mapType: AreamapType, sisenseVersion: string): string {
  return `geoJson_${mapType}_${sisenseVersion}`;
}

/**
 * If Sisense version was changed, we need to cleanup LocalStorage from outdated geoJson caches.
 *
 * @param mapType - The map type whose caches to remove.
 */
function cleanupLocalStorageFromOutdatedGeoJsonCaches(mapType: AreamapType): void {
  try {
    const keys = Object.keys(localStorage);
    keys.forEach((key) => {
      if (key.startsWith(`geoJson_${mapType}`)) {
        localStorage.removeItem(key);
      }
    });
  } catch (error) {
    // Blocked storage — nothing to clean up.
    warnLocalStorageFailure('clean up', `geoJson_${mapType}*`, error);
  }
}
