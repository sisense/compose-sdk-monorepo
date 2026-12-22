/** Indicator chart types the legacy canvas renderer draws. */
export type LegacyIndicatorChartTypes = 'numericSimple' | 'numericBar' | 'gauge' | 'ticker';

/**
 * One size step the renderer tries when fitting an indicator into its container: the font size
 * it selects and the base dimension in pixels it sets (for a gauge, its height).
 */
export type BaseMeasure = {
  size: keyof FontSizes;
  value: number;
  maxWidth?: number;
  maxHeight?: number;
};

/**
 * The title text as drawn (shortened with an ellipsis when it does not fit) and the width in
 * pixels of its section.
 */
export type FitTitleMeasure = {
  width: number;
  string: string;
  key: string;
};

/**
 * The value text as drawn (shortened with an ellipsis when it does not fit) and the width in
 * pixels of its section.
 */
export type FitValueMeasure = {
  width: number;
  string: string;
  key: string;
};

/**
 * The secondary title and value texts as drawn (shortened with an ellipsis when they do not fit)
 * and the width in pixels of their section.
 */
export type FitSecondaryMeasure = {
  width: number;
  titleString: string;
  valueString: string;
  key: string;
};

type FontSizes = {
  big: number;
  medium: number;
  small: number;
  micro: number;
};

type DataKey = 'title' | 'value' | 'secondaryTitle' | 'secondary';

type CommonOptions = {
  fontFamily: string;
  title: {
    color: string;
    fontSizes?: FontSizes;
  };
  value: {
    color?: string;
    fontSizes?: FontSizes;
    fontWeight?: number;
  };
  secondaryTitle: {
    color: string;
    fontSizes?: FontSizes;
  };
  secondaryValue: {
    fontWeight?: number;
    color: string;
    fontSizes?: FontSizes;
  };
  textKeys: string[];
  backgroundColor: string;
  forceTickerView?: boolean;
};

/** Drawing options of the numeric simple indicator. */
export type NumericSimpleOptions = CommonOptions & {
  borderColor: string;
  borderWidth: number;
  relativeSizes: {
    key: string;
    value: number;
    decimals: number;
  }[];
  measureKeys: string[];
  sizes: {
    size: keyof FontSizes;
    value: number;
  }[];
  fitMeasures: {
    key: string;
    prop: string;
    dataKey: DataKey;
  }[];
};

/** Drawing options of the numeric bar indicator. */
export type NumericBarOptions = CommonOptions & {
  bracketColor: string;
  bracketThickness: number;
  relativeSizes: {
    key: string;
    value: number;
    decimals: number;
  }[];
  measureKeys: string[];
  sizes: {
    size: keyof FontSizes;
    value: number;
    maxWidth?: number;
    maxHeight?: number;
  }[];
};

/** Drawing options of the gauge indicator. */
export type GaugeOptions = CommonOptions & {
  label: {
    color: string;
    fontSizes: FontSizes;
  };
  textKeys: string[];
  tickColor: string;
  needleColor: string;
  bracketColor: string;
  defaultDialColor: string;
  gaugeOpacity: number;
  startAngle: number;
  endAngle: number;
  overDegrees: number;
  tickDegreesIncrement: number;
  bracketThickness: number;
  relativeSizes: (
    | {
        key: string;
        value: number;
        decimals: number;
      }
    | {
        key: string;
        dataKey: 'skin';
        values: Record<'1' | '2', number>;
        decimals: number;
      }
  )[];
  gaugeHeights: BaseMeasure[];
  measureKeys: string[];
  tickerBarHeight?: number;
};

/**
 * Drawing options of the ticker: the one-line view an indicator switches to when its container is
 * too small, or when the ticker view is forced.
 */
export type TickerOptions = CommonOptions & {
  fontSize: number;
  dividerColor: string;
  barHandleColor: string;
  height: number;
  horizontalMargin: number;
  barWidth: number;
  barHeight: number;
  barOpacity: number;
  tickerBarWidth: number;
  tickerBarHeight: number;
  horizontalPadding: number;
  textPadding: number;
  sectionMinWidth: number;
  dividerWidth: number;
  dividerHeight: number;
  valueFont?: string;
  titleFont?: string;
  secondaryValueFont?: string;
  secondaryTitleFont?: string;
  offsetX?: number;
  showTickerBar?: boolean;
  fitValueMeasure?: {
    string: string;
    width: number;
  };
  fitSecValueMeasure?: {
    string: string;
    width: number;
  };
  fitSecTitleMeasure?: {
    string: string;
    width: number;
  };
  fitTitleMeasure?: {
    string: string;
    width: number;
  };
  width?: number;
};

/**
 * The fonts and colors `Indicator.setTextOptions` writes onto the chart options before a renderer
 * draws: a CSS font string and a color for each text key. The value color is missing when the
 * options set no `value.color`.
 */
export type ResolvedTextStyles = {
  titleFont: string;
  titleColor: string;
  valueFont: string;
  valueColor?: string;
  secondaryTitleFont: string;
  secondaryTitleColor: string;
  secondaryValueFont: string;
  secondaryValueColor: string;
};

/** Drawing options of any legacy indicator chart type. */
export type LegacyIndicatorChartOptions =
  | NumericBarOptions
  | NumericSimpleOptions
  | GaugeOptions
  | TickerOptions;
