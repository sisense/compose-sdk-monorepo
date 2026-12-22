import { describe, expect, it } from 'vitest';

import { resolveBrowserColumnCount } from './resolve-browser-column-count';

describe('resolveBrowserColumnCount', () => {
  it.each([
    [300, 1],
    [511, 1],
    [512, 2],
    [895, 2],
    [896, 3],
    [1279, 3],
    [1280, 4],
    [2400, 4],
  ])('lays a %ipx grid out in %i columns', (width, columns) => {
    expect(resolveBrowserColumnCount(width)).toBe(columns);
  });

  it('uses two columns until the grid has been measured', () => {
    expect(resolveBrowserColumnCount(0)).toBe(2);
  });
});
