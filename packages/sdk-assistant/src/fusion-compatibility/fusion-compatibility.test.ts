import {
  checkFusionCompatibility,
  compareFusionLines,
  isDevelopFusionBuild,
  parseFusionLine,
  parseMinimumLine,
} from './fusion-compatibility';

describe('parseFusionLine', () => {
  it.each([
    // The format of `version` in a recorded `api/globals` (sdk-ui's mock globals).
    ['L2023.4.0.311', [2023, 4, 0]],
    // `version` of `api/globals` on a real instance (2026-11-26).
    ['2026.4.1-d', [2026, 4, 1]],
    ['2026.4.2', [2026, 4, 2]],
    ['L2026.4.2', [2026, 4, 2]],
    ['2026.4.2.1045', [2026, 4, 2]],
    ['2026.3.1-build.34', [2026, 3, 1]],
    ['L2026.4.2-hotfix.3', [2026, 4, 2]],
    ['v2026.4.10', [2026, 4, 10]],
    ['  2026.1.0  ', [2026, 1, 0]],
  ])('reads the line of %s', (version, line) => {
    expect(parseFusionLine(version)).toEqual(line);
  });

  it.each([
    [''],
    ['latest'],
    ['2026.4'],
    ['26.4.2'],
    ['2026.5.0'],
    ['2026.0.1'],
    ['2026.4.2345'],
    ['12026.4.2'],
    ['8.2.5'],
  ])('reads no line from %j', (version) => {
    expect(parseFusionLine(version)).toBeUndefined();
  });
});

describe('parseMinimumLine', () => {
  it('reads a line', () => {
    expect(parseMinimumLine('2026.4.2')).toEqual([2026, 4, 2]);
  });

  it.each([['L2026.4.2'], ['2026.4.2.1'], ['2026.4'], [''], ['2026.5.0']])(
    'rejects %j, which is not exactly a line',
    (minimum) => {
      expect(parseMinimumLine(minimum)).toBeUndefined();
    },
  );
});

describe('compareFusionLines', () => {
  it('compares year, then quarter, then release, as numbers', () => {
    expect(compareFusionLines([2026, 4, 10], [2026, 4, 9])).toBeGreaterThan(0);
    expect(compareFusionLines([2026, 4, 2], [2026, 4, 2])).toBe(0);
    expect(compareFusionLines([2026, 3, 9], [2026, 4, 0])).toBeLessThan(0);
    expect(compareFusionLines([2025, 4, 9], [2026, 1, 0])).toBeLessThan(0);
  });
});

describe('isDevelopFusionBuild', () => {
  it.each([
    // `serverVersion` of a real develop instance (2026-11-26).
    ['0.0.23207-develop'],
    ['custom-develop'],
    ['0.0.1-custom-develop'],
    ['2026.3.1-develop'],
    ['L0.0.5-DEVELOP'],
    ['  develop  '],
  ])('reads %j as a develop build', (version) => {
    expect(isDevelopFusionBuild(version)).toBe(true);
  });

  it.each([['2026.4.1-d'], ['developer-build'], ['2026.4.2-dev'], ['redeveloped'], ['']])(
    'does not read %j as a develop build',
    (version) => {
      expect(isDevelopFusionBuild(version)).toBe(false);
    },
  );
});

describe('checkFusionCompatibility', () => {
  it.each([
    ['2026.4.2', 'compatible'],
    ['L2026.4.2.311', 'compatible'],
    ['2026.4.10', 'compatible'],
    ['2027.1.0', 'compatible'],
    ['2026.4.1', 'too-old'],
    ['L2026.3.9.100', 'too-old'],
    ['L2023.4.0.311', 'too-old'],
    // A real instance on 2026.4.1: `-d` is not a develop build.
    ['2026.4.1-d', 'too-old'],
    ['0.0.23207-develop', 'compatible'],
    ['custom-develop', 'compatible'],
    ['0.0.1-custom-develop', 'compatible'],
    ['2026.3.1-develop', 'compatible'],
    ['L0.0.5-DEVELOP', 'compatible'],
    ['developer-build', 'unknown'],
    ['', 'unknown'],
    [undefined, 'unknown'],
    ['not a version', 'unknown'],
  ])('reports %j against 2026.4.2 as %s', (current, status) => {
    expect(checkFusionCompatibility(current, '2026.4.2')).toEqual({
      status,
      minimum: '2026.4.2',
      current: current ?? '',
    });
  });

  it('reports unknown when the minimum is not a line, so it never blocks', () => {
    expect(checkFusionCompatibility('2020.1.0', 'next').status).toBe('unknown');
  });
});
