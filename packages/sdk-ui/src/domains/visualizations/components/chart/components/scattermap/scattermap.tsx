import { useEffect, useMemo, useRef } from 'react';

import type { DataSource, Filter, FilterRelations } from '@sisense/sdk-data';
import { getFilterListAndRelationsJaql } from '@sisense/sdk-data';
import leaflet from 'leaflet';
import 'leaflet/dist/leaflet.css';

import type { ChartRendererProps } from '@/domains/visualizations/components/chart/types.js';
import type { DesignOptions } from '@/domains/visualizations/core/chart-options-processor/translations/types.js';
import { useThemeContext } from '@/infra/contexts/theme-provider';

import type { ScattermapDataPointEventHandler } from '../../../../../../props.js';
import type {
  ChartDataOptionsInternal,
  ScattermapChartDataOptionsInternal,
} from '../../../../core/chart-data-options/types.js';
import type { ChartData, ScattermapChartData } from '../../../../core/chart-data/types.js';
import type { ScattermapChartDesignOptions } from '../../../../core/chart-options-processor/translations/design-options.js';
import '../../map-charts.scss';
import { useLocations } from './hooks/use-locations.js';
import { useGeoSettings } from './hooks/use-settings.js';
import { useTooltipHandler } from './hooks/use-tooltip-handler.js';
import './scattermap.scss';
import { getLocationsMarkerColors } from './utils/color.js';
import { addCopyright } from './utils/copyright.js';
import { getScattermapDataPoint } from './utils/location.js';
import { fitMapToBounds, prepareFitBoundsAnimationOptions } from './utils/map.js';
import { createMarker, removeMarkers } from './utils/markers.js';
import { getLocationsMarkerSizes } from './utils/size.js';

export type ScattermapProps = {
  chartData: ScattermapChartData;
  dataOptions: ScattermapChartDataOptionsInternal;
  designOptions: ScattermapChartDesignOptions;
  dataSource: DataSource | null;
  filters?: Filter[] | FilterRelations;
  onDataPointClick?: ScattermapDataPointEventHandler;
};

export const Scattermap = ({
  chartData,
  dataOptions,
  dataSource,
  filters = [],
  designOptions,
  onDataPointClick,
}: ScattermapProps) => {
  const { locations } = chartData;
  const geoSettings = useGeoSettings();
  const { themeSettings } = useThemeContext();

  const locationsWithCoordinates = useLocations(locations, dataOptions.locationLevel);

  const { filters: filterList } = getFilterListAndRelationsJaql(filters);
  const tooltipHandler = useTooltipHandler({
    dataOptions,
    dataSource,
    filters: filterList,
  });

  const mapContainer = useRef(null);
  const mapInstance = useRef<leaflet.Map | null>(null);

  const markerSizes = useMemo(
    () =>
      getLocationsMarkerSizes(
        locationsWithCoordinates,
        dataOptions.size
          ? designOptions.markers.size.minSize
          : designOptions.markers.size.defaultSize,
        dataOptions.size
          ? designOptions.markers.size.maxSize
          : designOptions.markers.size.defaultSize,
      ),
    [locationsWithCoordinates, dataOptions, designOptions],
  );
  const markerColors = useMemo(
    () => getLocationsMarkerColors(locationsWithCoordinates, dataOptions.colorBy?.color),
    [locationsWithCoordinates, dataOptions],
  );

  const markersRef = useRef<leaflet.CircleMarker[]>([]);
  const markersLayerRef = useRef(leaflet.layerGroup([]));

  const tileLayer = useRef<leaflet.TileLayer | null>(null);
  const copyrightRef = useRef<leaflet.Control.Attribution | null>(null);

  useEffect(() => {
    if (mapContainer.current && !mapInstance.current) {
      mapInstance.current = leaflet.map(mapContainer.current, {
        attributionControl: false,
        scrollWheelZoom: true,
        minZoom: 1,
        worldCopyJump: true,
      });

      markersLayerRef.current.addTo(mapInstance.current);
      mapInstance.current.fitWorld();
    }
  }, []);

  useEffect(() => {
    if (markersRef.current) {
      removeMarkers(markersRef.current);
      markersRef.current = [];
    }

    if (locationsWithCoordinates) {
      locationsWithCoordinates.forEach((locationWithCoordinates, index) => {
        if (!locationWithCoordinates.coordinates) return;

        const marker = createMarker({
          coordinates: locationWithCoordinates.coordinates,
          style: {
            color: markerColors[index],
            size: markerSizes[index],
            fill: designOptions.markers.fill,
            blur: !!locationWithCoordinates.blur,
          },
        });

        markersRef.current.push(marker);
        marker.addTo(markersLayerRef.current);

        if (onDataPointClick) {
          marker.on('click', (e) => {
            onDataPointClick(
              getScattermapDataPoint(locationWithCoordinates, dataOptions),
              e.originalEvent,
            );
          });
        }

        marker.bindTooltip(() => {
          const { content, postponedContent } = tooltipHandler(locationWithCoordinates);

          postponedContent?.then((updatedContent) => marker.setTooltipContent(updatedContent));

          return content;
        });
      });

      fitMapToBounds(
        mapInstance.current!,
        markersRef.current,
        prepareFitBoundsAnimationOptions(themeSettings),
      );
    }
  }, [
    locationsWithCoordinates,
    markerColors,
    markerSizes,
    designOptions,
    themeSettings,
    dataOptions,
    tooltipHandler,
    onDataPointClick,
  ]);

  useEffect(() => {
    if (!geoSettings) {
      return;
    }
    if (tileLayer.current) {
      tileLayer.current.remove();
    }

    tileLayer.current = leaflet.tileLayer(geoSettings.maps_api_provider, {
      zoomOffset: -1,
      tileSize: 512,
    });

    if (mapInstance.current) {
      tileLayer.current.addTo(mapInstance.current);

      copyrightRef.current?.remove();
      copyrightRef.current = addCopyright(mapInstance.current, geoSettings.maps_api_provider);
    }
  }, [geoSettings]);

  return (
    <div
      className="csdk-map-container"
      ref={mapContainer}
      style={{
        width: '100%',
        height: '100%',
      }}
    />
  );
};

export const isScattermapData = (chartData: ChartData): chartData is ScattermapChartData => {
  return chartData.type === 'scattermap' && 'locations' in chartData;
};
const isScattermapDataOptions = (
  dataOptions: ChartDataOptionsInternal,
): dataOptions is ScattermapChartDataOptionsInternal => {
  return 'locations' in dataOptions;
};
const isScattermapChartDesignOptions = (
  designOptions: DesignOptions,
): designOptions is ScattermapChartDesignOptions => {
  return 'markers' in designOptions;
};

export const isScattermapProps = (props: ChartRendererProps): props is ScattermapProps =>
  !!props.chartData &&
  isScattermapData(props.chartData) &&
  isScattermapDataOptions(props.dataOptions) &&
  isScattermapChartDesignOptions(props.designOptions);
