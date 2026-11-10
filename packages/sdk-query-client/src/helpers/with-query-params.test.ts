import { withQueryParams } from './with-query-params.js';

describe('withQueryParams', () => {
  it('returns the path unchanged when no parameter is set', () => {
    expect(withQueryParams('api/datasources', {})).toBe('api/datasources');
    expect(withQueryParams('api/datasources', { availableFor: undefined })).toBe('api/datasources');
  });

  it('joins the set parameters in order and skips undefined ones', () => {
    expect(
      withQueryParams('api/datasources/', { sharedWith: 'r,w', skipped: undefined, isLive: false }),
    ).toBe('api/datasources/?sharedWith=r%2Cw&isLive=false');
  });

  it('encodes values', () => {
    expect(withQueryParams('api/v2/datamodels/schema', { title: 'Sales & Ops / EMEA' })).toBe(
      'api/v2/datamodels/schema?title=Sales%20%26%20Ops%20%2F%20EMEA',
    );
  });

  it('writes numbers and booleans as text', () => {
    expect(withQueryParams('path', { count: 10, isLive: true })).toBe('path?count=10&isLive=true');
  });
});
