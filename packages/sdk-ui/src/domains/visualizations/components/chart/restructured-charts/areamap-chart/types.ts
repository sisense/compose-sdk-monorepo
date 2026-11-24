import type { BaseDesignOptionsType } from '@/domains/visualizations/core/chart-options-processor/translations/design-options';
import type { AreamapChartType, AreamapType, Color } from '@/types';

/**
 * Fact final data that will be passed to Areamap-component to render.
 */
export type AreamapData = {
  type: AreamapChartType;
  geoData: GeoDataElement[];
};

/**
 * Raw GeoDataElement from data.
 *
 * @public
 */
export type RawGeoDataElement = {
  /** Name of geo-element (country or state). */
  geoName: string;
  /** Original numeric measure value for this geo-element. */
  originalValue: number;
  /** Formatted measure value for this geo-element to display. */
  formattedOriginalValue: string;
};

/**
 * GeoDataElement with color property, calculated from `originalValue`.
 *
 * @public
 */
export type GeoDataElement = RawGeoDataElement & {
  /** Calculated color for this geo-element. */
  color?: Color;
};

/**
 * Configuration for Areamap design options.
 */
export type AreamapChartDesignOptions = BaseDesignOptionsType & {
  mapType: AreamapType;
};
