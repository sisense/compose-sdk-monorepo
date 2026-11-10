import styled from '@emotion/styled';
import { render } from '@testing-library/react';

import { EmotionCacheProvider } from './emotion-cache-provider';

const Box = styled.div`
  color: rgb(1, 2, 3);
`;

/** Every rule Emotion has written to the page so far. */
const pageCss = () =>
  [...document.querySelectorAll('style')].map((style) => style.textContent).join('\n');
const occurrences = (text: string, needle: string) => text.split(needle).length - 1;

describe('EmotionCacheProvider', () => {
  it('writes a prefixed rule once, however often a subtree with that prefix mounts', () => {
    const first = render(
      <EmotionCacheProvider cssSelectorPrefix="#scope-a">
        <Box />
      </EmotionCacheProvider>,
    );
    first.unmount();
    render(
      <EmotionCacheProvider cssSelectorPrefix="#scope-a">
        <Box />
      </EmotionCacheProvider>,
    );

    expect(occurrences(pageCss(), '#scope-a .css-')).toBe(1);
  });

  it('lets a nested provider without a prefix opt its subtree out of the outer one', () => {
    render(
      <EmotionCacheProvider cssSelectorPrefix="#scope-b">
        <Box data-testid="prefixed" />
        <EmotionCacheProvider>
          <Box data-testid="plain" />
        </EmotionCacheProvider>
      </EmotionCacheProvider>,
    );

    const css = pageCss();
    expect(occurrences(css, '#scope-b .css-')).toBe(1);
    expect(css).toMatch(/(^|[\s}])\.css-[\w-]+\{color:rgb\(1, ?2, ?3\);?\}/);
  });
});
