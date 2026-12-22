import type { ReactNode } from 'react';

import type { HttpClient } from '@sisense/sdk-rest-client';
import { renderHook, waitFor } from '@testing-library/react';

import type { ClientApplication } from '@/infra/app/types';
import { SisenseContext } from '@/infra/contexts/sisense-context/sisense-context';

import { useGeoSettings } from './use-settings';

describe('useGeoSettings', () => {
  let app: ClientApplication | undefined;

  const wrapper = ({ children }: { children: ReactNode }) => (
    <SisenseContext.Provider
      value={{
        app,
        isInitialized: true,
        tracking: { enabled: false, packageName: 'sdk-ui' },
        errorBoundary: { showErrorBox: true },
      }}
    >
      {children}
    </SisenseContext.Provider>
  );

  let get: ReturnType<typeof vi.fn>;
  const appAnswering = (answer: () => Promise<unknown>) => {
    get = vi.fn(answer);
    return { httpClient: { get } as unknown as HttpClient } as ClientApplication;
  };

  it('returns null until the system settings load, then their geo settings', async () => {
    const geo = { maps_api_provider: 'https://tiles.example/' };
    app = appAnswering(() => Promise.resolve({ geo }));

    const { result } = renderHook(() => useGeoSettings(), { wrapper });
    expect(result.current).toBeNull();

    await waitFor(() => expect(result.current).toEqual(geo));
    expect(get).toHaveBeenCalledWith('api/v1/settings/system');
  });

  it('stays null when the settings request answers nothing', async () => {
    app = appAnswering(() => Promise.resolve(undefined));

    const { result } = renderHook(() => useGeoSettings(), { wrapper });

    await waitFor(() => expect(get).toHaveBeenCalledTimes(1));
    await Promise.resolve();
    expect(result.current).toBeNull();
  });

  it('loads the settings again from a new app', async () => {
    app = appAnswering(() => Promise.resolve({ geo: { maps_api_provider: 'first' } }));
    const { result, rerender } = renderHook(() => useGeoSettings(), { wrapper });
    await waitFor(() => expect(result.current).toEqual({ maps_api_provider: 'first' }));

    app = appAnswering(() => Promise.resolve({ geo: { maps_api_provider: 'second' } }));
    rerender();

    await waitFor(() => expect(result.current).toEqual({ maps_api_provider: 'second' }));
  });

  it('returns null and requests nothing without an app', () => {
    app = undefined;

    const { result } = renderHook(() => useGeoSettings(), { wrapper });

    expect(result.current).toBeNull();
  });
});
