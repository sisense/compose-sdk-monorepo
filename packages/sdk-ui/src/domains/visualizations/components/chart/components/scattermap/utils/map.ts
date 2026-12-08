import type leaflet from 'leaflet';
import { type FitBoundsOptions } from 'leaflet';

import type { CompleteThemeSettingsInternal } from '@/types.js';

const DEFAULT_ANIMATION_DURATION = 250;

type FitBoundsAnimationOptions = Pick<FitBoundsOptions, 'animate' | 'duration'>;

/**
 * Builds the Leaflet fit-bounds animation options from the theme's chart init animation.
 *
 * @param themeSettings - The theme; an `auto` duration means 250 ms.
 * @returns `animate`, off for a zero duration, and the duration in seconds.
 */
export function prepareFitBoundsAnimationOptions(
  themeSettings: CompleteThemeSettingsInternal,
): FitBoundsAnimationOptions {
  const duration =
    themeSettings.chart.animation.init.duration === 'auto'
      ? DEFAULT_ANIMATION_DURATION
      : themeSettings.chart.animation.init.duration;

  return {
    animate: duration !== 0,
    duration: duration / 1000,
  };
}

/**
 * Zooms and pans the map to show every marker, zooming in no further than level 4 unless the
 * options say otherwise.
 *
 * Does nothing when there are no markers.
 *
 * @param map - The Leaflet map.
 * @param markers - The markers to fit.
 * @param options - Leaflet fit-bounds options, applied over the default `maxZoom`.
 */
export function fitMapToBounds(
  map: leaflet.Map,
  markers: leaflet.CircleMarker[],
  options: FitBoundsOptions = {},
) {
  if (!markers.length) return;

  map.fitBounds(
    markers.map((marker) => [marker.getLatLng().lat, marker.getLatLng().lng]),
    {
      maxZoom: 4,
      ...options,
    },
  );
}
