import { describe, expect, it } from 'vitest';

import { withoutDeepLinkParams } from './deep-link-url';

describe('withoutDeepLinkParams', () => {
  it('drops the page and tab params and keeps the rest of the query and the hash', () => {
    expect(
      withoutDeepLinkParams({
        pathname: '/',
        search: '?page=test-suite-dashboards&tab=kpi&jtdTargetOid=abc&jtdAltTargetOid=def',
        hash: '#top',
      }),
    ).toBe('/?jtdTargetOid=abc&jtdAltTargetOid=def#top');
  });

  it('leaves the bare path when the deep link was the whole query', () => {
    expect(withoutDeepLinkParams({ pathname: '/demo/', search: '?page=charts', hash: '' })).toBe(
      '/demo/',
    );
  });
});
