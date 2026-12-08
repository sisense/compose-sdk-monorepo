/**
 * Shared measuring and canvas helpers for the legacy indicator renderers.
 */
export class IndicatorHelper {
  /**
   * Converts degrees to radians.
   *
   * @param angle - Angle in degrees.
   * @returns The same angle in radians.
   */
  degToRad(angle: number): number {
    return (angle * Math.PI) / 180;
  }

  /**
   * Returns fit string measure.
   *
   * @param ctx - Canvas context used to measure the text. Its font is set to `font` and left so.
   * @param string - Text to fit.
   * @param maxWidth - Width in px the text must fit in.
   * @param font - CSS font to measure the text with.
   * @returns The text as is when it fits; otherwise the longest prefix that fits followed by an
   *   ellipsis, or the ellipsis alone when even that does not fit (its width may then exceed
   *   `maxWidth`). `width` is the width of the returned string in px.
   */
  getFitStringMeasure(
    ctx: CanvasRenderingContext2D,
    string: string,
    maxWidth: number,
    font: string,
  ) {
    ctx.font = font;

    let width = this.getStringWidth(ctx, string);
    const ellipsis = '…';
    const ellipsisWidth = this.getStringWidth(ctx, ellipsis);

    if (width <= maxWidth) {
      return {
        string: string,
        width: width,
      };
    }

    if (ellipsisWidth >= maxWidth) {
      return {
        string: ellipsis,
        width: ellipsisWidth,
      };
    }

    do {
      string = string.slice(0, string.length - 1);
      width = this.getStringWidth(ctx, string);
    } while (width + ellipsisWidth > maxWidth);

    return {
      string: string + ellipsis,
      width: width + ellipsisWidth,
    };
  }

  /**
   * Returns string width.
   *
   * @param ctx - Canvas context, with the font already set, used to measure the text.
   * @param string - Text to measure.
   * @returns The text width in px, rounded up to a whole pixel.
   */
  getStringWidth(ctx: CanvasRenderingContext2D, string: string) {
    return Math.ceil(ctx.measureText(string).width);
  }

  /**
   * Rounds a number to the specified number of decimals.
   *
   * @param value - Number to round.
   * @param decimals - Number of decimals to keep; `0` when not a number.
   * @returns The rounded number. Despite the name, it uses `Math.round`, so it rounds to the
   *   nearest value, not downward.
   */
  floor(value: number, decimals: number) {
    decimals = typeof decimals === 'number' ? decimals : 0;

    const multiplier = Math.pow(10, decimals);

    return Math.round(value * multiplier) / multiplier;
  }

  /**
   * Sets canvas width and height considering device pixel ratio.
   *
   * @param canvas - Canvas to resize. Its backing store gets the size multiplied by the device
   *   pixel ratio, and its CSS size the size as given.
   * @param ctx - The canvas 2D context, scaled by the device pixel ratio so drawing code can use
   *   CSS pixels.
   * @param width - Width in CSS px.
   * @param height - Height in CSS px.
   */
  setCanvasSizes(
    canvas: HTMLCanvasElement,
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
  ) {
    const dpr = window.devicePixelRatio || 1;

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';

    ctx.scale(dpr, dpr);
  }
}
