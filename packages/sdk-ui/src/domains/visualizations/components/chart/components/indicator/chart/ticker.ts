/* eslint-disable max-depth */
import type { IndicatorLegacyChartDataOptions } from '../indicator-legacy-chart-data-options.js';
import type { ResolvedTextStyles, TickerOptions } from '../types.js';
import { IndicatorHelper } from './indicator-helper.js';

const $indicatorHelper = new IndicatorHelper();

type FitStringMeasure = {
  string: string;
  width: number;
};

/**
 * The ticker options as the draw methods read them: the fonts and colors resolved by
 * `Indicator.setTextOptions`, and the offset, width and fit text measures set by `render`.
 */
type TickerDrawOptions = TickerOptions &
  ResolvedTextStyles & {
    offsetX: number;
    width: number;
    fitValueMeasure: FitStringMeasure;
  };

/**
 * Canvas renderer of the ticker indicator: a single row of title, value and secondary text, with a
 * progress bar in front for a gauge. Used when the other indicator types do not fit the container
 * or when the ticker view is forced.
 */
export class Ticker {
  /**
   * Renders indicator ticker widget.
   *
   * Mutates its inputs: it appends `:` to `data.title.text` and `data.secondaryTitle.text`, and
   * stores the fit text measures, offset and canvas width on `options`.
   *
   * @param canvas - The canvas to size and draw on.
   * @param data - The indicator data: texts, values, min / max and section flags.
   * @param options - The ticker chart options with the fonts, paddings and bar sizes in px.
   * @param container - The element the indicator is rendered in; its client width, minus the
   *   horizontal margins, is the space available.
   */
  render(
    canvas: HTMLCanvasElement,
    data: IndicatorLegacyChartDataOptions,
    options: TickerOptions,
    container: HTMLElement,
  ) {
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('The indicator canvas has no 2D rendering context');
    }
    // `Indicator.setTextOptions` sets the fonts before a render; an empty font is ignored by the
    // canvas, as a missing one was
    const valueFont = options.valueFont ?? '';
    const titleFont = options.titleFont ?? '';
    const secondaryValueFont = options.secondaryValueFont ?? '';
    const secondaryTitleFont = options.secondaryTitleFont ?? '';
    const maxWidth = Math.floor(container.clientWidth) - options.horizontalMargin * 2;
    const sectionMinWidth = options.sectionMinWidth;
    let canvasWidth = 0;
    let titleMinWidth = 0;
    let secTitleMinWidth = 0;
    let secValueMinWidth = 0;
    let titleWidth = 0;
    let valueWidth = 0;
    let secTitleWidth = 0;
    let secValueWidth = 0;
    let neededWidth;

    ctx.font = valueFont;

    neededWidth = $indicatorHelper.getStringWidth(ctx, data.value.text);
    options.offsetX = 0;
    data.title.text += ':';

    if (data.secondaryTitle) {
      data.secondaryTitle.text += ':';
    }

    if (data.showTitle) {
      ctx.font = titleFont;

      valueWidth = $indicatorHelper.getStringWidth(ctx, data.value.text);
      titleWidth = $indicatorHelper.getStringWidth(ctx, data.title.text);
      titleMinWidth = titleWidth < sectionMinWidth ? titleWidth : sectionMinWidth;
      neededWidth += titleMinWidth + options.textPadding;
    }

    if (data.showSecondary) {
      ctx.font = secondaryValueFont;

      secValueWidth = $indicatorHelper.getStringWidth(ctx, data.secondary.text);

      secValueMinWidth = secValueWidth < sectionMinWidth ? secValueWidth : sectionMinWidth;
      neededWidth += secValueMinWidth;

      ctx.font = secondaryTitleFont;

      secTitleWidth = $indicatorHelper.getStringWidth(ctx, data.secondaryTitle.text);
      secTitleMinWidth = secTitleWidth < sectionMinWidth ? secTitleWidth : sectionMinWidth;
      neededWidth +=
        secTitleMinWidth +
        options.horizontalPadding * 2 +
        options.dividerWidth +
        options.textPadding;
    }

    if (data.type === 'gauge') {
      const barAdditionalSpace = options.horizontalPadding * 2 + options.dividerWidth;
      if (options.forceTickerView) {
        const valuesWidth =
          valueWidth +
          titleWidth +
          secTitleWidth +
          secValueWidth +
          options.textPadding * 4 +
          barAdditionalSpace;
        const responsiveBarWidth = maxWidth - barAdditionalSpace - valuesWidth;
        options.barWidth = Math.max(responsiveBarWidth, options.barWidth);
      }

      const tickerBarWidth = options.barWidth + barAdditionalSpace;

      neededWidth += tickerBarWidth;
      options.showTickerBar = neededWidth <= maxWidth || true;
      canvasWidth += options.showTickerBar ? tickerBarWidth : 0;
    }

    canvasWidth += data.showTitle ? options.textPadding : 0;
    canvasWidth += data.showSecondary
      ? options.horizontalPadding * 2 + options.dividerWidth + options.textPadding
      : 0;
    const valueMaxWidth =
      maxWidth - canvasWidth - titleMinWidth - secTitleMinWidth - secValueMinWidth;
    const fitValueMeasure = $indicatorHelper.getFitStringMeasure(
      ctx,
      data.value.text,
      valueMaxWidth,
      valueFont,
    );
    options.fitValueMeasure = fitValueMeasure;
    canvasWidth += fitValueMeasure.width;

    if (data.showSecondary) {
      const secValueMaxWidth = maxWidth - canvasWidth - titleMinWidth - secTitleMinWidth;
      let secTitleMaxWidth;

      const fitSecValueMeasure = $indicatorHelper.getFitStringMeasure(
        ctx,
        data.secondary.text,
        secValueMaxWidth,
        secondaryValueFont,
      );
      options.fitSecValueMeasure = fitSecValueMeasure;
      canvasWidth += fitSecValueMeasure.width;
      const freeWidth = maxWidth - canvasWidth;
      const freeWidthHalf = freeWidth / 2;

      if (data.showTitle) {
        if (titleWidth + secTitleWidth > freeWidth) {
          if (titleWidth > freeWidthHalf && secTitleWidth > freeWidthHalf) {
            secTitleMaxWidth = freeWidthHalf;
          } else if (secTitleWidth > freeWidthHalf && titleWidth <= freeWidthHalf) {
            secTitleMaxWidth = freeWidth - titleWidth;
          } else {
            secTitleMaxWidth = secTitleWidth;
          }
        } else {
          secTitleMaxWidth = secTitleWidth;
        }
      } else {
        secTitleMaxWidth = freeWidth;
      }

      const fitSecTitleMeasure = $indicatorHelper.getFitStringMeasure(
        ctx,
        data.secondaryTitle.text,
        secTitleMaxWidth,
        secondaryTitleFont,
      );
      options.fitSecTitleMeasure = fitSecTitleMeasure;
      canvasWidth += fitSecTitleMeasure.width;
    }

    if (data.showTitle) {
      const titleMaxWidth = maxWidth - canvasWidth;

      const fitTitleMeasure = $indicatorHelper.getFitStringMeasure(
        ctx,
        data.title.text,
        titleMaxWidth,
        titleFont,
      );
      options.fitTitleMeasure = fitTitleMeasure;
      canvasWidth += fitTitleMeasure.width;
    }

    options.width = canvasWidth;

    $indicatorHelper.setCanvasSizes(canvas, ctx, canvasWidth, options.height);
    // the fonts and colors are set by `Indicator.setTextOptions`, the rest above
    this.draw(ctx, data, options as TickerDrawOptions);
  }

  /**
   * Draws indicator ticker widget.
   *
   * @param ctx - The canvas context to draw on.
   * @param data - The indicator data: type, value, min / max and section flags.
   * @param options - The ticker chart options with the fit text measures set by `render`.
   */
  draw(
    ctx: CanvasRenderingContext2D,
    data: IndicatorLegacyChartDataOptions,
    options: TickerDrawOptions,
  ) {
    this.clearCanvas(ctx, options);

    if (data.type === 'gauge' && options.showTickerBar) {
      this.drawTickerBar(ctx, data, options);
      this.drawDivider(ctx, options);
    }

    ctx.textBaseline = 'middle';

    if (data.showTitle) {
      this.drawTitle(ctx, options);
    }

    this.drawValue(ctx, data, options);

    if (data.showSecondary) {
      this.drawDivider(ctx, options);
      this.drawSecondary(ctx, options);
    }
  }

  /**
   * Clears the canvas.
   *
   * @param ctx - The canvas context to clear.
   * @param options - The ticker chart options with the background color and canvas size in px.
   */
  clearCanvas(ctx: CanvasRenderingContext2D, options: TickerDrawOptions) {
    ctx.fillStyle = options.backgroundColor;
    ctx.fillRect(0, 0, options.width, options.height);
  }

  /**
   * Draws the ticker bar section.
   *
   * The filled part of the bar is opaque and the rest uses `barOpacity`; a handle marks the value.
   * Moves `options.offsetX` right by the bar width.
   *
   * @param ctx - The canvas context to draw on.
   * @param data - The indicator data with the value, min and max.
   * @param options - The ticker chart options with the bar and handle sizes in px and colors.
   */
  drawTickerBar(
    ctx: CanvasRenderingContext2D,
    data: IndicatorLegacyChartDataOptions,
    options: TickerDrawOptions,
  ) {
    const min = +data.min.data;
    const max = +data.max.data;
    const value = +(data.value?.data || 0);
    const y = Math.round((options.height - options.barHeight) / 2);
    let markerX;

    // a missing color is ignored by the canvas, so the fill style is left as it was
    if (options.valueColor !== undefined) {
      ctx.fillStyle = options.valueColor;
    }

    if (value <= min) {
      ctx.globalAlpha = options.barOpacity;
      ctx.fillRect(options.offsetX, y, options.barWidth, options.barHeight);

      markerX = 0;
    } else if (value >= max) {
      ctx.fillRect(options.offsetX, y, options.barWidth, options.barHeight);

      markerX = options.barWidth - options.tickerBarWidth;
    } else {
      const percent = (value - Math.abs(min)) / (max - min);
      const activeBarWidth = options.barWidth * percent;

      ctx.fillRect(options.offsetX, y, activeBarWidth, options.barHeight);
      ctx.globalAlpha = options.barOpacity;
      ctx.fillRect(
        options.offsetX + activeBarWidth,
        y,
        options.barWidth - activeBarWidth,
        options.barHeight,
      );

      if (activeBarWidth > options.barWidth - options.tickerBarWidth) {
        markerX = options.barWidth - options.tickerBarWidth;
      } else if (activeBarWidth < options.tickerBarWidth) {
        markerX = 0;
      } else {
        markerX = activeBarWidth - 1;
      }
    }

    ctx.globalAlpha = 1;
    ctx.fillStyle = options.barHandleColor;
    ctx.fillRect(
      options.offsetX + markerX,
      Math.round((options.height - options.tickerBarHeight) / 2),
      options.tickerBarWidth,
      options.tickerBarHeight,
    );

    options.offsetX += options.barWidth;
  }

  /**
   * Draws the divider.
   *
   * Moves `options.offsetX` right by the divider width and its padding on both sides.
   *
   * @param ctx - The canvas context to draw on.
   * @param options - The ticker chart options with the divider color, size and padding in px.
   */
  drawDivider(ctx: CanvasRenderingContext2D, options: TickerDrawOptions) {
    ctx.fillStyle = options.dividerColor;
    ctx.fillRect(
      options.offsetX + options.horizontalPadding,
      Math.round((options.height - options.dividerHeight) / 2),
      options.dividerWidth,
      options.dividerHeight,
    );

    options.offsetX += options.horizontalPadding * 2 + options.dividerWidth;
  }

  /**
   * Draws the title section.
   *
   * Moves `options.offsetX` right by the title width and the text padding.
   *
   * @param ctx - The canvas context to draw on.
   * @param options - The ticker chart options with the title font, color and fit title measure.
   */
  drawTitle(ctx: CanvasRenderingContext2D, options: TickerDrawOptions) {
    const { fitTitleMeasure } = options;
    if (!fitTitleMeasure) {
      throw new Error('The ticker title is drawn before it is measured');
    }
    ctx.font = options.titleFont;
    ctx.fillStyle = options.titleColor;
    ctx.fillText(fitTitleMeasure.string, options.offsetX, Math.floor(options.height / 2));

    options.offsetX += fitTitleMeasure.width + options.textPadding;
  }

  /**
   * Draws the value section.
   *
   * Moves `options.offsetX` right by the value width.
   *
   * @param ctx - The canvas context to draw on.
   * @param data - The indicator data; its value color is used when the options set none.
   * @param options - The ticker chart options with the value font, color and fit value measure.
   */
  drawValue(
    ctx: CanvasRenderingContext2D,
    data: IndicatorLegacyChartDataOptions,
    options: TickerDrawOptions,
  ) {
    ctx.font = options.valueFont;
    ctx.fillStyle = options.valueColor || data.color;
    ctx.fillText(options.fitValueMeasure.string, options.offsetX, Math.floor(options.height / 2));

    options.offsetX += options.fitValueMeasure.width;
  }

  /**
   * Draws the secondary section.
   *
   * @param ctx - The canvas context to draw on.
   * @param options - The ticker chart options with the secondary fonts, colors and fit measures.
   */
  drawSecondary(ctx: CanvasRenderingContext2D, options: TickerDrawOptions) {
    const { fitSecTitleMeasure, fitSecValueMeasure } = options;
    if (!fitSecTitleMeasure || !fitSecValueMeasure) {
      throw new Error('The ticker secondary section is drawn before it is measured');
    }
    ctx.font = options.secondaryTitleFont;
    ctx.fillStyle = options.secondaryTitleColor;
    ctx.fillText(fitSecTitleMeasure.string, options.offsetX, Math.floor(options.height / 2));

    options.offsetX += fitSecTitleMeasure.width + options.textPadding;

    ctx.font = options.secondaryValueFont;
    ctx.fillStyle = options.secondaryValueColor;
    ctx.fillText(fitSecValueMeasure.string, options.offsetX, Math.floor(options.height / 2));
  }
}
