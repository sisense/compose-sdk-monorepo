import flow from 'lodash-es/flow';
import get from 'lodash-es/get';
import set from 'lodash-es/set';

import type { IndicatorLegacyChartOptions } from '@/domains/visualizations/components/chart/components/indicator-canvas';
import { overrideWithCustomSettings } from '@/shared/utils/override-with-custom-settings';

import type { IndicatorLegacyChartDataOptions } from './indicator-legacy-chart-data-options.js';
import type { LegacyIndicatorChartOptions } from './types.js';

/**
 * Indicator render options.
 *
 * @public
 */
export type IndicatorRenderOptions = {
  /** The primary value options. */
  value: {
    /** The primary value data. */
    data: number;
    /** The primary value text. */
    text: string;
    /** The primary value color. */
    color: string;
  };
  /** The secondary value options. */
  secondary: {
    /** The secondary value data. */
    data: number;
    /** The secondary value text. */
    text: string;
    /** The secondary value color. */
    color: string;
    /** The secondary value font weight. */
    fontWeight: string;
  };
  /** The title options. */
  title: {
    /** The title text. */
    text: string;
    /** The title color. */
    color: string;
  };
  /** The secondary title options. */
  secondaryTitle: {
    /** The secondary title text. */
    text: string;
    /** The secondary title color. */
    color: string;
  };
};

/**
 * Dictionary of how to map legacy data options to render options
 * [PATH_IN_LEGACY_CHART_OPTIONS]: [PATH_IN_RENDER_OPTIONS].
 */
const legacyDataOptionsToRenderOptionsDictionary = {
  'value.data': 'value.data',
  'value.text': 'value.text',
  'secondary.data': 'secondary.data',
  'secondary.text': 'secondary.text',
  'title.text': 'title.text',
  'secondaryTitle.text': 'secondaryTitle.text',
} as const;

/**
 * Dictionary of how to map legacy chart options to render options
 * [PATH_IN_LEGACY_CHART_OPTIONS]: [PATH_IN_RENDER_OPTIONS].
 */
const legacyChartOptionsToRenderOptionsDictionary = {
  'value.color': 'value.color',
  'secondaryValue.color': 'secondary.color',
  'secondaryValue.fontWeight': 'secondary.fontWeight',
  'title.color': 'title.color',
  'secondaryTitle.color': 'secondaryTitle.color',
} as const;

/**
 * Builds the render options from the legacy data and chart options.
 *
 * @param legacyDataOptions - The legacy renderer's data object.
 * @param legacyChartOptions - The legacy renderer's drawing options.
 * @returns The render options, holding the values, texts and colors read from both.
 */
export function buildRenderOptionsFromLegacyOptions(
  legacyDataOptions: IndicatorLegacyChartDataOptions,
  legacyChartOptions: IndicatorLegacyChartOptions,
): IndicatorRenderOptions {
  const renderOptions: Partial<IndicatorRenderOptions> = {};

  return flow(
    withLegacyOptions(legacyDataOptions, legacyDataOptionsToRenderOptionsDictionary),
    withLegacyOptions(legacyChartOptions, legacyChartOptionsToRenderOptionsDictionary),
  )(renderOptions) as IndicatorRenderOptions;
}

/**
 * Applies the legacy data or chart options to the render options.
 *
 * @param legacyOptions - The legacy data or drawing options to read from.
 * @param legacyOptionsToRenderOptionsDictionary - Maps each legacy option path to a render option
 *   path.
 * @returns A function that copies the mapped values into a copy of the render options it gets.
 */
function withLegacyOptions<
  LO extends LegacyIndicatorChartOptions | IndicatorLegacyChartDataOptions,
>(
  legacyOptions: LO,
  legacyOptionsToRenderOptionsDictionary: Record<string, string>,
): (renderOptions: Partial<IndicatorRenderOptions>) => Partial<IndicatorRenderOptions> {
  return (renderOptions) => {
    const updatedRenderOptions = { ...renderOptions };
    for (const [legacyPath, renderPath] of Object.entries(legacyOptionsToRenderOptionsDictionary)) {
      set(updatedRenderOptions, renderPath, get(legacyOptions, legacyPath));
    }

    return updatedRenderOptions;
  };
}

/**
 * Applies the indicator render options to the legacy data and chart options.
 *
 * A render option that is missing or falsy (such as `0` or an empty string) leaves the legacy
 * option as it is.
 *
 * @param indicatorRenderOptions - The render options to apply.
 * @param legacyDataOptions - The legacy renderer's data object; it is not mutated.
 * @param legacyChartOptions - The legacy renderer's drawing options; they are not mutated.
 * @returns Copies of both with the render options applied.
 */
export const applyIndicatorRenderOptions = (
  indicatorRenderOptions: IndicatorRenderOptions,
  legacyDataOptions: IndicatorLegacyChartDataOptions,
  legacyChartOptions: IndicatorLegacyChartOptions,
): {
  legacyDataOptions: IndicatorLegacyChartDataOptions;
  legacyChartOptions: IndicatorLegacyChartOptions;
} => {
  const overriddenLegacyDataOptions = overrideWithCustomSettings(
    indicatorRenderOptions,
    legacyDataOptionsToRenderOptionsDictionary,
    legacyDataOptions,
  );

  const overriddenLegacyChartOptions = overrideWithCustomSettings(
    indicatorRenderOptions,
    legacyChartOptionsToRenderOptionsDictionary,
    legacyChartOptions,
  );

  return {
    legacyDataOptions: overriddenLegacyDataOptions,
    legacyChartOptions: overriddenLegacyChartOptions,
  };
};
