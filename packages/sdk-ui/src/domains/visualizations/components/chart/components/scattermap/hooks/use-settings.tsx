import { useEffect, useState } from 'react';

import { useSisenseContext } from '../../../../../../../infra/contexts/sisense-context/sisense-context.js';

type GeoSettings = {
  maps_api_provider: string;
};

// todo: when those setting would be available globally, take this data from there
/**
 * Loads the instance's geo settings (the maps API provider) from the system settings.
 *
 * @returns The geo settings, or `null` until they load or when there is no app.
 */
export const useGeoSettings = () => {
  const { app } = useSisenseContext();
  const [geoSettings, setGeoSettings] = useState<GeoSettings | null>(null);

  useEffect(() => {
    if (!app) return;
    app.httpClient
      .get<{ geo: GeoSettings }>('api/v1/settings/system')
      .then((settingsResponse) => {
        if (settingsResponse) setGeoSettings(settingsResponse.geo);
      })
      .catch((error: unknown) => {
        console.error('Failed to load the geo settings', error);
      });
  }, [app]);

  return geoSettings;
};
