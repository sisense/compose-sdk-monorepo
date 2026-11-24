/** @vitest-environment jsdom */
import { trackProductEvent } from '@sisense/sdk-tracking';
import { renderHook, waitFor } from '@testing-library/react';
import type { Mock } from 'vitest';

import type { DashboardModel } from '@/domains/dashboarding/dashboard-model';
import { dashboardModelTranslator } from '@/domains/dashboarding/dashboard-model';
import { type AppSettings } from '@/infra/app/settings/settings.js';
import { type ClientApplication } from '@/infra/app/types.js';
import { useSisenseContext } from '@/infra/contexts/sisense-context/sisense-context.js';
import { useThemeContext } from '@/infra/contexts/theme-provider';
import { type CompleteThemeSettingsInternal } from '@/types.js';

import { sampleEcommerceDashboard } from './__mocks__/sample-ecommerce-dashboard.js';
import { sampleHealthcareDashboard } from './__mocks__/sample-healthcare-dashboard.js';
import { getDashboardModels } from './get-dashboard-models.js';
import { useGetDashboardModels } from './use-get-dashboard-models.js';

const dashboardModelsMock: DashboardModel[] = [
  sampleEcommerceDashboard,
  sampleHealthcareDashboard,
].map((dashboard) => dashboardModelTranslator.fromDashboardDto(dashboard));

vi.mock('@sisense/sdk-tracking', async () => {
  const actual: typeof import('@sisense/sdk-tracking') = await vi.importActual(
    '@sisense/sdk-tracking',
  );
  return {
    ...actual,
    trackProductEvent: vi.fn().mockImplementation(() => {
      console.log('trackProductEvent');
      return Promise.resolve();
    }),
  };
});

vi.mock('@/infra/contexts/sisense-context/sisense-context', async () => {
  const actual: typeof import('@/infra/contexts/sisense-context/sisense-context.js') =
    await vi.importActual('@/infra/contexts/sisense-context/sisense-context');

  return {
    ...actual,
    useSisenseContext: vi.fn(),
  };
});

vi.mock('@/infra/contexts/theme-provider/theme-context', async () => {
  const actual: typeof import('@/infra/contexts/theme-provider/theme-context') =
    await vi.importActual('@/infra/contexts/theme-provider/theme-context');
  return {
    ...actual,
    useThemeContext: vi.fn(),
  };
});

vi.mock('./get-dashboard-models', () => ({
  getDashboardModels: vi.fn(),
}));

const getDashboarsdModelsMock = getDashboardModels as Mock<typeof getDashboardModels>;
const useSisenseContextMock = useSisenseContext as Mock<typeof useSisenseContext>;
const useThemeContextMock = useThemeContext as Mock<typeof useThemeContext>;

const trackProductEventMock = trackProductEvent as Mock<typeof trackProductEvent>;

const mockThemeSettings = {
  palette: { variantColors: ['#FF0000'] },
} as CompleteThemeSettingsInternal;
const mockAppSettings = { serverThemeSettings: {} } as unknown as AppSettings;

describe('useGetDashboardModels', () => {
  beforeEach(() => {
    getDashboarsdModelsMock.mockClear();
    trackProductEventMock.mockClear();
    useThemeContextMock.mockReturnValue({ themeSettings: mockThemeSettings });
    useSisenseContextMock.mockReturnValue({
      app: { httpClient: {}, settings: mockAppSettings } as ClientApplication,
      isInitialized: true,
      tracking: {
        enabled: false,
        packageName: 'sdk-ui',
      },
      errorBoundary: {
        showErrorBox: true,
      },
    });
  });

  it('should fetch dashboard models', async () => {
    getDashboarsdModelsMock.mockResolvedValue(dashboardModelsMock);
    const { result } = renderHook(() => useGetDashboardModels());

    expect(result.current.isLoading).toBe(true);
    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
      expect(result.current.isSuccess).toBe(true);
      expect(result.current.dashboards).toBe(dashboardModelsMock);
    });
  });

  it('should pass themeSettings and appSettings to getDashboardModels', async () => {
    getDashboarsdModelsMock.mockResolvedValue(dashboardModelsMock);
    renderHook(() => useGetDashboardModels());

    await waitFor(() => {
      expect(getDashboarsdModelsMock).toHaveBeenCalledWith(
        {},
        {},
        mockThemeSettings,
        mockAppSettings,
      );
    });
  });

  it('should handle dashboards fetch error', async () => {
    const mockError = new Error('Dashboards fetch error');
    getDashboarsdModelsMock.mockRejectedValueOnce(mockError);

    const { result } = renderHook(() => useGetDashboardModels());

    expect(result.current.isLoading).toBe(true);
    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
      expect(result.current.isError).toBe(true);
      expect(result.current.error).toBe(mockError);
    });
  });

  it('should send tracking for the first execution', async () => {
    getDashboarsdModelsMock.mockResolvedValue(dashboardModelsMock);

    useSisenseContextMock.mockReturnValue({
      app: { httpClient: {}, settings: mockAppSettings } as ClientApplication,
      isInitialized: true,
      tracking: {
        enabled: true,
        packageName: 'sdk-ui',
      },
      errorBoundary: {
        showErrorBox: true,
      },
    });
    vi.stubGlobal('__PACKAGE_VERSION__', 'unit-test-version');

    const { result } = renderHook(() => useGetDashboardModels());

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
      expect(result.current.isSuccess).toBe(true);
      expect(result.current.dashboards).toBe(dashboardModelsMock);
    });

    expect(trackProductEventMock).toHaveBeenCalledOnce();
    expect(trackProductEventMock).toHaveBeenCalledWith(
      'sdkHookInit',
      expect.objectContaining({
        hookName: 'useGetDashboardModels',
      }),
      expect.anything(),
      expect.any(Boolean),
    );
  });
});
