/** @vitest-environment jsdom */
import type { PropsWithChildren } from 'react';
import { StrictMode } from 'react';

import { trackProductEvent } from '@sisense/sdk-tracking';
import { renderHook } from '@testing-library/react';

import { MockedSisenseContextProvider } from '@/__test-helpers__';

import { withHookTracking } from './with-tracking';

vi.mock('@sisense/sdk-tracking', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@sisense/sdk-tracking')>()),
  trackProductEvent: vi.fn(),
}));
vi.stubGlobal('__PACKAGE_VERSION__', 'unit-test-version');

const useSample = (_dashboardProps: object, options?: Record<string, unknown>) =>
  options?.label ?? 'none';

const asOptions = (value: unknown): object | undefined =>
  typeof value === 'object' && value !== null ? value : undefined;

const StrictWrapper = ({ children }: PropsWithChildren) => (
  <StrictMode>
    <MockedSisenseContextProvider>{children}</MockedSisenseContextProvider>
  </StrictMode>
);

describe('withHookTracking', () => {
  beforeEach(() => {
    vi.mocked(trackProductEvent).mockReset();
    // Never resolves, so the event is still in flight on every later render.
    vi.mocked(trackProductEvent).mockReturnValue(new Promise(() => {}));
  });

  it('sends sdkHookInit once under StrictMode and on re-renders before the request resolves', () => {
    const useTrackedSample = withHookTracking('useSample')(useSample);
    const { result, rerender } = renderHook(() => useTrackedSample({}), {
      wrapper: StrictWrapper,
    });

    rerender();
    rerender();

    expect(result.current).toBe('none');
    expect(trackProductEvent).toHaveBeenCalledTimes(1);
    expect(trackProductEvent).toHaveBeenCalledWith(
      'sdkHookInit',
      {
        packageName: 'sdk-ui',
        packageVersion: 'unit-test-version',
        hookName: 'useSample',
        authType: 'bearer',
      },
      expect.anything(),
      false,
    );
  });

  it('reports the configured package and the options the caller passed', () => {
    const useTrackedSample = withHookTracking({
      hookName: 'useSample',
      packageName: 'sdk-facade',
      packageVersion: '1.2.3',
      selectOptions: ([, options]) => asOptions(options),
    })(useSample);

    const { result } = renderHook(
      () => useTrackedSample({}, { label: 'a', isOpen: true, hidden: false, empty: undefined }),
      { wrapper: MockedSisenseContextProvider },
    );

    expect(result.current).toBe('a');
    expect(trackProductEvent).toHaveBeenCalledTimes(1);
    expect(trackProductEvent).toHaveBeenCalledWith(
      'sdkHookInit',
      {
        packageName: 'sdk-facade',
        packageVersion: '1.2.3',
        hookName: 'useSample',
        attributesUsed: 'label, isOpen',
        authType: 'bearer',
      },
      expect.anything(),
      false,
    );
  });

  it('reports empty attributesUsed when the selected options are missing', () => {
    const useTrackedSample = withHookTracking({
      hookName: 'useSample',
      selectOptions: ([, options]) => asOptions(options),
    })(useSample);

    renderHook(() => useTrackedSample({}), { wrapper: MockedSisenseContextProvider });

    expect(trackProductEvent).toHaveBeenCalledWith(
      'sdkHookInit',
      expect.objectContaining({ attributesUsed: '' }),
      expect.anything(),
      false,
    );
  });

  it('falls back to the defaults for both fields when the configured version is empty', () => {
    const useTrackedSample = withHookTracking({
      hookName: 'useSample',
      packageName: 'sdk-facade',
      packageVersion: '',
    })(useSample);

    renderHook(() => useTrackedSample({}), { wrapper: MockedSisenseContextProvider });

    expect(trackProductEvent).toHaveBeenCalledWith(
      'sdkHookInit',
      expect.objectContaining({ packageName: 'sdk-ui', packageVersion: 'unit-test-version' }),
      expect.anything(),
      false,
    );
  });

  it('accepts a package name only together with its version', () => {
    // @ts-expect-error -- a package name without its version would report the version of sdk-ui
    withHookTracking({ hookName: 'useSample', packageName: 'sdk-facade' });
    // @ts-expect-error -- a version without its package name
    withHookTracking({ hookName: 'useSample', packageVersion: '1.2.3' });

    expect(trackProductEvent).not.toHaveBeenCalled();
  });
});
