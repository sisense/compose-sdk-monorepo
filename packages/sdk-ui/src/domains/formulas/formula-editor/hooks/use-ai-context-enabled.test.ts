import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useAiContextEnabled } from './use-ai-context-enabled';

// The Sisense context as each test sets it: no provider, or an app.
const context = vi.hoisted((): { current: { isInitialized?: boolean; app?: unknown } } => ({
  current: {},
}));
vi.mock('@/infra/contexts/sisense-context/sisense-context', () => ({
  useSisenseContext: () => context.current,
}));

const appWith = (aiContextEnabled: boolean) => ({
  isInitialized: true,
  app: { settings: { ai: { featureFlags: { aiContextEnabled } } } },
});

const enabled = () => renderHook(() => useAiContextEnabled()).result.current;

describe('useAiContextEnabled', () => {
  it('follows the instance’s AI context setting', () => {
    context.current = appWith(true);
    expect(enabled()).toBe(true);

    context.current = appWith(false);
    expect(enabled()).toBe(false);
  });

  it('offers the field with no Sisense app, as it always did', () => {
    context.current = {};
    expect(enabled()).toBe(true);

    context.current = { isInitialized: false };
    expect(enabled()).toBe(true);
  });
});
