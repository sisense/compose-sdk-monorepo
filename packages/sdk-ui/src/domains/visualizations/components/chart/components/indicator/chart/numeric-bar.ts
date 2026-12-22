import type { IndicatorLegacyChartDataOptions } from '../indicator-legacy-chart-data-options.js';
import type {
  BaseMeasure,
  FitSecondaryMeasure,
  FitTitleMeasure,
  FitValueMeasure,
  LegacyIndicatorChartOptions,
  NumericBarOptions,
  ResolvedTextStyles,
} from '../types.js';
import { IndicatorHelper } from './indicator-helper.js';

const $indicatorHelper = new IndicatorHelper();

/**
 * The numeric bar options as `render` and the draw methods read them: the relative sizes resolved
 * to px by `Indicator.calculateRelativeSizes`, the fonts and colors resolved by
 * `Indicator.setTextOptions`, and the sizes, offset and fit measures set by `render`.
 */
type NumericBarRenderOptions = NumericBarOptions &
  ResolvedTextStyles & {
    titleSectionHeight: number;
    titleHorizontalMargin: number;
    numericMinWidth: number;
    valueSectionHeight: number;
    secSectionHeight: number;
    secBottomMargin: number;
    secDividerWidth: number;
    secTitleMinWidth: number;
    bracketWidth: number;
    width: number;
    height: number;
    maxWidth: number;
    maxHeight?: number;
    offsetY: number;
    fitValueMeasure: FitValueMeasure;
    fitTitleMeasure?: FitTitleMeasure;
    fitSecondaryMeasure?: FitSecondaryMeasure;
  };

/**
 * Returns a base size scaled by a relative size entry, rounded to the entry's decimals.
 *
 * @param value - Base size in px that the relative measure is scaled from.
 * @param measure - Relative-size entry: `value` is its ratio to the base size and `decimals` the
 *   number of decimals to keep.
 * @returns `value` multiplied by the ratio, in px. Despite the name, it is rounded to the nearest
 *   number (see {@link IndicatorHelper.floor}), not downwards.
 */
const getFloorValue = function (value: number, measure: Omit<RelativeSize, 'key'>): number {
  return $indicatorHelper.floor(value * measure.value, measure.decimals);
};

type RelativeSize = {
  key: string;
  value: number;
  decimals: number;
};
type MeasuresObject = Record<string, RelativeSize>;

/**
 * Returns measures object.
 *
 * @param measureKeys - Keys of the relative sizes needed to pick a base size.
 * @param relativeSizes - All relative-size entries from the chart options.
 * @returns The relative-size entries keyed by their `key`, one for each of `measureKeys` that has
 *   an entry. A key with no matching entry is left out.
 */
function getMeasuresObject(measureKeys: string[], relativeSizes: RelativeSize[]): MeasuresObject {
  const measures: MeasuresObject = {};

  measureKeys.forEach((key) => {
    relativeSizes.some(function (item) {
      if (item.key === key) {
        measures[key] = item;
        return true;
      }
      return false;
    });
  });

  return measures;
}

type BaseMeasureOptions = {
  maxWidth: number;
  maxHeight: number;
  showTitle: boolean;
  showSecondary: boolean;
  bracketThickness: number;
};

/**
 * Returns the biggest possible base measure from the given options.
 *
 * @param measures - Relative sizes needed for the fit check, keyed by name.
 * @param allPossibleSizes - Candidate base sizes, biggest first. Each `value` is the base height in
 *   px that the relative sizes scale from.
 * @param options - Container size in px, which optional sections are shown, and the bracket line
 *   thickness in px.
 * @returns The first candidate whose value, title and secondary sections, margins and brackets fit
 *   the container, with `maxWidth` / `maxHeight` set to the container size minus the margins;
 *   `null` when none fits.
 */
function getBiggestPossibleBaseMeasure(
  measures: MeasuresObject,
  allPossibleSizes: BaseMeasure[],
  options: BaseMeasureOptions,
): BaseMeasure | null {
  const { showTitle, showSecondary, maxHeight, maxWidth, bracketThickness } = options;

  for (let sizeIndex = 0; sizeIndex < allPossibleSizes.length; sizeIndex++) {
    const sizeItem = allPossibleSizes[sizeIndex];
    const height = sizeItem.value;

    const indicatorMargin = getFloorValue(height, measures.indicatorMargin);

    let neededHeight = height + indicatorMargin;

    if (showTitle) {
      const titleSectionHeight = getFloorValue(height, measures.titleSectionHeight);

      neededHeight += titleSectionHeight;
    }

    if (showSecondary) {
      const secSectionHeight = getFloorValue(height, measures.secSectionHeight);

      neededHeight += secSectionHeight;
    }

    if (neededHeight <= maxHeight) {
      const width = getFloorValue(height, measures.numericMinWidth);
      const horizontalMargins = indicatorMargin * 2;
      const neededWidth = width + bracketThickness * 2 + horizontalMargins;

      if (neededWidth <= maxWidth) {
        return {
          ...sizeItem,
          maxWidth: maxWidth - horizontalMargins,
          maxHeight: maxHeight - indicatorMargin,
        };
      }
    }
  }

  return null;
}

/**
 * Canvas renderer of the numeric bar indicator: the value on a filled bar, with the title above,
 * the secondary value below, and side brackets framing them.
 */
export class NumericBar {
  /**
   * Returns base measure data.
   *
   * @param data - Indicator data; its `showTitle` / `showSecondary` flags decide which sections
   *   need room.
   * @param options - Chart options, read as numeric bar options for the size candidates, relative
   *   sizes and bracket thickness.
   * @param container - Element whose client width and height, in px, bound the indicator.
   * @returns The biggest size that fits the container, or `null` when even the smallest does not
   *   fit, in which case the caller falls back to the ticker view.
   */
  getBaseMeasure(
    data: IndicatorLegacyChartDataOptions,
    options: LegacyIndicatorChartOptions,
    container: HTMLElement,
  ): BaseMeasure | null {
    const numericBarOptions = options as NumericBarOptions;
    const allPossibleSizes = 'sizes' in numericBarOptions ? numericBarOptions.sizes : [];
    const relativeSizes = numericBarOptions.relativeSizes;
    const measureKeys = numericBarOptions.measureKeys.concat();
    const maxWidth = Math.floor(container.clientWidth);
    const maxHeight = Math.floor(container.clientHeight);
    const measures: MeasuresObject = getMeasuresObject(measureKeys, relativeSizes);

    return getBiggestPossibleBaseMeasure(measures, allPossibleSizes, {
      maxWidth,
      maxHeight,
      showTitle: data.showTitle,
      showSecondary: data.showSecondary,
      bracketThickness: numericBarOptions.bracketThickness,
    });
  }

  /**
   * Renders indicator numeric bar widget.
   *
   * @param canvas - Canvas to draw on; it is resized to fit the content.
   * @param data - Indicator data: the texts, and which sections are shown.
   * @param options - Chart options with the relative sizes and fonts already resolved to px for
   *   `baseMeasure`. Mutated: the computed sizes, fit measures and draw offset are written to it.
   * @param baseMeasure - Size picked by `getBaseMeasure`; its `value` is the base height in px that
   *   all relative sizes scale from.
   */
  render(
    canvas: HTMLCanvasElement,
    data: IndicatorLegacyChartDataOptions,
    options: LegacyIndicatorChartOptions,
    baseMeasure: BaseMeasure,
  ) {
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('The indicator canvas has no 2D rendering context');
    }
    // `Indicator.render` resolved the relative sizes and text styles; the rest is set below
    const renderOptions = options as NumericBarRenderOptions;
    let canvasHeight;

    renderOptions.height = baseMeasure.value;
    // `getBaseMeasure` always sets it; NaN keeps the arithmetic a missing one gave
    renderOptions.maxWidth = baseMeasure.maxWidth ?? NaN;
    renderOptions.maxHeight = baseMeasure.maxHeight;
    renderOptions.offsetY = 0;

    canvasHeight = renderOptions.height;

    if (data.showTitle) {
      renderOptions.fitTitleMeasure = this.getFitTitleMeasure(ctx, data, renderOptions);
      canvasHeight += renderOptions.titleSectionHeight;
    }

    renderOptions.fitValueMeasure = this.getFitValueMeasure(ctx, data, renderOptions);

    if (data.showSecondary) {
      renderOptions.fitSecondaryMeasure = this.getFitSecondaryMeasure(ctx, data, renderOptions);
      canvasHeight += renderOptions.secSectionHeight;
    }

    const canvasWidth = this.getCanvasWidth(data, renderOptions);

    renderOptions.width = canvasWidth;
    renderOptions.height = canvasHeight;

    $indicatorHelper.setCanvasSizes(canvas, ctx, canvasWidth, canvasHeight);
    this.draw(ctx, data, renderOptions);
  }

  /**
   * Returns fit title measure data.
   *
   * @param ctx - Canvas context used to measure the text; its font is set to the title font.
   * @param data - Indicator data holding the title text.
   * @param options - Chart options with the resolved title font, and `maxWidth`, bracket width and
   *   title margin in px.
   * @returns The title, truncated with an ellipsis to fit, and its width in px including the
   *   brackets and side margins reserved around it.
   */
  getFitTitleMeasure(
    ctx: CanvasRenderingContext2D,
    data: IndicatorLegacyChartDataOptions,
    options: NumericBarRenderOptions,
  ): FitTitleMeasure {
    const titleReservedWidth = options.bracketWidth * 2 + options.titleHorizontalMargin * 2;
    const titleMaxWidth = options.maxWidth - titleReservedWidth;
    const { string, width } = $indicatorHelper.getFitStringMeasure(
      ctx,
      data.title.text,
      titleMaxWidth,
      options.titleFont,
    );

    return { string, width: width + titleReservedWidth, key: 'title' };
  }

  /**
   * Returns fit value measure data.
   *
   * @param ctx - Canvas context used to measure the text; its font is set to the value font.
   * @param data - Indicator data holding the formatted value text.
   * @param options - Chart options with the resolved value font, and `maxWidth` and bracket
   *   thickness in px.
   * @returns The value text, truncated with an ellipsis to fit, and its width in px including both
   *   bracket lines.
   */
  getFitValueMeasure(
    ctx: CanvasRenderingContext2D,
    data: IndicatorLegacyChartDataOptions,
    options: NumericBarRenderOptions,
  ): FitValueMeasure {
    const valueReservedWidth = options.bracketThickness * 2;
    const valueMaxWidth = options.maxWidth - valueReservedWidth;
    const { string, width } = $indicatorHelper.getFitStringMeasure(
      ctx,
      data.value.text,
      valueMaxWidth,
      options.valueFont,
    );

    return { string, width: width + valueReservedWidth, key: 'value' };
  }

  /**
   * Returns fit secondary measure data.
   *
   * @param ctx - Canvas context used to measure the texts; its font is left set to the secondary
   *   title font.
   * @param data - Indicator data holding the secondary value and secondary title texts.
   * @param options - Chart options with the resolved secondary fonts, and `maxWidth`, bracket
   *   width and section sizes in px.
   * @returns The secondary title and value, each truncated with an ellipsis to share one row, and
   *   their total width in px including the brackets and the gap between them. The value is fitted
   *   first and leaves at least `secTitleMinWidth` for the title.
   */
  getFitSecondaryMeasure(
    ctx: CanvasRenderingContext2D,
    data: IndicatorLegacyChartDataOptions,
    options: NumericBarRenderOptions,
  ): FitSecondaryMeasure {
    const secondaryReservedWidth = options.bracketWidth * 2 + options.secDividerWidth;
    const secondaryMaxWidth = options.maxWidth - secondaryReservedWidth;
    const secondaryValueMaxWidth = secondaryMaxWidth - options.secTitleMinWidth;
    const fitSecValueMeasure = $indicatorHelper.getFitStringMeasure(
      ctx,
      data.secondary.text,
      secondaryValueMaxWidth,
      options.secondaryValueFont,
    );
    const secondaryTitleMaxWidth = secondaryMaxWidth - fitSecValueMeasure.width;
    const fitSecTitleMeasure = $indicatorHelper.getFitStringMeasure(
      ctx,
      data.secondaryTitle.text,
      secondaryTitleMaxWidth,
      options.secondaryTitleFont,
    );

    return {
      width: fitSecTitleMeasure.width + fitSecValueMeasure.width + secondaryReservedWidth,
      titleString: fitSecTitleMeasure.string,
      valueString: fitSecValueMeasure.string,
      key: 'secondary',
    };
  }

  /**
   * Returns canvas width.
   *
   * @param data - Indicator data, compared with the fitted texts to detect truncation.
   * @param options - Chart options holding the fit measures computed by `render`, and `maxWidth`,
   *   `numericMinWidth` and bracket thickness in px.
   * @returns The canvas width in px: `maxWidth` when the widest section's text was truncated,
   *   otherwise that section's width, but at least the minimum value width plus both brackets.
   */
  getCanvasWidth(data: IndicatorLegacyChartDataOptions, options: NumericBarRenderOptions): number {
    let canvasWidth = options.numericMinWidth + options.bracketThickness * 2;
    const titleMeasure = options.fitTitleMeasure;
    const valueMeasure = options.fitValueMeasure;
    const isTitleMeasureActive = titleMeasure && titleMeasure.width > valueMeasure.width;
    const primaryMeasure = isTitleMeasureActive ? titleMeasure : valueMeasure;
    const secondaryMeasure = options.fitSecondaryMeasure;
    const isSecondaryMeasureActive =
      secondaryMeasure && secondaryMeasure.width > primaryMeasure.width;
    let useMaxWidth;

    const activeMeasure = isSecondaryMeasureActive ? secondaryMeasure : primaryMeasure;

    if (isSecondaryMeasureActive) {
      useMaxWidth =
        secondaryMeasure.titleString !== data.secondaryTitle.text ||
        secondaryMeasure.valueString !== data.secondary.text;
    } else {
      useMaxWidth = primaryMeasure.string !== (isTitleMeasureActive ? data.title : data.value).text;
    }

    if (useMaxWidth) {
      canvasWidth = options.maxWidth;
    } else if (activeMeasure.width > canvasWidth) {
      canvasWidth = activeMeasure.width;
    }

    return canvasWidth;
  }

  /**
   * Draws indicator numeric bar widget.
   *
   * @param ctx - Canvas context to draw on, already sized by `render`.
   * @param data - Indicator data: which sections are shown.
   * @param options - Chart options with the sizes, fonts, colors and fit measures resolved by
   *   `render`. Mutated: `offsetY` moves down as sections are drawn.
   */
  draw(
    ctx: CanvasRenderingContext2D,
    data: IndicatorLegacyChartDataOptions,
    options: NumericBarRenderOptions,
  ) {
    this.clearCanvas(ctx, options);

    if (data.showTitle) {
      this.drawTitle(ctx, options);
    }

    this.drawValue(ctx, data, options);

    if (data.showSecondary) {
      this.drawSecondary(ctx, options);
    }

    if (data.showTitle || data.showSecondary) {
      this.drawBrackets(ctx, data, options);
    }
  }

  /**
   * Clears the canvas.
   *
   * @param ctx - Canvas context to fill.
   * @param options - Chart options holding the background color and the canvas `width` / `height`
   *   in px.
   */
  clearCanvas(ctx: CanvasRenderingContext2D, options: NumericBarRenderOptions) {
    ctx.fillStyle = options.backgroundColor;
    ctx.fillRect(0, 0, options.width, options.height);
  }

  /**
   * Draws the title section.
   *
   * @param ctx - Canvas context to draw on.
   * @param options - Chart options with the title font and color, the fitted title text, and the
   *   title section height in px. Mutated: `offsetY` is moved down past the title section.
   */
  drawTitle(ctx: CanvasRenderingContext2D, options: NumericBarRenderOptions) {
    const { fitTitleMeasure } = options;
    if (!fitTitleMeasure) {
      throw new Error('The indicator title is drawn before it is measured');
    }
    ctx.font = options.titleFont;
    ctx.fillStyle = options.titleColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(fitTitleMeasure.string, options.width / 2, options.titleSectionHeight / 2);

    options.offsetY += options.titleSectionHeight;
  }

  /**
   * Draws the value section.
   *
   * @param ctx - Canvas context to draw on.
   * @param data - Indicator data; not read here.
   * @param options - Chart options with the value font, the bar color `valueColor` (the text itself
   *   is always white), the fitted value text, and the `offsetY` where the section starts, in px.
   */
  drawValue(
    ctx: CanvasRenderingContext2D,
    data: IndicatorLegacyChartDataOptions,
    options: NumericBarRenderOptions,
  ) {
    const y = options.offsetY;

    // a missing color is ignored by the canvas, so the fill style is left as it was
    if (options.valueColor !== undefined) {
      ctx.fillStyle = options.valueColor;
    }
    ctx.fillRect(1, y, options.width - options.bracketThickness * 2, options.valueSectionHeight);
    ctx.font = options.valueFont;
    ctx.fillStyle = 'white';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      options.fitValueMeasure.string,
      options.width / 2,
      y + options.valueSectionHeight / 2,
    );
  }

  /**
   * Draws the secondary section.
   *
   * @param ctx - Canvas context to draw on.
   * @param options - Chart options with the secondary fonts and colors, the fitted secondary texts,
   *   and the canvas size, bracket width and bottom margin in px.
   */
  drawSecondary(ctx: CanvasRenderingContext2D, options: NumericBarRenderOptions) {
    const { fitSecondaryMeasure } = options;
    if (!fitSecondaryMeasure) {
      throw new Error('The indicator secondary section is drawn before it is measured');
    }
    const y = options.height - options.secBottomMargin;

    ctx.font = options.secondaryTitleFont;
    ctx.fillStyle = options.secondaryTitleColor;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText(fitSecondaryMeasure.titleString, options.bracketWidth, y);

    ctx.font = options.secondaryValueFont;
    ctx.fillStyle = options.secondaryValueColor;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText(fitSecondaryMeasure.valueString, options.width - options.bracketWidth, y);
  }

  /**
   * Draws the left and right brackets.
   *
   * @param ctx - Canvas context to draw on.
   * @param data - Indicator data: each bracket gets a top tick when the title is shown and a bottom
   *   tick when the secondary value is shown.
   * @param options - Chart options with the bracket color, and the bracket width and canvas size in
   *   px.
   */
  drawBrackets(
    ctx: CanvasRenderingContext2D,
    data: IndicatorLegacyChartDataOptions,
    options: NumericBarRenderOptions,
  ) {
    ctx.strokeStyle = options.bracketColor;
    ctx.beginPath();

    if (data.showTitle) {
      ctx.moveTo(options.bracketWidth + 0.5, 0.5);
      ctx.lineTo(0.5, 0.5);
    } else {
      ctx.moveTo(0.5, 0.5);
    }

    ctx.lineTo(0.5, options.height - 0.5);

    if (data.showSecondary) {
      ctx.lineTo(options.bracketWidth + 0.5, options.height - 0.5);
    }

    ctx.stroke();

    if (data.showTitle) {
      ctx.moveTo(options.width - (options.bracketWidth + 0.5), 0.5);
      ctx.lineTo(options.width - 0.5, 0.5);
    } else {
      ctx.moveTo(options.width - 0.5, 0.5);
    }

    ctx.lineTo(options.width - 0.5, options.height - 0.5);

    if (data.showSecondary) {
      ctx.lineTo(options.width - (options.bracketWidth + 0.5), options.height - 0.5);
    }

    ctx.stroke();
    ctx.closePath();
  }
}
