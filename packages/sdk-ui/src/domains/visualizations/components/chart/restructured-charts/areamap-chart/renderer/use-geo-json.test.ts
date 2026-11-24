/** @vitest-environment jsdom */
import { renderHook, waitFor } from '@testing-library/react';
import type { Mock } from 'vitest';

import { type ClientApplication } from '@/infra/app/types.js';
import { useSisenseContext } from '@/infra/contexts/sisense-context/sisense-context.js';
import type { AreamapType } from '@/types.js';

import { clearGeoJsonMemoryCache, useGeoJson } from './use-geo-json.js';

// Mock the sisense-context.js module

vi.mock('@/infra/contexts/sisense-context/sisense-context.js', async () => {
  const actual: typeof import('@/infra/contexts/sisense-context/sisense-context.js') =
    await vi.importActual('@/infra/contexts/sisense-context/sisense-context.js');

  return {
    ...actual,
    useSisenseContext: vi.fn(() => {
      return {
        app: {
          settings: {
            serverVersion: 'mockVersion',
            trackingConfig: {
              enabled: false,
            },
          },
        },
        isInitialized: true,
      };
    }),
  };
});

const useSisenseContextMock = useSisenseContext as Mock<typeof useSisenseContext>;

// Mock the infra/api/rest-api.js module
const mockApi = {
  isReady: true,
  restApi: {
    getCountriesGeoJson: vi.fn(),
    getUsaStatesGeoJson: vi.fn(),
  },
};
vi.mock('@/infra/api/rest-api.js', () => ({
  useRestApi: vi.fn(() => mockApi),
}));

// Mock the LocalStorage
class LocalStorageMock {
  [key: string]: unknown;

  getItem(key: string) {
    return this[key] ?? null;
  }

  setItem(key: string, value: string) {
    this[key] = value;
  }

  removeItem(key: string) {
    delete this[key];
  }

  clear() {
    for (const key of Object.keys(this)) {
      delete this[key];
    }
  }
}
const localStorageMock = new LocalStorageMock();
Object.defineProperty(window, 'localStorage', { value: localStorageMock, configurable: true });

describe('useGeoJson', () => {
  beforeEach(() => {
    localStorageMock.clear();
    clearGeoJsonMemoryCache();
    vi.clearAllMocks();
    mockApi.restApi.getCountriesGeoJson.mockClear();
    mockApi.restApi.getUsaStatesGeoJson.mockClear();
  });

  it('should fetch geoJson from the server and store it in LocalStorage when not cached', async () => {
    const mapType: AreamapType = 'world';

    // Mock the getCountriesGeoJson function from the api module
    mockApi.restApi.getCountriesGeoJson.mockResolvedValueOnce({
      type: 'FeatureCollection',
      features: [{ type: 'Feature', properties: {}, geometry: {} }],
    });

    const { result } = renderHook(() => useGeoJson(mapType));
    await waitFor(() => {
      expect(result.current.geoJson).toBeDefined();
      expect(result.current.error).toBeUndefined();

      // Check if the data is stored in LocalStorage
      const cacheKey = `geoJson_${mapType}_mockVersion`;
      expect(localStorage.getItem(cacheKey)).toEqual(
        JSON.stringify({
          type: 'FeatureCollection',
          features: [{ type: 'Feature', properties: {}, geometry: {} }],
        }),
      );
    });
  });

  it('should handle empty result gracefully when fetching geoJson from the server', async () => {
    const mapType: AreamapType = 'world';

    // Mock an error in the getCountriesGeoJson function from the api module
    mockApi.restApi.getCountriesGeoJson.mockResolvedValueOnce(undefined);

    const { result } = renderHook(() => useGeoJson(mapType));

    await waitFor(() => {
      expect(result.current.geoJson).toBeUndefined();
      expect(result.current.error).toBeInstanceOf(Error);
      expect(result.current.error?.message).toContain('Failed loading map');
    });
  });

  it('should fetch geoJson from LocalStorage when cached', async () => {
    const mapType: AreamapType = 'world';

    // Mock the LocalStorage with cached data
    const cacheKey = `geoJson_${mapType}_mockVersion`;
    const cachedData = JSON.stringify({
      type: 'FeatureCollection',
      features: [{ type: 'Feature', properties: {}, geometry: {} }],
    });
    localStorage.setItem(cacheKey, cachedData);

    const { result } = renderHook(() => useGeoJson(mapType));

    await waitFor(() => {
      expect(result.current.geoJson).toBeDefined();
      expect(result.current.error).toBeUndefined();
      expect(result.current.geoJson).toEqual(JSON.parse(cachedData));
    });
  });

  it('should handle errors gracefully when fetching geoJson from the server', async () => {
    const mapType: AreamapType = 'world';

    // Mock an error in the getCountriesGeoJson function from the api module
    mockApi.restApi.getCountriesGeoJson.mockRejectedValueOnce(new Error('Server error'));

    const { result } = renderHook(() => useGeoJson(mapType));

    await waitFor(() => {
      expect(result.current.geoJson).toBeUndefined();
      expect(result.current.error).toEqual(new Error('Server error'));
    });
  });

  it('should fix feature IDs for unrecognized states', async () => {
    const mapType: AreamapType = 'world';

    // Mock the getCountriesGeoJson function from the api module
    mockApi.restApi.getCountriesGeoJson.mockResolvedValueOnce({
      type: 'FeatureCollection',
      features: [
        { type: 'Feature', properties: { name: 'Atlantida' }, geometry: {}, id: '-99' },
        { type: 'Feature', properties: { name: 'Narnia' }, geometry: {}, id: '-99' },
      ],
    });

    const { result } = renderHook(() => useGeoJson(mapType));

    await waitFor(() => {
      // Check if the feature IDs are fixed for unrecognized states
      expect(result.current.geoJson).toBeDefined();
      expect(result.current.error).toBeUndefined();

      const fixedGeoJson = result.current.geoJson;
      expect(fixedGeoJson?.features).toHaveLength(2);
      expect(fixedGeoJson?.features[0].id).not.toBe('-99');
      expect(fixedGeoJson?.features[1].id).toBe('Narnia');
    });
  });

  it('should throw an error for unsupported map types', () => {
    const unsupportedMapType: AreamapType = 'galaxy' as AreamapType;

    const { result } = renderHook(() => useGeoJson(unsupportedMapType));
    expect(result.current.geoJson).toBeUndefined();
    expect(result.current.error).toBeInstanceOf(Error);
    expect(result.current.error?.message).toContain('Unsupported map type: galaxy');
  });

  it('should fetch geoJson from the server when LocalStorage is blocked', async () => {
    const mapType: AreamapType = 'world';
    const geoJsonFromServer = {
      type: 'FeatureCollection',
      features: [{ type: 'Feature', properties: {}, geometry: {}, id: 'SomeCountry' }],
    };
    mockApi.restApi.getCountriesGeoJson.mockResolvedValueOnce(geoJsonFromServer);
    const consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    // Mirrors an iframe sandboxed without `allow-same-origin`: any access to `window.localStorage` throws.
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() {
        throw new DOMException('The document is sandboxed', 'SecurityError');
      },
    });

    try {
      const { result } = renderHook(() => useGeoJson(mapType));

      await waitFor(() => {
        expect(result.current.error).toBeUndefined();
        expect(result.current.geoJson).toEqual(geoJsonFromServer);
      });
      expect(mockApi.restApi.getCountriesGeoJson).toHaveBeenCalledTimes(1);
      expect(consoleWarn).toHaveBeenCalled();

      // A remount reuses the in-memory copy instead of fetching again.
      const { result: remounted } = renderHook(() => useGeoJson(mapType));
      await waitFor(() => expect(remounted.current.geoJson).toEqual(geoJsonFromServer));
      expect(mockApi.restApi.getCountriesGeoJson).toHaveBeenCalledTimes(1);
    } finally {
      Object.defineProperty(window, 'localStorage', {
        value: localStorageMock,
        configurable: true,
      });
      consoleWarn.mockRestore();
    }
  });

  it('should render from the server when LocalStorage is full', async () => {
    const mapType: AreamapType = 'world';
    const geoJsonFromServer = {
      type: 'FeatureCollection',
      features: [{ type: 'Feature', properties: {}, geometry: {}, id: 'SomeCountry' }],
    };
    mockApi.restApi.getCountriesGeoJson.mockResolvedValueOnce(geoJsonFromServer);
    const setItem = vi.spyOn(localStorageMock, 'setItem').mockImplementation(() => {
      throw new DOMException('The quota has been exceeded', 'QuotaExceededError');
    });
    const consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    try {
      const { result } = renderHook(() => useGeoJson(mapType));

      await waitFor(() => {
        expect(result.current.error).toBeUndefined();
        expect(result.current.geoJson).toEqual(geoJsonFromServer);
      });
      expect(setItem).toHaveBeenCalledTimes(1);
      expect(consoleWarn).toHaveBeenCalledTimes(1);
    } finally {
      setItem.mockRestore();
      consoleWarn.mockRestore();
    }
  });

  it('should replace a corrupt cache entry with the server copy', async () => {
    const mapType: AreamapType = 'world';
    const cacheKey = `geoJson_${mapType}_mockVersion`;
    const geoJsonFromServer = {
      type: 'FeatureCollection',
      features: [{ type: 'Feature', properties: {}, geometry: {}, id: 'SomeCountry' }],
    };
    localStorage.setItem(cacheKey, '{"type":"FeatureCollec');
    mockApi.restApi.getCountriesGeoJson.mockResolvedValueOnce(geoJsonFromServer);
    const consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    try {
      const { result } = renderHook(() => useGeoJson(mapType));

      await waitFor(() => {
        expect(result.current.error).toBeUndefined();
        expect(result.current.geoJson).toEqual(geoJsonFromServer);
      });
      expect(localStorage.getItem(cacheKey)).toBe(JSON.stringify(geoJsonFromServer));
      expect(consoleWarn).toHaveBeenCalledTimes(1);
    } finally {
      consoleWarn.mockRestore();
    }
  });

  it('should fetch geoJson once for maps that mount together', async () => {
    const mapType: AreamapType = 'usa';
    const geoJsonFromServer = {
      type: 'FeatureCollection',
      features: [{ type: 'Feature', properties: {}, geometry: {}, id: 'CA' }],
    };
    mockApi.restApi.getUsaStatesGeoJson.mockResolvedValueOnce(geoJsonFromServer);

    const { result: first } = renderHook(() => useGeoJson(mapType));
    const { result: second } = renderHook(() => useGeoJson(mapType));

    await waitFor(() => {
      expect(first.current.geoJson).toEqual(geoJsonFromServer);
      expect(second.current.geoJson).toEqual(geoJsonFromServer);
    });
    expect(mockApi.restApi.getUsaStatesGeoJson).toHaveBeenCalledTimes(1);
  });

  it('should refetch geoJson after a failed load', async () => {
    const mapType: AreamapType = 'usa';
    const geoJsonFromServer = {
      type: 'FeatureCollection',
      features: [{ type: 'Feature', properties: {}, geometry: {}, id: 'CA' }],
    };
    mockApi.restApi.getUsaStatesGeoJson
      .mockRejectedValueOnce(new Error('network down'))
      .mockResolvedValueOnce(geoJsonFromServer);

    const { result: failed } = renderHook(() => useGeoJson(mapType));
    await waitFor(() => expect(failed.current.error).toEqual(new Error('network down')));

    const { result: retried } = renderHook(() => useGeoJson(mapType));
    await waitFor(() => expect(retried.current.geoJson).toEqual(geoJsonFromServer));
    expect(mockApi.restApi.getUsaStatesGeoJson).toHaveBeenCalledTimes(2);
  });

  it('should cleanup outdated geoJson caches from LocalStorage when Sisense version changes', async () => {
    const mapType: AreamapType = 'world';
    // Set the cache for the old Sisense version into fake LocalStorage
    const oldCacheKey = `geoJson_${mapType}_oldMockVersion`;
    const cachedData = JSON.stringify({
      type: 'FeatureCollection',
      features: [{ type: 'Feature', properties: {}, geometry: {}, id: 'SomeOldCountry' }],
    });
    localStorage.setItem(oldCacheKey, cachedData);

    useSisenseContextMock.mockReturnValueOnce({
      app: { settings: { serverVersion: 'newMockVersion' } } as ClientApplication,
      isInitialized: true,
      tracking: {
        enabled: false,
        packageName: 'sdk-ui',
      },
      errorBoundary: {
        showErrorBox: true,
      },
    });

    mockApi.restApi.getCountriesGeoJson.mockResolvedValueOnce({
      type: 'FeatureCollection',
      features: [{ type: 'Feature', properties: {}, geometry: {}, id: 'SomeNewCountry' }],
    });

    const { result } = renderHook(() => useGeoJson(mapType));

    // Check if the outdated cache is removed
    await waitFor(() => {
      expect(result.current.geoJson?.features[0].id).toBe('SomeNewCountry');
      expect(localStorage.getItem(oldCacheKey)).toBeNull();
      expect(localStorage.getItem(`geoJson_${mapType}_newMockVersion`)).toBeDefined();
    });
  });
});
