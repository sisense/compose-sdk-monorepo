import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useSharedFormulasEnabled } from './use-shared-formulas-enabled';

// The Sisense context as each test sets it: no provider, a provider still making its app, or an app.
const context = vi.hoisted((): { current: { isInitialized?: boolean; app?: unknown } } => ({
  current: {},
}));
vi.mock('@/infra/contexts/sisense-context/sisense-context', () => ({
  useSisenseContext: () => context.current,
}));

// An app whose instance lists the sharedFormulas feature as given, or does not list it.
const appWith = (sharedFormulas?: { active: boolean }) => ({
  isInitialized: true,
  app: {
    settings: {
      serverFeatures: sharedFormulas
        ? { sharedFormulas: { key: 'sharedFormulas', ...sharedFormulas } }
        : {},
    },
  },
});

const enabled = (host?: boolean) => renderHook(() => useSharedFormulasEnabled(host)).result.current;

describe('useSharedFormulasEnabled', () => {
  it('follows the instance’s Shared Formulas setting', () => {
    context.current = appWith({ active: true });
    expect(enabled()).toBe(true);

    context.current = appWith({ active: false });
    expect(enabled()).toBe(false);
  });

  it('reads a feature the instance does not list as off, as Fusion does', () => {
    context.current = appWith();
    expect(enabled()).toBe(false);
  });

  it('lets the host turn shared formulas off, never on', () => {
    context.current = appWith({ active: true });
    expect(enabled(false)).toBe(false);

    context.current = appWith({ active: false });
    expect(enabled(true)).toBe(false);
  });

  it('leaves them to the host with no Sisense context', () => {
    context.current = { isInitialized: false };
    expect(enabled()).toBe(true);
    expect(enabled(false)).toBe(false);
  });

  it('does not know yet while the provider makes its app', () => {
    context.current = { isInitialized: true };
    expect(enabled()).toBeUndefined();
  });
});
