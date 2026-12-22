import { useEffect, useRef, useState } from 'react';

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
  const hasCoordinates = !!locations && locations.some((location) => !!location.coordinates);

  // New locations that already have coordinates are taken as they are, adjusting state while
  // rendering; others are geocoded by the effect below.
  const [seenLocations, setSeenLocations] = useState<ScattermapChartLocation[] | null>(null);
  if (seenLocations !== locations) {
    setSeenLocations(locations);
    if (hasCoordinates) {
      setLocationsWithCoordinates(locations);
    }
  }

  useEffect(() => {
    if (!locations) return;
    currentLocations.current = locations;
    if (hasCoordinates || !app) return;

    const encodedWordsMap = {};
    const geoLevel = getLocationGeoLevel(locationLevel);
    app.httpClient
      .post<Location[]>('api/v1/geo/locations', {
        locations: locations.map((location) => ({
          name: encodeNotSupportedLocationName(location.name, encodedWordsMap),
        })),
        ...(geoLevel && { geoLevel }),
      })
      .then((locationsResponse) => {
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
            ...(responseMap[location.name]
              ? { coordinates: responseMap[location.name].latLng }
              : null),
          };
        });

        if (notFoundCoordinates.length) {
          console.warn(`Locations "${notFoundCoordinates.join(', ')}" coordinates not found`);
        }
        setLocationsWithCoordinates(result);
      })
      .catch((error: unknown) => {
        console.error('Failed to geocode the scattermap locations', error);
      });
  }, [locations, app, locationLevel, hasCoordinates]);

  return locationsWithCoordinates;
};
