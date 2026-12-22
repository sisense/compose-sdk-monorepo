/** Deployment properties (licensed features, limits, etc.), from `api/globals`. */
export type DeploymentProps = {
  timeLeft: number;
  isHASupported: boolean;
  isTrial: boolean;
  pRegex: null;
  pError: null;
  sessionMethod: 'client';
  sessionOnlyCookie: null;
  isNarration: boolean;
  narrationUnified?: boolean;
  isNLQ: boolean;
  isCustomCode: boolean;
  isForecast: boolean;
  isTrend: boolean;
  isExplanations: boolean;
  isBuildDestination: boolean;
  UsageAnalytics: boolean;
  pluginsInfo: {
    fileNames: string[];
    enabledPlugins: unknown[];
    enabledCDNUrls: unknown[];
  };
  isNewArchitecture: boolean;
  buildNodeHost: null;
  os: 'linux';
  sso: {
    enabled: null;
    type: 'jwt';
    jwtLoginUrl: null;
  };
  isAd: boolean;
  newReturnToValidationBehavior: boolean;
  internalMonitoring: boolean;
  isManagedService: boolean;
  licenseState: 'valid';
  narrationProvider: 'arria' | 'sisenseAI';
  aiNarrative?: boolean;
  SisenseManagedLLM?: boolean;
  llmBYOK?: boolean;
  InfusionApps: boolean;
  aiAssistantAccess?: boolean;
  aiNarrativeAccess?: boolean;
  pulseAgentic?: {
    enabled: boolean;
  };
  filterWidget?: {
    enabled?: boolean;
    createOnSelection?: {
      enabled?: boolean;
    };
  };
};
