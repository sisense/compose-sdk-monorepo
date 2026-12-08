import { DimensionalAttribute } from './attributes/attributes.js';
import { normalizeName } from './base.js';

describe('normalizeName', () => {
  it('should remove invalid characters', () => {
    expect(normalizeName('my!name!is!awesome!')).toBe('mynameisawesome');
  });

  it('should replace all dots with underscores', () => {
    expect(normalizeName('my.name.is.awesome')).toBe('my_name_is_awesome');
  });

  it('should prefix name with underscore if it starts with a non-alphabetical character', () => {
    expect(normalizeName('123name')).toBe('_123name');
  });

  it('should keep the name unchanged if it has no invalid characters and starts with an alphabetical character', () => {
    expect(normalizeName('validName')).toBe('validName');
  });

  it('should keep the name unchanged if it has no invalid characters and starts with an underscore', () => {
    expect(normalizeName('_validName')).toBe('_validName');
  });
});

describe('DimensionalElement.toString', () => {
  it('returns the JAQL as a JSON string, so string conversion does not throw', () => {
    const attribute = new DimensionalAttribute('Gender', '[Commerce.Gender]');

    expect(attribute.toString()).toBe(JSON.stringify(attribute.jaql()));
    expect(String(attribute)).toBe(JSON.stringify(attribute.jaql()));
    expect(`${attribute}`).toContain('[Commerce.Gender]');
  });
});
