import leaflet from 'leaflet';

import type { ScattermapMarkers } from '@/types';

type MarkerStyle = {
  color: string;
  size: number;
  fill: Required<ScattermapMarkers>['fill'];
  blur?: boolean;
};

/**
 * Where to place a scattermap marker and how to draw it.
 */
export type MarkerConfig = {
  coordinates: {
    lat: number;
    lng: number;
  };
  style: MarkerStyle;
};

function getFillStats(fill: MarkerStyle['fill']) {
  return {
    isLight: ['hollow', 'filled-light'].includes(fill),
    isFilled: ['filled', 'filled-light'].includes(fill),
  };
}

function prepareMarkerOptions(style: MarkerStyle) {
  const { color, size, fill, blur } = style;
  const { isFilled } = getFillStats(fill);

  const markerOpacityMap = {
    filled: 0.5,
    'filled-light': 0.2,
    hollow: 0.35,
    'hollow-bold': 0.9,
  };
  const markerBlurOpacityMap = {
    filled: 0.1,
    'filled-light': 0.1,
    hollow: 0.2,
    'hollow-bold': 0.25,
  };

  const markerOpacity = blur ? markerBlurOpacityMap[fill] : markerOpacityMap[fill];

  return {
    radius: size,
    fillOpacity: markerOpacity,
    opacity: markerOpacity,
    fillColor: isFilled ? color : 'transparent',
    color: isFilled ? 'transparent' : color,
    stroke: !isFilled,
    weight: isFilled ? 0 : 2,
    customStyle: style,
  };
}

/**
 * Creates a Leaflet circle marker that highlights itself on hover.
 *
 * @param config - The marker's coordinates and style.
 * @returns The marker, not yet added to a map.
 */
export function createMarker(config: MarkerConfig): leaflet.CircleMarker {
  const { coordinates, style } = config;
  const marker = new leaflet.CircleMarker(
    {
      lat: coordinates.lat,
      lng: coordinates.lng,
    },
    prepareMarkerOptions(style),
  );

  marker.on('mouseover', onMouseOver);
  marker.on('mouseout', onMouseOut);

  return marker;
}

function onMouseOver(event: leaflet.LeafletMouseEvent) {
  const marker = event.target as leaflet.CircleMarker & {
    options: { customStyle: MarkerStyle };
  };
  const style = marker.options.customStyle;
  const { isFilled, isLight } = getFillStats(style.fill);

  marker.setStyle(
    isFilled
      ? {
          stroke: true,
          weight: 2,
          opacity: isLight ? 0.5 : 0.7,
          fillOpacity: isLight ? 0.5 : 0.7,
        }
      : {
          weight: 3,
          opacity: isLight ? 0.6 : 1,
        },
  );

  return marker;
}

function onMouseOut(event: leaflet.LeafletMouseEvent) {
  const marker = event.target as leaflet.CircleMarker & {
    options: { customStyle: MarkerStyle };
  };
  const style = marker.options.customStyle;
  marker.setStyle(prepareMarkerOptions(style));
}

/**
 * Removes the markers from their map.
 *
 * @param markers - The markers to remove.
 */
export function removeMarkers(markers: leaflet.CircleMarker[]) {
  markers.forEach((marker) => marker.remove());
}
