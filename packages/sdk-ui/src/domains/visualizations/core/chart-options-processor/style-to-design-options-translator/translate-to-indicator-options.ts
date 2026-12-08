import type { IndicatorStyleOptions } from '../../../../../types';
import { BaseDesignOptions } from '../translations/base-design-options';
import type {
  GaugeSpecificDesignOptions,
  IndicatorChartDesignOptions,
  NumericSpecificDesignOptions,
} from '../translations/design-options';

/**
 * Translates indicator style options into indicator design options: the base design options plus
 * the numeric or gauge specific options of the style options' `subtype`.
 *
 * @param styleOptions - The indicator style options.
 * @returns The indicator design options. `indicatorComponents` falls back to the base defaults
 *   when not set, and `forceTickerView` defaults to `false`.
 */
export function getIndicatorChartDesignOptions(
  styleOptions: IndicatorStyleOptions,
): IndicatorChartDesignOptions {
  let indicatorSpecificMixin: GaugeSpecificDesignOptions | NumericSpecificDesignOptions;
  switch (styleOptions.subtype) {
    case 'indicator/numeric':
      indicatorSpecificMixin = {
        indicatorType: 'numeric',
        numericSubtype: styleOptions.numericSubtype,
        ...(styleOptions.numericSubtype === 'numericSimple' ? { skin: styleOptions.skin } : null),
      } as NumericSpecificDesignOptions<typeof styleOptions.numericSubtype>;
      break;
    case 'indicator/gauge':
      indicatorSpecificMixin = {
        indicatorType: 'gauge',
        skin: styleOptions.skin,
        ...(styleOptions.tickerBarHeight
          ? { tickerBarHeight: styleOptions.tickerBarHeight }
          : null),
      };
      break;
  }

  return {
    ...(BaseDesignOptions as IndicatorChartDesignOptions),
    ...indicatorSpecificMixin,
    indicatorComponents:
      styleOptions.indicatorComponents ||
      (BaseDesignOptions as IndicatorChartDesignOptions).indicatorComponents,
    forceTickerView: Boolean(styleOptions.forceTickerView),
  };
}
