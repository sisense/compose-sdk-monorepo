import type { IndicatorLegacyChartDataOptions } from '../indicator-legacy-chart-data-options.js';
import type {
  BaseMeasure,
  FitSecondaryMeasure,
  FitTitleMeasure,
  FitValueMeasure,
  LegacyIndicatorChartOptions,
  NumericSimpleOptions,
  ResolvedTextStyles,
} from '../types.js';
import { IndicatorHelper } from './indicator-helper.js';

const $indicatorHelper = new IndicatorHelper();

/**
 * The numeric simple options as `render` and the draw methods read them: the relative sizes
 * resolved to px by `Indicator.calculateRelativeSizes`, the fonts and colors resolved by
 * `Indicator.setTextOptions`, and the sizes and fit measures set by `render`.
 */
type NumericSimpleRenderOptions = NumericSimpleOptions &
  ResolvedTextStyles & {
    titleSectionHeight: number;
    titleSectionMarginTop: number;
    titleSectionMinWidth: number;
    valueSectionHeight: number;
    valueSectionMarginRight: number;
    valueSectionMarginBottom: number;
    secSectionHeight: number;
    secSectionMarginTop: number;
    secDividerWidth: number;
    secTitleMinWidth: number;
    width: number;
    height: number;
    maxWidth: number;
    maxHeight?: number;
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
  skin: 'horizontal' | 'vertical';
  borderWidth: number;
};

/**
 * Returns the biggest possible base measure from the given options.
 *
 * @param measures - Relative sizes needed for the fit check, keyed by name.
 * @param allPossibleSizes - Candidate base sizes, biggest first. Each `value` is the base height in
 *   px that the relative sizes scale from.
 * @param options - Container size in px, which optional sections are shown, the skin (the title
 *   takes its own row only in the vertical skin), and the divider border width in px.
 * @returns The first candidate whose value, title and secondary sections and margins fit the
 *   container, with `maxWidth` / `maxHeight` set to the container size minus the margins; `null`
 *   when none fits.
 */
function getBiggestPossibleBaseMeasure(
  measures: MeasuresObject,
  allPossibleSizes: BaseMeasure[],
  options: BaseMeasureOptions,
): BaseMeasure | null {
  const { showTitle, showSecondary, skin, maxHeight, maxWidth, borderWidth } = options;

  for (let sizeIndex = 0; sizeIndex < allPossibleSizes.length; sizeIndex++) {
    const sizeItem = allPossibleSizes[sizeIndex];
    const height = sizeItem.value;
    const bottomMargin = getFloorValue(height, measures.valueSectionMarginBottom);
    const indicatorVerticalMargin = getFloorValue(height, measures.indicatorVerticalMargin);
    const verticalMargins = indicatorVerticalMargin * 2;
    let neededHeight = height + bottomMargin + verticalMargins;

    if (showTitle && skin === 'vertical') {
      const titleSectionHeight = getFloorValue(height, measures.titleSectionHeight);
      neededHeight += titleSectionHeight;
    }

    if (showSecondary) {
      const secSectionHeight = getFloorValue(height, measures.secSectionHeight);
      const topMargin = getFloorValue(height, measures.secSectionMarginTop);
      neededHeight += secSectionHeight + topMargin + (borderWidth || 0);
    }

    if (neededHeight <= maxHeight) {
      const width = getFloorValue(height, measures.numericMinWidth);
      const indicatorHorizontalMargin = getFloorValue(height, measures.indicatorHorizontalMargin);
      const horizontalMargins = indicatorHorizontalMargin * 2;
      const neededWidth = width + horizontalMargins;

      if (neededWidth <= maxWidth) {
        return {
          ...sizeItem,
          maxWidth: maxWidth - horizontalMargins,
          maxHeight: maxHeight - verticalMargins,
        };
      }
    }
  }

  return null;
}

/**
 * Canvas renderer of the numeric simple indicator: the value as large text, with the title above
 * it (vertical skin) or beside it (horizontal skin), and the secondary value below a divider line.
 */
export class NumericSimple {
  /**
   * Returns base measure data.
   *
   * @param data - Indicator data; its `showTitle` / `showSecondary` flags and `skin` decide which
   *   sections need room.
   * @param options - Chart options, read as numeric simple options for the size candidates,
   *   relative sizes and border width.
   * @param container - Element whose client width and height, in px, bound the indicator.
   * @returns The biggest size that fits the container, or `null` when even the smallest does not
   *   fit, in which case the caller falls back to the ticker view.
   */
  getBaseMeasure(
    data: IndicatorLegacyChartDataOptions,
    options: LegacyIndicatorChartOptions,
    container: HTMLElement,
  ): BaseMeasure | null {
    const numericSimpleOptions = options as NumericSimpleOptions;
    const allPossibleSizes = 'sizes' in numericSimpleOptions ? numericSimpleOptions.sizes : [];
    const relativeSizes = numericSimpleOptions.relativeSizes;
    const measureKeys = numericSimpleOptions.measureKeys.concat();
    const maxWidth = Math.floor(container.clientWidth);
    const maxHeight = Math.floor(container.clientHeight);
    const measures: MeasuresObject = getMeasuresObject(measureKeys, relativeSizes);

    return getBiggestPossibleBaseMeasure(measures, allPossibleSizes, {
      maxWidth,
      maxHeight,
      showTitle: data.showTitle,
      showSecondary: data.showSecondary,
      skin: data.skin as 'horizontal' | 'vertical',
      borderWidth: 'borderWidth' in numericSimpleOptions ? numericSimpleOptions.borderWidth : 0,
    });
  }

  /**
   * Renders indicator numeric simple widget.
   *
   * @param canvas - Canvas to draw on; it is resized to fit the content.
   * @param data - Indicator data: the texts, the skin, and which sections are shown.
   * @param options - Chart options with the relative sizes and fonts already resolved to px for
   *   `baseMeasure`. Mutated: the computed sizes and fit measures are written to it.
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
    const renderOptions = options as NumericSimpleRenderOptions;
    let canvasHeight;

    renderOptions.height = baseMeasure.value;
    // `getBaseMeasure` always sets it; NaN keeps the arithmetic a missing one gave
    renderOptions.maxWidth = baseMeasure.maxWidth ?? NaN;
    renderOptions.maxHeight = baseMeasure.maxHeight;

    canvasHeight = renderOptions.height;

    renderOptions.fitValueMeasure = this.getFitValueMeasure(ctx, data, renderOptions);

    if (data.showTitle) {
      renderOptions.fitTitleMeasure = this.getFitTitleMeasure(ctx, data, renderOptions);
      canvasHeight += data.skin === 'vertical' ? renderOptions.titleSectionHeight : 0;
    }

    if (data.showSecondary) {
      renderOptions.fitSecondaryMeasure = this.getFitSecondaryMeasure(ctx, data, renderOptions);
      canvasHeight +=
        renderOptions.valueSectionMarginBottom +
        renderOptions.secSectionHeight +
        renderOptions.secSectionMarginTop +
        renderOptions.borderWidth;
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
   * @param data - Indicator data holding the title text and the skin.
   * @param options - Chart options with the resolved title font and sizes in px. In the horizontal
   *   skin it must already hold `fitValueMeasure`, because the title shares the row with the value.
   * @returns The title, truncated with an ellipsis to fit, and its width in px (plus the gap after
   *   the value in the horizontal skin); `undefined` in the horizontal skin when the width left for
   *   the title plus `titleSectionMinWidth` is not positive.
   */
  getFitTitleMeasure(
    ctx: CanvasRenderingContext2D,
    data: IndicatorLegacyChartDataOptions,
    options: NumericSimpleRenderOptions,
  ): FitTitleMeasure | undefined {
    const isHorizontal = data.skin === 'horizontal';
    const titleMaxWidth =
      options.maxWidth -
      (isHorizontal ? options.fitValueMeasure.width + options.valueSectionMarginRight : 0);

    if (isHorizontal && titleMaxWidth + options.titleSectionMinWidth <= 0) {
      return;
    }

    const { string, width } = $indicatorHelper.getFitStringMeasure(
      ctx,
      data.title.text,
      titleMaxWidth,
      options.titleFont,
    );

    return {
      string,
      width: width + (isHorizontal ? options.valueSectionMarginRight : 0),
      key: 'title',
    };
  }

  /**
   * Returns fit value measure data.
   *
   * @param ctx - Canvas context used to measure the text; its font is set to the value font.
   * @param data - Indicator data holding the formatted value text.
   * @param options - Chart options with the resolved value font and `maxWidth` in px.
   * @returns The value text, truncated with an ellipsis to fit, and its width in px.
   */
  getFitValueMeasure(
    ctx: CanvasRenderingContext2D,
    data: IndicatorLegacyChartDataOptions,
    options: NumericSimpleRenderOptions,
  ): FitValueMeasure {
    const { string, width } = $indicatorHelper.getFitStringMeasure(
      ctx,
      data.value.text,
      options.maxWidth,
      options.valueFont,
    );

    return { string, width, key: 'value' };
  }

  /**
   * Returns fit secondary measure data.
   *
   * @param ctx - Canvas context used to measure the texts; its font is left set to the secondary
   *   title font.
   * @param data - Indicator data holding the secondary value and secondary title texts.
   * @param options - Chart options with the resolved secondary fonts, and `maxWidth` and section
   *   sizes in px.
   * @returns The secondary title and value, each truncated with an ellipsis to share one row, and
   *   their total width in px including the gap between them. The value is fitted first and leaves
   *   at least `secTitleMinWidth` for the title.
   */
  getFitSecondaryMeasure(
    ctx: CanvasRenderingContext2D,
    data: IndicatorLegacyChartDataOptions,
    options: NumericSimpleRenderOptions,
  ): FitSecondaryMeasure {
    const secondaryReservedWidth = options.secDividerWidth;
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
   * @param data - Indicator data: the skin, and the texts compared with the fitted ones to detect
   *   truncation.
   * @param options - Chart options holding the fit measures computed by `render`, the
   *   `fitMeasures` list of which measure to compare with which text, and `maxWidth` in px.
   * @returns The canvas width in px: `maxWidth` when any text was truncated; otherwise the widest
   *   section in the vertical skin, or the value and title row (widened to the secondary section
   *   if that is wider) in the horizontal skin.
   */
  getCanvasWidth(
    data: IndicatorLegacyChartDataOptions,
    options: NumericSimpleRenderOptions,
  ): number {
    let canvasWidth;
    const titleMeasure = options.fitTitleMeasure;
    const valueMeasure = options.fitValueMeasure;
    const secondaryMeasure = options.fitSecondaryMeasure;
    const optionsByKey: Record<string, unknown> = options;
    const useMaxWidth = options.fitMeasures.some((item) => {
      const measure = optionsByKey[item.key];
      const dataObj = data[item.dataKey];

      return !!(
        measure &&
        dataObj &&
        // `fitMeasures` names the measure's field only as a string, so it is read by that name
        (measure as Record<string, unknown>)[item.prop] !== dataObj.text
      );
    });

    if (useMaxWidth) {
      return options.maxWidth;
    }

    if (data.skin === 'vertical') {
      const isTitleMeasureActive = titleMeasure && titleMeasure.width > valueMeasure.width;
      let activeMeasure: { width: number } = isTitleMeasureActive ? titleMeasure : valueMeasure;
      const isSecondaryMeasureActive =
        secondaryMeasure && secondaryMeasure.width > activeMeasure.width;

      activeMeasure = isSecondaryMeasureActive ? secondaryMeasure : activeMeasure;
      canvasWidth = activeMeasure.width;
    } else {
      canvasWidth = valueMeasure.width;

      if (titleMeasure) {
        canvasWidth += titleMeasure.width;
      }

      if (secondaryMeasure && secondaryMeasure.width > canvasWidth) {
        canvasWidth = secondaryMeasure.width;
      }
    }

    return canvasWidth;
  }

  /**
   * Draws the numeric simple indicator.
   *
   * @param ctx - Canvas context to draw on, already sized by `render`.
   * @param data - Indicator data: the skin, and which sections are shown.
   * @param options - Chart options with the sizes, fonts, colors and fit measures resolved by
   *   `render`.
   */
  draw(
    ctx: CanvasRenderingContext2D,
    data: IndicatorLegacyChartDataOptions,
    options: NumericSimpleRenderOptions,
  ) {
    this.clearCanvas(ctx, options);
    this.drawValue(ctx, data, options);

    if (data.showTitle) {
      this.drawTitle(ctx, data, options);
    }

    if (data.showSecondary) {
      this.drawSecondary(ctx, options);
    }
  }

  /**
   * Clears the canvas.
   *
   * @param ctx - Canvas context to fill.
   * @param options - Chart options holding the background color and the canvas `width` / `height`
   *   in px.
   */
  clearCanvas(ctx: CanvasRenderingContext2D, options: NumericSimpleRenderOptions) {
    ctx.fillStyle = options.backgroundColor;
    ctx.fillRect(0, 0, options.width, options.height);
  }

  /**
   * Draws the title section.
   *
   * @param ctx - Canvas context to draw on.
   * @param data - Indicator data: the skin, and the value text. In the horizontal skin the title is
   *   skipped when the value was truncated.
   * @param options - Chart options with the title font and color, the fitted title and value
   *   measures, and the section sizes in px. Nothing is drawn when `fitTitleMeasure` is missing.
   */
  drawTitle(
    ctx: CanvasRenderingContext2D,
    data: IndicatorLegacyChartDataOptions,
    options: NumericSimpleRenderOptions,
  ) {
    if (
      !options.fitTitleMeasure ||
      (data.skin === 'horizontal' && options.fitValueMeasure.string !== data.value.text)
    ) {
      return;
    }

    ctx.font = options.titleFont;
    ctx.fillStyle = options.titleColor;

    if (data.skin === 'vertical') {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        options.fitTitleMeasure.string,
        options.width / 2,
        options.titleSectionHeight / 2,
      );
    } else {
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(
        options.fitTitleMeasure.string,
        options.fitValueMeasure.width + options.valueSectionMarginRight,
        options.titleSectionMarginTop,
      );
    }
  }

  /**
   * Draws the value section.
   *
   * @param ctx - Canvas context to draw on.
   * @param data - Indicator data: the skin, whether the title is shown, and `color`, used when
   *   `options.valueColor` is not set.
   * @param options - Chart options with the value font, the fitted value text, and the section
   *   sizes in px.
   */
  drawValue(
    ctx: CanvasRenderingContext2D,
    data: IndicatorLegacyChartDataOptions,
    options: NumericSimpleRenderOptions,
  ) {
    const isVertical = data.skin === 'vertical';

    ctx.fillStyle = options.valueColor || data.color;
    ctx.font = options.valueFont;
    ctx.textAlign = isVertical ? 'center' : 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      options.fitValueMeasure.string,
      isVertical ? options.width / 2 : 0,
      (data.showTitle && isVertical ? options.titleSectionHeight : 0) +
        options.valueSectionHeight / 2,
    );
  }

  /**
   * Draws the secondary section.
   *
   * @param ctx - Canvas context to draw on.
   * @param options - Chart options with the secondary fonts and colors, the fitted secondary texts,
   *   the divider color and width, and the canvas and section sizes in px. A divider line is drawn
   *   above the section.
   */
  drawSecondary(ctx: CanvasRenderingContext2D, options: NumericSimpleRenderOptions) {
    const { fitSecondaryMeasure } = options;
    if (!fitSecondaryMeasure) {
      throw new Error('The indicator secondary section is drawn before it is measured');
    }
    let y = options.height - options.secSectionHeight / 2;

    ctx.font = options.secondaryTitleFont;
    ctx.fillStyle = options.secondaryTitleColor;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(fitSecondaryMeasure.titleString, 0, y);

    ctx.font = options.secondaryValueFont;
    ctx.fillStyle = options.secondaryValueColor;
    ctx.textAlign = 'right';
    ctx.fillText(fitSecondaryMeasure.valueString, options.width, y);

    ctx.strokeStyle = options.borderColor;
    ctx.beginPath();

    y =
      options.height - options.secSectionHeight - options.secSectionMarginTop - options.borderWidth;

    ctx.moveTo(0, y);
    ctx.lineTo(options.width, y);
    ctx.stroke();
  }
}
