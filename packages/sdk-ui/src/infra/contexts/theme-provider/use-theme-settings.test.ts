import { act, renderHook } from '@testing-library/react';
import type { Mock } from 'vitest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { CompleteThemeSettingsInternal, ThemeOid, ThemeSettings } from '../../../types';
import { getThemeSettingsByOid } from '../../themes/theme-loader';
import { useSisenseContext } from '../sisense-context/sisense-context';
import { getDefaultThemeSettings } from './default-theme-settings';
import { useThemeSettings } from './use-theme-settings';

vi.mock('../../themes/theme-loader', () => ({
  getThemeSettingsByOid: vi.fn(),
}));

vi.mock('../sisense-context/sisense-context', async () => {
  const actual: typeof import('../sisense-context/sisense-context') = await vi.importActual(
    '../sisense-context/sisense-context',
  );
  return { ...actual, useSisenseContext: vi.fn() };
});

const getThemeSettingsByOidMock = getThemeSettingsByOid as Mock;
const useSisenseContextMock = useSisenseContext as Mock;

const withBrandColor = (brandColor: string): CompleteThemeSettingsInternal => ({
  ...getDefaultThemeSettings(),
  general: { ...getDefaultThemeSettings().general, brandColor },
});

/** Makes `getThemeSettingsByOid` return a promise settled by the test, per OID. */
const deferThemeLoading = () => {
  const pending = new Map<
    string,
    { resolve: (theme: CompleteThemeSettingsInternal) => void; reject: (error: Error) => void }
  >();
  getThemeSettingsByOidMock.mockImplementation(
    (oid: string) =>
      new Promise<CompleteThemeSettingsInternal>((resolve, reject) => {
        pending.set(oid, { resolve, reject });
      }),
  );
  return pending;
};

type Props = { theme?: ThemeOid | ThemeSettings };
type ThemeSettingsResult = ReturnType<typeof useThemeSettings>;

describe('useThemeSettings', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useSisenseContextMock.mockReturnValue({ app: { httpClient: {} }, isInitialized: true });
  });

  it('drops the loaded theme when the theme switches from an OID to theme settings', async () => {
    const pending = deferThemeLoading();
    const { result, rerender } = renderHook<ThemeSettingsResult, Props>(
      ({ theme }) => useThemeSettings(theme),
      {
        initialProps: { theme: 'oid-1' },
      },
    );
    expect(result.current.themeSettings).toEqual(getDefaultThemeSettings());

    await act(async () => {
      pending.get('oid-1')?.resolve(withBrandColor('#111111'));
      await Promise.resolve();
    });
    expect(result.current.themeSettings).toEqual(withBrandColor('#111111'));

    rerender({ theme: { general: { brandColor: '#222222' } } });
    expect(result.current.themeSettings).toEqual(withBrandColor('#222222'));

    // Back to the OID: it is loaded again, the inherited theme is used meanwhile.
    rerender({ theme: 'oid-1' });
    expect(result.current.themeSettings).toEqual(getDefaultThemeSettings());
    expect(getThemeSettingsByOidMock).toHaveBeenCalledTimes(2);
  });

  it('drops the loaded theme when the theme is removed', async () => {
    const pending = deferThemeLoading();
    const { result, rerender } = renderHook<ThemeSettingsResult, Props>(
      ({ theme }) => useThemeSettings(theme),
      {
        initialProps: { theme: 'oid-1' },
      },
    );
    await act(async () => {
      pending.get('oid-1')?.resolve(withBrandColor('#111111'));
      await Promise.resolve();
    });

    rerender({ theme: undefined });
    expect(result.current.themeSettings).toEqual(getDefaultThemeSettings());
  });

  it('keeps the loaded theme while another OID loads', async () => {
    const pending = deferThemeLoading();
    const { result, rerender } = renderHook<ThemeSettingsResult, Props>(
      ({ theme }) => useThemeSettings(theme),
      {
        initialProps: { theme: 'oid-1' },
      },
    );
    await act(async () => {
      pending.get('oid-1')?.resolve(withBrandColor('#111111'));
      await Promise.resolve();
    });

    rerender({ theme: 'oid-2' });
    expect(result.current.themeSettings).toEqual(withBrandColor('#111111'));

    await act(async () => {
      pending.get('oid-2')?.resolve(withBrandColor('#333333'));
      await Promise.resolve();
    });
    expect(result.current.themeSettings).toEqual(withBrandColor('#333333'));
  });

  it('clears the loading error when the theme switches to theme settings', async () => {
    const pending = deferThemeLoading();
    const { result, rerender } = renderHook<ThemeSettingsResult, Props>(
      ({ theme }) => useThemeSettings(theme),
      {
        initialProps: { theme: 'bad-oid' },
      },
    );
    const error = new Error('Failed to load theme');
    await act(async () => {
      pending.get('bad-oid')?.reject(error);
      await Promise.resolve();
    });
    expect(result.current.error).toBe(error);
    expect(result.current.themeSettings).toEqual(getDefaultThemeSettings());

    // A re-render with the same OID keeps the error.
    rerender({ theme: 'bad-oid' });
    expect(result.current.error).toBe(error);

    rerender({ theme: { general: { brandColor: '#222222' } } });
    expect(result.current.error).toBeNull();
    expect(result.current.themeSettings).toEqual(withBrandColor('#222222'));
  });

  it('merges theme settings objects without loading anything', () => {
    const { result, rerender } = renderHook<ThemeSettingsResult, Props>(
      ({ theme }) => useThemeSettings(theme),
      {
        initialProps: { theme: { general: { brandColor: '#222222' } } },
      },
    );
    expect(result.current.themeSettings).toEqual(withBrandColor('#222222'));
    expect(result.current.error).toBeNull();

    rerender({ theme: { general: { brandColor: '#444444' } } });
    expect(result.current.themeSettings).toEqual(withBrandColor('#444444'));
    expect(getThemeSettingsByOidMock).not.toHaveBeenCalled();
  });
  it('settles when given a theme settings object re-created on every render', async () => {
    const pending = deferThemeLoading();
    const { result, rerender } = renderHook<ThemeSettingsResult, { brandColor?: string }>(
      ({ brandColor }) =>
        // A new object on every call, including the re-runs of a render
        useThemeSettings(brandColor ? { general: { brandColor } } : 'oid-1'),
      { initialProps: {} },
    );
    await act(async () => {
      pending.get('oid-1')?.resolve(withBrandColor('#111111'));
      await Promise.resolve();
    });
    expect(result.current.themeSettings).toEqual(withBrandColor('#111111'));

    // The reset runs with a fresh object on every render and settles.
    rerender({ brandColor: '#222222' });
    expect(result.current.themeSettings).toEqual(withBrandColor('#222222'));
    rerender({ brandColor: '#222222' });
    rerender({ brandColor: '#555555' });
    expect(result.current.themeSettings).toEqual(withBrandColor('#555555'));
    expect(result.current.error).toBeNull();
  });

  it('ignores an OID theme that finishes loading after the theme switched to theme settings', async () => {
    const pending = deferThemeLoading();
    const { result, rerender } = renderHook<ThemeSettingsResult, Props>(
      ({ theme }) => useThemeSettings(theme),
      {
        initialProps: { theme: 'oid-1' },
      },
    );

    rerender({ theme: { general: { brandColor: '#222222' } } });
    await act(async () => {
      pending.get('oid-1')?.resolve(withBrandColor('#111111'));
      await Promise.resolve();
    });

    expect(result.current.themeSettings).toEqual(withBrandColor('#222222'));
  });
});
