import type { HttpClient } from '@sisense/sdk-rest-client';

import * as mockGlobals from '@/__mocks__/data/mock-globals.json';
import * as mockSystemSettings from '@/__mocks__/data/mock-system-settings.json';
import { SYSTEM_TENANT_NAME } from '@/shared/const';

import {
  buildServerSettings,
  getAppSettings,
  loadServerSettings,
  loadServerSettingsSources,
} from './settings';
import type { GlobalsObject } from './types';

const mockGet = vi.fn().mockImplementation((url) => {
  switch (url) {
    case 'api/globals':
      return Promise.resolve(mockGlobals);
    case 'api/v2/settings/ai':
      return Promise.resolve({
        narration: { enabled: false, sisenseAIEnabled: false },
      });
    case 'api/v1/settings/system':
      return Promise.resolve(mockSystemSettings);
    case 'api/palettes/Vivid':
      return Promise.resolve({
        colors: ['mockColor1', 'mockColor2'],
      });
    default:
      return null;
  }
});

const mockHttpClient: Pick<HttpClient, 'get' | 'url'> = {
  get: mockGet,
  url: 'http://test.com/',
};

describe('getSettings function', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns merged application settings', async () => {
    const customConfig = {
      dateConfig: {
        isFiscalOn: true,
        fiscalMonth: 0 as const,
        selectedDateLevel: 'days' as const,
        timeZone: 'UTC',
        weekFirstDay: 1 as const,
      },
      loadingIndicatorConfig: {
        enabled: false,
      },
    };
    const useDefaultPalette = false;
    const settings = await getAppSettings(
      customConfig,
      mockHttpClient,
      useDefaultPalette,
      mockSystemSettings,
    );

    expect(settings.dateConfig.isFiscalOn).toBe(true);
    expect(settings.loadingIndicatorConfig.enabled).toBe(false);
    // No shared delay by default, so each load falls back to the delay of its own phase.
    expect(settings.loadingIndicatorConfig.delay).toBeUndefined();
    expect(settings.serverThemeSettings.palette?.variantColors).toStrictEqual([
      'mockColor1',
      'mockColor2',
    ]);

    // check if all features are present
    expect(Object.keys(settings.serverFeatures)).toStrictEqual(
      mockGlobals.features.map((f) => f.key),
    );

    expect(mockHttpClient.get).toHaveBeenCalledWith('api/globals');
    expect(mockHttpClient.get).toHaveBeenCalledWith('api/palettes/Vivid');
    expect(mockHttpClient.get).not.toHaveBeenCalledWith('api/v1/settings/system');

    expect(settings.ai.featureFlags.naturalResponseEnabled).toBe(false);
    expect(settings.ai.featureFlags.queryDefinition).toBe(false);
    expect(settings.ai.quotaNotification).toBe(true);
    expect(settings.ai.featureModelType).toBe('sisense_managed');
    expect(settings.user.id).toBe(mockGlobals.user._id);
    expect(settings.user.firstName).toBe('Test');
    expect(settings.user.lastName).toBe('Test');
    expect(settings.user.email).toBe('admin@sisense.com');
    expect(settings.fusionBrand.documentationUrl).toBeNull();
    expect(settings.fusionDesignSettings).toBeDefined();
    expect(settings.fusionDesignSettings.general.brandColor).toBe('#ffcb05');
    expect(settings.displayNameConfig).toEqual(mockSystemSettings.displayNameConfig);
  });

  it('returns merged application settings with default palette', async () => {
    const customConfig = {
      dateConfig: {
        isFiscalOn: true,
        fiscalMonth: 0 as const,
        selectedDateLevel: 'days' as const,
        timeZone: 'UTC',
        weekFirstDay: 1 as const,
      },
      loadingIndicatorConfig: {
        enabled: false,
      },
    };
    const useDefaultPalette = true;
    const settings = await getAppSettings(customConfig, mockHttpClient, useDefaultPalette);

    expect(settings.dateConfig.isFiscalOn).toBe(true);
    expect(settings.loadingIndicatorConfig.enabled).toBe(false);
    expect(settings.serverThemeSettings.palette?.variantColors).toStrictEqual([
      '#00cee6',
      '#9b9bd7',
      '#6eda55',
      '#fc7570',
      '#fbb755',
      '#218a8c',
    ]);

    expect(mockHttpClient.get).toHaveBeenCalledWith('api/globals');
    expect(mockHttpClient.get).not.toHaveBeenCalledWith('api/palettes/Vivid');
  });

  it('sets tenant name to defult if there is not tenant in globals', async () => {
    const settings = await getAppSettings(
      {},
      { get: vi.fn().mockResolvedValue({ ...mockGlobals, user: {} }), url: 'http://test.com/' },
    );
    expect(settings.user.tenant.name).toBe(SYSTEM_TENANT_NAME);
  });

  it('does not set flattened featureModelType when aiAssistant feature is absent', async () => {
    const globalsWithoutAiAssistant = {
      ...mockGlobals,
      features: mockGlobals.features.filter((f) => f.key !== 'aiAssistant'),
    };

    const settings = await getAppSettings(
      {},
      {
        get: vi.fn().mockImplementation((url: string) => {
          switch (url) {
            case 'api/globals':
              return Promise.resolve(globalsWithoutAiAssistant);
            case 'api/v2/settings/ai':
              return Promise.resolve({
                narration: { enabled: false, sisenseAIEnabled: false },
              });
            case 'api/v1/settings/system':
              return Promise.resolve(mockSystemSettings);
            case 'api/palettes/Vivid':
              return Promise.resolve({
                colors: ['mockColor1', 'mockColor2'],
              });
            default:
              return null;
          }
        }),
        url: 'http://test.com/',
      },
      false,
    );

    expect(settings.ai.featureModelType).toBeUndefined();
    expect(settings.ai.featureFlags.aiContextEnabled).toBe(false);
  });

  it('maps aiContextEnabled from the aiAssistant feature', async () => {
    const clientWithAiContext = (aiContextEnabled: boolean) => ({
      get: vi.fn().mockImplementation((url: string) => {
        switch (url) {
          case 'api/globals':
            return Promise.resolve({
              ...mockGlobals,
              features: mockGlobals.features.map((f) =>
                f.key === 'aiAssistant' ? { ...f, aiContextEnabled } : f,
              ),
            });
          case 'api/v2/settings/ai':
            return Promise.resolve({ narration: { enabled: false, sisenseAIEnabled: false } });
          case 'api/palettes/Vivid':
            return Promise.resolve({ colors: ['mockColor1', 'mockColor2'] });
          default:
            return null;
        }
      }),
      url: 'http://test.com/',
    });

    const on = await getAppSettings({}, clientWithAiContext(true), false);
    const off = await getAppSettings({}, clientWithAiContext(false), false);

    expect(on.ai.featureFlags.aiContextEnabled).toBe(true);
    expect(off.ai.featureFlags.aiContextEnabled).toBe(false);
  });

  it('resolves aiAssistantAccess from globals props', async () => {
    const clientWithAccess = (aiAssistantAccess: boolean | undefined) => ({
      get: vi.fn().mockImplementation((url: string) => {
        switch (url) {
          case 'api/globals':
            return Promise.resolve({
              ...mockGlobals,
              props: { ...mockGlobals.props, aiAssistantAccess },
            });
          case 'api/v2/settings/ai':
            return Promise.resolve({ narration: { enabled: false, sisenseAIEnabled: false } });
          default:
            return null;
        }
      }),
      url: 'http://test.com/',
    });

    expect((await getAppSettings({}, clientWithAccess(true), true)).aiAssistantAccess).toBe(true);
    expect((await getAppSettings({}, clientWithAccess(false), true)).aiAssistantAccess).toBe(false);
    // Absent is not a grant — the contribution never arrived.
    expect((await getAppSettings({}, clientWithAccess(undefined), true)).aiAssistantAccess).toBe(
      false,
    );
  });

  it('resolves narrative.hasUserAccess from globals props aiNarrativeAccess', async () => {
    const clientWithAccess = (aiNarrativeAccess: boolean | undefined) => ({
      get: vi.fn().mockImplementation((url: string) => {
        switch (url) {
          case 'api/globals':
            return Promise.resolve({
              ...mockGlobals,
              props: { ...mockGlobals.props, aiNarrativeAccess },
            });
          case 'api/v2/settings/ai':
            return Promise.resolve({ narration: { enabled: true, sisenseAIEnabled: true } });
          default:
            return null;
        }
      }),
      url: 'http://test.com/',
    });

    const hasUserAccess = async (access: boolean | undefined) =>
      (await getAppSettings({}, clientWithAccess(access), true)).narrative.hasUserAccess;

    expect(await hasUserAccess(true)).toBe(true);
    expect(await hasUserAccess(false)).toBe(false);
    // Servers without per-group feature access omit the prop.
    expect(await hasUserAccess(undefined)).toBe(true);
  });

  it('resolves pulseAgenticEnabled from globals props', async () => {
    const clientWithFlag = (enabled: boolean | undefined) => ({
      get: vi.fn().mockImplementation((url: string) => {
        switch (url) {
          case 'api/globals':
            return Promise.resolve({
              ...mockGlobals,
              props: {
                ...mockGlobals.props,
                pulseAgentic: enabled === undefined ? undefined : { enabled },
              },
            });
          case 'api/v2/settings/ai':
            return Promise.resolve({ narration: { enabled: false, sisenseAIEnabled: false } });
          default:
            return null;
        }
      }),
      url: 'http://test.com/',
    });

    expect((await getAppSettings({}, clientWithFlag(true), true)).pulseAgenticEnabled).toBe(true);
    expect((await getAppSettings({}, clientWithFlag(false), true)).pulseAgenticEnabled).toBe(false);
    // Absent is not a grant on the client, regardless of ai-integration's own absent-key default.
    expect((await getAppSettings({}, clientWithFlag(undefined), true)).pulseAgenticEnabled).toBe(
      false,
    );
  });

  it('resolves filterWidgetCreateOnSelectionEnabled from globals props', async () => {
    const clientWithFilterWidget = (filterWidget: unknown) => ({
      get: vi.fn().mockImplementation((url: string) => {
        switch (url) {
          case 'api/globals':
            return Promise.resolve({
              ...mockGlobals,
              props: { ...mockGlobals.props, filterWidget },
            });
          case 'api/v2/settings/ai':
            return Promise.resolve({ narration: { enabled: false, sisenseAIEnabled: false } });
          default:
            return null;
        }
      }),
      url: 'http://test.com/',
    });
    const resolve = async (filterWidget: unknown) =>
      (await getAppSettings({}, clientWithFilterWidget(filterWidget), true))
        .filterWidgetCreateOnSelectionEnabled;

    expect(await resolve({ enabled: true, createOnSelection: { enabled: true } })).toBe(true);
    expect(await resolve({ enabled: true, createOnSelection: { enabled: false } })).toBe(false);
    // The switch has no effect while filter widgets are off.
    expect(await resolve({ enabled: false, createOnSelection: { enabled: true } })).toBe(false);
    expect(await resolve({ createOnSelection: { enabled: true } })).toBe(false);
    // An instance that predates the switch does not send it: creation stays off.
    expect(await resolve({ enabled: true })).toBe(false);
    expect(await resolve(undefined)).toBe(false);
  });

  it('allows consumers to read arbitrary loosely-typed feature flags from ai.featureFlags', async () => {
    const settings = await getAppSettings({}, mockHttpClient, false);

    // Index-signature access for forward-compat flags not yet known to CSDK.
    // Unknown keys must be readable (typed `boolean | undefined`) without a CSDK type bump.
    expect(settings.ai.featureFlags.someFutureFlag).toBeUndefined();
  });
});

/** Freezes an object and everything in it, as Fusion does with its globals. */
const deepFreeze = <T>(value: T): T => {
  if (value !== null && typeof value === 'object') {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
};

describe('loadServerSettingsSources', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('takes the globals the page already holds instead of requesting them', async () => {
    const knownGlobals = JSON.parse(JSON.stringify(mockGlobals)) as GlobalsObject;

    const sources = await loadServerSettingsSources(mockHttpClient, false, knownGlobals);

    expect(sources.globals).toBe(knownGlobals);
    expect(mockGet).not.toHaveBeenCalledWith('api/globals');
    expect(mockGet).toHaveBeenCalledWith('api/palettes/Vivid');
  });

  it('sends no further request once the caller stops it after the globals', async () => {
    let cancelled = false;
    mockGet.mockImplementationOnce(() => {
      cancelled = true;
      return Promise.resolve(mockGlobals);
    });
    const stopIfCancelled = () => {
      if (cancelled) throw new Error('stopped');
    };

    await expect(
      loadServerSettingsSources(mockHttpClient, false, undefined, stopIfCancelled),
    ).rejects.toThrow('stopped');

    expect(mockGet).toHaveBeenCalledTimes(1);
    expect(mockGet).toHaveBeenCalledWith('api/globals');
  });

  it('does not request the AI settings once the caller stops it after the palette', async () => {
    const knownGlobals = JSON.parse(JSON.stringify(mockGlobals)) as GlobalsObject;
    let cancelled = false;
    mockGet.mockImplementationOnce(() => {
      cancelled = true;
      return Promise.resolve({ colors: ['mockColor1'] });
    });
    const stopIfCancelled = () => {
      if (cancelled) throw new Error('stopped');
    };

    await expect(
      loadServerSettingsSources(mockHttpClient, false, knownGlobals, stopIfCancelled),
    ).rejects.toThrow('stopped');

    expect(mockGet).toHaveBeenCalledTimes(1);
    expect(mockGet).toHaveBeenCalledWith('api/palettes/Vivid');
  });

  it('builds the same settings as loadServerSettings, without changing frozen globals', async () => {
    const knownGlobals = deepFreeze(JSON.parse(JSON.stringify(mockGlobals)) as GlobalsObject);
    const sources = await loadServerSettingsSources(mockHttpClient, false, knownGlobals);

    expect(buildServerSettings(sources, mockHttpClient.url)).toEqual(
      await loadServerSettings(mockHttpClient),
    );
  });
});
