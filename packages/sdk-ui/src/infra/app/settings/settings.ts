import type { HttpClient } from '@sisense/sdk-rest-client';
import { merge } from 'ts-deepmerge';

import { getDefaultThemeSettings } from '@/infra/contexts/theme-provider/default-theme-settings.js';
import { DEFAULT_NOTIFICATION_CATEGORIES } from '@/infra/notifications/types.js';
import { TranslatableError } from '@/infra/translation/translatable-error.js';
import { QUERY_DEFAULT_LIMIT, SYSTEM_TENANT_NAME } from '@/shared/const.js';

import { defaultDateConfig } from '../../../domains/query-execution/core/date-formats/index.js';
import { getBaseDateFnsLocale } from '../../../domains/visualizations/core/chart-data-processor/data-table-date-period.js';
import type { AppConfig, ThemeSettings } from '../../../types';
import type { LegacyDesignSettings, LegacyPalette } from '../../themes/legacy-design-settings.js';
import { convertToThemeSettings, getPaletteName } from '../../themes/legacy-design-settings.js';
import { getLegacyPalette } from '../../themes/theme-loader';
import type { SystemSettings } from '../types';
import type { GlobalsObject } from './types';
import type { FeatureMap, Features } from './types/features.js';

type AiSettingsResponse = {
  narration?: { enabled?: boolean; sisenseAIEnabled?: boolean };
};

/**
 * Known AI feature flags exposed on {@link AppSettings} `ai.featureFlags`.
 * Add a flag here when you want first-class typing/autocomplete for it; otherwise
 * it still surfaces via the index signature on {@link AiFeatureFlags}.
 */
type KnownAiFeatureFlags = {
  naturalResponseEnabled: boolean;
  queryDefinition: boolean;
  /** Whether shared formulas offer an AI context field (`aiAssistant.aiContextEnabled`). */
  aiContextEnabled: boolean;
};

/**
 * Loose, forward-compatible shape of `ai.featureFlags`. Known flags are strongly typed
 * (see {@link KnownAiFeatureFlags}); arbitrary string-keyed flags are type-allowed
 * for forward compatibility (unknown keys are readable as `boolean | undefined`)
 * without requiring a CSDK type bump.
 * @sisenseInternal
 */
export type AiFeatureFlags = KnownAiFeatureFlags & {
  [flag: string]: boolean | undefined;
};

/**
 * AI-related slice derived from globals (`serverFeatures` + deployment props),
 * aligned with admin UI paths such as `ai.featureFlags.*`, `ai.featureModelType`,
 * and `ai.quotaNotification`.
 */
type AiSettingsSlice = {
  featureFlags: AiFeatureFlags;
  /**
   * Only when `serverFeatures.aiAssistant` exists.
   * If the block is present but omits this field, defaults to `customer_byok`.
   * When the AI Assistant feature is absent from globals, this stays unset (`undefined`).
   */
  featureModelType?: string;
  quotaNotification: boolean;
};

function mapAiSettingsSlice(features: FeatureMap): AiSettingsSlice {
  const aiAssistant = features.aiAssistant;

  const naturalResponseEnabled = Boolean(aiAssistant?.naturalResponseEnabled ?? false);

  const queryDefinition = Boolean(aiAssistant?.queryDefinition ?? false);

  const aiContextEnabled = Boolean(aiAssistant?.aiContextEnabled ?? false);

  const quotaNotification = Boolean(aiAssistant?.quotaNotification ?? false);

  const featureModelType =
    aiAssistant !== undefined ? aiAssistant.featureModelType ?? 'customer_byok' : undefined;

  return {
    featureFlags: {
      naturalResponseEnabled,
      queryDefinition,
      aiContextEnabled,
    },
    ...(featureModelType !== undefined ? { featureModelType } : {}),
    quotaNotification,
  };
}

/**
 * Application settings.
 * @sisenseInternal
 */
export type AppSettings = Required<ConfigurableAppSettings> &
  ServerSettings &
  Pick<SystemSettings, 'displayNameConfig'>;

/**
 * Application settings that can be overridden by the user.
 */
type ConfigurableAppSettings = AppConfig;

/**
 * User role permissions.
 */
type RoleManifest = {
  dashboards?: {
    create: boolean;
    delete: boolean;
    move: boolean;
    rename: boolean;
    duplicate: boolean;
    change_owner: boolean;
    toggle_edit_mode: boolean;
    edit_layout: boolean;
    edit_script: boolean;
    export_dash: boolean;
    export_jpeg: boolean;
    export_image: boolean;
    export_pdf: boolean;
    share: boolean;
    restore: boolean;
    copy_to_server: boolean;
    import: boolean;
    select_palette: boolean;
    replace_datasource: boolean;
    undo_import_dash: boolean;
    toggleDataExploration: boolean;
    filters: {
      create: boolean;
      delete: boolean;
      save: boolean;
      on_off: boolean;
      toggle_expansion: boolean;
      modify: boolean;
      reorder: boolean;
      modify_type: boolean;
      toggle_auto_update: boolean;
      set_defaults: boolean;
      advanced: boolean;
      use_starred: boolean;
      modify_filter_relationship: boolean;
    };
  };
};

/**
 * Fusion platform settings.
 */
export type ServerSettings = {
  serverThemeSettings: ThemeSettings;
  serverLanguage: string;
  serverVersion: string;
  serverFeatures: FeatureMap;
  ai: AiSettingsSlice;
  /**
   * Whether this is a Sisense-managed (cloud) deployment.
   * From `api/globals` props.isManagedService; `false` for on-prem.
   */
  isManaged: boolean;
  /**
   * Whether the current user may use the AI Assistant.
   * From `api/globals` props.aiAssistantAccess; anything but an explicit `true` denies.
   */
  aiAssistantAccess: boolean;
  /**
   * Deployment master switch for Agentic Pulse alerts.
   * From `api/globals` props.pulseAgentic.enabled; anything but an explicit `true` denies.
   */
  pulseAgenticEnabled: boolean;
  /**
   * Whether a selection in a widget may create filter widgets for the filters it writes.
   * From `api/globals` props.filterWidget: both `enabled` (filter widgets) and
   * `createOnSelection.enabled` must be an explicit `true`; anything else denies.
   */
  filterWidgetCreateOnSelectionEnabled: boolean;
  narrative: {
    /** From `api/v2/settings/ai` narration.enabled. */
    isEnabled: boolean;

    /** Computed from `narrationUnified` and the unlimited or credit-based narrative entitlements. */
    canGenerateNarrativeViaAI: boolean;

    /**
     * Whether the current user may use the Narrative feature.
     * From `api/globals` props.aiNarrativeAccess; only an explicit `false` denies. Servers without
     * per-group feature access omit the prop.
     */
    hasUserAccess: boolean;

    /**
     * From `api/globals` props.isNarration: the unlimited narrative entitlement, which draws no AI
     * credits.
     */
    isUnlimited: boolean;

    /**
     * Narrative text provider from the license (`api/globals` props.narrationProvider).
     * `arria` is the legacy 3rd-party engine served only via `POST /api/v1/narration/widget`,
     * which CSDK does not support; `sisenseAI` uses the AI endpoints CSDK can call.
     */
    provider?: 'arria' | 'sisenseAI';
  };
  user: {
    tenant: {
      name: string;
    };
    /**
     * User role permissions.
     */
    permissions: RoleManifest;
    /** From `api/globals` `user._id` — used to distinguish owned resources from shared ones. */
    id?: string;
    /** From `api/globals` `user.firstName` — for embedded UIs, such as the assistant greeting. */
    firstName?: string;
    /** From `api/globals` `user.lastName`. */
    lastName?: string;
    /** From `api/globals` `user.email`. */
    email?: string;
    /** From `api/globals` `user.baseRoleName`. */
    baseRoleName?: string;
  };
  /**
   * Raw Fusion `designSettings` from `api/globals` (before palette / theme conversion).
   * Use for CSS variable derivation that mirrors the main Fusion app; see also {@link ServerSettings.serverThemeSettings}.
   */
  fusionDesignSettings: LegacyDesignSettings;
  /** Subset of `globals.brand` needed by embedded chrome, such as the documentation link. */
  fusionBrand: {
    documentationUrl: string | null;
  };
};

// No default `delay`: each loader has its own, so a delay here is always one set in `appConfig`.
const defaultLoadingIndicatorConfig = {
  enabled: true,
};

const defaultAppConfig: Required<ConfigurableAppSettings> = {
  locale: getBaseDateFnsLocale(),
  dateConfig: defaultDateConfig,
  loadingIndicatorConfig: defaultLoadingIndicatorConfig,
  translationConfig: {
    language: 'en-US',
    customTranslations: [],
  },
  queryCacheConfig: {
    enabled: false,
  },
  queryLimit: QUERY_DEFAULT_LIMIT,
  tabberConfig: {
    enabled: true,
  },
  accessibilityConfig: {
    enabled: false,
  },
  errorBoundaryConfig: {
    alwaysShowErrorText: false,
  },
  notificationsConfig: {
    categories: { ...DEFAULT_NOTIFICATION_CATEGORIES },
  },
  apiTelemetryHeaders: {},
  trackingConfig: {
    enabled: true,
  },
  jumpToDashboardConfig: {
    enabled: true,
  },
  narrativeConfig: {
    enabled: true,
  },
  chartConfig: {
    tabular: {
      htmlContent: {
        enabled: true,
        sanitizeContents: true,
      },
    },
    defaultNumberFormatting: {
      enabled: true,
    },
  },
};

/**
 * Gets the application settings.
 * @param customConfig - Custom application configuration.
 * @param httpClient - Sisense REST API client.
 * @param useDefaultPalette - Whether to use the default palette.
 * @param systemSettings - Already-fetched `api/v1/settings/system` payload (e.g. from
 *   bootstrap telemetry). Merged into {@link AppSettings} so callers do not re-fetch.
 * @returns - Application settings.
 */
export async function getAppSettings(
  customConfig: ConfigurableAppSettings,
  httpClient: Pick<HttpClient, 'get' | 'url'>,
  useDefaultPalette?: boolean,
  systemSettings?: SystemSettings,
): Promise<AppSettings> {
  const serverSettings = await loadServerSettings(httpClient, useDefaultPalette);
  return mergeAppSettings(customConfig, serverSettings, systemSettings);
}

/**
 * Merges already-loaded server data with a custom configuration into application settings.
 *
 * Synchronous counterpart of {@link getAppSettings} for callers that load the server data once and
 * assemble several applications from it.
 *
 * @param customConfig - Custom application configuration.
 * @param serverSettings - Server settings loaded by {@link loadServerSettings}.
 * @param systemSettings - Already-fetched `api/v1/settings/system` payload.
 * @returns - Application settings.
 */
export function mergeAppSettings(
  customConfig: ConfigurableAppSettings,
  serverSettings: ServerSettings,
  systemSettings?: SystemSettings,
): AppSettings {
  return merge.withOptions(
    { mergeArrays: false },
    defaultAppConfig,
    serverSettings,
    {
      translationConfig: {
        language: serverSettings.serverLanguage,
      },
      locale: getBaseDateFnsLocale(
        customConfig?.translationConfig?.language ?? serverSettings.serverLanguage,
      ),
      displayNameConfig: systemSettings?.displayNameConfig,
    },
    customConfig,
  ) as AppSettings;
}

/**
 * Translate Features to FeatureMap.
 * @param features - Features to be mapped.
 * @returns FeatureMap.
 */
function mapFeatures(features: Features): FeatureMap {
  const map: Record<string, Features[number]> = {};

  features.forEach((feature) => {
    map[feature.key] = feature;
  });

  return map as FeatureMap;
}

async function loadAiSettings(httpClient: Pick<HttpClient, 'get'>) {
  try {
    const ai = await httpClient.get<AiSettingsResponse>(
      'api/v2/settings/ai',
      {},
      { skipErrorNotification: true },
    );
    return {
      narrative: {
        isEnabled: ai?.narration?.enabled === true,
        isSisenseAiEnabled: ai?.narration?.sisenseAIEnabled === true,
      },
    };
  } catch {
    return {
      narrative: { isEnabled: false, isSisenseAiEnabled: false },
    };
  }
}

function documentationUrlFromBrand(brand: unknown): string | null {
  if (brand == null || typeof brand !== 'object') return null;
  const raw = Reflect.get(brand, 'documentationUrl');
  if (raw == null) return null;
  return typeof raw === 'string' ? raw : null;
}

/** The responses the server settings are built from. */
export type ServerSettingsSources = {
  readonly globals: GlobalsObject;
  readonly palette: LegacyPalette;
  readonly aiNarration: { readonly isEnabled: boolean; readonly isSisenseAiEnabled: boolean };
};

/**
 * Loads the palette named in the design settings of the globals.
 *
 * @param globals - Response of `api/globals`.
 * @param httpClient - Sisense REST API client.
 * @param useDefaultPalette - Whether to use the default theme palette instead of loading the
 *   Fusion palette.
 * @returns The palette.
 */
export async function loadLegacyPalette(
  globals: GlobalsObject,
  httpClient: Pick<HttpClient, 'get'>,
  useDefaultPalette = false,
): Promise<LegacyPalette> {
  return useDefaultPalette
    ? ({ colors: getDefaultThemeSettings().palette.variantColors } as LegacyPalette)
    : getLegacyPalette(getPaletteName(globals.designSettings), httpClient);
}

/**
 * Loads the responses the server settings are built from.
 *
 * @param httpClient - Sisense REST API client.
 * @param useDefaultPalette - Whether to use the default theme palette instead of loading the
 *   Fusion palette.
 * @param knownGlobals - Response of `api/globals` the page already holds; loaded when absent.
 * @param stopIfCancelled - Runs before each further request and throws to stop the loading.
 * @returns The responses.
 */
export async function loadServerSettingsSources(
  httpClient: Pick<HttpClient, 'get'>,
  useDefaultPalette = false,
  knownGlobals?: GlobalsObject,
  stopIfCancelled: () => void = () => {},
): Promise<ServerSettingsSources> {
  const globals = knownGlobals ?? (await httpClient.get<GlobalsObject>('api/globals'));
  if (!globals) {
    throw new TranslatableError('errors.serverSettingsNotLoaded');
  }
  stopIfCancelled();
  const palette = await loadLegacyPalette(globals, httpClient, useDefaultPalette);
  stopIfCancelled();
  const { narrative: aiNarration } = await loadAiSettings(httpClient);
  return { globals, palette, aiNarration };
}

/**
 * Loads the server settings.
 *
 * @param httpClient - Sisense REST API client.
 * @param useDefaultPalette - Whether to use the default theme palette instead of loading the
 *   Fusion palette.
 * @returns Server settings.
 */
export async function loadServerSettings(
  httpClient: Pick<HttpClient, 'get' | 'url'>,
  useDefaultPalette = false,
): Promise<ServerSettings> {
  const sources = await loadServerSettingsSources(httpClient, useDefaultPalette);
  return buildServerSettings(sources, httpClient.url);
}

/**
 * Builds the server settings from the loaded responses.
 *
 * @param sources - The loaded responses.
 * @param url - URL of the Sisense instance, for the theme fonts.
 * @returns Server settings.
 */
export function buildServerSettings(sources: ServerSettingsSources, url: string): ServerSettings {
  const { globals, palette, aiNarration: apiNarration } = sources;
  const props = globals.props;
  const unlimitedNarrativesEnabled =
    apiNarration.isSisenseAiEnabled ||
    (props?.isNarration && props?.narrationProvider === 'sisenseAI');
  const creditNarrativesEnabled = !!(
    props?.isNarration === false &&
    props?.aiNarrative &&
    (props?.SisenseManagedLLM || props?.llmBYOK)
  );
  const isUnified = props?.narrationUnified === true;
  const serverFeatures = mapFeatures(globals.features ?? []);
  const ai = mapAiSettingsSlice(serverFeatures);

  const serverSettings: ServerSettings = {
    serverThemeSettings: convertToThemeSettings(globals.designSettings, palette, url),
    serverLanguage: globals.language,
    serverVersion: globals.version,
    serverFeatures,
    ai,
    isManaged: props?.isManagedService === true,
    aiAssistantAccess: props?.aiAssistantAccess === true,
    pulseAgenticEnabled: props?.pulseAgentic?.enabled === true,
    filterWidgetCreateOnSelectionEnabled:
      props?.filterWidget?.enabled === true &&
      props?.filterWidget?.createOnSelection?.enabled === true,
    narrative: {
      isEnabled: apiNarration.isEnabled,
      canGenerateNarrativeViaAI:
        isUnified && (unlimitedNarrativesEnabled || creditNarrativesEnabled),
      hasUserAccess: props?.aiNarrativeAccess !== false,
      isUnlimited: props?.isNarration === true,
      provider: props?.narrationProvider,
    },
    user: {
      tenant: {
        name: globals.user?.tenant?.name || SYSTEM_TENANT_NAME,
      },
      permissions: {
        dashboards: globals?.user?.userAuth?.dashboards,
      },
      id: globals.user?._id,
      firstName: globals.user?.firstName,
      lastName: globals.user?.lastName,
      email: globals.user?.email,
      baseRoleName: globals.user?.baseRoleName,
    },
    fusionDesignSettings: globals.designSettings,
    fusionBrand: {
      documentationUrl: documentationUrlFromBrand(globals.brand),
    },
  };
  return serverSettings;
}
