import { prepareTickerOptions } from '@/domains/visualizations/components/chart/components/indicator/indicator-legacy-chart-options/prepare-ticker-options.js';
import { TranslatableError } from '@/infra/translation/translatable-error.js';

import type { IndicatorLegacyChartDataOptions } from '../indicator-legacy-chart-data-options.js';
import type {
  GaugeOptions,
  LegacyIndicatorChartOptions,
  LegacyIndicatorChartTypes,
  NumericSimpleOptions,
} from '../types.js';
import { Gauge } from './gauge.js';
import { IndicatorHelper } from './indicator-helper.js';
import { NumericBar } from './numeric-bar.js';
import { NumericSimple } from './numeric-simple.js';
import { Ticker } from './ticker.js';

const $indicatorHelper = new IndicatorHelper();
const $numericSimple = new NumericSimple();
const $numericBar = new NumericBar();
const $gauge = new Gauge();
const $ticker = new Ticker();

/**
 * Entry point of the legacy canvas renderer of the indicator chart: picks the renderer for the
 * indicator type, sizes the texts and draws, falling back to the ticker view when the chosen type
 * does not fit. Used by the indicator canvas component.
 */
export class Indicator {
  /**
   * Returns render service according to the passed indicator type.
   *
   * @param type - The legacy indicator type.
   * @returns The shared renderer instance for that type.
   */
  getService(type: LegacyIndicatorChartTypes) {
    switch (type) {
      case 'numericSimple':
        return $numericSimple;
      case 'numericBar':
        return $numericBar;
      case 'gauge':
        return $gauge;
      case 'ticker':
        return $ticker;
    }
  }

  /**
   * Main method for rendering indicator.
   *
   * Mutates `options`: it resolves the relative sizes and fonts onto it before drawing.
   *
   * @param canvas - The canvas to size and draw on.
   * @param legacyDataOptions - The indicator data; its `type` picks the renderer.
   * @param options - The legacy chart options of that type.
   * @param container - The element the indicator is rendered in; its client size decides the
   *   indicator size, or the ticker view when nothing fits.
   */
  render(
    canvas: HTMLCanvasElement,
    legacyDataOptions: IndicatorLegacyChartDataOptions,
    options: LegacyIndicatorChartOptions,
    container: HTMLElement,
  ) {
    let typeService = this.getService(legacyDataOptions.type);
    const baseMeasure =
      'getBaseMeasure' in typeService
        ? typeService.getBaseMeasure(legacyDataOptions, options, container)
        : undefined;

    // if we don't have baseMeasure, it means there isn't enough space to render usual types =>
    // render ticker indicator
    if (!baseMeasure || options.forceTickerView) {
      typeService = this.getService('ticker');
      const tickerOptions = prepareTickerOptions(canvas, options);

      this.setTextOptions(tickerOptions);

      (typeService as Ticker).render(canvas, legacyDataOptions, tickerOptions, container);
      return;
    }

    this.calculateRelativeSizes(legacyDataOptions, options, baseMeasure.value);
    this.setTextOptions(options, baseMeasure.size);
    (typeService as NumericSimple | NumericBar | Gauge).render(
      canvas,
      legacyDataOptions,
      options,
      baseMeasure,
    );
  }

  /**
   * Calculates relative sizes based on the base size value.
   *
   * Writes each result onto `options` under the entry's `key`, rounded to its `decimals`.
   *
   * @param legacyDataOptions - The indicator data; an entry with a `dataKey` takes its ratio from
   *   `values` by the value of that data field (for example the gauge skin).
   * @param options - The chart options whose `relativeSizes` are resolved; mutated.
   * @param baseValue - The base size in px (for example the gauge height) the ratios multiply.
   * @throws A `TranslatableError` when an entry has neither a `dataKey` found in the data nor a
   *   fixed ratio.
   */
  calculateRelativeSizes(
    legacyDataOptions: IndicatorLegacyChartDataOptions,
    options: LegacyIndicatorChartOptions,
    baseValue: number,
  ) {
    const { relativeSizes } = options as NumericSimpleOptions | GaugeOptions;

    relativeSizes.forEach(function (item) {
      let originalValue: number;
      if ('dataKey' in item && 'values' in item && item.dataKey in legacyDataOptions) {
        originalValue =
          item.values[String(legacyDataOptions[item.dataKey]) as keyof typeof item.values];
      } else if ('value' in item) {
        originalValue = item.value;
      } else {
        throw new TranslatableError('errors.indicatorInvalidRelativeSize');
      }

      const value = originalValue * baseValue;

      (options as unknown as Record<string, number>)[item.key] = $indicatorHelper.floor(
        value,
        item.decimals,
      );
    });
  }

  /**
   * Sets text options.
   *
   * For each text key, writes the CSS font string to `options[key + 'Font']` and the color to
   * `options[key + 'Color']`.
   *
   * @param options - The chart options whose text styles are resolved; mutated.
   * @param size - The indicator size name (`big`, `medium`, `small` or `micro`) that picks the
   *   font size from `fontSizes`; when omitted or missing there, the text's or the chart's
   *   `fontSize` is used.
   */
  setTextOptions(options: LegacyIndicatorChartOptions, size?: string) {
    options.textKeys.forEach(function (key) {
      const textOptions = (
        options as unknown as Record<
          string,
          {
            fontStyle?: string;
            fontVariant?: string;
            fontWeight?: number;
            fontSizes?: Record<string, number | undefined>;
            fontSize?: number;
            fontFamily?: string;
            color?: string;
          }
        >
      )[key];
      const fontStyle = textOptions.fontStyle ? `${textOptions.fontStyle} ` : '';
      const fontVariant = textOptions.fontVariant ? `${textOptions.fontVariant} ` : '';
      const fontWeight = textOptions.fontWeight ? `${textOptions.fontWeight} ` : '';
      const fontSize = `${Number.parseFloat(
        String(
          (textOptions.fontSizes && textOptions.fontSizes[size as string]) ||
            textOptions.fontSize ||
            ('fontSize' in options ? options.fontSize : undefined),
        ),
      )}px `;
      const fontFamily = textOptions.fontFamily || options.fontFamily;
      const { color } = textOptions;

      const writableOptions = options as unknown as Record<string, string | undefined>;
      writableOptions[`${key}Font`] = fontStyle + fontVariant + fontWeight + fontSize + fontFamily;
      writableOptions[`${key}Color`] = color;
    });
  }
}
