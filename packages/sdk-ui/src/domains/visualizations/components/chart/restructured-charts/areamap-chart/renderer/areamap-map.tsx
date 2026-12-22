import { useEffect, useMemo, useRef, useState } from 'react';

import DOMPurify from 'dompurify';
import type {
  Feature as GeoJsonFeature,
  FeatureCollection as GeoJsonFeatureCollection,
} from 'geojson';
import Leaflet from 'leaflet';
import 'leaflet/dist/leaflet.css';
import * as proj4 from 'proj4leaflet';

import { prepareFitBoundsAnimationOptions } from '@/domains/visualizations/components/chart/components/scattermap/utils/map.js';
import { useThemeContext } from '@/infra/contexts/theme-provider';
import { scaleBrightness } from '@/shared/utils/color/index.js';
import type { AreamapType } from '@/types.js';

// update this imports after moving both map charts (scattermap and areamap) to restructured charts
import '../../../map-charts.scss';
import type { GeoDataElement } from '../types.js';
import type { FeaturesDictionary } from './feature-styles-dictionary.js';
import { createFeatureStylesDictionary, toFeatureKey } from './feature-styles-dictionary.js';

// Using direct import instead of Leaflet.Proj namespace because the library doesn't properly attach to Leaflet in module builds.
// This is a known Webpack/module issue: https://github.com/kartena/Proj4Leaflet/pull/147
const Proj4CRS = (proj4 as unknown as { CRS: typeof Leaflet.Proj.CRS }).CRS;

/** Props of {@link AreamapMap}. */
export type AreamapProps = {
  /** The map's areas. */
  geoJson: GeoJsonFeatureCollection;
  /** The data of each area, with its fill color. */
  geoData: GeoDataElement[];
  /** The value title shown in the tooltip, and the area click handler. */
  dataOptions: {
    originalValueTitle: string;
    onAreaClick?: (geoDataElement: GeoDataElement, clickEvent: MouseEvent) => void;
  };
  /** The map type, which picks the projection. */
  mapType: AreamapType;
};

/**
 * Component that renders a map with areas (countries or states) for using in Areamap chart.
 *
 * @param props - The GeoJSON, the geo data, the tooltip title and click handler, and the map type.
 * @returns The map container.
 */
export const AreamapMap: React.FC<AreamapProps> = (props) => {
  const { geoJson, geoData, dataOptions, mapType } = props;
  const { themeSettings } = useThemeContext();
  const mapContainer = useRef<HTMLDivElement | null>(null);
  const mapInstance = useRef<Leaflet.Map | null>(null);
  const [mapLayerGroup] = useState<Leaflet.LayerGroup>(Leaflet.layerGroup());
  const featureStylesDictionary = useMemo(
    () => createFeatureStylesDictionary(geoJson.features, geoData, mapType),
    [geoJson, geoData, mapType],
  );

  // create world
  useEffect(() => {
    if (mapContainer.current && !mapInstance.current) {
      mapInstance.current = createMap(mapContainer.current, mapType);
      mapLayerGroup.addTo(mapInstance.current);
    }
  }, [mapLayerGroup, mapType]);

  // add country shapes and highlighting of country shapes on hover
  useEffect(() => {
    const geoJsonLayer = Leaflet.geoJSON(
      excludeUselessAntarcticaFromGeoJson(geoJson, featureStylesDictionary),
      {
        style: (geoJsonFeature) => {
          if (!geoJsonFeature) {
            throw new Error('Areamap style function was called without a GeoJSON feature');
          }
          return featureStylesDictionary[toFeatureKey(geoJsonFeature.id)].style;
        },
        onEachFeature: (feature, layer) => {
          const featureKey = toFeatureKey(feature.id);
          layer.bindTooltip(
            getTooltipContent(feature, featureStylesDictionary, dataOptions.originalValueTitle),
            { sticky: true },
          );
          layer.on({
            mouseover: (e) => {
              const layerPath: Leaflet.Path = e.target;
              highlightArea(layerPath, featureKey, featureStylesDictionary);
            },
            mouseout: (e) => {
              const layerPath: Leaflet.Path = e.target;
              revertAreaHighlighting(layerPath, featureKey, featureStylesDictionary);
            },
          });
          const { onAreaClick } = dataOptions;
          if (onAreaClick) {
            layer.on({
              click: (e) => {
                const geoDataElement = featureStylesDictionary[featureKey].geoDataElement;
                if (geoDataElement) {
                  onAreaClick(geoDataElement, e.originalEvent);
                }
              },
            });
          }
        },
      },
    );
    if (mapInstance.current) {
      mapLayerGroup.clearLayers();
      mapLayerGroup.addLayer(geoJsonLayer);
      mapInstance.current.fitBounds(
        geoJsonLayer.getBounds(),
        prepareFitBoundsAnimationOptions(themeSettings),
      );
    }
  }, [dataOptions, featureStylesDictionary, geoJson, mapLayerGroup, themeSettings]);

  return (
    <div
      ref={mapContainer}
      className="csdk-map-container"
      style={{
        width: '100%',
        height: '100%',
        minWidth: '300px',
        minHeight: '400px',
        backgroundColor: '#c2dbe9',
      }}
    />
  );
};

function highlightArea(
  areaPath: Leaflet.Path,
  featureId: string | number,
  featureStylesDictionary: FeaturesDictionary,
) {
  const hasColorInfo = featureStylesDictionary[featureId];
  if (hasColorInfo) {
    const basicFillColor = featureStylesDictionary[featureId].style.fillColor;
    if (basicFillColor === undefined) {
      throw new Error(`Areamap feature "${featureId}" has no fill color`);
    }
    areaPath.setStyle({
      weight: 2,
      color: scaleBrightness(basicFillColor, -0.2),
      fillColor: scaleBrightness(basicFillColor, 0.05),
      dashArray: '',
      fillOpacity: 1,
      opacity: 1,
    });
    areaPath.bringToFront();
  }
}

function revertAreaHighlighting(
  areaPath: Leaflet.Path,
  featureId: string | number,
  featureStylesDictionary: FeaturesDictionary,
) {
  areaPath.setStyle(featureStylesDictionary[featureId].style);
}

function getTooltipContent(
  feature: GeoJsonFeature,
  featureStylesDictionary: FeaturesDictionary,
  originalValueTitle: string,
): string {
  const featureInfo = featureStylesDictionary[toFeatureKey(feature.id)];
  const { formattedOriginalValue } = featureInfo.geoDataElement || {};
  const html = `
  <div>
    <span>${featureInfo.displayName}<span>
    ${
      featureInfo.geoDataElement && formattedOriginalValue !== undefined
        ? `<br/>${originalValueTitle}: <span>${formattedOriginalValue}<span>`
        : ''
    }
  </div>`;

  // displayName/formattedOriginalValue originate from query data and are interpolated into HTML
  // fed to Leaflet's bindTooltip, which renders it via innerHTML - sanitize to prevent stored XSS.
  return DOMPurify.sanitize(html);
}

function createMap(element: HTMLElement, mapType: AreamapType): Leaflet.Map {
  if (mapType === 'world') {
    return Leaflet.map(element, {
      attributionControl: false,
      scrollWheelZoom: true,
      minZoom: 1,
      zoom: 1,
      maxZoom: 5,
      center: [0, 0],
    });
  } else {
    // case usa map -> configuring Albers Projection, ref: http://epsg.io/5070
    return Leaflet.map(element, {
      crs: new Proj4CRS(
        'EPSG:5070',
        '+proj=aea +lat_1=29.5 +lat_2=45.5 +lat_0=23 +lon_0=-96 +x_0=0 +y_0=0 ' +
          '+ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs',
        {
          resolutions: [16384, 10240, 8192, 4096],
        },
      ),
      center: [35.96852047262865, -96.96520768859223],
      zoom: 0.4,
      maxZoom: 3,
      attributionControl: false,
    });
  }
}

/**
 * Remove Antarctica from world map if there is no data for it.
 *
 * @param geoJson - The map's GeoJSON.
 * @param featureStylesDictionary - The drawing info of each feature, which says whether Antarctica
 *   has data.
 * @returns The GeoJSON without the `ATA` feature, or as it was when Antarctica has data.
 */
function excludeUselessAntarcticaFromGeoJson(
  geoJson: GeoJsonFeatureCollection,
  featureStylesDictionary: FeaturesDictionary,
): GeoJsonFeatureCollection {
  if (featureStylesDictionary.ATA && featureStylesDictionary.ATA.geoDataElement) {
    return geoJson;
  } else {
    const features = geoJson.features.filter((feature) => feature.id !== 'ATA');
    return {
      ...geoJson,
      features,
    };
  }
}
