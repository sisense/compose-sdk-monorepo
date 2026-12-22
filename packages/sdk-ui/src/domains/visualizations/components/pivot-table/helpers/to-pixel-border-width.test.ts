import { toPixelBorderWidth } from './to-pixel-border-width';

describe('toPixelBorderWidth', () => {
  it('keeps a number of pixels', () => {
    expect(toPixelBorderWidth(3, 1)).toBe(3);
    expect(toPixelBorderWidth(0, 1)).toBe(0);
  });

  it('reads a CSS length in pixels, as Pivot 2.0 scripts give it', () => {
    expect(toPixelBorderWidth('2px', 1)).toBe(2);
    expect(toPixelBorderWidth(' 1.5px ', 1)).toBe(1.5);
    expect(toPixelBorderWidth('4', 1)).toBe(4);
  });

  it('falls back to the default for anything it cannot read as pixels', () => {
    expect(toPixelBorderWidth(undefined, 1)).toBe(1);
    expect(toPixelBorderWidth('thin', 1)).toBe(1);
    expect(toPixelBorderWidth('0.1em', 1)).toBe(1);
    expect(toPixelBorderWidth('-2px', 1)).toBe(1);
    expect(toPixelBorderWidth(Number.NaN, 1)).toBe(1);
    expect(toPixelBorderWidth(-1, 1)).toBe(1);
  });
});
