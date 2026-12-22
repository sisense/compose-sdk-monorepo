import { contrastRatio, parseHexColor, relativeLuminance } from './contrast.js';

describe('parseHexColor', () => {
  it('parses 6-digit hex', () => {
    expect(parseHexColor('#112233')).toEqual({ r: 0x11, g: 0x22, b: 0x33, a: 1 });
  });

  it('parses 3-digit hex by doubling each digit', () => {
    expect(parseHexColor('#123')).toEqual({ r: 0x11, g: 0x22, b: 0x33, a: 1 });
  });

  it('parses 8-digit hex (alpha) into a 0-1 alpha channel', () => {
    expect(parseHexColor('#00000080')).toEqual({ r: 0, g: 0, b: 0, a: 0x80 / 255 });
  });

  it('parses 4-digit hex (alpha) by doubling each digit', () => {
    expect(parseHexColor('#123f')).toEqual({ r: 0x11, g: 0x22, b: 0x33, a: 1 });
  });

  it('is case-insensitive and tolerates surrounding whitespace', () => {
    expect(parseHexColor(' #ABCDEF ')).toEqual({ r: 0xab, g: 0xcd, b: 0xef, a: 1 });
  });

  it('returns undefined for a named color, a functional color, or a missing value', () => {
    expect(parseHexColor('green')).toBeUndefined();
    expect(parseHexColor('rgb(0, 0, 0)')).toBeUndefined();
    expect(parseHexColor(undefined)).toBeUndefined();
    expect(parseHexColor('')).toBeUndefined();
  });
});

describe('relativeLuminance', () => {
  it('resolves black to 0 and white to 1', () => {
    expect(relativeLuminance('#000000')).toBe(0);
    expect(relativeLuminance('#ffffff')).toBe(1);
  });

  it('returns undefined for an unparseable color', () => {
    expect(relativeLuminance('not-a-color')).toBeUndefined();
  });

  it('returns undefined for a mostly transparent color', () => {
    expect(relativeLuminance('#00000000')).toBeUndefined();
  });
});

describe('contrastRatio', () => {
  it('computes 21:1 for black on white and 1:1 for identical colors', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 0);
    expect(contrastRatio('#e74c3c', '#e74c3c')).toBeCloseTo(1, 5);
  });

  it('returns undefined when either color cannot be measured', () => {
    expect(contrastRatio('green', '#ffffff')).toBeUndefined();
    expect(contrastRatio('#ffffff', undefined)).toBeUndefined();
  });
});
