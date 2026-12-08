import type { ReactNode } from 'react';
import React, { useMemo } from 'react';

import createCache from '@emotion/cache';
import { CacheProvider } from '@emotion/react';

/**
 * Creates an Emotion cache only if a nonce is present in the DOM.
 * This cache will be used to inject styles in a way that is compatible with Content Security Policy (CSP).
 * If no nonce is found, the function returns null, meaning no cache will be created.
 *
 * @returns An Emotion cache with the key `css` that applies the page's nonce, or `null` when the
 * page has no `csp-nonce` meta tag.
 */
const createEmotionCacheIfNeeded = () => {
  const nonce = document.head.querySelector('meta[property="csp-nonce"]')?.getAttribute('content');

  if (!nonce) {
    return null; // Don't create the cache if there's no nonce
  }

  return createCache({
    key: 'css',
    nonce,
  });
};

/**
 * Props of `EmotionCacheProvider`: the subtree to render.
 */
export interface EmotionCacheProviderProps {
  children: ReactNode;
}

/**
 * A provider component that uses the Emotion cache, but only creates one if a nonce is found in the DOM.
 * This ensures that styles are injected in a way that is compliant with CSP if necessary.
 * If no nonce is found, it simply renders the children without the CacheProvider.
 *
 * @param props - The subtree to render, as `children`.
 * @returns The children, wrapped in a `CacheProvider` when a nonce was found.
 */
export const EmotionCacheProvider: React.FC<EmotionCacheProviderProps> = (props) => {
  const { children } = props;
  const emotionCache = useMemo(() => createEmotionCacheIfNeeded(), []);

  if (!emotionCache) {
    return <>{children}</>;
  }

  return <CacheProvider value={emotionCache}>{children}</CacheProvider>;
};
