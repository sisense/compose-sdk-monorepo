import { useCallback, useEffect, useRef, useState } from 'react';

import { useSisenseContext } from '../../../../../../../infra/contexts/sisense-context/sisense-context.js';
import type { ScattermapLocationLevel } from '../../../../../core/chart-data-options/types.js';
import type { ScattermapChartLocation } from '../../../../../core/chart-data/types.js';
import type { Location } from '../types.js';
import { getLocationGeoLevel } from '../utils/location.js';

const notSupportedLocationNameEncodeMap = Object.freeze({
  usa: 'united states',
  switzerland: 'switzerland country',
  uk: 'united kingdom',
});

type EncodedWordsMap = {
  [key: string]: string;
};

function encodeNotSupportedLocationName(name: string, encodedWordsMap: EncodedWordsMap): string {
  const encodedName =
    notSupportedLocationNameEncodeMap[
      name.toLowerCase() as keyof typeof notSupportedLocationNameEncodeMap
    ];
  if (encodedName) encodedWordsMap[encodedName] = name;
  return encodedName || name;
}

function decodeNotSupportedLocationName(name: string, encodedWordsMap: EncodedWordsMap): string {
  return encodedWordsMap[name.toLowerCase()] || name;
}

/**
 * Resolves the coordinates of the scattermap locations through the geocoding service.
 *
 * When any location already has coordinates, the locations are returned as they are, without a
 * request. A response for locations that have since changed is dropped, and names the service has
 * no coordinates for are logged as a warning.
 *
 * @param locations - The locations to place on the map.
 * @param locationLevel - The geo level the names are at, passed on to the service.
 * @returns The locations with the coordinates found; empty until the first response arrives.
 */
export const useLocations = (
  locations: ScattermapChartLocation[],
  locationLevel: ScattermapLocationLevel,
): ScattermapChartLocation[] => {
  const { app } = useSisenseContext();
  const [locationsWithCoordinates, setLocationsWithCoordinates] = useState<
    ScattermapChartLocation[]
  >([]);
  const currentLocations = useRef(locations);

  const getLocations = useCallback(async () => {
    if (!app || !locations) return;

    const encodedWordsMap = {};
    const geoLevel = getLocationGeoLevel(locationLevel);
    const locationsResponse = await app.httpClient.post<Location[]>('api/v1/geo/locations', {
      locations: locations.map((location) => ({
        name: encodeNotSupportedLocationName(location.name, encodedWordsMap),
      })),
      ...(geoLevel && { geoLevel }),
    });

    const shouldSkipOutdatedResponse = currentLocations.current !== locations;
    if (!locationsResponse || shouldSkipOutdatedResponse) {
      return;
    }

    const responseMap = locationsResponse.reduce<Record<string, Location>>((acc, location) => {
      const decodedLocation = {
        ...location,
        name: decodeNotSupportedLocationName(location.name, encodedWordsMap),
      };
      acc[decodedLocation.name] = decodedLocation;
      return acc;
    }, {});

    const notFoundCoordinates: string[] = [];
    const result = locations.map((location) => {
      if (!responseMap[location.name]) notFoundCoordinates.push(location.name);
      return {
        ...location,
        ...(responseMap[location.name] ? { coordinates: responseMap[location.name].latLng } : null),
      };
    });

    if (notFoundCoordinates.length) {
      console.warn(`Locations "${notFoundCoordinates.join(', ')}" coordinates not found`);
    }
    setLocationsWithCoordinates(result);
  }, [app, setLocationsWithCoordinates, locations, locationLevel]);

  useEffect(() => {
    if (locations) {
      currentLocations.current = locations;
      const isAlreadyHaveCoordinates = locations.some((location) => !!location.coordinates);

      if (isAlreadyHaveCoordinates) {
        setLocationsWithCoordinates(locations);
      } else {
        getLocations();
      }
    }
  }, [locations, app, getLocations, setLocationsWithCoordinates]);

  return locationsWithCoordinates;
};
