import { translateTableStyleOptionsToDesignOptions } from './design-options.js';

describe('translateTableStyleOptionsToDesignOptions', () => {
  it('passes the borders options through to the design options', () => {
    const borders = { outer: false, rows: true, columns: false };

    expect(translateTableStyleOptionsToDesignOptions({ borders }).borders).toEqual(borders);
  });

  it('leaves borders undefined when no borders options are set', () => {
    expect(translateTableStyleOptionsToDesignOptions({}).borders).toBeUndefined();
  });
});
