import type { ReactNode } from 'react';

import type { HttpClient } from '@sisense/sdk-rest-client';
import { renderHook, waitFor } from '@testing-library/react';

import type { ScattermapChartLocation } from '@/domains/visualizations/core/chart-data/types';
import type { ClientApplication } from '@/infra/app/types';
import { SisenseContext } from '@/infra/contexts/sisense-context/sisense-context';

import type { Location } from '../types';
import { useLocations } from './use-locations';

/** A geocoding answer for each name, at a latitude that tells the names apart. */
const geocoded = (names: string[]): Location[] =>
  names.map((name, index) => ({
    _id: String(index),
    lookupKey: name,
    placetype: null,
    context: null,
    err: null,
    latLng: { lat: index + 1, lng: 0 },
    name,
    place_name: name,
    text: name,
    version: '1',
  }));

const location = (name: string, coordinates?: { lat: number; lng: number }) =>
  ({
    name,
    rawName: [name],
    value: 1,
    ...(coordinates && { coordinates }),
  } as ScattermapChartLocation);

type Deferred = { names: string[]; resolve: (value: Location[]) => void };

describe('useLocations', () => {
  let requests: Deferred[];
  let post: ReturnType<typeof vi.fn>;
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

  const renderLocations = (locations: ScattermapChartLocation[]) =>
    renderHook(
      (props: { locations: ScattermapChartLocation[] }) => useLocations(props.locations, 'auto'),
      { wrapper, initialProps: { locations } },
    );

  beforeEach(() => {
    requests = [];
    post = vi.fn(
      (_url: string, body: { locations: { name: string }[] }) =>
        new Promise<Location[]>((resolve) => {
          requests.push({ names: body.locations.map(({ name }) => name), resolve });
        }),
    );
    app = { httpClient: { post } as unknown as HttpClient } as ClientApplication;
  });

  it('returns locations that already have coordinates as they are, without a request', () => {
    const locations = [location('Canada', { lat: 1, lng: 2 })];

    const { result } = renderLocations(locations);

    expect(result.current).toBe(locations);
    expect(post).not.toHaveBeenCalled();
  });

  it('returns nothing until the geocoding answers, then the locations with their coordinates', async () => {
    const { result } = renderLocations([location('Canada'), location('Albania')]);
    expect(result.current).toEqual([]);

    await waitFor(() => expect(requests).toHaveLength(1));
    requests[0].resolve(geocoded(['Canada', 'Albania']));

    await waitFor(() =>
      expect(result.current).toEqual([
        location('Canada', { lat: 1, lng: 0 }),
        location('Albania', { lat: 2, lng: 0 }),
      ]),
    );
  });

  it('sends the names the service does not know under the names it does, and maps them back', async () => {
    const { result } = renderLocations([location('USA')]);

    await waitFor(() => expect(requests).toHaveLength(1));
    expect(requests[0].names).toEqual(['united states']);
    requests[0].resolve(geocoded(['united states']));

    await waitFor(() => expect(result.current).toEqual([location('USA', { lat: 1, lng: 0 })]));
  });

  it('drops an answer for locations that have since changed', async () => {
    const { result, rerender } = renderLocations([location('Canada')]);
    await waitFor(() => expect(requests).toHaveLength(1));

    rerender({ locations: [location('Albania')] });
    await waitFor(() => expect(requests).toHaveLength(2));
    requests[0].resolve(geocoded(['Canada']));
    requests[1].resolve(geocoded(['Albania']));

    await waitFor(() => expect(result.current).toEqual([location('Albania', { lat: 1, lng: 0 })]));
  });

  it('keeps the geocoded locations until new locations with coordinates replace them', async () => {
    const { result, rerender } = renderLocations([location('Canada')]);
    await waitFor(() => expect(requests).toHaveLength(1));
    requests[0].resolve(geocoded(['Canada']));
    await waitFor(() => expect(result.current).toEqual([location('Canada', { lat: 1, lng: 0 })]));

    const withCoordinates = [location('Albania', { lat: 5, lng: 6 })];
    rerender({ locations: withCoordinates });

    expect(result.current).toBe(withCoordinates);
    expect(post).toHaveBeenCalledTimes(1);
  });

  it('keeps showing located locations while new ones without coordinates are geocoded', async () => {
    const withCoordinates = [location('Albania', { lat: 5, lng: 6 })];
    const { result, rerender } = renderLocations(withCoordinates);

    rerender({ locations: [location('Canada')] });
    await waitFor(() => expect(requests).toHaveLength(1));
    expect(result.current).toBe(withCoordinates);

    requests[0].resolve(geocoded(['Canada']));
    await waitFor(() => expect(result.current).toEqual([location('Canada', { lat: 1, lng: 0 })]));
  });

  it('takes back located locations passed again after others were geocoded', async () => {
    const withCoordinates = [location('Albania', { lat: 5, lng: 6 })];
    const { result, rerender } = renderLocations(withCoordinates);
    rerender({ locations: [location('Canada')] });
    await waitFor(() => expect(requests).toHaveLength(1));
    requests[0].resolve(geocoded(['Canada']));
    await waitFor(() => expect(result.current).toEqual([location('Canada', { lat: 1, lng: 0 })]));

    rerender({ locations: withCoordinates });

    expect(result.current).toBe(withCoordinates);
  });

  it('warns about the names the service has no coordinates for', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { result } = renderLocations([location('Canada'), location('Atlantis')]);
    await waitFor(() => expect(requests).toHaveLength(1));

    requests[0].resolve(geocoded(['Canada']));

    await waitFor(() => expect(result.current).toHaveLength(2));
    expect(result.current[1]).toEqual(location('Atlantis'));
    expect(warn).toHaveBeenCalledWith('Locations "Atlantis" coordinates not found');
    warn.mockRestore();
  });

  it('sends no request without an app', () => {
    app = undefined;

    const { result } = renderLocations([location('Canada')]);

    expect(result.current).toEqual([]);
    expect(post).not.toHaveBeenCalled();
  });
});
