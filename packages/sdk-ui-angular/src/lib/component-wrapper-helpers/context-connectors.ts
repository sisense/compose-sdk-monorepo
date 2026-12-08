import type {
  ContextConnector,
  CustomSisenseContextProviderProps,
  CustomThemeProviderProps,
  CustomWidgetsProviderAdapterProps,
} from '@sisense/sdk-ui-preact/internal';
import {
  CustomPluginContextProvider,
  type CustomPluginContextProviderProps,
  CustomSisenseContextProvider,
  CustomThemeProvider,
  CustomWidgetsProviderAdapter,
  DataObserver,
} from '@sisense/sdk-ui-preact/internal';

import type { CustomWidgetsService } from '../services/custom-widgets.service';
import type { SisenseContextService } from '../services/sisense-context.service';
import type { ThemeService } from '../services/theme.service';

/**
 * Creates theme context connector.
 *
 * @param themeService - The theme service.
 * @returns A connector for the theme provider, whose props follow every theme settings change of
 *   the service (or carry its error).
 * @internal
 */
export const createThemeContextConnector = (
  themeService: ThemeService,
): ContextConnector<CustomThemeProviderProps> => {
  const propsObserver = new DataObserver<CustomThemeProviderProps>();

  themeService.themeSettings$.subscribe({
    next: (themeSettings) => {
      propsObserver.setValue({
        context: {
          skipTracking: true,
          themeSettings,
        },
      });
    },
    error: (error: Error) => {
      propsObserver.setValue({
        error,
      });
    },
  });

  return {
    propsObserver,
    providerComponent: CustomThemeProvider,
  };
};

function getBaseSisenseContext(sisenseContextService: SisenseContextService) {
  const { showRuntimeErrors, appConfig } = sisenseContextService.getConfig() ?? {};
  return {
    isInitialized: sisenseContextService.isInitialized,
    loadingIndicatorConfig: appConfig?.loadingIndicatorConfig,
    tracking: {
      // if tracking is configured in appConfig, use it
      // if none is set, default to true
      enabled: appConfig?.trackingConfig?.enabled ?? true,
      packageName: 'sdk-ui-angular',
    },
    errorBoundary: {
      showErrorBox: showRuntimeErrors ?? true,
    },
  };
}

/**
 * Creates Sisense context connector.
 *
 * @param sisenseContextService - The Sisense context service.
 * @returns A connector for the Sisense context provider. Its props start with the tracking, error
 *   box and loading indicator settings from the context config, and gain the Sisense app (or its
 *   error) once the app is loaded.
 * @internal
 */
export const createSisenseContextConnector = (
  sisenseContextService: SisenseContextService,
): ContextConnector<CustomSisenseContextProviderProps> => {
  const propsObserver = new DataObserver<CustomSisenseContextProviderProps>({
    context: getBaseSisenseContext(sisenseContextService),
  });

  sisenseContextService.getApp$().subscribe({
    next: ({ app, error }) => {
      if (error) {
        propsObserver.setValue({
          error,
        });
        return;
      }
      propsObserver.setValue({
        context: {
          ...getBaseSisenseContext(sisenseContextService),
          app,
        },
      });
    },
    error: (error: Error) => {
      propsObserver.setValue({
        error,
      });
    },
  });

  return {
    propsObserver,
    providerComponent: CustomSisenseContextProvider,
  };
};

/**
 * Creates plugin context connector.
 *
 * @param sisenseContextService - The Sisense context service.
 * @returns A connector for the plugin provider, whose props carry the plugins from the context
 *   config (an empty list if none) and are refreshed each time the Sisense app is loaded.
 * @internal
 */
export const createPluginContextConnector = (
  sisenseContextService: SisenseContextService,
): ContextConnector<CustomPluginContextProviderProps> => {
  const propsObserver = new DataObserver<CustomPluginContextProviderProps>({
    context: { plugins: sisenseContextService.getConfig()?.plugins ?? [] },
  });

  sisenseContextService.getApp$().subscribe({
    next: () => {
      propsObserver.setValue({
        context: { plugins: sisenseContextService.getConfig()?.plugins ?? [] },
      });
    },
    error: (error: Error) => {
      propsObserver.setValue({
        error,
      });
    },
  });

  return {
    propsObserver,
    providerComponent: CustomPluginContextProvider,
  };
};

/**
 * Creates custom widgets context connector.
 *
 * @param customWidgetsService - The custom widgets service.
 * @returns A connector for the custom widgets provider, whose props follow every change to the
 *   service's map of registered custom widgets.
 * @internal
 */
export const createCustomWidgetsContextConnector = (
  customWidgetsService: CustomWidgetsService,
): ContextConnector<CustomWidgetsProviderAdapterProps> => {
  const { customWidgetsMap$ } = customWidgetsService;
  const propsObserver = new DataObserver<CustomWidgetsProviderAdapterProps>();

  customWidgetsMap$.subscribe({
    next: (customWidgetsMap) => {
      propsObserver.setValue({
        context: {
          customWidgetsMap: customWidgetsMap,
        },
      });
    },
    error: (error: Error) => {
      propsObserver.setValue({
        error,
      });
    },
  });

  return {
    propsObserver,
    providerComponent: CustomWidgetsProviderAdapter,
  };
};
