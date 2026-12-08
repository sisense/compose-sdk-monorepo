import { colorWhite } from '../../chart-data-options/coloring/consts';

/** Data point marker style of a line or area series, as set in design options. */
export type Marker = {
  enabled: boolean;
  size: 'small' | 'large';
  fill: 'full' | 'hollow';
};

/** Highcharts `marker` options of a series, as produced from the marker style. */
export type MarkerSettings = {
  enabled: boolean;
  radius?: number;
  symbol?: string;
  fillColor?: string | null;
  lineColor?: string | null;
  lineWidth?: number;
  fillOpacity?: number;
  states?: {
    hover?: { fillColor: string; radius: number; lineWidth: number };
    select?: { fillOpacity: number; lineWidth: number };
  };
};

/**
 * Builds the Highcharts `marker` section of a series from the marker style. A large marker has a
 * radius of 7 px and a small one 4 px; a hollow marker is filled white. A disabled marker still
 * gets the hover state, so a point shows a marker when hovered.
 *
 * @param marker - The marker style: whether markers are shown, their size and fill.
 * @returns The marker settings.
 */
export const getMarkerSettings = (marker: Marker): MarkerSettings => {
  const smallRadius = 4;
  const largeRadius = 7;
  return {
    enabled: marker.enabled,
    radius: !marker.enabled || marker.size === 'small' ? smallRadius : largeRadius,
    fillColor: !marker.enabled || marker.fill === 'full' ? null : colorWhite,
    lineColor: null,
    lineWidth: 2,
    symbol: 'circle',
    fillOpacity: 0.3,
    ...(!marker.enabled && { symbol: 'circle' }),
    states: {
      hover: {
        fillColor: colorWhite,
        radius: marker.size === 'small' ? smallRadius + 2 : largeRadius + 2,
        lineWidth: 3,
      },
    },
  };
};
