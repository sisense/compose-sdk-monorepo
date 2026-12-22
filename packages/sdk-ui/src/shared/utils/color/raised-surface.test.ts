import { isDarkColor, toRaisedSurface, toRaisedSurfaceLine } from './raised-surface';

describe('isDarkColor', () => {
  it.each(['#000', '#1e1e1e', 'rgb(20, 20, 20)', 'rgba(0, 0, 0, 0.5)'])(
    'reads %s as dark',
    (color) => {
      expect(isDarkColor(color)).toBe(true);
    },
  );

  it.each(['#fff', '#FFFFFF', '#f2f2f2', 'rgb(250, 250, 250)'])('reads %s as light', (color) => {
    expect(isDarkColor(color)).toBe(false);
  });

  it('reads a translucent colour as it shows over white', () => {
    expect(isDarkColor('rgba(0, 0, 0, 0.1)')).toBe(false);
    expect(isDarkColor('rgb(0 0 0 / 10%)')).toBe(false);
    expect(isDarkColor('#0000001a')).toBe(false);
    expect(isDarkColor('rgba(0, 0, 0, 0.9)')).toBe(true);
  });

  it('reads percentage channels as their 0–255 values', () => {
    expect(isDarkColor('rgb(10%, 10%, 10%)')).toBe(isDarkColor('rgb(25.5, 25.5, 25.5)'));
    expect(isDarkColor('rgb(10%, 10%, 10%)')).toBe(true);
    expect(isDarkColor('rgb(98% 98% 98%)')).toBe(false);
  });

  it('counts a colour that does not parse as light', () => {
    expect(isDarkColor('transparent')).toBe(false);
    expect(isDarkColor('var(--background)')).toBe(false);
  });
});

describe('toRaisedSurface', () => {
  it('keeps a light background as it is', () => {
    expect(toRaisedSurface('#ffffff')).toBe('#ffffff');
  });

  it('mixes 10% white into a dark background', () => {
    expect(toRaisedSurface('#1e1e1e')).toBe('color-mix(in srgb, #1e1e1e 90%, #ffffff)');
  });
});

describe('toRaisedSurfaceLine', () => {
  it('draws the line in the text colour at 15%', () => {
    expect(toRaisedSurfaceLine('#5b6372')).toBe('color-mix(in srgb, #5b6372 15%, transparent)');
  });
});
