import type { Feature as GeoJsonFeature } from 'geojson';
import type { PathOptions } from 'leaflet';

import type { AreamapType } from '@/types.js';

import type { GeoDataElement } from '../types.js';
import { ALTERNATIVE_COUNTRY_NAMES_DICTIONARY } from './alternative-country-names-dictionary.js';

/** Id of a GeoJSON feature; all feature ids in the map's GeoJSON must be strings. */
export type FeatureId = GeoJsonFeature['id'] & string;

/** How to draw one GeoJSON feature (area) and which data it shows. */
export type FeatureInfo = {
  /** Corresponding GeoDataElement from GeoData. */
  geoDataElement?: GeoDataElement;
  /** Leaflet path style: a thin grey border and the data color as fill. */
  style: PathOptions;
  /** The name shown for the area: the data's name, else the feature's own name. */
  displayName: string;
};

/** Drawing info of every GeoJSON feature, by feature id. */
export type FeaturesDictionary = Record<FeatureId, FeatureInfo>;

const STROKE_COLOR = '#d6d9dc';
const NO_FILL_COLOR = '#FBFAFA';

/**
 * Creates a dictionary of feature styles for each feature in geoJson.
 *
 * Each feature is matched to a data element by name, ignoring case and surrounding spaces. On the
 * world map a country also matches its alternative names. Features without data get a light grey
 * fill.
 *
 * @param geoFeatures - The GeoJSON features of the map.
 * @param geoData - The chart's geo data elements.
 * @param mapType - The map type; `world` enables alternative country names.
 * @returns The drawing info of each feature, by feature id.
 */
export function createFeatureStylesDictionary(
  geoFeatures: GeoJsonFeature[],
  geoData: GeoDataElement[],
  mapType: AreamapType,
): FeaturesDictionary {
  const featuresDictionary: FeaturesDictionary = geoFeatures.reduce<FeaturesDictionary>(
    (acc, feature) => {
      const featureId = feature.id! as FeatureId;
      // GeoDataElement from data which corresponds to this JsonFeature
      let featureGeoDataElement: GeoDataElement | undefined;
      if (mapType === 'world') {
        const alternativeCountryNamesInfo = ALTERNATIVE_COUNTRY_NAMES_DICTIONARY.find(
          (countryInfo) => countryInfo.id === featureId,
        );

        if (alternativeCountryNamesInfo) {
          featureGeoDataElement = geoData.find((geoDataElement) =>
            alternativeCountryNamesInfo.allNames.includes(
              geoDataElement.geoName.trim().toLowerCase(),
            ),
          );
        } else {
          featureGeoDataElement = geoData.find(
            (geoDataElement) =>
              geoDataElement.geoName.trim().toLowerCase() ===
              feature.properties!.name.trim().toLowerCase(),
          );
        }
      } else {
        featureGeoDataElement = geoData.find(
          (geoDataElement) =>
            geoDataElement.geoName.trim().toLowerCase() ===
            feature.properties!.name.trim().toLowerCase(),
        );
      }

      acc[featureId] = {
        geoDataElement: featureGeoDataElement,
        style: {
          color: STROKE_COLOR,
          weight: 1,
          opacity: 1,
          fillColor: (featureGeoDataElement && featureGeoDataElement.color) || NO_FILL_COLOR,
          fillOpacity: 1,
        },
        displayName: featureGeoDataElement?.geoName || (feature.properties!.name as string),
      };
      return acc;
    },
    {},
  );

  return featuresDictionary;
}
